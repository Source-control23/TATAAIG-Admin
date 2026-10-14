import { useCallback, useEffect, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Menu from "@mui/material/Menu";
import Stack from "@mui/material/Stack";
import Button from "@mui/material/Button";
import Tooltip from "@mui/material/Tooltip";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import InputAdornment from "@mui/material/InputAdornment";
import CircularProgress from "@mui/material/CircularProgress";
import SearchIcon from "@mui/icons-material/Search";
import MapIcon from "@mui/icons-material/Map";
import VisibilityIcon from "@mui/icons-material/Visibility";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import InboxIcon from "@mui/icons-material/Inbox";
import { DataGrid, GridOverlay } from "@mui/x-data-grid";

import { useToast } from "../SharedResources/ToastProvider";
import axiosClient from "../Axios/axiosClient";
import JourneyRouteDialog, { canViewRoute } from "./JourneyRouteDialog";

const PRIMARY = "rgb(15, 97, 171)";
const blueBtn = { backgroundColor: PRIMARY, "&:hover": { backgroundColor: "rgb(11,78,138)" } };
const yesNo = (v) => (v === true ? "Yes" : v === false ? "No" : "");
const today = () => new Date().toISOString().slice(0, 10);

const TODAY = today();
const DEFAULT_FILTERS = { startDate: TODAY, endDate: TODAY, transportType: "", userId: "" };
// Paged endpoint uses original_distance (before) + distance_travled (after) + is_updated flag.
const isUpdated = (r) => Number(r?.is_updated) === 1;
// Pull the updated-distance value regardless of how the paged API casts the key.
// const updatedKm = (r) =>
//   r?.UpdatedDistanceTravelled ??
//   r?.updatedDistanceTravelled ??
//   r?.updated_distance_travelled ??
//   r?.UpdatedDistanceTravelledKm ??
//   null;

// // A trip is considered "updated" when the app captured a revised distance.
// // Paged endpoint uses original_distance (before) + distance_travled (after) + is_updated flag.


// const isUpdatedVal = (v) => {
//   if (v === null || v === undefined) return false;
//   const s = String(v).trim();
//   return s !== "" && s !== "0" && s !== "0.0" && s !== "0.00";
// };

const mapsUrl = (r) =>
  `https://www.google.com/maps/dir/?api=1&origin=${r.start_lat},${r.start_lng}` +
  `&destination=${r.end_lat},${r.end_lng}&travelmode=driving`;

const extractList = (data) => {
  let d = data;
  if (typeof d === "string") { try { d = JSON.parse(d); } catch { return []; } }
  if (Array.isArray(d)) return d;
  if (d && typeof d === "object") return d.rows ?? d.journeys ?? d.data ?? [];
  return [];
};

const COLUMNS = [
  { field: "user_name", headerName: "User Name", minWidth: 150, flex: 1 },
  { field: "JourneyID", headerName: "Trip Id", minWidth: 110 },
  { field: "Journey_master_id", headerName: "Journey Master Id", minWidth: 280, sortable: false },
  { field: "vehicle_type", headerName: "Vehicle Type", minWidth: 120 },

  // Previous KM = originally generated distance
//   { field: "distance_travled", headerName: "Previous KM", minWidth: 110 },

 // Previous KM = originally generated distance (before any edit)
  { field: "original_distance", headerName: "Previous KM", minWidth: 110 },

  // Updated KM = current distance; only meaningful when the trip was updated
  {
    field: "distance_travled", headerName: "Updated KM", minWidth: 120, sortable: true,
    renderCell: (p) => (isUpdated(p.row) ? p.row.distance_travled : "—"),
  },

  // Flag indicating the (private) trip was updated
  {
    field: "__tripUpdated", headerName: "Trip Updated", minWidth: 120, sortable: false,
    filterable: false, align: "center", headerAlign: "center",
    renderCell: (p) => (isUpdated(p.row)
      ? <Chip size="small" color="warning" label="Updated" />
      : "—"),
  },

  { field: "Ride_type", headerName: "Ride Type", minWidth: 110, sortable: false },
  {
    field: "__location", headerName: "Location", width: 100, sortable: false, filterable: false,
    align: "center", headerAlign: "center",
    renderCell: (p) => (!p.row.start_lat || !p.row.end_lat) ? "—" : (
      <IconButton size="small" color="primary" component="a" href={mapsUrl(p.row)} target="_blank" rel="noopener noreferrer">
        <MapIcon />
      </IconButton>
    ),
  },
  // { field: "conveyance_limit", headerName: "Conveyance Limit", minWidth: 130, sortable: false },
  { field: "start_acknowledgment", headerName: "Start Ack", minWidth: 110, sortable: false, valueGetter: yesNo },
  { field: "today_conveyance", headerName: "Todays Conveyance", minWidth: 150, sortable: false },
  { field: "end_acknowledgment", headerName: "End Ack", minWidth: 110, sortable: false, valueGetter: yesNo },
  { field: "ride_status", headerName: "Ride Status", minWidth: 110 },
  { field: "public_transport_type", headerName: "Public Transport Type", minWidth: 170, sortable: false },
  { field: "public_transport_amount", headerName: "PT Amount", minWidth: 130, sortable: false },
  { field: "journey_time", headerName: "Journey Time", minWidth: 120, sortable: false },
  { field: "mode_of_transport", headerName: "Mode", minWidth: 120 },
  { field: "start_journey_date", headerName: "Start Date", minWidth: 150 },
  { field: "end_journey_date", headerName: "End Date", minWidth: 150 },
  { field: "start_address", headerName: "Start Address", minWidth: 220, sortable: false },
  { field: "end_address", headerName: "End Address", minWidth: 220, sortable: false },
  // "View Route" column is injected right here (after End Address) inside the component
  { field: "employee_NTID", headerName: "Employee NTID", minWidth: 130 },
  { field: "manager_email", headerName: "Manager Email", minWidth: 200, sortable: false },
  { field: "employee_gender", headerName: "Gender", minWidth: 100, sortable: false },
  { field: "manager_designation", headerName: "Manager Designation", minWidth: 170, sortable: false },
  { field: "employee_code", headerName: "Employee Code", minWidth: 120, sortable: false },
  { field: "employee_designation", headerName: "Designation", minWidth: 170, sortable: false },
  { field: "employee_email", headerName: "Employee Email", minWidth: 200, sortable: false },
  { field: "employee_mobile", headerName: "Mobile", minWidth: 130, sortable: false },
];

function NoRowsOverlay() {
  return (
    <GridOverlay>
      <Stack alignItems="center" spacing={1} sx={{ color: "text.secondary" }}>
        <InboxIcon sx={{ fontSize: 40, opacity: 0.5 }} />
        <Typography variant="body2">No journeys match these filters.</Typography>
        <Typography variant="caption">Try a wider date range or clear the filters.</Typography>
      </Stack>
    </GridOverlay>
  );
}

export default function Journeys() {
  const showToast = useToast();
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [applied, setApplied] = useState(DEFAULT_FILTERS);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [rows, setRows] = useState([]);
  const [rowCount, setRowCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 100 });
  const [sortModel, setSortModel] = useState([{ field: "created_at", sort: "desc" }]);
  const [monthMenuAnchor, setMonthMenuAnchor] = useState(null);

  // route viewer dialog
  const [routeRow, setRouteRow] = useState(null);
  const [routeOpen, setRouteOpen] = useState(false);
  const openRoute = useCallback((row) => { setRouteRow(row); setRouteOpen(true); }, []);
  const closeRoute = useCallback(() => setRouteOpen(false), []);

  // user dropdown (once)
  useEffect(() => {
    axiosClient.get("registration/users_details")
      .then(({ data }) => setUsers(extractList(data)))
      .catch(() => {});
  }, []);

  // debounce quick-search → reset to first page
  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search.trim());
      setPaginationModel((p) => ({ ...p, page: 0 }));
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const queryString = useCallback(() => {
    const p = new URLSearchParams();
    if (applied.startDate) p.set("startDate", applied.startDate);
    if (applied.endDate) p.set("endDate", applied.endDate);
    if (applied.transportType) p.set("transportType", applied.transportType);
    if (applied.userId) p.set("userId", applied.userId);
    if (debounced) p.set("search", debounced);
    return p;
  }, [applied, debounced]);

  const fetchPage = useCallback(async () => {
    setLoading(true);
    try {
      const sort = sortModel[0] || { field: "created_at", sort: "desc" };
      const p = queryString();
      p.set("pageNumber", paginationModel.page + 1);
      p.set("pageSize", paginationModel.pageSize);
      p.set("sortColumn", sort.field);
      p.set("sortDir", sort.sort === "asc" ? "ASC" : "DESC");
      const { data } = await axiosClient.get(`/Dashboard/get_journeys_paged?${p.toString()}`);
      console.log("paged fetch", data, p.toString(), paginationModel, sortModel);
      const list = extractList(data).map((r, i) => ({
        ...r,
        _id: r.journey_master_id ?? r.journeyID ?? `${paginationModel.page}-${i}`,
      }));
      if (list[0]) console.log("row keys", Object.keys(list[0]));

      setRows(list);
      setRowCount(data?.total ?? 0);
    } catch (e) {
      console.error("paged fetch failed", e);
      showToast?.("Failed to load journeys", "error");
    } finally {
      setLoading(false);
      setHasLoaded(true);
    }
  }, [queryString, paginationModel, sortModel, showToast]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchPage(); }, [fetchPage]);

  const onSearch = () => {
    setApplied(filters);
    setPaginationModel((p) => ({ ...p, page: 0 }));
  };
  const onFilter = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));

  const resetToToday = () => {
    setFilters(DEFAULT_FILTERS);
    setApplied(DEFAULT_FILTERS);
    setSearch("");
    setDebounced("");
    setPaginationModel((p) => ({ ...p, page: 0 }));
  };

  const clearOne = (key) => {
    setFilters((f) => ({ ...f, [key]: "" }));
    setApplied((a) => ({ ...a, [key]: "" }));
    setPaginationModel((p) => ({ ...p, page: 0 }));
  };
  const clearSearch = () => { setSearch(""); setDebounced(""); };

  const userName = useMemo(
    () => users.find((u) => u.user_id === applied.userId)?.employeeName,
    [users, applied.userId]
  );

  const chips = useMemo(() => {
    const c = [];
    if (applied.startDate) c.push({ key: "startDate", label: `From: ${applied.startDate}` });
    if (applied.endDate) c.push({ key: "endDate", label: `To: ${applied.endDate}` });
    if (applied.transportType) c.push({ key: "transportType", label: `Transport: ${applied.transportType}` });
    if (applied.userId) c.push({ key: "userId", label: `User: ${userName ?? applied.userId}` });
    return c;
  }, [applied, userName]);

  // Same columns + "View Route" eye button inserted after End Address
  const columns = useMemo(() => {
    const routeCol = {
      field: "__route", headerName: "View Route", width: 110, sortable: false, filterable: false,
      disableColumnMenu: true, align: "center", headerAlign: "center",
      renderCell: (p) => (canViewRoute(p.row) ? (
        <Tooltip title="View journey route">
          <IconButton size="small" color="primary"
            onClick={(e) => { e.stopPropagation(); openRoute(p.row); }}>
            <VisibilityIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      ) : "—"),
    };
    const idx = COLUMNS.findIndex((c) => c.field === "end_address");
    return idx === -1
      ? [...COLUMNS, routeCol]
      : [...COLUMNS.slice(0, idx + 1), routeCol, ...COLUMNS.slice(idx + 1)];
  }, [openRoute]);

  // past 6 complete months (1st → last day)
  const past6Months = useMemo(() => {
    const months = [];
    for (let i = 1; i <= 6; i++) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const label = d.toLocaleString("default", { month: "long", year: "numeric" });
      const lastDay = new Date(year, d.getMonth() + 1, 0).getDate();
      months.push({
        label,
        startDate: `${year}-${month}-01`,
        endDate: `${year}-${month}-${lastDay}`,
      });
    }
    return months;
  }, []);

  // const handleExportExcel = useCallback(() => {
  //   const base = (axiosClient.defaults.baseURL || "").replace(/\/+$/, "");
  //   const p = queryString();
  //   const url = `${base}/Journey/download_filtered_journeys?${p.toString()}`;
  //   const a = document.createElement("a");
  //   a.href = url;
  //   a.download = "";
  //   a.style.display = "none";
  //   document.body.appendChild(a);
  //   a.click();
  //   a.remove();
  //   showToast?.("Download started — check your browser's downloads", "info");
  // }, [queryString, showToast]);

const handleExportExcel = useCallback(async () => {
  try {
    const p = queryString();

    const response = await axiosClient.get(
      `/Journey/download_filtered_journeys?${p.toString()}`,
      { responseType: "blob" }
    );

    const contentType = response.headers["content-type"] || "";
    if (
      !contentType.includes("spreadsheet") &&
      !contentType.includes("octet-stream") &&
      !contentType.includes("excel") &&
      !contentType.includes("csv")
    ) {
      const text = await response.data.text();
      console.error("Server returned non-file response:", text);
      showToast?.("No data found for selected filters", "warning");
      return;
    }

    // FIX: Use real filename + extension from server (may be .csv or .xlsx)
    let fileName = `journey_report_${applied.startDate}_to_${applied.endDate}`;
    const disposition = response.headers["content-disposition"];
    if (disposition) {
      const match = disposition.match(
        /filename\*?=(?:UTF-8'')?["']?([^"';\n]+)["']?/i
      );
      if (match && match[1]) {
        fileName = decodeURIComponent(match[1]);
      }
    } else {
      const ext = contentType.includes("csv") ? "csv" : "xlsx";
      fileName = `${fileName}.${ext}`;
    }

    const blob = new Blob([response.data], { type: contentType });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);

    showToast?.("Report downloaded successfully", "success");
  } catch (error) {
    console.error("Excel download failed:", error);

    if (error.response?.data instanceof Blob) {
      try {
        const text = await error.response.data.text();
        const parsed = JSON.parse(text);
        const msg = parsed?.message || text;
        console.error("Server error detail:", msg);
        if (error.response.status === 404) {
          showToast?.("No data found for selected date range", "warning");
          return;
        }
      } catch (e) {
        console.error("Failed to parse error response:", e.toString());
        showToast?.(e.toString(), "error");
      }
    }

    if (error.response?.status === 401) {
      showToast?.("Session expired. Please log in again.", "error");
    } else if (error.response?.status === 404) {
      showToast?.("No data found for selected date range", "warning");
    } else {
      showToast?.("Failed to download report", "error");
    }
  }
}, [queryString, applied, showToast]);
  // const handleQuickMonthDownload = useCallback((startDate, endDate, label) => {
  //   setMonthMenuAnchor(null);
  //   const base = (axiosClient.defaults.baseURL || "").replace(/\/+$/, "");
  //   const p = new URLSearchParams();
  //   p.set("startDate", startDate);
  //   p.set("endDate", endDate);
  //   // preserve any active transport / user filters
  //   if (applied.transportType) p.set("transportType", applied.transportType);
  //   if (applied.userId) p.set("userId", applied.userId);
  //   const url = `${base}/Journey/download_filtered_journeys?${p.toString()}`;
  //   const a = document.createElement("a");
  //   a.href = url;
  //   a.download = "";
  //   a.style.display = "none";
  //   document.body.appendChild(a);
  //   a.click();
  //   a.remove();
  //   showToast?.(`Downloading ${label} data…`, "info");
  // }, [applied.transportType, applied.userId, showToast]);

const handleQuickMonthDownload = useCallback(
  async (startDate, endDate, label) => {
    setMonthMenuAnchor(null);
    try {
      const p = new URLSearchParams();
      p.set("startDate", startDate);
      p.set("endDate", endDate);
      if (applied.transportType) p.set("transportType", applied.transportType);
      if (applied.userId) p.set("userId", applied.userId);

      const response = await axiosClient.get(
        `/Journey/download_filtered_journeys?${p.toString()}`,
        { responseType: "blob" }
      );

      const contentType = response.headers["content-type"] || "";
      if (
        !contentType.includes("spreadsheet") &&
        !contentType.includes("octet-stream") &&
        !contentType.includes("excel") &&
        !contentType.includes("csv")
      ) {
        const text = await response.data.text();
        console.error("Server returned non-file response:", text);
        showToast?.(`No data found for ${label}`, "warning");
        return;
      }

      // FIX: Use real filename + extension from server (may be .csv or .xlsx)
      let fileName = `journey_${label.replace(/\s+/g, "_")}`;
      const disposition = response.headers["content-disposition"];
      if (disposition) {
        const match = disposition.match(
          /filename\*?=(?:UTF-8'')?["']?([^"';\n]+)["']?/i
        );
        if (match && match[1]) {
          fileName = decodeURIComponent(match[1]);
        }
      } else {
        const ext = contentType.includes("csv") ? "csv" : "xlsx";
        fileName = `${fileName}.${ext}`;
      }

      const blob = new Blob([response.data], { type: contentType });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      showToast?.(`Downloaded ${label} data successfully`, "success");
    } catch (error) {
      console.error("Monthly download failed:", error);

      if (error.response?.data instanceof Blob) {
        try {
          const text = await error.response.data.text();
          const parsed = JSON.parse(text);
          console.error("Server error detail:", parsed?.message || text);
          if (error.response.status === 404) {
            showToast?.(`No data found for ${label}`, "warning");
            return;
          }
        } catch (e) {
          console.error("Failed to parse error response:", e.toString());
          showToast?.(e.toString(), "error");
        }
      }

      if (error.response?.status === 401) {
        showToast?.("Session expired. Please log in again.", "error");
      } else if (error.response?.status === 404) {
        showToast?.(`No data found for ${label}`, "warning");
      } else {
        showToast?.(`Failed to download ${label} report`, "error");
      }
    }
  },
  [applied.transportType, applied.userId, showToast]
);

  return (
    <Box>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}
        sx={{ justifyContent: "space-between", alignItems: { xs: "stretch", sm: "center" }, mb: 2 }}>
        <Typography variant="h5">Journey Details</Typography>
        <Stack direction="row" spacing={1} alignItems="center">

          {/* Quick monthly download */}
          <Button
            variant="outlined"
            startIcon={<FileDownloadIcon />}
            endIcon={<span style={{ fontSize: 10, marginLeft: -4 }}>▾</span>}
            onClick={(e) => setMonthMenuAnchor(e.currentTarget)}
            disabled={loading}
          >
            Monthly
          </Button>
          <Menu
            anchorEl={monthMenuAnchor}
            open={Boolean(monthMenuAnchor)}
            onClose={() => setMonthMenuAnchor(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
          >
            {past6Months.map((m) => (
              <MenuItem key={m.startDate} onClick={() => handleQuickMonthDownload(m.startDate, m.endDate, m.label)}>
                {m.label}
              </MenuItem>
            ))}
          </Menu>

          {/* Full filtered download */}
          <Button variant="contained" startIcon={<FileDownloadIcon />} onClick={handleExportExcel}
            disabled={loading} sx={blueBtn}>
            Download Excel
          </Button>

        </Stack>
      </Stack>

      <Card sx={{ p: 3, mb: 2 }}>
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "repeat(4, 1fr)" } }}>
          <TextField label="From Date" type="date" size="small" value={filters.startDate} onChange={onFilter("startDate")} slotProps={{ inputLabel: { shrink: true } }} />
          <TextField label="To Date" type="date" size="small" value={filters.endDate} onChange={onFilter("endDate")} slotProps={{ inputLabel: { shrink: true } }} />
          <TextField label="Transport Type" select size="small" value={filters.transportType} onChange={onFilter("transportType")}>
            <MenuItem value="">-- Select (All) --</MenuItem>
            <MenuItem value="All">All</MenuItem>
            <MenuItem value="PUBLIC">PUBLIC</MenuItem>
            <MenuItem value="PRIVATE">PRIVATE</MenuItem>
          </TextField>
          <TextField label="User Name" select size="small" value={filters.userId} onChange={onFilter("userId")}>
            <MenuItem value="">-- Select User (All) --</MenuItem>
            {users.map((u) => (<MenuItem key={u.user_id} value={u.user_id}>{u.employeeName}</MenuItem>))}
          </TextField>
        </Box>
        <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", mt: 2 }}>
          <Button variant="text" startIcon={<RestartAltIcon />} onClick={resetToToday} disabled={loading}>
            Reset to Today
          </Button>
          <Button variant="contained" onClick={onSearch} disabled={loading} sx={blueBtn}
            startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <SearchIcon />}>
            {loading ? "Searching…" : "Search"}
          </Button>
        </Stack>
      </Card>

      <Card sx={{ p: 2 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1}
          sx={{ justifyContent: "space-between", alignItems: { xs: "stretch", sm: "center" }, mb: 2 }}>
          <TextField size="small" placeholder="Quick search: NTID, name, email, transport, trip id"
            value={search} onChange={(e) => setSearch(e.target.value)} sx={{ width: { xs: "100%", sm: 420 } }}
            slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>) } }} />
          <Typography variant="body2" color="text.secondary">
            {loading ? "Loading…" : `${rowCount.toLocaleString()} total`}
          </Typography>
        </Stack>

        {(chips.length > 0 || debounced) && (
          <Stack direction="row" useFlexGap flexWrap="wrap" spacing={1} sx={{ mb: 2 }}>
            {chips.map((c) => (
              <Chip key={c.key} size="small" label={c.label} onDelete={() => clearOne(c.key)} />
            ))}
            {debounced && (
              <Chip size="small" color="primary" variant="outlined"
                label={`Search: "${debounced}"`} onDelete={clearSearch} />
            )}
          </Stack>
        )}

        <Box sx={{ height: "70vh", width: "100%" }}>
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
            paginationModel={paginationModel}
            onPaginationModelChange={setPaginationModel}
            sortModel={sortModel}
            onSortModelChange={setSortModel}
            pageSizeOptions={[50, 100, 200]}
            slots={{ noRowsOverlay: NoRowsOverlay }}
            slotProps={{
              loadingOverlay: {
                variant: hasLoaded ? "linear-progress" : "skeleton",
                noRowsVariant: "skeleton",
              },
            }}
          />
        </Box>
      </Card>

      <JourneyRouteDialog open={routeOpen} row={routeRow} onClose={closeRoute} />
    </Box>
  );
}