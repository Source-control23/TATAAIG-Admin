import { useEffect, useMemo, useRef, useState } from "react";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { keyframes } from "@mui/system";
import GlobalStyles from "@mui/material/GlobalStyles";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CardActionArea from "@mui/material/CardActionArea";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Avatar from "@mui/material/Avatar";
import Divider from "@mui/material/Divider";
import Chip from "@mui/material/Chip";
import Tooltip from "@mui/material/Tooltip";
import Skeleton from "@mui/material/Skeleton";
import LinearProgress from "@mui/material/LinearProgress";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import CloseIcon from "@mui/icons-material/Close";
import SearchIcon from "@mui/icons-material/Search";
import HowToRegOutlinedIcon from "@mui/icons-material/HowToRegOutlined";
import RouteOutlinedIcon from "@mui/icons-material/RouteOutlined";
import PublicOutlinedIcon from "@mui/icons-material/PublicOutlined";
import DirectionsCarOutlinedIcon from "@mui/icons-material/DirectionsCarOutlined";
import PlayCircleOutlineOutlinedIcon from "@mui/icons-material/PlayCircleOutlineOutlined";
import TimelineOutlinedIcon from "@mui/icons-material/TimelineOutlined";
import SpeedOutlinedIcon from "@mui/icons-material/SpeedOutlined";
import ReportProblemOutlinedIcon from "@mui/icons-material/ReportProblemOutlined";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import InsightsOutlinedIcon from "@mui/icons-material/InsightsOutlined";
import TrendingUpRoundedIcon from "@mui/icons-material/TrendingUpRounded";
import TrendingDownRoundedIcon from "@mui/icons-material/TrendingDownRounded";
import { DataGrid } from "@mui/x-data-grid";
import { LineChart } from "@mui/x-charts/LineChart";
import { PieChart } from "@mui/x-charts/PieChart";
import { SparkLineChart } from "@mui/x-charts/SparkLineChart";
import { Gauge, gaugeClasses } from "@mui/x-charts/Gauge";

import axiosClient from "../Axios/axiosClient";
import TripOrigins from "./TripOrigins";

/* ==================================================================
   Tata AIG · Journey Analytics
   Drop-in replacement for Dashboard.jsx.

   UNCHANGED (so it stays wired to your backend):
     • axiosClient endpoints, params, sort keys
       - Dashboard/summary
       - Dashboard/get_journeys_paged
       - Dashboard/users_paged
     • summary keys: total_journeys, active_users, total_distance,
       avg_distance, public, private, active_not_ended, km_null,
       km_null_updated
     • daily keys: day, journeys, public_journeys, private_journeys
     • all column aliases (match your SP output)
     • drill config (transportType / minDistance / onlyNotEnded /
       onlyKmNull / activity·rangeStart·rangeEnd)
     • <TripOrigins filters={...} />

   ELEVATED (experience only):
     • self-contained MUI theme (radius / shadows / type)
     • entrance choreography + spring hovers + fluid drill-in
     • KPI cards with count-up, momentum pill, baseline sparkline
     • gradient-tinted trend, donut w/ center total, polished grids
   ================================================================== */

const BRAND = "#0F61AB";       // rgb(15,97,171)
const BRAND_DARK = "#0B4E8A";  // rgb(11,78,138)

/* Cohesive accent palette (vivid, legible on white) */
const CLR = {
  blue: "#2563EB",
  green: "#16A34A",
  teal: "#0D9488",
  purple: "#7C3AED",
  orange: "#EA580C",
  red: "#DC2626",
};

/* ------------------------------------------------------------------ */
/* Motion primitives (no extra deps — @mui/system keyframes)           */
/* ------------------------------------------------------------------ */
const EASE = "cubic-bezier(.2,.8,.2,1)";
const riseIn = keyframes`
  from { opacity: 0; transform: translateY(14px); }
  to   { opacity: 1; transform: translateY(0); }
`;
const popIn = keyframes`
  0%   { opacity: 0; transform: scale(.97) translateY(6px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
`;
const floatA = keyframes`
  0%   { transform: translate3d(0,0,0) scale(1); }
  50%  { transform: translate3d(0,-12px,0) scale(1.04); }
  100% { transform: translate3d(0,0,0) scale(1); }
`;
const pulseDot = keyframes`
  0%   { transform: scale(1); opacity: .65; }
  100% { transform: scale(2.8); opacity: 0; }
`;

/* ------------------------------------------------------------------ */
/* Self-contained theme — scoped to this dashboard subtree             */
/* ------------------------------------------------------------------ */
const buildTheme = () =>
  createTheme({
    palette: {
      mode: "light",
      primary: { main: BRAND, dark: BRAND_DARK },
      background: { default: "#EEF3FA", paper: "#FFFFFF" },
      text: { primary: "#16202E", secondary: "#5A6573", disabled: "#9AA4B0" },
      divider: "rgba(16,32,48,0.08)",
    },
    shape: { borderRadius: 16 },
    typography: {
      fontFamily:
        `"Inter","Segoe UI",Roboto,system-ui,-apple-system,BlinkMacSystemFont,sans-serif`,
      h4: { fontWeight: 800, letterSpacing: "-0.02em" },
      h5: { fontWeight: 800, letterSpacing: "-0.02em" },
      h6: { fontWeight: 700, letterSpacing: "-0.01em" },
      subtitle1: { fontWeight: 700 },
      subtitle2: { fontWeight: 700 },
    },
    components: {
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 18,
            border: "1px solid rgba(16,32,48,0.06)",
            boxShadow:
              "0 1px 2px rgba(16,32,48,0.05), 0 10px 28px -18px rgba(16,32,48,0.30)",
            backgroundImage: "none",
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: { borderRadius: 12, textTransform: "none", fontWeight: 700 },
          containedPrimary: {
            boxShadow: "0 6px 16px -8px rgba(15,97,171,0.7)",
            "&:hover": { boxShadow: "0 8px 20px -8px rgba(15,97,171,0.8)" },
          },
        },
      },
      MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
      MuiTooltip: {
        styleOverrides: {
          tooltip: {
            backgroundColor: "rgba(22,32,46,0.94)",
            fontSize: 12,
            borderRadius: 8,
            padding: "6px 10px",
          },
          arrow: { color: "rgba(22,32,46,0.94)" },
        },
      },
    },
  });

/* Shared DataGrid styling — calm header, soft hover, no focus ring */
const GRID_SX = {
  border: "none",
  "& .MuiDataGrid-columnHeaders": { bgcolor: "#F5F8FC" },
  "& .MuiDataGrid-columnHeaderTitle": { fontWeight: 700, color: "#3A4757" },
  "& .MuiDataGrid-columnSeparator": { display: "none" },
  "& .MuiDataGrid-cell": { borderColor: "rgba(16,32,48,0.05)" },
  "& .MuiDataGrid-cell:focus, & .MuiDataGrid-cell:focus-within": { outline: "none" },
  "& .MuiDataGrid-columnHeader:focus, & .MuiDataGrid-columnHeader:focus-within": {
    outline: "none",
  },
  "& .MuiDataGrid-row:hover": { bgcolor: "rgba(15,97,171,0.045)" },
  "& .MuiDataGrid-footerContainer": { borderTop: "1px solid rgba(16,32,48,0.06)" },
};

/* ------------------------------------------------------------------ */
/* Date helpers — yyyy-MM-dd from LOCAL parts (no UTC shift)           */
/* ------------------------------------------------------------------ */
const pad = (n) => String(n).padStart(2, "0");
const fmtDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayStr = () => fmtDate(new Date());
const firstOfMonth = () => {
  const d = new Date();
  return fmtDate(new Date(d.getFullYear(), d.getMonth(), 1));
};
const rangeToday = () => ({ startDate: todayStr(), endDate: todayStr() });
const rangeThisMonth = () => ({ startDate: firstOfMonth(), endDate: todayStr() });
const rangeLast30 = () => {
  const d = new Date();
  d.setDate(d.getDate() - 29);
  return { startDate: fmtDate(d), endDate: todayStr() };
};
const rangeThisYear = () => {
  const d = new Date();
  return { startDate: fmtDate(new Date(d.getFullYear(), 0, 1)), endDate: todayStr() };
};
const prettyToday = () =>
  new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
const shortDay = (s) => {
  const d = new Date(s);
  return isNaN(d) ? s : d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

/* ------------------------------------------------------------------ */
/* Eased count-up for headline numbers                                 */
/* ------------------------------------------------------------------ */
function useCountUp(target, decimals = 0, ms = 700) {
  const [val, setVal] = useState(Number(target) || 0);
  const fromRef = useRef(Number(target) || 0);
  useEffect(() => {
    const from = fromRef.current;
    const to = Number(target) || 0;
    if (from === to) {
      setVal(to);
      return;
    }
    let raf;
    const t0 = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      setVal(from + (to - from) * e);
      if (k < 1) raf = requestAnimationFrame(tick);
      else fromRef.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  return decimals > 0 ? val : Math.round(val);
}

/* Intra-range momentum: recent half vs earlier half of the series */
function momentum(series) {
  if (!Array.isArray(series) || series.length < 4) return null;
  const mid = Math.floor(series.length / 2);
  const older = series.slice(0, mid).reduce((a, b) => a + b, 0);
  const recent = series.slice(mid).reduce((a, b) => a + b, 0);
  if (older === 0 && recent === 0) return null;
  if (older === 0) return { dir: "up", pct: 100 };
  const pct = Math.round(((recent - older) / older) * 100);
  if (pct === 0) return { dir: "flat", pct: 0 };
  return { dir: pct > 0 ? "up" : "down", pct: Math.abs(pct) };
}

function MomentumPill({ data }) {
  const m = momentum(data);
  if (!m || m.dir === "flat") return null;
  const up = m.dir === "up";
  const color = up ? CLR.green : CLR.red;
  const bg = up ? "rgba(22,163,74,0.12)" : "rgba(220,38,38,0.12)";
  return (
   <Tooltip title="Recent half vs earlier half of this range" arrow placement="top">
      <Stack
        direction="row"
        alignItems="center"
        spacing={0.25}
        sx={{ px: 0.75, py: 0.375, borderRadius: 999, bgcolor: bg, color, lineHeight: 1 }}
      >
        {up ? (
          <TrendingUpRoundedIcon sx={{ fontSize: 14, display: "block" }} />
        ) : (
          <TrendingDownRoundedIcon sx={{ fontSize: 14, display: "block" }} />
        )}
        <Typography component="span" variant="caption" sx={{ fontWeight: 800, lineHeight: 1, fontSize: 11.5 }}>
          {m.pct}%
        </Typography>
      </Stack>
    </Tooltip>
  );
}

/* ------------------------------------------------------------------ */
/* Cell renderers                                                     */
/* ------------------------------------------------------------------ */
const dash = <span style={{ color: "#9aa0a6" }}>—</span>;

const chipSx = (bg, fg) => ({ bgcolor: bg, color: fg, fontWeight: 700, borderRadius: 1.5 });

const distText = (v) => {
  if (v === null || v === undefined) return dash;
  const s = String(v).trim();
  if (s === "") return dash;
  const n = Number(s);
  if (!isFinite(n) || n === 0) return dash;
  return <span>{n.toLocaleString(undefined, { maximumFractionDigits: 1 })}</span>;
};

const modeChip = (v) => {
  const up = String(v || "").toUpperCase();
  if (up === "PUBLIC") return <Chip size="small" label="Public" sx={chipSx("#E7F6EC", "#15803D")} />;
  if (up === "PRIVATE") return <Chip size="small" label="Private" sx={chipSx("#E6EFFE", "#1D4ED8")} />;
  return v ? <Chip size="small" label={v} /> : dash;
};

const jmodeChip = (v) => {
  const up = String(v || "").toUpperCase();
  if (up === "UPDATED") return <Chip size="small" label="Updated" sx={chipSx("#F1E8FE", "#7C3AED")} />;
  if (up === "MANUAL" || up === "MANUAL_JOURNEY")
    return <Chip size="small" label="Manual" sx={chipSx("#DEF7F4", "#0D9488")} />;
  if (up === "NEW" || up === "NEW_JOURNEY")
    return <Chip size="small" label="New" sx={chipSx("#E6EFFE", "#2563EB")} />;
  return v ? <Chip size="small" label={v} /> : dash;
};

const endOrOngoing = (v) => {
  const ended = v && String(v).trim() !== "";
  return ended ? <span>{v}</span> : <Chip size="small" label="Ongoing" sx={chipSx("#FDECEC", "#DC2626")} />;
};

const ongoingChip = (row) => {
  const ended = row?.end_address && String(row.end_address).trim() !== "";
  return ended ? (
    <Chip size="small" label="Ended" sx={chipSx("#EEF1F4", "#5A6573")} />
  ) : (
    <Chip size="small" label="Ongoing" sx={chipSx("#FDECEC", "#DC2626")} />
  );
};

/* ------------------------------------------------------------------ */
/* Column presets (match SP output aliases — unchanged)                */
/* ------------------------------------------------------------------ */
const C_USER = { field: "user_name", headerName: "User", minWidth: 150, flex: 1 };
const C_NTID = { field: "employee_NTID", headerName: "NTID", minWidth: 120 };
const C_TRIP = { field: "JourneyID", headerName: "Trip Id", minWidth: 110 };
const C_MODE = { field: "mode_of_transport", headerName: "Mode", minWidth: 110, renderCell: (p) => modeChip(p.value) };
const C_JMODE = { field: "JourneyMode", headerName: "Type", minWidth: 110, renderCell: (p) => jmodeChip(p.value) };
const C_DIST = { field: "distance_travled", headerName: "Distance (km)", minWidth: 130, renderCell: (p) => distText(p.value) };
const C_START = { field: "start_journey_date", headerName: "Start", minWidth: 160 };
const C_END = { field: "end_journey_date", headerName: "End", minWidth: 160 };
const C_STATUS = { field: "ride_status", headerName: "Status", minWidth: 110 };
const C_STARTADDR = { field: "start_address", headerName: "Start location", minWidth: 200, flex: 1 };
const C_JTIME = { field: "journey_time", headerName: "Duration", minWidth: 110 };

const J_COLS_DEFAULT = [C_USER, C_NTID, C_TRIP, C_MODE, C_DIST, C_START, C_END, C_STATUS];
const J_COLS_DISTANCE = [C_USER, C_NTID, C_TRIP, C_DIST, C_MODE, C_START, C_END, C_STATUS];
const J_COLS_MODE = [C_USER, C_NTID, C_TRIP, C_MODE, C_JMODE, C_DIST, C_START, C_END];
const J_COLS_ACTIVE = [
  C_USER, C_NTID, C_TRIP, C_MODE, C_STARTADDR, C_START, C_JTIME,
  { field: "_ongoing", headerName: "State", minWidth: 110, sortable: false, renderCell: (p) => ongoingChip(p.row) },
];
const J_COLS_QUALITY = [C_USER, C_NTID, C_TRIP, C_MODE, C_DIST, C_JMODE, C_START, C_END];

const U_COLS_DEFAULT = [
  { field: "employeeNTID", headerName: "NTID", minWidth: 120 },
  { field: "employeeName", headerName: "Name", minWidth: 180, flex: 1 },
  { field: "email_id", headerName: "Email", minWidth: 220, flex: 1 },
  { field: "designation", headerName: "Designation", minWidth: 160 },
  { field: "employeeMobile", headerName: "Mobile", minWidth: 130 },
];

const DAILY_J_COLS = [
  { field: "day", headerName: "Date", minWidth: 130, flex: 1, valueFormatter: (v) => shortDay(v) },
  { field: "journeys", headerName: "Total", minWidth: 100, align: "left", headerAlign: "left" },
  { field: "public_journeys", headerName: "Public", minWidth: 100, align: "left", headerAlign: "left" },
  { field: "private_journeys", headerName: "Private", minWidth: 100, align: "left", headerAlign: "left" },
];

const RECENT_COLS = [
  C_USER,
  { field: "start_address", headerName: "Start location", minWidth: 190, flex: 1 },
  { field: "end_address", headerName: "End location", minWidth: 190, flex: 1, renderCell: (p) => endOrOngoing(p.value) },
  C_DIST,
  { field: "JourneyMode", headerName: "Type", minWidth: 110, renderCell: (p) => jmodeChip(p.value) },
  { field: "created_at", headerName: "Created", minWidth: 160 },
];

/* ------------------------------------------------------------------ */
/* KPI definitions — 8 cards + drill metadata (keys unchanged)         */
/* ------------------------------------------------------------------ */
const KPIS = [
  // Row 1 — Overview
  { key: "total_journeys", group: "Overview", label: "Total Journeys", hint: "All trips in range", color: CLR.blue, icon: <RouteOutlinedIcon />, spark: "journeys",
    desc: "All trips (latest record per trip) inside the selected range." },
  { key: "active_users", group: "Overview", label: "Active Users", hint: "Trip in range", color: CLR.green, icon: <HowToRegOutlinedIcon />, spark: "active_users",
    desc: "Distinct employees with at least one trip inside the selected date range." },
  { key: "total_distance", group: "Overview", label: "Total Distance", hint: "Private", color: CLR.teal, icon: <TimelineOutlinedIcon />, unit: "km", spark: null,
    desc: "Total distance summed across private trips (km)." },
  { key: "avg_distance", group: "Overview", label: "Avg Distance / Trip", hint: "Private", color: CLR.purple, icon: <SpeedOutlinedIcon />, unit: "km", spark: null,
    desc: "Average distance per private trip that recorded a distance (km)." },

  // Row 2 — Operations
  { key: "public", group: "Operations", label: "Public Journeys", hint: "Mode = Public", color: CLR.green, icon: <PublicOutlinedIcon />, spark: "public_journeys",
    desc: "Trips taken on public transport." },
  { key: "private", group: "Operations", label: "Private Journeys", hint: "Mode = Private", color: CLR.blue, icon: <DirectionsCarOutlinedIcon />, spark: "private_journeys",
    desc: "Trips taken on a private vehicle." },
  { key: "active_not_ended", group: "Operations", label: "Ongoing Journeys", hint: "Private, no end", color: CLR.red, icon: <PlayCircleOutlineOutlinedIcon />, spark: null,
    desc: "Private trips that have started but have no end location yet — i.e. still ongoing." },
  { key: "km_null", group: "Operations", label: "Distance Missing", hint: "Private · 0 / blank", color: CLR.orange, icon: <ReportProblemOutlinedIcon />, spark: null,
    desc: "Private trips where distance is missing (NULL, blank or 0)." },
];
const KPI_GROUPS = ["Overview", "Operations"];
const kpiIndex = (key) => KPIS.findIndex((k) => k.key === key);

/* ------------------------------------------------------------------ */
/* Reusable server-paginated grid (drill panels) — logic unchanged     */
/* ------------------------------------------------------------------ */
function ServerGrid({ endpoint, baseParams, columns, rowId }) {
  const [rows, setRows] = useState([]);
  const [rowCount, setRowCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pm, setPm] = useState({ page: 0, pageSize: 25 });
  const [sm, setSm] = useState([]);
  const key = JSON.stringify(baseParams);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPm((p) => (p.page === 0 ? p : { ...p, page: 0 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const p = new URLSearchParams(baseParams);
        p.set("pageNumber", pm.page + 1);
        p.set("pageSize", pm.pageSize);
        if (sm[0]) {
          p.set("sortColumn", sm[0].field);
          p.set("sortDir", sm[0].sort === "desc" ? "DESC" : "ASC");
        }
        const { data } = await axiosClient.get(`${endpoint}?${p.toString()}`);
        if (!active) return;
        setRows((data?.rows ?? []).map((r, i) => ({ ...r, _id: rowId(r) ?? `${pm.page}-${i}` })));
        setRowCount(data?.total ?? 0);
      } catch (e) {
        console.error("drill grid fetch failed", e);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint, key, pm, sm]);

  return (
    <Box sx={{ height: "60vh", width: "100%" }}>
      <DataGrid
        rows={rows}
        columns={columns}
        getRowId={(r) => r._id}
        loading={loading}
        density="compact"
        disableRowSelectionOnClick
        paginationMode="server"
        sortingMode="server"
        rowCount={rowCount}
        paginationModel={pm}
        onPaginationModelChange={setPm}
        sortModel={sm}
        onSortModelChange={setSm}
        pageSizeOptions={[25, 50, 100]}
        sx={GRID_SX}
      />
    </Box>
  );
}

function ServerDrill({ drill }) {
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 350);
    return () => clearTimeout(t);
  }, [text]);
  const params = useMemo(
    () => (q ? { ...drill.baseParams, search: q } : drill.baseParams),
    [drill.baseParams, q]
  );
  return (
    <>
      <TextField
        size="small"
        placeholder="Search name, NTID, email, trip id…"
        value={text}
        onChange={(e) => setText(e.target.value)}
        sx={{ mb: 1, width: { xs: "100%", sm: 380 } }}
        InputProps={{ startAdornment: <SearchIcon fontSize="small" sx={{ mr: 0.75, color: "#5f6368" }} /> }}
      />
      <ServerGrid endpoint={drill.endpoint} baseParams={params} columns={drill.columns} rowId={drill.rowId} />
    </>
  );
}

function DailyTable({ rows, columns }) {
  return (
    <Box sx={{ height: "60vh", width: "100%" }}>
      <DataGrid
        rows={rows}
        columns={columns}
        getRowId={(r) => r._id}
        density="compact"
        disableRowSelectionOnClick
        pageSizeOptions={[25, 50, 100]}
        initialState={{ pagination: { paginationModel: { pageSize: 31, page: 0 } } }}
        sx={GRID_SX}
      />
    </Box>
  );
}

/* Recent journeys — reuses existing get_journeys_paged (no new API) */
function RecentJourneys({ filters }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const p = new URLSearchParams();
        if (filters.startDate) p.set("startDate", filters.startDate);
        if (filters.endDate) p.set("endDate", filters.endDate);
        p.set("pageNumber", 1);
        p.set("pageSize", 10);
        p.set("sortColumn", "created_at");
        p.set("sortDir", "DESC");
        const { data } = await axiosClient.get(`Dashboard/get_journeys_paged?${p.toString()}`);
        if (!active) return;
        setRows((data?.rows ?? []).map((r, i) => ({ ...r, _id: r.Journey_master_id ?? r.JourneyID ?? i })));
      } catch (e) {
        console.error("recent journeys fetch failed", e);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [filters.startDate, filters.endDate]);

  return (
    <DataGrid
      autoHeight
      rows={rows}
      columns={RECENT_COLS}
      getRowId={(r) => r._id}
      loading={loading}
      density="compact"
      hideFooter
      disableRowSelectionOnClick
      sx={GRID_SX}
    />
  );
}

const SectionTitle = ({ children }) => (
  <Typography
    variant="subtitle2"
    color="text.secondary"
    sx={{ mb: 1.25, textTransform: "uppercase", letterSpacing: ".08em", fontSize: 12 }}
  >
    {children}
  </Typography>
);

const LegendDot = ({ color, label, value, pct }) => (
  <Stack direction="row" spacing={0.75} alignItems="center">
    <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: color }} />
    <Typography variant="body2" sx={{ fontWeight: 700 }}>
      {label}
    </Typography>
    <Typography variant="body2" color="text.secondary">
      {Number(value).toLocaleString()} · {pct}%
    </Typography>
  </Stack>
);

/* ------------------------------------------------------------------ */
/* KPI card — count-up, momentum pill, baseline sparkline              */
/* ------------------------------------------------------------------ */
function KpiCard({ m, value, sparkData, selected, loading, onOpen, index }) {
  const decimals = m.unit === "km" ? 1 : 0;
  const shown = useCountUp(loading ? 0 : Number(value) || 0, decimals);
  const display =
    m.unit === "km"
      ? `${Number(shown).toLocaleString(undefined, { maximumFractionDigits: 1 })} km`
      : Number(shown).toLocaleString();
  const hasSpark = Array.isArray(sparkData) && sparkData.length > 1;

  return (
    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
      <Tooltip title={m.desc} arrow placement="top">
        <Card
          sx={{
            position: "relative",
            overflow: "hidden",
            height: "100%",
            animation: `${riseIn} .5s ${EASE} both`,
            animationDelay: `${index * 55}ms`,
            outline: selected ? `2px solid ${BRAND}` : "2px solid transparent",
            bgcolor: selected ? "rgba(15,97,171,0.04)" : "background.paper",
            transition: `box-shadow .18s ${EASE}, transform .18s ${EASE}, outline-color .18s ${EASE}, background-color .18s ${EASE}`,
            "&::before": {
              content: '""',
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: 4,
              background: `linear-gradient(${m.color}, ${m.color}cc)`,
              transition: `width .18s ${EASE}`,
            },
            "&:hover": { transform: "translateY(-4px)", boxShadow: "0 16px 32px -16px rgba(16,32,48,.45)" },
            "&:hover::before": { width: 6 },
            "@media (prefers-reduced-motion: reduce)": { animation: "none", "&:hover": { transform: "none" } },
          }}
        >
          <CardActionArea onClick={onOpen} sx={{ height: "100%" }}>
            <CardContent sx={{ minHeight: 178, p: 2.25, pl: 2.75, display: "flex", flexDirection: "column" }}>
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Avatar
                  variant="rounded"
                  sx={{
                    width: 46,
                    height: 46,
                    borderRadius: 2.25,
                    background: `linear-gradient(135deg, ${m.color}, ${m.color}cc)`,
                    boxShadow: `0 6px 14px ${m.color}40`,
                  }}
                >
                  {m.icon}
                </Avatar>
                {hasSpark && !loading && <MomentumPill data={sparkData} />}
              </Stack>

              {loading ? (
                <Skeleton width={120} height={48} sx={{ mt: 1.5 }} />
              ) : (
                <Typography variant="h4" sx={{ fontWeight: 800, lineHeight: 1.05, mt: 1.5 }} noWrap>
                  {display}
                </Typography>
              )}
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25, fontWeight: 600 }} noWrap>
                {m.label}
              </Typography>
              <Typography variant="caption" color="text.disabled" noWrap sx={{ display: "block" }}>
                {m.hint}
              </Typography>

              <Box sx={{ flexGrow: 1 }} />
              {hasSpark && !loading && (
                <Box sx={{ mx: -0.5, mt: 1, height: 42 }}>
                  <SparkLineChart
                    data={sparkData}
                    height={42}
                    area
                    showHighlight
                    curve="natural"
                    colors={[m.color]}
                    sx={{ "& .MuiAreaElement-root": { fillOpacity: 0.16 } }}
                  />
                </Box>
              )}
            </CardContent>
          </CardActionArea>
        </Card>
      </Tooltip>
    </Grid>
  );
}

export default function Dashboard() {
  // eslint-disable-next-line react-hooks/use-memo
  const theme = useMemo(buildTheme, []);
  const [filters, setFilters] = useState(rangeLast30());
  const [activeRange, setActiveRange] = useState("30d");
  const [summary, setSummary] = useState({});
  const [daily, setDaily] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drill, setDrill] = useState(null);
  const [lastLoaded, setLastLoaded] = useState(null);
  const drillRef = useRef(null);

  const load = async (range) => {
    const f = range ?? filters;
    if (range) setFilters(range);
    setLoading(true);
    try {
      const q = `?startDate=${f.startDate}&endDate=${f.endDate}`;
      const { data } = await axiosClient.get(`Dashboard/summary${q}`);
      setSummary(data?.summary ?? {});
      setDaily(Array.isArray(data?.daily) ? data.daily : []);
      setLastLoaded(new Date());
    } catch (e) {
      console.error("Dashboard summary failed:", e);
    } finally {
      setLoading(false);
    }
  };

  const runRange = (key, rangeFn) => {
    setActiveRange(key);
    load(rangeFn());
  };
  const onRangeToggle = (_e, v) => {
    if (!v) return;
    const map = { today: rangeToday, month: rangeThisMonth, "30d": rangeLast30, year: rangeThisYear };
    runRange(v, map[v]);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dailyRows = useMemo(() => daily.map((x) => ({ ...x, _id: x.day })), [daily]);
  const sparkFor = (m) => (m.spark ? daily.map((x) => Number(x[m.spark]) || 0) : null);

  /* ---- drill config (unchanged) ---- */
  const drillConfig = (m) => {
    if (m.key === "total_journeys") {
      const base = {};
      if (filters.startDate) base.startDate = filters.startDate;
      if (filters.endDate) base.endDate = filters.endDate;
      return { kind: "server", endpoint: "Dashboard/get_journeys_paged", baseParams: base, columns: J_COLS_DEFAULT, rowId: (r) => r.Journey_master_id ?? r.JourneyID, desc: m.desc, accent: m.color };
    }
    if (m.group === "Operations" || m.key === "total_distance" || m.key === "avg_distance") {
      const base = {};
      if (filters.startDate) base.startDate = filters.startDate;
      if (filters.endDate) base.endDate = filters.endDate;
      // eslint-disable-next-line no-useless-assignment
      let columns = J_COLS_DEFAULT;
      switch (m.key) {
        case "public": base.transportType = "PUBLIC"; columns = J_COLS_MODE; break;
        case "private": base.transportType = "PRIVATE"; columns = J_COLS_MODE; break;
        case "total_distance": base.transportType = "PRIVATE"; columns = J_COLS_DISTANCE; break;
        case "avg_distance": base.transportType = "PRIVATE"; base.minDistance = 0; columns = J_COLS_DISTANCE; break;
        case "active_not_ended": base.transportType = "PRIVATE"; base.onlyNotEnded = true; columns = J_COLS_ACTIVE; break;
        case "km_null": base.transportType = "PRIVATE"; base.onlyKmNull = true; columns = J_COLS_QUALITY; break;
        default: columns = J_COLS_DEFAULT;
      }
      return { kind: "server", endpoint: "Dashboard/get_journeys_paged", baseParams: base, columns, rowId: (r) => r.Journey_master_id ?? r.JourneyID, desc: m.desc, accent: m.color };
    }
    // active_users
    const base = { activity: "active" };
    if (filters.startDate) base.rangeStart = filters.startDate;
    if (filters.endDate) base.rangeEnd = filters.endDate;
    return { kind: "server", endpoint: "Dashboard/users_paged", baseParams: base, columns: U_COLS_DEFAULT, rowId: (r) => r.user_id, desc: m.desc, accent: m.color };
  };

  const openDrill = (m) => {
    setDrill({ key: m.key, label: m.label, ...drillConfig(m) });
    setTimeout(() => drillRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };
  const openDailyDrill = () =>
    setDrill({ key: "trend", label: "Journeys per day", kind: "daily", columns: DAILY_J_COLS, rows: dailyRows, accent: BRAND, desc: "Daily totals across the selected range." });

  /* ---- chart + derived data ---- */
  const dailyX = useMemo(() => daily.map((x) => x.day), [daily]);
  const totalSeries = useMemo(() => daily.map((x) => Number(x.journeys) || 0), [daily]);
  const labelStep = Math.max(1, Math.ceil(dailyX.length / 8));

  const totalJ = summary.total_journeys ?? 0;
  const pub = summary.public ?? 0;
  const prv = summary.private ?? 0;
  const modeSeries = [
    { id: 0, value: pub, label: "Public", color: CLR.green },
    { id: 1, value: prv, label: "Private", color: CLR.blue },
  ];

  const distMissing = summary.km_null ?? 0;
  const distPresent = Math.max(0, prv - distMissing);
  const completeRate = prv ? Math.round((distPresent / prv) * 100) : 100;
  const missPct = prv ? Math.round((distMissing / prv) * 100) : 0;
  const recoveredPct = distMissing ? Math.round(((summary.km_null_updated ?? 0) / distMissing) * 100) : 0;

  const privatePct = totalJ ? Math.round((prv / totalJ) * 100) : 0;
  const publicPct = totalJ ? Math.round((pub / totalJ) * 100) : 0;

  const peak = useMemo(
    () => daily.reduce((a, b) => ((Number(b.journeys) || 0) > (Number(a?.journeys) || -1) ? b : a), null),
    [daily]
  );
  const peakDay = peak ? new Date(peak.day).toLocaleDateString(undefined, { weekday: "long" }) : null;

  // Insights — computed client-side from summary + daily (no backend)
  const insights = useMemo(() => {
    const out = [];
    if (totalJ) out.push(`${privatePct}% of journeys are private, ${publicPct}% public.`);
    if (summary.avg_distance != null)
      out.push(`Average private trip is ${Number(summary.avg_distance).toLocaleString(undefined, { maximumFractionDigits: 1 })} km.`);
    if (distMissing) out.push(`${distMissing.toLocaleString()} private journeys are missing distance (${missPct}%).`);
    if (peakDay && peak) out.push(`Peak usage on ${peakDay} (${(Number(peak.journeys) || 0).toLocaleString()} journeys).`);
    if (summary.active_not_ended) out.push(`${summary.active_not_ended.toLocaleString()} journeys are still ongoing.`);
    return out.slice(0, 5);
  }, [totalJ, privatePct, publicPct, summary.avg_distance, distMissing, missPct, peakDay, peak, summary.active_not_ended]);

  return (
    <ThemeProvider theme={theme}>
      <GlobalStyles
        styles={{
          "*::-webkit-scrollbar": { width: 10, height: 10 },
          "*::-webkit-scrollbar-thumb": {
            background: "rgba(16,32,48,0.18)",
            borderRadius: 8,
            border: "2px solid transparent",
            backgroundClip: "padding-box",
          },
          "*::-webkit-scrollbar-thumb:hover": { background: "rgba(16,32,48,0.32)" },
          "::selection": { background: "rgba(15,97,171,0.18)" },
        }}
      />
      <Box
        sx={{
          bgcolor: "background.default",
          backgroundImage:
            "radial-gradient(1200px 480px at 85% -10%, rgba(15,97,171,0.07), transparent 60%), radial-gradient(900px 420px at -5% 0%, rgba(13,148,136,0.06), transparent 55%)",
          minHeight: "100%",
          mx: -1,
          px: 1,
          color: "text.primary",
        }}
      >
        {/* sticky glass header with ambient aurora */}
        <Box
          sx={{
            position: "sticky",
            top: 0,
            zIndex: 10,
            overflow: "hidden",
            bgcolor: "rgba(238,243,250,0.82)",
            backdropFilter: "blur(12px)",
            borderBottom: "1px solid rgba(16,32,48,0.06)",
            mb: 2,
          }}
        >
          {/* aurora blobs */}
          <Box aria-hidden sx={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
            <Box
              sx={{
                position: "absolute", top: -120, right: -40, width: 320, height: 320, borderRadius: "50%",
                background: `radial-gradient(circle at 30% 30%, ${BRAND}, transparent 70%)`,
                filter: "blur(60px)", opacity: 0.22, animation: `${floatA} 9s ease-in-out infinite`,
              }}
            />
            <Box
              sx={{
                position: "absolute", top: -150, left: -60, width: 300, height: 300, borderRadius: "50%",
                background: `radial-gradient(circle at 40% 40%, ${CLR.teal}, transparent 70%)`,
                filter: "blur(64px)", opacity: 0.18, animation: `${floatA} 11s ease-in-out infinite`,
              }}
            />
          </Box>

          <Stack spacing={1.5} sx={{ position: "relative", zIndex: 1, px: 1, py: 2 }}>
            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={2}
              sx={{ justifyContent: "space-between", alignItems: { xs: "flex-start", md: "center" } }}
            >
              <Box>
                <Typography variant="h5">Welcome back, Admin</Typography>
                <Typography variant="body2" color="text.secondary">
                  {prettyToday()} · Journey Analytics
                </Typography>
                <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.75 }}>
                  <Box sx={{ position: "relative", width: 8, height: 8 }}>
                    <Box sx={{ position: "absolute", inset: 0, borderRadius: "50%", bgcolor: CLR.green }} />
                    <Box sx={{ position: "absolute", inset: 0, borderRadius: "50%", bgcolor: CLR.green, animation: `${pulseDot} 1.9s ease-out infinite` }} />
                  </Box>
                  <Typography variant="caption" color="text.secondary">
                    Live · Updated {lastLoaded ? lastLoaded.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}
                  </Typography>
                </Stack>
              </Box>

              <Stack direction="row" spacing={1} alignItems="center" sx={{ flexWrap: "wrap", gap: 1 }}>
                <TextField
                  label="From" type="date" size="small" value={filters.startDate}
                  onChange={(e) => { setFilters((f) => ({ ...f, startDate: e.target.value })); setActiveRange("custom"); }}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
                <TextField
                  label="To" type="date" size="small" value={filters.endDate}
                  onChange={(e) => { setFilters((f) => ({ ...f, endDate: e.target.value })); setActiveRange("custom"); }}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
                <Button variant="contained" onClick={() => load()} disabled={loading}>
                  Apply
                </Button>
                <Tooltip title="Refresh">
                  <span>
                    <IconButton onClick={() => load()} disabled={loading} sx={{ bgcolor: "rgba(15,97,171,0.06)", "&:hover": { bgcolor: "rgba(15,97,171,0.12)" } }}>
                      <RefreshRoundedIcon />
                    </IconButton>
                  </span>
                </Tooltip>
              </Stack>
            </Stack>

            <Box sx={{ overflowX: "auto", pb: 0.5 }}>
              <ToggleButtonGroup
                exclusive size="small" value={activeRange} onChange={onRangeToggle}
                sx={{
                  bgcolor: "rgba(15,97,171,0.06)", borderRadius: 999, p: 0.5, gap: 0.5,
                  "& .MuiToggleButton-root": { border: "none", borderRadius: "999px !important", px: 1.75, py: 0.5, color: "text.secondary", fontWeight: 700 },
                  "& .MuiToggleButton-root:hover": { bgcolor: "rgba(15,97,171,0.08)" },
                  "& .Mui-selected": { bgcolor: "#fff !important", color: `${BRAND} !important`, boxShadow: "0 1px 5px rgba(16,32,48,0.14)" },
                }}
              >
                <ToggleButton value="today">Today</ToggleButton>
                <ToggleButton value="month">This month</ToggleButton>
                <ToggleButton value="30d">Last 30 days</ToggleButton>
                <ToggleButton value="year">This year</ToggleButton>
              </ToggleButtonGroup>
            </Box>
          </Stack>
          {loading && <LinearProgress sx={{ height: 2 }} />}
        </Box>

        {/* KPI cards (8) */}
        {KPI_GROUPS.map((g) => {
          const cards = KPIS.filter((m) => m.group === g);
          return (
            <Box key={g} sx={{ mb: 3 }}>
              <SectionTitle>{g}</SectionTitle>
              <Grid container spacing={2}>
                {cards.map((m) => (
                  <KpiCard
                    key={m.key}
                    m={m}
                    index={kpiIndex(m.key)}
                    value={Number(summary[m.key] ?? 0)}
                    sparkData={sparkFor(m)}
                    selected={drill?.key === m.key}
                    loading={loading}
                    onOpen={() => openDrill(m)}
                  />
                ))}
              </Grid>
            </Box>
          );
        })}

        {/* HERO: where trips start — India map */}
        <Box sx={{ mb: 3, animation: `${riseIn} .5s ${EASE} both`, animationDelay: "120ms" }}>
          <SectionTitle>Where trips start</SectionTitle>
          <TripOrigins filters={filters} />
        </Box>

        {/* trend (area) + insights */}
        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid size={{ xs: 12, md: 8 }}>
            <Card sx={{ p: 2 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="subtitle1">Journey Trend</Typography>
                <Button size="small" onClick={openDailyDrill} sx={{ color: BRAND }}>
                  View daily
                </Button>
              </Stack>
              {loading ? (
                <Skeleton variant="rectangular" height={300} sx={{ borderRadius: 2 }} />
              ) : dailyX.length ? (
                <LineChart
                  height={300}
                  margin={{ left: 48, right: 16, top: 16, bottom: 28 }}
                  grid={{ horizontal: true }}
                  xAxis={[{
                    scaleType: "point",
                    data: dailyX,
                    valueFormatter: (d) => shortDay(d),
                    tickLabelInterval: (_v, i) => i % labelStep === 0,
                    tickLabelStyle: { fontSize: 11, fill: "#7A8696" },
                  }]}
                  yAxis={[{ tickLabelStyle: { fontSize: 11, fill: "#7A8696" } }]}
                  series={[{ data: totalSeries, label: "Journeys", area: true, color: BRAND, showMark: false, curve: "natural" }]}
                  sx={{
                    "& .MuiAreaElement-root": { fillOpacity: 0.16 },
                    "& .MuiLineElement-root": { strokeWidth: 2.5 },
                    "& .MuiChartsAxis-line": { stroke: "rgba(16,32,48,0.12)" },
                    "& .MuiChartsAxis-tick": { stroke: "rgba(16,32,48,0.12)" },
                    "& .MuiChartsGrid-line": { stroke: "rgba(16,32,48,0.06)" },
                  }}
                />
              ) : (
                <Box sx={{ py: 6, textAlign: "center", color: "text.secondary" }}>
                  No journeys recorded in this range. Try widening the dates above.
                </Box>
              )}
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <Card sx={{ p: 2, height: "100%" }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                <InsightsOutlinedIcon sx={{ color: CLR.purple }} />
                <Typography variant="subtitle1">Journey Insights</Typography>
              </Stack>
              {loading ? (
                <Stack spacing={1.5} sx={{ mt: 1 }}>
                  {[0, 1, 2, 3].map((i) => (
                    <Skeleton key={i} height={22} />
                  ))}
                </Stack>
              ) : insights.length ? (
                <Stack spacing={1.25} sx={{ mt: 1 }}>
                  {insights.map((t, i) => (
                    <Stack
                      key={i}
                      direction="row"
                      spacing={1}
                      alignItems="flex-start"
                      sx={{ animation: `${riseIn} .45s ${EASE} both`, animationDelay: `${i * 70}ms` }}
                    >
                      <Box sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: CLR.purple, mt: 0.9, flexShrink: 0 }} />
                      <Typography variant="body2" color="text.secondary">
                        {t}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              ) : (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  No insights for this range yet.
                </Typography>
              )}
            </Card>
          </Grid>
        </Grid>

        {/* donut + system health + data quality */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Card sx={{ p: 2, height: "100%" }}>
              <Typography variant="subtitle1" sx={{ mb: 1 }}>
                Public vs Private
              </Typography>
              {loading ? (
                <Skeleton variant="circular" width={220} height={220} sx={{ mx: "auto", my: 2 }} />
              ) : (
                <>
                  <Box sx={{ position: "relative" }}>
                  <PieChart height={280} series={[{ data: modeSeries, innerRadius: 60, paddingAngle: 2, cornerRadius: 4 }]} />
                    <Box sx={{marginRight: 10, position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                      <Typography variant="h4" sx={{ lineHeight: 1 }} sx= {{}}>
                        {totalJ.toLocaleString()}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        journeys
                      </Typography>
                    </Box>
                  </Box>
                  <Stack direction="row" spacing={3} justifyContent="center" sx={{ mt: 1 }}>
                    <LegendDot color={CLR.green} label="Public" value={pub} pct={publicPct} />
                    <LegendDot color={CLR.blue} label="Private" value={prv} pct={privatePct} />
                  </Stack>
                </>
              )}
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 4 }}>
            <Card sx={{ p: 2, height: "100%" }}>
              <Typography variant="subtitle1" sx={{ mb: 1 }}>
                System Health
              </Typography>
              {loading ? (
                <Skeleton variant="circular" width={200} height={200} sx={{ mx: "auto", my: 2 }} />
              ) : (
                <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <Gauge
                    width={200}
                    height={200}
                    value={completeRate}
                    startAngle={-110}
                    endAngle={110}
                    innerRadius="70%"
                    outerRadius="100%"
                    text={({ value }) => `${value}%`}
                    sx={{
                      [`& .${gaugeClasses.valueText}`]: { fontSize: 30, fontWeight: 800 },
                      [`& .${gaugeClasses.valueArc}`]: {
                        fill: completeRate >= 90 ? CLR.green : completeRate >= 70 ? CLR.orange : CLR.red,
                      },
                      [`& .${gaugeClasses.referenceArc}`]: { fill: "#ECEFF1" },
                    }}
                  />
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1, textAlign: "center" }}>
                    {distPresent.toLocaleString()} of {prv.toLocaleString()} private trips have distance
                  </Typography>
                </Box>
              )}
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 4 }}>
            <Card sx={{ p: 2, height: "100%" }}>
              <Typography variant="subtitle1" sx={{ mb: 2 }}>
                Data Quality
              </Typography>

              <Stack direction="row" sx={{ justifyContent: "space-between", mb: 0.5 }}>
                <Typography variant="body2" color="text.secondary">
                  Missing distance
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {distMissing.toLocaleString()} / {prv.toLocaleString()} ({missPct}%)
                  
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={loading ? 0 : missPct}
                sx={{ height: 8, borderRadius: 4, mb: 2, bgcolor: "rgba(16,32,48,0.06)", "& .MuiLinearProgress-bar": { backgroundColor: CLR.orange, transition: `transform 1s ${EASE}` } }}
              />

              <Stack direction="row" sx={{ justifyContent: "space-between", mb: 0.5 }}>
                <Typography variant="body2" color="text.secondary">
                  `Of those, later updated`
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {(summary.km_null_updated ?? 0).toLocaleString()} / {distMissing.toLocaleString()} ({recoveredPct}%)
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={loading ? 0 : recoveredPct}
                sx={{ height: 8, borderRadius: 4, mb: 2, bgcolor: "rgba(16,32,48,0.06)", "& .MuiLinearProgress-bar": { backgroundColor: CLR.teal, transition: `transform 1s ${EASE}` } }}
              />

              <Divider sx={{ my: 1 }} />
              <Typography variant="caption" color="text.secondary">
                Open “Distance Missing” above to see the exact records.
              </Typography>
            </Card>
          </Grid>
        </Grid>

        {/* recent journeys */}
        <Card sx={{ p: 2, mb: 3 }}>
          <Typography variant="subtitle1" sx={{ mb: 1 }}>
            Recent Journeys
          </Typography>
          <RecentJourneys filters={filters} />
        </Card>

        {/* drill panel */}
        {drill && (
          <Card
            ref={drillRef}
            sx={{
              p: 2,
              mb: 3,
              position: "relative",
              overflow: "hidden",
              animation: `${popIn} .28s ${EASE} both`,
              "&::before": { content: '""', position: "absolute", left: 0, top: 0, right: 0, height: 3, background: drill.accent || BRAND },
            }}
          >
            <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 0.5 }}>
              <Typography variant="h6">{drill.label}</Typography>
              <IconButton onClick={() => setDrill(null)} size="small">
                <CloseIcon />
              </IconButton>
            </Stack>
            {drill.desc && (
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                {drill.desc}
              </Typography>
            )}
            <Divider sx={{ mb: 1 }} />
            {drill.kind === "daily" ? (
              <DailyTable rows={drill.rows} columns={drill.columns} />
            ) : (
              <ServerDrill drill={drill} />
            )}
          </Card>
        )}
      </Box>
    </ThemeProvider>
  );
}