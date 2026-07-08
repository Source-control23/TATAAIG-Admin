import { Component } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

// Catches crashes that happen WHILE RENDERING a component (e.g. reading a
// property of something that's null). Without this, one bad page turns the
// whole screen white. The axios interceptor handles API errors; this handles
// UI errors. Together they're your "proper error handling".
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // Later you can forward this to a logging service.
    console.error("Unhandled UI error:", error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "60vh",
            gap: 2,
            p: 3,
            textAlign: "center",
          }}
        >
          <Typography variant="h5">Something went wrong</Typography>
          <Typography color="text.secondary">
            An unexpected error occurred while loading this page.
          </Typography>
          <Button variant="contained" onClick={this.handleReset}>
            Reload page
          </Button>
        </Box>
      );
    }
    return this.props.children;
  }
}
