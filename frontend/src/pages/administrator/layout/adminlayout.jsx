
import Sidebar from '../components/sidebar';
import Topbar from '../components/topbar';
import '../styles/admin.css';

function AdminLayout({
  children,
  adminName = 'Administrator',
  onLogout,
}) {
  return (
    <div className="admin-container">
      <Sidebar onLogout={onLogout} />

      <main className="admin-main">
        <Topbar
          adminName={adminName}
          onLogout={onLogout}
        />

        <div className="admin-page-content">
          {children}
        </div>
      </main>
    </div>
  );
}

export default AdminLayout;
