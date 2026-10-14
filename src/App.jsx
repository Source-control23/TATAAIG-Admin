import { RouterProvider } from "react-router-dom";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";

import theme from "./SharedResources/theme";
import router from "./SharedResources/router";
import ErrorBoundary from "./SharedResources/ErrorBoundary";
import { ToastProvider } from "./SharedResources/ToastProvider";
import { ConfirmProvider } from "./SharedResources/ConfirmProvider";
 
// Provider order matters:
//  ThemeProvider   -> gives every component the Google/Material styling
//  CssBaseline     -> resets browser default styles
//  ErrorBoundary   -> catches render crashes (outermost so it catches all)
//  ToastProvider   -> useToast() available everywhere + axios errors -> toasts
//  ConfirmProvider -> useConfirm() available everywhere
//  RouterProvider  -> renders the matched page
export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ErrorBoundary>
        <ToastProvider>
          <ConfirmProvider>
            <RouterProvider router={router} />
          </ConfirmProvider>
        </ToastProvider>
      </ErrorBoundary>
    </ThemeProvider>
  );
}
