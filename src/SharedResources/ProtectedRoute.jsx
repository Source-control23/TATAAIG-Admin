import { Navigate, Outlet, useLocation } from "react-router-dom";

// Wraps the protected part of the app. If there's no token, bounce to /login.
// (This replaces your Blazor <AuthorizeView> checks.)
export default function ProtectedRoute() {
  const isAuthenticated = Boolean(sessionStorage.getItem("token"));
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}
