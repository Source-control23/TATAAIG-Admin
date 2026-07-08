import Backdrop from "@mui/material/Backdrop";
import CircularProgress from "@mui/material/CircularProgress";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

// Use this to block the whole screen, e.g. while searching or downloading
// (this is the equivalent of your `journey-overlay` spinner).
export function FullPageLoader({ open = true, message }) {
  return (
    <Backdrop
      open={open}
      sx={{
        color: "#fff",
        zIndex: (theme) => theme.zIndex.drawer + 2,
        flexDirection: "column",
        gap: 2,
      }}
    >
      <CircularProgress color="inherit" />
      {message && <Typography sx={{ fontWeight: 600 }}>{message}</Typography>}
    </Backdrop>
  );
}

// Use this inside a card/table area while that section's data loads
// (the equivalent of your `<div class="loader"></div>` inside a card).
export function InlineLoader({ size = 40, minHeight = 220 }) {
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight,
      }}
    >
      <CircularProgress size={size} />
    </Box>
  );
}
