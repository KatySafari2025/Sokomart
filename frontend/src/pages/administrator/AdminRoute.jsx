import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { API_BASE_URL, apiFetch } from "../api";
import "./AdminRoute.css";

// Blocks the administrator workspace for anyone without a staff account.
function AdminRoute() {
  const location = useLocation();
  const [state, setState] = useState({
    status: "loading",
    authenticated: false,
    isStaff: false,
  });

  useEffect(() => {
    let cancelled = false;

    apiFetch(`${API_BASE_URL}/api/accounts/profile/`)
      .then(async (response) => {
        if (!response.ok) {
          return { authenticated: false, isStaff: false };
        }

        const profile = await response.json();

        return {
          authenticated: true,
          isStaff: Boolean(profile?.is_staff),
        };
      })
      .catch(() => ({ authenticated: false, isStaff: false }))
      .then((result) => {
        if (!cancelled) setState({ status: "ready", ...result });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (state.status === "loading") {
    return (
      <div className="admin-route-loading" role="status">
        Checking your access…
      </div>
    );
  }

  if (!state.authenticated) {
    return (
      <Navigate
        to="/"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  if (!state.isStaff) {
    return <Navigate to="/home" replace />;
  }

  return <Outlet />;
}

export default AdminRoute;
