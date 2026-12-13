import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaBars,
  FaBell,
  FaCheckDouble,
  FaPlusCircle,
} from "react-icons/fa";
import { API_BASE_URL, apiFetch } from "../api";
import useContributorName from "./useContributorName";

const formatRelativeTime = (value) => {
  if (!value) return "";

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";

  const seconds = Math.round((Date.now() - parsed.getTime()) / 1000);

  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
  });
};

// Shared contributor topbar: title, submit CTA, notification popover, avatar.
function ContributorTopbar({
  title,
  breadcrumb,
  firstName = "",
  onOpenSidebar,
  trailing = null,
  showSubmitButton = true,
}) {
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef(null);

  const resolvedName = useContributorName(firstName);
  const unreadCount = notifications.filter((item) => !item.is_read).length;
  const initial = (resolvedName || "C").charAt(0).toUpperCase();

  const fetchNotifications = useCallback(async () => {
    try {
      const response = await apiFetch(
        `${API_BASE_URL}/api/accounts/notifications/`
      );
      const data = await response.json().catch(() => null);

      if (!response.ok) return null;

      return Array.isArray(data) ? data : data?.results || [];
    } catch (err) {
      console.error("Error loading notifications:", err);
      return null;
    }
  }, []);

  // Initial fetch and a refresh whenever the tab regains focus, so the
  // unread dot does not go stale.
  useEffect(() => {
    let cancelled = false;

    const refresh = () => {
      fetchNotifications().then((rows) => {
        if (!cancelled && rows) setNotifications(rows);
      });
    };

    refresh();
    window.addEventListener("focus", refresh);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", refresh);
    };
  }, [fetchNotifications]);

  // Refresh the list each time the popover opens (loading is set by the toggle).
  useEffect(() => {
    if (!open) return undefined;

    let cancelled = false;

    fetchNotifications().then((rows) => {
      if (cancelled) return;
      if (rows) setNotifications(rows);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [open, fetchNotifications]);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointer = (event) => {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const togglePanel = () => {
    const next = !open;
    setOpen(next);
    if (next) setLoading(true);
  };

  const markOneRead = async (id) => {
    try {
      const response = await apiFetch(
        `${API_BASE_URL}/api/accounts/notifications/${id}/mark-read/`,
        { method: "PATCH" }
      );

      if (!response.ok) return;

      setNotifications((current) =>
        current.map((item) =>
          item.id === id ? { ...item, is_read: true } : item
        )
      );
    } catch (err) {
      console.error("Error marking notification read:", err);
    }
  };

  const markAllRead = async () => {
    try {
      const response = await apiFetch(
        `${API_BASE_URL}/api/accounts/notifications/mark-all-read/`,
        { method: "PATCH" }
      );

      if (!response.ok) return;

      setNotifications((current) =>
        current.map((item) => ({ ...item, is_read: true }))
      );
    } catch (err) {
      console.error("Error marking all notifications read:", err);
    }
  };

  return (
    <header className="contributor-topbar">
      <div className="contributor-topbar-left">
        <button
          type="button"
          className="sidebar-toggle"
          onClick={onOpenSidebar}
          aria-label="Open navigation"
        >
          <FaBars />
        </button>

        <div>
          {breadcrumb && (
            <span className="dashboard-breadcrumb">{breadcrumb}</span>
          )}
          <h2>{title}</h2>
        </div>
      </div>

      <div className="contributor-topbar-right">
        {trailing}

        {showSubmitButton && (
          <Link
            to="/contributor/submit-price"
            className="topbar-submit-button"
          >
            <FaPlusCircle />
            Submit Price
          </Link>
        )}

        <div className="notification-menu" ref={panelRef}>
          <button
            type="button"
            className="notification-button"
            aria-label="Notifications"
            aria-expanded={open}
            aria-haspopup="true"
            onClick={togglePanel}
          >
            <FaBell />
            {unreadCount > 0 && <span className="notification-dot" />}
          </button>

          {open && (
            <div
              className="notification-popover"
              role="dialog"
              aria-label="Notifications"
            >
              <div className="notification-popover-header">
                <strong>Notifications</strong>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="notification-mark-all"
                    onClick={markAllRead}
                  >
                    <FaCheckDouble /> Mark all read
                  </button>
                )}
              </div>

              <div className="notification-popover-list">
                {loading && notifications.length === 0 && (
                  <p className="notification-empty">Loading…</p>
                )}

                {!loading && notifications.length === 0 && (
                  <p className="notification-empty">
                    No notifications yet.
                  </p>
                )}

                {notifications.slice(0, 8).map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    className={`notification-item ${
                      item.is_read ? "is-read" : "is-unread"
                    }`}
                    onClick={() => {
                      if (!item.is_read) markOneRead(item.id);
                    }}
                  >
                    <span className="notification-item-title">
                      {item.title}
                    </span>
                    <span className="notification-item-message">
                      {item.message}
                    </span>
                    <span className="notification-item-meta">
                      {formatRelativeTime(item.created_at)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="topbar-user-avatar" aria-hidden="true">
          {initial}
        </div>
      </div>
    </header>
  );
}

export default ContributorTopbar;
