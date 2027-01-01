import { createBrowserRouter, Navigate } from "react-router";
import { LoginScreen } from "../features/auth/LoginScreen";
import { ProtectedRoute } from "../features/auth/ProtectedRoute";
import { MapPage } from "../pages/MapPage";
import { AddLocationPage } from "../pages/AddLocationPage";
import { EditPage } from "../pages/EditPage";

export const router = createBrowserRouter([
  { path: "/login", element: <LoginScreen /> },
  {
    element: <ProtectedRoute />,
    children: [
      { path: "/", element: <MapPage /> },
      { path: "/add", element: <AddLocationPage /> },
      { path: "/edit", element: <EditPage /> },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);
