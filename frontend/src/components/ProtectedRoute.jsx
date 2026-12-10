
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ROLE_LOGIN_PATHS = {
  resident: "/resident/login",
  barangay_officer: "/barangay/login",
  super_admin: "/admin/login"
};

export default function ProtectedRoute({
  allowedRoles = [],
  children
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="screen-loader">
        Loading TAWI-ID...
      </div>
    );
  }

  if (!user) {
    const loginPath =
      allowedRoles.length === 1
        ? ROLE_LOGIN_PATHS[allowedRoles[0]]
        : "/portals";

    return <Navigate to={loginPath || "/portals"} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}
