import { Navigate, Outlet } from "react-router";
import { useAuth } from "./AuthContext";
import { FullScreenLoader } from "../../components/FullScreenLoader";

export function ProtectedRoute() {
  const { status } = useAuth();

  if (status === "loading") {
    return <FullScreenLoader />;
  }

  if (status === "unauthenticated") {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
