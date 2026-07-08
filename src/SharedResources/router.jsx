import { createBrowserRouter } from "react-router-dom";
import DashboardLayout from "../Components/DashboardLayout";
import ProtectedRoute from "./ProtectedRoute";
import Login from "../Pages/Login";
import Dashboard from "../Components/Dashboard";
import Users from "../Pages/Users";
import Journeys from "../Pages/Journeys";
import NotFound from "./NotFound";

const router = createBrowserRouter([
  // Public
  { path: "/login", element: <Login /> },

  // Protected: must be logged in -> then everything shares the dashboard shell
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          { path: "/", element: <Dashboard /> },
          { path: "/users", element: <Users /> },
          { path: "/journeys", element: <Journeys /> },
          // Add the rest as you port them:
          // { path: "/violations", element: <Violations /> },
          // { path: "/reports", element: <Reports /> },
        ],
      },
    ],
  },

  { path: "*", element: <NotFound /> },
]);

export default router;
