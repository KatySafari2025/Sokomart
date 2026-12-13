import { useCallback, useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { API_BASE_URL, apiFetch } from "../api";
import { AdminSessionContext } from "./AdminSessionContext";
import "./AdminRoute.css";

// Blocks the administrator workspace for anyone without a staff account and
// keeps the verified profile in sync as the user navigates or changes tabs.
function AdminRoute() {
  const location = useLocation();
  const [state, setState] = useState({
    status: "loading",
    authenticated: false,
    isStaff: false,
    profile: null,
  });
  const [checkVersion, setCheckVersion] = useState(0);

  const revalidate = useCallback(() => {
    setCheckVersion((current) => current + 1);
  }, []);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === "access" || event.key === "refresh") {
        revalidate();
      }
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener("focus", revalidate);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", revalidate);
    };
  }, [revalidate]);

  useEffect(() => {
    let cancelled = false;

    apiFetch(`${API_BASE_URL}/api/accounts/profile/`)
      .then(async (response) => {
        if (!response.ok) {
          return {
            authenticated: false,
            isStaff: false,
            profile: null,
          };
        }

        const profile = await response.json();

        return {
          authenticated: true,
          isStaff: Boolean(profile?.is_staff),
          profile,
        };
      })
      .catch(() => ({
        authenticated: false,
        isStaff: false,
        profile: null,
      }))
      .then((result) => {
        if (!cancelled) setState({ status: "ready", ...result });
      });

    return () => {
      cancelled = true;
    };
  }, [location.pathname, checkVersion]);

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
    const target =
      state.profile?.user_type === "CONTRIBUTOR"
        ? "/contributor/dashboard"
        : "/home";

    return <Navigate to={target} replace />;
  }

  return (
    <AdminSessionContext.Provider value={{ profile: state.profile }}>
      <Outlet />
    </AdminSessionContext.Provider>
  );
}

export default AdminRoute;
