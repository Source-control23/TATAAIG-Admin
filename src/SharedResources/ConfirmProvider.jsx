import {
  createContext,
  useContext,
  useCallback,
  useRef,
  useState,
} from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";

// This is the direct replacement for your <MessageBox> Yes/No component.
// Usage is clean because it returns a Promise:
//
//   const confirm = useConfirm();
//   const ok = await confirm({ title: "Are you sure", message: "Make admin?" });
//   if (ok) { ...do it... }
const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [state, setState] = useState({
    open: false,
    title: "Are you sure",
    message: "",
    confirmText: "Yes",
    cancelText: "No",
  });
  const resolver = useRef(null);

  const confirm = useCallback((options) => {
    setState({
      open: true,
      title: "Are you sure",
      message: "",
      confirmText: "Yes",
      cancelText: "No",
      ...options,
    });
    return new Promise((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const close = (result) => {
    setState((prev) => ({ ...prev, open: false }));
    if (resolver.current) resolver.current(result);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog open={state.open} onClose={() => close(false)}>
        <DialogTitle>{state.title}</DialogTitle>
        <DialogContent>
          <DialogContentText>{state.message}</DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => close(false)} color="inherit">
            {state.cancelText}
          </Button>
          <Button onClick={() => close(true)} variant="contained" autoFocus>
            {state.confirmText}
          </Button>
        </DialogActions>
      </Dialog>
    </ConfirmContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm must be used inside <ConfirmProvider>");
  return ctx;
}
