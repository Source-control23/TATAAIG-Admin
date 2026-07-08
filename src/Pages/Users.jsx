import { useCallback, useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import InputAdornment from "@mui/material/InputAdornment";
import SearchIcon from "@mui/icons-material/Search";
import { DataGrid } from "@mui/x-data-grid";
import axiosClient from "../Axios/axiosClient";

const SORTABLE = new Set(["employeeNTID", "employeeName", "employeeCode", "designation", "email_id"]);
const RAW = [
  ["employeeNTID", "NT ID", 110], ["employeeName", "Employee Name", 160],
  ["employeeMobile", "Employee Mobile", 130], ["designation", "Designation", 140],
  ["gender", "Gender", 90], ["emergency_contact", "Emergency Contact", 150],
  ["date_of_birth", "Date Of Birth", 120], ["email_id", "Email", 220],
  ["function_name", "Function", 130], ["sub_function_name", "Sub Function", 140],
  ["zone", "Zone", 100], ["manager_designation", "Manager Designation", 170],
  ["manager_name", "Manager", 150], ["manager_email", "Manager Email", 220],
  ["branch_name", "Branch", 130], ["city_name", "City", 110], ["band_name", "Band", 90],
  ["state_name", "State", 110], ["department_name", "Department", 140],
  ["employeeCode", "Employee Code", 120], ["manager_code", "Manager Code", 120],
];
const COLUMNS = RAW.map(([field, headerName, minWidth]) => ({
  field, headerName, minWidth, flex: 1, sortable: SORTABLE.has(field),
}));

const extractList = (data) => {
  let d = data;
  if (typeof d === "string") { try { d = JSON.parse(d); } catch { return []; } }
  if (Array.isArray(d)) return d;
  if (d && typeof d === "object") return d.rows ?? d.users_details ?? d.data ?? [];
  return [];
};

export default function Users() {
  const [rows, setRows] = useState([]);
  const [rowCount, setRowCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 100 });
  const [sortModel, setSortModel] = useState([{ field: "employeeName", sort: "asc" }]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search.trim());
      setPaginationModel((p) => ({ ...p, page: 0 }));
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const fetchPage = useCallback(async () => {
    setLoading(true);
    try {
      const sort = sortModel[0] || { field: "employeeName", sort: "asc" };
      const p = new URLSearchParams();
      if (debounced) p.set("search", debounced);
      p.set("pageNumber", paginationModel.page + 1);
      p.set("pageSize", paginationModel.pageSize);
      p.set("sortColumn", sort.field);
      p.set("sortDir", sort.sort === "desc" ? "DESC" : "ASC");
      const { data } = await axiosClient.get(`Dashboard/users_paged?${p.toString()}`);
      setRows(extractList(data).map((r, i) => ({ ...r, _id: r.user_id ?? r.employeeNTID ?? `${paginationModel.page}-${i}` })));
      setRowCount(data?.total ?? 0);
    } catch (e) {
      console.error("users paged failed", e);
    } finally {
      setLoading(false);
    }
  }, [debounced, paginationModel, sortModel]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchPage(); }, [fetchPage]);

  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 2 }}>Users Details</Typography>
      <Card sx={{ p: 2 }}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 2 }}>
          <TextField size="small" placeholder="Search by NT ID, name, mobile or email"
            value={search} onChange={(e) => setSearch(e.target.value)} sx={{ width: { xs: "100%", sm: 360 } }}
            slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>) } }} />
          <Typography variant="body2" color="text.secondary">{rowCount.toLocaleString()} total</Typography>
        </Stack>
        <Box sx={{ height: "70vh", width: "100%" }}>
          <DataGrid
            rows={rows} columns={COLUMNS} getRowId={(r) => r._id} loading={loading}
            density="compact" disableRowSelectionOnClick
            paginationMode="server" sortingMode="server" rowCount={rowCount}
            paginationModel={paginationModel} onPaginationModelChange={setPaginationModel}
            sortModel={sortModel} onSortModelChange={setSortModel}
            pageSizeOptions={[50, 100, 200]}
          />
        </Box>
      </Card>
    </Box>
  );
}