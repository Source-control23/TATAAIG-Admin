/* ------------------------------------------------------------------ *
 * TripOrigins.jsx  — India trip-origin map (full coverage, no API change)
 *
 * Data: GET Dashboard/get_journeys_paged?...&sortColumn=trip_origins
 *   The SP sentinel branch (trip_origins_sp_patch.sql) returns aggregated
 *   origins as `rows`: [{ addr, trips, lat, lng }] — one weighted point
 *   per origin place, full coverage (no sampling). The existing endpoint
 *   and controller are unchanged.
 *
 * Two views, toggled in the header:
 *   • Heatmap  — weighted leaflet.heat density of all origin places
 *   • States   — choropleth; each origin is assigned to a state by
 *                point-in-polygon, states shaded by total trips
 *
 * Install once (no API key):
 *   npm i leaflet react-leaflet leaflet.heat @turf/boolean-point-in-polygon
 *   (react-leaflet@4 -> React 18, @5 -> React 19)
 *
 * State choropleth needs an India-states GeoJSON at
 *   public/geo/india_states.geojson
 * Heatmap works without it; States view shows a hint until it's present.
 * ------------------------------------------------------------------ */
import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, GeoJSON, Tooltip as LTooltip, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import "leaflet.heat";
import booleanPointInPolygon from "@turf/boolean-point-in-polygon";

import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Skeleton from "@mui/material/Skeleton";
import Tooltip from "@mui/material/Tooltip";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import MapOutlinedIcon from "@mui/icons-material/MapOutlined";

import axiosClient from "../Axios/axiosClient";

const BRAND = "rgb(15,97,171)";
const CARD_SX = { borderRadius: 3, boxShadow: "0 1px 3px rgba(60,64,67,.15)" };
const INDIA_CENTER = [22.9734, 78.6569];
const STATES_GEOJSON_URL = "/geo/india_states.geojson";

const HEAT_GRADIENT = { 0.2: "#1a73e8", 0.4: "#00b8d4", 0.6: "#fbc02d", 0.8: "#f57c00", 1.0: "#d32f2f" };
const CHORO_COLORS = ["#e3f2fd", "#90caf9", "#42a5f5", "#1e88e5", "#1565c0", "#0d47a1"];

const stateName = (f) => {
  const p = f?.properties ?? {};
  return p.st_nm || p.ST_NM || p.NAME_1 || p.State_Name || p.state || p.name || "—";
};

/* Heat layer (imperative — leaflet.heat has no React binding) */
function HeatLayer({ points, maxTrips }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return undefined;
    const layer = L.heatLayer(
      points.map((p) => [p.lat, p.lng, p.trips]),
      { radius: 22, blur: 18, maxZoom: 11, minOpacity: 0.25, max: maxTrips || 1, gradient: HEAT_GRADIENT }
    );
    layer.addTo(map);
    return () => map.removeLayer(layer);
  }, [points, maxTrips, map]);
  return null;
}

function FitOnce({ points }) {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    if (done.current || !points.length) return;
    const b = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
    if (b.isValid()) {
      map.fitBounds(b.pad(0.2));
      done.current = true;
    }
  }, [points, map]);
  return null;
}

function FlyTo({ focus }) {
  const map = useMap();
  useEffect(() => {
    if (focus?.bounds) map.fitBounds(focus.bounds, { padding: [24, 24] });
    else if (focus) map.flyTo([focus.lat, focus.lng], 11, { duration: 0.8 });
  }, [focus, map]);
  return null;
}

export default function TripOrigins({ filters }) {
  const [points, setPoints] = useState([]);
  const [origins, setOrigins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("heat"); // 'heat' | 'states'
  const [geo, setGeo] = useState(undefined); // undefined=loading, null=missing
  const [focus, setFocus] = useState(null);

  /* origins data — existing endpoint, SP sentinel (no API change) */
  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const p = new URLSearchParams();
        if (filters.startDate) p.set("startDate", filters.startDate);
        if (filters.endDate) p.set("endDate", filters.endDate);
        p.set("sortColumn", "trip_origins"); // SP sentinel
        p.set("pageNumber", 1);
        p.set("pageSize", 1); // ignored by the origins branch
        const { data } = await axiosClient.get(`Dashboard/get_journeys_paged?${p.toString()}`);
        if (!active) return;
        const rows = (data?.rows ?? [])
          .map((r) => ({ addr: r.addr, trips: Number(r.trips) || 0, lat: Number(r.lat), lng: Number(r.lng) }))
          .filter((r) => isFinite(r.lat) && isFinite(r.lng));
        setPoints(rows.map(({ lat, lng, trips }) => ({ lat, lng, trips })));
        setOrigins([...rows].sort((a, b) => b.trips - a.trips).slice(0, 10));
      } catch (e) {
        console.error("trip origins fetch failed", e);
        setPoints([]);
        setOrigins([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [filters.startDate, filters.endDate]);

  /* states geojson (once) */
  useEffect(() => {
    let active = true;
    fetch(STATES_GEOJSON_URL)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => active && setGeo(j))
      .catch(() => active && setGeo(null));
    return () => { active = false; };
  }, []);

  const maxTrips = useMemo(() => Math.max(1, ...points.map((p) => p.trips)), [points]);
  const totalTrips = useMemo(() => points.reduce((s, p) => s + p.trips, 0), [points]);

  /* assign each origin to a state (point-in-polygon) */
  const stateCounts = useMemo(() => {
    if (!geo?.features?.length || !points.length) return null;
    const counts = {};
    for (const p of points) {
      const pt = [p.lng, p.lat];
      for (const f of geo.features) {
        try {
          if (booleanPointInPolygon(pt, f)) {
            counts[stateName(f)] = (counts[stateName(f)] || 0) + p.trips;
            break;
          }
        } catch {
          /* skip malformed geometry */
        }
      }
    }
    return counts;
  }, [geo, points]);

  const featByName = useMemo(() => {
    const m = new Map();
    geo?.features?.forEach((f) => m.set(stateName(f), f));
    return m;
  }, [geo]);

  const choro = useMemo(() => {
    const max = Math.max(1, ...Object.values(stateCounts || {}));
    const stops = [0.05, 0.15, 0.3, 0.5, 0.75, 1].map((f) => Math.max(1, Math.ceil(max * f)));
    const color = (v) => {
      if (!v) return "#f1f3f4";
      for (let i = 0; i < stops.length; i++) if (v <= stops[i]) return CHORO_COLORS[i];
      return CHORO_COLORS[CHORO_COLORS.length - 1];
    };
    return { max, stops, color };
  }, [stateCounts]);

  const topStates = useMemo(() => {
    if (!stateCounts) return [];
    return Object.entries(stateCounts)
      .filter(([, c]) => c > 0)
      .map(([name, c]) => ({ name, c }))
      .sort((a, b) => b.c - a.c)
      .slice(0, 8);
  }, [stateCounts]);

  const geoStyle = (f) => ({
    fillColor: choro.color(stateCounts?.[stateName(f)] || 0),
    weight: 1,
    color: "#ffffff",
    fillOpacity: 0.82,
  });
  const onEachState = (f, layer) => {
    const c = stateCounts?.[stateName(f)] || 0;
    layer.bindTooltip(`${stateName(f)}: ${c.toLocaleString()} trips`, { sticky: true });
  };

  const flyToState = (name) => {
    const f = featByName.get(name);
    if (!f) return;
    const b = L.geoJSON(f).getBounds();
    if (b.isValid()) setFocus({ bounds: b });
  };

  const showStates = view === "states";
  const statesReady = showStates && geo && stateCounts;

  return (
    <Grid container spacing={2}>
      {/* Map */}
      <Grid size={{ xs: 12, md: 8 }}>
        <Card sx={{ ...CARD_SX, overflow: "hidden" }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 2, pb: 1 }} flexWrap="wrap" gap={1}>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>Trip origin density</Typography>
              <Typography variant="caption" color="text.secondary">
                {loading
                  ? "Loading map…"
                  : `${points.length.toLocaleString()} origin places · ${totalTrips.toLocaleString()} trips`}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1.5} alignItems="center">
              {!showStates && (
                <Stack direction="row" spacing={0.75} alignItems="center">
                  <Typography variant="caption" color="text.secondary">Low</Typography>
                  <Box sx={{ width: 80, height: 8, borderRadius: 4, background: "linear-gradient(90deg,#1a73e8,#00b8d4,#fbc02d,#f57c00,#d32f2f)" }} />
                  <Typography variant="caption" color="text.secondary">High</Typography>
                </Stack>
              )}
              <ToggleButtonGroup size="small" exclusive value={view} onChange={(_, v) => v && setView(v)}>
                <ToggleButton value="heat" sx={{ textTransform: "none", px: 1.25 }}>
                  <LayersOutlinedIcon fontSize="small" sx={{ mr: 0.5 }} /> Heatmap
                </ToggleButton>
                <ToggleButton value="states" sx={{ textTransform: "none", px: 1.25 }}>
                  <MapOutlinedIcon fontSize="small" sx={{ mr: 0.5 }} /> States
                </ToggleButton>
              </ToggleButtonGroup>
            </Stack>
          </Stack>

          {loading ? (
            <Skeleton variant="rectangular" height={460} />
          ) : (
            <Box sx={{ position: "relative", height: 460, width: "100%" }}>
              <MapContainer center={INDIA_CENTER} zoom={5} minZoom={4} scrollWheelZoom style={{ height: "100%", width: "100%" }}>
                <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

                {!showStates && <HeatLayer points={points} maxTrips={maxTrips} />}

                {statesReady && (
                  <GeoJSON
                    key={`states-${choro.max}-${Object.keys(stateCounts).length}`}
                    data={geo}
                    style={geoStyle}
                    onEachFeature={onEachState}
                  />
                )}

                <FitOnce points={points} />
                <FlyTo focus={focus} />

                {origins
                  .filter((o) => isFinite(o.lat) && isFinite(o.lng))
                  .slice(0, 5)
                  .map((o) => (
                    <CircleMarker
                      key={o.addr}
                      center={[o.lat, o.lng]}
                      radius={7}
                      pathOptions={{ color: "#fff", weight: 2, fillColor: BRAND, fillOpacity: 0.95 }}
                    >
                      <LTooltip direction="top" offset={[0, -6]}>
                        <strong>{o.trips.toLocaleString()} trips</strong>
                        <br />
                        {o.addr}
                      </LTooltip>
                    </CircleMarker>
                  ))}
              </MapContainer>

              {showStates && geo === null && (
                <Box sx={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", bgcolor: "rgba(255,255,255,.75)", p: 3, textAlign: "center" }}>
                  <Typography variant="body2" color="text.secondary">
                    Add an India-states GeoJSON at <code>public/geo/india_states.geojson</code> to enable the state choropleth.
                    The heatmap works without it.
                  </Typography>
                </Box>
              )}
            </Box>
          )}
        </Card>
      </Grid>

      {/* Side panel — adapts to the active view */}
      <Grid size={{ xs: 12, md: 4 }}>
        <Card sx={{ ...CARD_SX, height: "100%" }}>
          <Box sx={{ p: 2 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
              <PlaceOutlinedIcon sx={{ color: BRAND }} />
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                {showStates ? "Top states" : "Top origin locations"}
              </Typography>
            </Stack>

            {loading ? (
              <Stack spacing={1.5}>{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} height={30} />)}</Stack>
            ) : showStates ? (
              statesReady && topStates.length ? (
                <RankList items={topStates.map((s) => ({ label: s.name, value: s.c, onClick: () => flyToState(s.name) }))} />
              ) : (
                <Typography variant="body2" color="text.secondary">
                  {geo === null ? "Add the states GeoJSON to see state rankings." : "No state data in this range."}
                </Typography>
              )
            ) : origins.length ? (
              <RankList
                items={origins.map((o) => ({
                  label: o.addr,
                  value: o.trips,
                  onClick: isFinite(o.lat) ? () => setFocus({ lat: o.lat, lng: o.lng }) : null,
                }))}
              />
            ) : (
              <Typography variant="body2" color="text.secondary">No origin locations in this range.</Typography>
            )}
          </Box>
        </Card>
      </Grid>
    </Grid>
  );
}

/* Ranked list with proportional bars (shared by both panel modes) */
function RankList({ items }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <Stack spacing={1.25}>
      {items.map((it, i) => (
        <Tooltip key={`${it.label}-${i}`} title={it.onClick ? "Click to locate on map" : ""} placement="left">
          <Box
            onClick={it.onClick || undefined}
            sx={{
              cursor: it.onClick ? "pointer" : "default",
              "&:hover .bar": { filter: it.onClick ? "brightness(.92)" : "none" },
            }}
          >
            <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.25 }}>
              <Typography variant="body2" noWrap sx={{ maxWidth: 210 }}>
                <Box component="span" sx={{ color: "text.disabled", mr: 0.75 }}>{i + 1}.</Box>
                {it.label}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>{it.value.toLocaleString()}</Typography>
            </Stack>
            <Box
              className="bar"
              sx={{
                height: 6,
                borderRadius: 3,
                width: `${Math.max(6, (it.value / max) * 100)}%`,
                background: `linear-gradient(90deg, ${BRAND}, #00b8d4)`,
                transition: "filter .15s ease",
              }}
            />
          </Box>
        </Tooltip>
      ))}
    </Stack>
  );
}