
import { NavLink } from 'react-router-dom';

const navigationItems = [
  {
    label: 'Dashboard',
    path: '/admin/dashboard',
    icon: 'dashboard',
  },
  {
    label: 'User Management',
    path: '/admin/users',
    icon: 'users',
  },
  {
    label: 'Category Management',
    path: '/admin/categories',
    icon: 'categories',
  },
  {
    label: 'Commodity Management',
    path: '/admin/commodities',
    icon: 'commodities',
  },
  {
    label: 'Market Management',
    path: '/admin/markets',
    icon: 'markets',
  },
  {
    label: 'Price Reports',
    path: '/admin/price-reports',
    icon: 'reports',
  },
  {
    label: 'Report Images',
    path: '/admin/report-images',
    icon: 'images',
  },
  {
    label: 'Review History',
    path: '/admin/reviews',
    icon: 'history',
  },
  {
    label: 'Notifications',
    path: '/admin/notifications',
    icon: 'notifications',
  },
  {
    label: 'Analytics',
    path: '/admin/analytics',
    icon: 'analytics',
  },
];

const iconPaths = {
  dashboard: (
    <>
      <rect x="3" y="3" width="8" height="8" rx="1.5" />
      <rect x="13" y="3" width="8" height="5" rx="1.5" />
      <rect x="13" y="10" width="8" height="11" rx="1.5" />
      <rect x="3" y="13" width="8" height="8" rx="1.5" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="10" cy="7" r="4" />
      <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  categories: (
    <>
      <rect x="3" y="3" width="8" height="8" rx="2" />
      <rect x="13" y="3" width="8" height="8" rx="2" />
      <rect x="3" y="13" width="8" height="8" rx="2" />
      <rect x="13" y="13" width="8" height="8" rx="2" />
    </>
  ),
  commodities: (
    <>
      <path d="M12 3v18M3 12h18M5.5 5.5l13 13M18.5 5.5l-13 13" />
      <circle cx="12" cy="12" r="8" />
    </>
  ),
  markets: (
    <>
      <path d="M3 10h18l-2-6H5l-2 6Z" />
      <path d="M5 10v10h14V10M9 20v-6h6v6" />
      <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
    </>
  ),
  reports: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <path d="M14 2v6h6M8 13h8M8 17h8" />
    </>
  ),
  images: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="m21 15-5-5L5 21" />
    </>
  ),
  history: (
    <>
      <path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" />
      <path d="M3 3v5h5M12 7v5l3 2" />
    </>
  ),
  notifications: (
    <>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M10 21h4" />
    </>
  ),
  analytics: (
    <>
      <path d="M3 3v18h18" />
      <path d="m7 14 4-4 4 3 6-7" />
    </>
  ),
};

function SidebarIcon({ type }) {
  return (
    <svg
      className="sidebar-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconPaths[type]}
    </svg>
  );
}

function Sidebar({ onLogout }) {
  return (
    <aside className="admin-sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-logo">S</div>

        <div className="sidebar-brand-text">
          <h2>SokoMart</h2>
          <span>Smart Shopping Platform</span>
        </div>
      </div>

      <div className="sidebar-admin-label">
        <span className="admin-label-dot"></span>
        ADMINISTRATION
      </div>

      <nav className="admin-navigation">
        <p className="sidebar-section-title">MAIN MENU</p>

        {navigationItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/admin/dashboard'}
            className={({ isActive }) =>
              `admin-nav-link ${isActive ? 'active' : ''}`
            }
          >
            <SidebarIcon type={item.icon} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="sidebar-profile">
          <div className="sidebar-profile-avatar">A</div>

          <div className="sidebar-profile-info">
            <strong>Administrator</strong>
            <span>System Admin</span>
          </div>

          <span className="profile-status-dot"></span>
        </div>

        {onLogout && (
          <button
            type="button"
            className="sidebar-logout-button"
            onClick={onLogout}
          >
            <span className="logout-symbol">↪</span>
            Sign out
          </button>
        )}
      </div>
    </aside>
  );
}

export default Sidebar;
