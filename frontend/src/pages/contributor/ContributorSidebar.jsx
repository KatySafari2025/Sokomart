import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  FaHome,
  FaPlusCircle,
  FaClipboardList,
  FaUser,
  FaSignOutAlt,
  FaShoppingBasket,
  FaTimes,
  FaChevronLeft,
} from "react-icons/fa";
import useContributorName from "./useContributorName";

const COLLAPSE_KEY = "contributor_sidebar_collapsed";

const navClass = ({ isActive }) =>
  isActive ? "contributor-nav-link active" : "contributor-nav-link";

const readCollapsed = () => {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
};

// Shared contributor sidebar so every workspace page matches exactly.
function ContributorSidebar({ name = "", isOpen = false, onClose, onLogout }) {
  const displayName = useContributorName(name) || "Contributor";
  const initial = displayName.charAt(0).toUpperCase();
  const [collapsed, setCollapsed] = useState(readCollapsed);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);

    try {
      localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
    } catch {
      // The rail still works for this session if storage is unavailable.
    }
  };

  return (
    <>
      {isOpen && (
        <div
          className="contributor-overlay"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`contributor-sidebar ${isOpen ? "sidebar-open" : ""} ${
          collapsed ? "is-collapsed" : ""
        }`}
      >
        <div className="contributor-brand">
          <Link to="/" className="contributor-logo" onClick={onClose}>
            Soko<span>mart</span>
          </Link>

          <div className="brand-actions">
            <button
              type="button"
              className="sidebar-collapse"
              onClick={toggleCollapsed}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <FaChevronLeft />
            </button>

            <button
              type="button"
              className="sidebar-close"
              onClick={onClose}
              aria-label="Close navigation"
            >
              <FaTimes />
            </button>
          </div>
        </div>

        <div className="contributor-account">
          <div className="contributor-avatar">{initial}</div>

          <div>
            <h4>{displayName}</h4>
            <span>Contributor account</span>
          </div>
        </div>

        <Link
          to="/contributor/submit-price"
          className="sidebar-submit-button"
          onClick={onClose}
          title="Submit Price"
        >
          <FaPlusCircle />
          <span>Submit Price</span>
        </Link>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="contributor-navigation">
          <NavLink
            to="/contributor/dashboard"
            className={navClass}
            onClick={onClose}
            title="Dashboard"
          >
            <FaHome />
            <span>Dashboard</span>
          </NavLink>

          <NavLink
            to="/contributor/submit-price"
            className={navClass}
            onClick={onClose}
            title="Submit Price"
          >
            <FaPlusCircle />
            <span>Submit Price</span>
          </NavLink>

          <NavLink
            to="/contributor/my-reports"
            className={navClass}
            onClick={onClose}
            title="My Reports"
          >
            <FaClipboardList />
            <span>My Reports</span>
          </NavLink>

          <div className="sidebar-label account-label">ACCOUNT</div>

          <NavLink
            to="/contributor/profile"
            className={navClass}
            onClick={onClose}
            title="My Profile"
          >
            <FaUser />
            <span>My Profile</span>
          </NavLink>

          <Link
            to="/"
            className="contributor-nav-link"
            onClick={onClose}
            title="Back to Shopping"
          >
            <FaShoppingBasket />
            <span>Back to Shopping</span>
          </Link>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <div className="sidebar-help-icon">
              <FaClipboardList />
            </div>
            <h4>Your contribution matters</h4>
            <p>
              Every price you share helps shoppers across Kilifi make informed
              decisions.
            </p>
            <Link to="/contributor/submit-price" onClick={onClose}>
              Submit a price <FaPlusCircle />
            </Link>
          </div>

          <button
            type="button"
            className="contributor-logout"
            onClick={onLogout}
            title="Logout"
          >
            <FaSignOutAlt />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default ContributorSidebar;
