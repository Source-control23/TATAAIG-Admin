import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { Link as RouterLink } from "react-router-dom";
import logo from "../assets/logo.png";

export default function GlobalHeader({ compact = false }) {
  return (
    <Box
      component={RouterLink}
      to="/"
      sx={{ display: "flex", alignItems: "center", gap: 1, textDecoration: "none", color: "inherit" }}
    >
      <Box
        component="img"
        src={logo}
        alt="Tata AIG"
        sx={{ width: compact ? 34 : 38, height: compact ? 34 : 38, borderRadius: compact ? 1 : "11px" }}
      />
      {!compact && (
        <Typography sx={{ fontWeight: 700, fontSize: 18, letterSpacing: "-.01em" }}>
          Tata&nbsp;AIG
        </Typography>
      )}
    </Box>
  );
}
