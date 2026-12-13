import { Fragment, useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import SiteFooter from "../../../components/SiteFooter";
import { API_BASE_URL, apiFetch, toList } from "../adminApi";
import useAdminLogout from "../useAdminLogout";
import "./AdminShell.css";

const NAV_GROUPS = [
  {
    label: "MAIN MENU",
    items: [
      { label: "Dashboard", path: "/admin/dashboard", icon: "▦" },
      { label: "User Management", path: "/admin/users", icon: "♙" },
      { label: "Categories", path: "/admin/categories", icon: "▤" },
      { label: "Commodities", path: "/admin/commodities", icon: "▣" },
      { label: "Markets", path: "/admin/markets", icon: "⌖" },
    ],
  },
  {
    label: "PRICE MANAGEMENT",
    items: [
      {
        label: "Price Reports",
        path: "/admin/price-reports",
        icon: "▧",
        showPendingBadge: true,
      },
      { label: "Report Images", path: "/admin/report-images", icon: "▣" },
      { label: "Review History", path: "/admin/reviews", icon: "☷" },
    ],
  },
  {
    label: "SYSTEM",
    items: [
      { label: "Notifications", path: "/admin/notifications", icon: "♧" },
      { label: "Analytics", path: "/admin/analytics", icon: "▥" },
    ],
  },
];

const navClass = ({ isActive }) =>
  isActive ? "admin-nav-link active" : "admin-nav-link";

// Shared administrator workspace shell: sidebar, topbar, profile and
// the live pending-reports badge.
function AdminShell({
  title = "Administrator",
  subtitle = "",
  eyebrow = "",
  pageClassName = "",
  actions = null,
  children,
}) {
  const handleLogout = useAdminLogout();
  const [adminName, setAdminName] = useState("Administrator");
  const [pendingCount, setPendingCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadShellData = () => {
      Promise.all([
        apiFetch(`${API_BASE_URL}/api/analytics/overview/`)
          .then((response) => (response.ok ? response.json() : null))
          .catch(() => null),
        apiFetch(`${API_BASE_URL}/api/accounts/profile/`)
          .then((response) => (response.ok ? response.json() : null))
          .catch(() => null),
        apiFetch(`${API_BASE_URL}/api/accounts/notifications/`)
          .then((response) => (response.ok ? response.json() : null))
          .catch(() => null),
      ]).then(([overview, profile, notifications]) => {
        if (cancelled) return;

        if (overview) {
          setPendingCount(overview.pending_reports ?? 0);
        }

        if (profile) {
          setAdminName(profile.full_name || profile.username || "Administrator");
        }

        const rows = toList(notifications);
        setUnreadCount(rows.filter((item) => !item.is_read).length);
      });
    };

    loadShellData();

    const handleDataChanged = () => loadShellData();
    window.addEventListener("admin-data-changed", handleDataChanged);

    return () => {
      cancelled = true;
      window.removeEventListener("admin-data-changed", handleDataChanged);
    };
  }, []);

  const avatarInitial = adminName.charAt(0).toUpperCase();

  return (
    <div className={`admin-container ${pageClassName}`.trim()}>
      <aside className="admin-sidebar">
        <Link to="/admin/dashboard" className="admin-logo">
          <div className="logo-icon">S</div>
          <div>
            <h2>SokoMart</h2>
            <span>Administration</span>
          </div>
        </Link>

        {NAV_GROUPS.map((group) => (
          <Fragment key={group.label}>
            <div className="sidebar-heading">{group.label}</div>

            <nav className="admin-navigation">
              {group.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={navClass}
                >
                  <span>{item.icon}</span> {item.label}
                  {item.showPendingBadge && pendingCount > 0 && (
                    <span className="nav-count">{pendingCount}</span>
                  )}
                </NavLink>
              ))}
            </nav>
          </Fragment>
        ))}

        <div className="sidebar-bottom">
          <div className="admin-profile">
            <div className="profile-avatar">{avatarInitial}</div>
            <div>
              <strong>{adminName}</strong>
              <small>Administrator</small>
            </div>
          </div>

          <button
            type="button"
            className="admin-logout"
            onClick={handleLogout}
          >
            <span>⇥</span> Logout
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            {eyebrow && <span className="topbar-welcome">{eyebrow}</span>}
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>

          <div className="topbar-actions">
            {actions}

            <Link
              to="/admin/notifications"
              className="notification-button"
              title="Notifications"
              aria-label={
                unreadCount > 0
                  ? `Notifications (${unreadCount} unread)`
                  : "Notifications"
              }
            >
              ♧
              {unreadCount > 0 && <span className="notification-dot" />}
            </Link>

            <div className="topbar-profile">
              <div className="profile-avatar">{avatarInitial}</div>
              <div>
                <strong>{adminName}</strong>
                <small>Administrator</small>
              </div>
            </div>
          </div>
        </header>

        {children}

        <SiteFooter variant="compact" />
      </main>
    </div>
  );
}

export default AdminShell;
