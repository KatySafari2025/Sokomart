
import { useState } from 'react';
import { useLocation } from 'react-router-dom';

const pageTitles = {
  '/admin/dashboard': {
    title: 'Dashboard',
    description: 'Overview of your SokoMart platform.',
  },
  '/admin/users': {
    title: 'User Management',
    description: 'Manage shoppers, contributors and user accounts.',
  },
  '/admin/categories': {
    title: 'Category Management',
    description: 'Organise and manage commodity categories.',
  },
  '/admin/commodities': {
    title: 'Commodity Management',
    description: 'Manage grocery commodities on the platform.',
  },
  '/admin/markets': {
    title: 'Market Management',
    description: 'Manage registered markets across Kilifi County.',
  },
  '/admin/reports': {
    title: 'Price Report Management',
    description: 'Review and manage community price submissions.',
  },
  '/admin/report-images': {
    title: 'Report Images',
    description: 'Manage photographic evidence submitted with reports.',
  },
  '/admin/reviews': {
    title: 'Review History',
    description: 'Track administrator decisions and review records.',
  },
  '/admin/notifications': {
    title: 'Notifications',
    description: 'Manage platform announcements and notifications.',
  },
  '/admin/analytics': {
    title: 'Analytics & Reports',
    description: 'Monitor platform performance and activity.',
  },
};

function Topbar({ adminName = 'Administrator', onLogout }) {
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const currentPage = pageTitles[location.pathname] || {
    title: 'Administrator',
    description: 'Manage your SokoMart platform.',
  };

  const handleSearch = (event) => {
    event.preventDefault();

    if (!searchTerm.trim()) return;

    // Search integration will be connected to individual pages later.
    window.dispatchEvent(
      new CustomEvent('admin-search', {
        detail: { searchTerm: searchTerm.trim() },
      })
    );
  };

  return (
    <header className="admin-topbar">
      <div className="topbar-heading">
        <h1>{currentPage.title}</h1>
        <p>{currentPage.description}</p>
      </div>

      <div className="topbar-actions">
        <form className="admin-search" onSubmit={handleSearch}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>

          <input
            type="search"
            placeholder="Search..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            aria-label="Search administrator content"
          />

          <button type="submit" aria-label="Submit search">
            Search
          </button>
        </form>

        <div className="topbar-menu-wrapper">
          <button
            type="button"
            className={`notification-button ${
              showNotifications ? 'selected' : ''
            }`}
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowProfile(false);
            }}
            aria-label="Notifications"
            aria-expanded={showNotifications}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
              <path d="M10 21h4" />
            </svg>
            <span className="notification-dot"></span>
          </button>

          {showNotifications && (
            <div className="topbar-dropdown notification-dropdown">
              <div className="dropdown-heading">
                <div>
                  <h3>Notifications</h3>
                  <p>Stay updated on platform activity.</p>
                </div>
                <span className="dropdown-count">Updates</span>
              </div>

              <div className="dropdown-empty">
                <span className="dropdown-empty-icon">♧</span>
                <strong>Notification centre</strong>
                <p>
                  Visit Notification Management to view and manage platform
                  notifications.
                </p>
              </div>

              <a
                href="/admin/notifications"
                className="dropdown-footer-link"
              >
                Manage notifications
              </a>
            </div>
          )}
        </div>

        <div className="topbar-menu-wrapper">
          <button
            type="button"
            className="topbar-profile"
            onClick={() => {
              setShowProfile(!showProfile);
              setShowNotifications(false);
            }}
            aria-expanded={showProfile}
          >
            <div className="topbar-avatar">
              {adminName.charAt(0).toUpperCase()}
            </div>

            <div className="topbar-profile-info">
              <strong>{adminName}</strong>
              <span>Administrator</span>
            </div>

            <span className="profile-chevron">⌄</span>
          </button>

          {showProfile && (
            <div className="topbar-dropdown profile-dropdown">
              <div className="profile-dropdown-heading">
                <strong>{adminName}</strong>
                <span>System Administrator</span>
              </div>

              <button
                type="button"
                className="profile-dropdown-item"
                onClick={() => setShowProfile(false)}
              >
                <span>⚙</span>
                Account settings
              </button>

              {onLogout && (
                <button
                  type="button"
                  className="profile-dropdown-item logout-item"
                  onClick={onLogout}
                >
                  <span>↪</span>
                  Sign out
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Topbar;
