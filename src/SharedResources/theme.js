import { createTheme } from "@mui/material/styles";

// Google "Material" palette — the exact colours from your Blazor CSS
// (#1a73e8, #f1f3f4, #e8eaed, #202124 ...), centralised so every component
// stays consistent automatically.
const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#1a73e8", dark: "#1558b8", light: "#4285f4" },
    secondary: { main: "#e32235" },
    success: { main: "#188038" },
    warning: { main: "#f29900" },
    error: { main: "#d93025" },
    info: { main: "#1a73e8" },
    background: { default: "#f8f9fa", paper: "#ffffff" },
    text: { primary: "#202124", secondary: "#5f6368" },
    divider: "#e8eaed",
  },
  typography: {
    fontFamily: 'Roboto, "Helvetica Neue", Arial, sans-serif',
    h4: { fontWeight: 700, letterSpacing: "-0.01em" },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
    button: { textTransform: "none", fontWeight: 600 },
  },
  shape: { borderRadius: 12 },
  components: {
    // Crisper text rendering across the whole app.
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          WebkitFontSmoothing: "antialiased",
          MozOsxFontSmoothing: "grayscale",
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 999, padding: "8px 22px" } },
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: "#ffffff",
          color: "#202124",
          boxShadow: "0 1px 2px rgba(60,64,67,.1)",
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: "0 1px 3px rgba(60,64,67,.12)",
          border: "1px solid #e8eaed",
        },
      },
    },
    // Rounded inputs with a soft focus ring — gives the whole app the
    // polished login feel.
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderWidth: 1,
            boxShadow: "0 0 0 3px rgba(26,115,232,0.15)",
          },
        },
      },
    },
  },
});

export default theme;
