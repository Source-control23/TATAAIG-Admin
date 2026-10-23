/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Dialog from "@mui/material/Dialog";
import Tooltip from "@mui/material/Tooltip";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CenterFocusStrongIcon from "@mui/icons-material/CenterFocusStrong";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";

const ROUTE_COLOR = "#1565C0";
const START_COLOR = "#43A047";
const END_COLOR = "#E53935";
const FIT_OPTS = { padding: [48, 48] };

/* ---------------- helpers ---------------- */

const toNum = (v) =>
  v === null || v === undefined || String(v).trim() === "" ? NaN : Number(v);

const validPoint = (lat, lng) =>
  Number.isFinite(lat) && Number.isFinite(lng) &&
  Math.abs(lat) <= 90 && Math.abs(lng) <= 180 &&
  !(lat === 0 && lng === 0);

export const getStartEnd = (r) => {
  const s = [toNum(r?.start_lat), toNum(r?.start_lng)];
  const e = [toNum(r?.end_lat), toNum(r?.end_lng)];
  return { start: validPoint(...s) ? s : null, end: validPoint(...e) ? e : null };
};

// Eye button rule: PRIVATE trips with valid start + end lat/lng
// eslint-disable-next-line react-refresh/only-export-components
export const canViewRoute = (r) => {
  if (String(r?.mode_of_transport ?? "").trim().toUpperCase() !== "PRIVATE") return false;
  const { start, end } = getStartEnd(r);
  if (start && end) return true;
  return parsePolyline(getRawPolyline(r)).length >= 2;   // route alone is enough
};

// Whatever key the API ends up using for the route
const getRawPolyline = (r) =>
  r?.poly_line ?? r?.Polyline ?? r?.route_polyline ?? r?.journey_polyline ?? null;

// Google encoded polyline → [[lat, lng], ...]
function decodePolyline(str, precision = 5) {
  const factor = 10 ** precision;
  const coords = [];
  let index = 0, lat = 0, lng = 0;
  while (index < str.length) {
    let result = 0, shift = 0, b;
    do { b = str.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;
    result = 0; shift = 0;
    do { b = str.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;
    coords.push([lat / factor, lng / factor]);
  }
  return coords;
}

const toPair = (p) => {
  if (Array.isArray(p)) return [toNum(p[0]), toNum(p[1])];
  if (p && typeof p === "object") {
    return [
      toNum(p.lat ?? p.latitude ?? p.Lat ?? p.Latitude),
      toNum(p.lng ?? p.lon ?? p.longitude ?? p.Lng ?? p.Longitude),
    ];
  }
  return [NaN, NaN];
};

/**
 * Accepts any of:
 *  - [[lat,lng], ...]                      (array or JSON string)
 *  - [{lat,lng}] / [{latitude,longitude}]  (array or JSON string)
 *  - "lat,lng;lat,lng" or "lat,lng|lat,lng"
 *  - Google encoded polyline string
 */
export function parsePolyline(raw) {
  if (raw === null || raw === undefined) return [];
  let v = raw;
  if (typeof v === "string") {
    const s = v.trim();
    if (!s) return [];
           if (s.startsWith("[") || s.startsWith("{")) {
      try { v = JSON.parse(s); } catch { v = decodePolyline(s); }   // not JSON → encoded polyline
    } else if (/^[-\d.,;|\s]+$/.test(s)) {
      v = s.split(/[;|]/).map((pair) => pair.split(","));
    } else {
      v = decodePolyline(s);
    }
  }
  if (v && !Array.isArray(v) && typeof v === "object") v = v.points ?? v.path ?? [];
  if (!Array.isArray(v)) return [];
  return v.map(toPair).filter(([a, b]) => validPoint(a, b));
}

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const fmtDateTime = (d) => (d ? String(d).replace("T", " ").slice(0, 16) : "");

const fmtDuration = (t) => {
  if (!t) return "";
  const m = String(t).match(/^(?:(\d+)\s+days?,\s*)?(\d+):(\d{2})/);
  if (!m) return String(t);
  const h = Number(m[1] || 0) * 24 + Number(m[2]);
  return h ? `${h}h ${m[3]}m` : `${Number(m[3])}m`;
};

// Pin like the app (green start / red end)
const pinIcon = (color) =>
  L.divIcon({
    className: "",
    html: `<svg width="30" height="42" viewBox="-1 -1 26 36" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 0C5.4 0 0 5.4 0 12c0 9 12 22 12 22s12-13 12-22C24 5.4 18.6 0 12 0z"
        fill="${color}" stroke="#fff" stroke-width="1.5"/>
      <circle cx="12" cy="12" r="4.5" fill="#fff"/></svg>`,
    iconSize: [30, 42],
    iconAnchor: [15, 42],
    popupAnchor: [0, -38],
  });

/* ---------------- small UI bits ---------------- */

function AddressLine({ color, text, time }) {
  return (
    <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
      <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: color, flexShrink: 0 }} />
      <Typography variant="body2" noWrap sx={{ flex: 1, minWidth: 0 }} title={text || ""}>
        {text || "—"}
      </Typography>
      {time && (
        <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
          {time}
        </Typography>
      )}
    </Stack>
  );
}

function LegendItem({ icon, label }) {
  return (
    <Stack direction="row" spacing={1} alignItems="center">
      {icon}
      <Typography variant="body2">{label}</Typography>
    </Stack>
  );
}

/* ---------------- dialog ---------------- */

export default function JourneyRouteDialog({ open, row, onClose }) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));
  const [container, setContainer] = useState(null); // callback ref → map div
  const mapRef = useRef(null);
  const boundsRef = useRef(null);

    const path = useMemo(() => parsePolyline(getRawPolyline(row)), [row]);
  const hasPath = path.length >= 2;
  const { start, end } = useMemo(() => {
    const se = getStartEnd(row);
    return {
      start: se.start ?? (hasPath ? path[0] : null),
      end: se.end ?? (hasPath ? path[path.length - 1] : null),
    };
  }, [row, path, hasPath]);

  useEffect(() => {
    if (!open || !container || !start || !end) return undefined;

    const map = L.map(container, { zoomControl: true });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    // Tracked route if available, else dashed straight line start → end
    (hasPath
      ? L.polyline(path, { color: ROUTE_COLOR, weight: 5, opacity: 0.9, lineJoin: "round", lineCap: "round" })
      : L.polyline([start, end], { color: ROUTE_COLOR, weight: 3, opacity: 0.6, dashArray: "8 8" })
    ).addTo(map);

    L.marker(start, { icon: pinIcon(START_COLOR) })
      .bindPopup(`<b>Start</b><br/>${esc(row?.start_address)}<br/><small>${esc(fmtDateTime(row?.start_journey_date))}</small>`)
      .addTo(map);
    L.marker(end, { icon: pinIcon(END_COLOR) })
      .bindPopup(`<b>End</b><br/>${esc(row?.end_address)}<br/><small>${esc(fmtDateTime(row?.end_journey_date))}</small>`)
      .addTo(map);

    const bounds = L.latLngBounds([start, end, ...(hasPath ? path : [])]);
    boundsRef.current = bounds;
    map.fitBounds(bounds, FIT_OPTS);
    mapRef.current = map;

    // Dialog animates in → recalc size once it's visible
    const t = setTimeout(() => {
      map.invalidateSize();
      map.fitBounds(bounds, FIT_OPTS);
    }, 300);

    return () => {
      clearTimeout(t);
      map.remove();
      mapRef.current = null;
    };
  }, [open, container, start, end, path, hasPath, row]);

  const recenter = () => {
    if (mapRef.current && boundsRef.current) mapRef.current.fitBounds(boundsRef.current, FIT_OPTS);
  };

  const km = Number(row?.distance_travled);
  const duration = fmtDuration(row?.journey_time);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      fullWidth
      maxWidth="md"
      PaperProps={{
        sx: { height: fullScreen ? "100%" : "88vh", display: "flex", flexDirection: "column", overflow: "hidden" },
      }}
    >
      {/* Header — same as app */}
      <Stack direction="row" alignItems="center" spacing={1} sx={{ px: 1, py: 1, borderBottom: 1, borderColor: "divider" }}>
        <IconButton onClick={onClose} aria-label="Back">
          <ArrowBackIcon />
        </IconButton>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h6" noWrap>Journey Route</Typography>
          <Typography variant="caption" color="text.secondary" noWrap component="div">
            {[row?.user_name, row?.JourneyID].filter(Boolean).join(" · ")}
          </Typography>
        </Box>
        <Tooltip title="Fit route">
          <IconButton onClick={recenter} aria-label="Fit route">
            <CenterFocusStrongIcon />
          </IconButton>
        </Tooltip>
      </Stack>

      {/* Trip summary */}
      <Box sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: "divider" }}>
        <Stack spacing={0.75}>
          <AddressLine color={START_COLOR} text={row?.start_address} time={fmtDateTime(row?.start_journey_date)} />
          <AddressLine color={END_COLOR} text={row?.end_address} time={fmtDateTime(row?.end_journey_date)} />
        </Stack>
        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 1.25 }}>
          {Number.isFinite(km) && <Chip size="small" label={`${km.toFixed(2)} km`} />}
          {duration && <Chip size="small" label={duration} />}
          {row?.vehicle_type && <Chip size="small" label={row.vehicle_type} />}
          {row?.ride_status && (
            <Chip size="small" variant="outlined"
              color={String(row.ride_status).toUpperCase() === "SAFE" ? "success" : "default"}
              label={row.ride_status} />
          )}
          {Number(row?.is_updated) === 1 && <Chip size="small" color="warning" label="KM Updated" />}
        </Stack>
      </Box>

      {/* Map */}
      <Box sx={{ position: "relative", flex: 1, minHeight: 320 }}>
        <Box ref={setContainer} sx={{ position: "absolute", inset: 0 }} />
        {!hasPath && (
          <Stack direction="row" spacing={1} alignItems="center"
            sx={{
              position: "absolute", top: 12, left: "50%", transform: "translateX(-50%)",
              zIndex: 1000, bgcolor: "background.paper", px: 1.5, py: 0.75,
              borderRadius: 2, boxShadow: 2, maxWidth: "90%",
            }}>
            <InfoOutlinedIcon fontSize="small" color="info" />
            <Typography variant="caption">
              Tracked route not available — showing start &amp; end only
            </Typography>
          </Stack>
        )}
      </Box>

      {/* Legend — same as app */}
      <Stack direction="row" justifyContent="center" spacing={4}
        sx={{ py: 1.25, borderTop: 1, borderColor: "divider" }}>
        <LegendItem icon={<LocationOnIcon sx={{ color: START_COLOR }} />} label="Start" />
        <LegendItem
          icon={
            <Box sx={{
              width: 28, height: 4, borderRadius: 2,
              background: hasPath
                ? ROUTE_COLOR
                : `repeating-linear-gradient(90deg, ${ROUTE_COLOR} 0 6px, transparent 6px 10px)`,
            }} />
          }
          label={hasPath ? "Route" : "Direct line"}
        />
        <LegendItem icon={<LocationOnIcon sx={{ color: END_COLOR }} />} label="End" />
      </Stack>
    </Dialog>
  );
}