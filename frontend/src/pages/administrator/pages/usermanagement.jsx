
import { useEffect, useState } from "react";
import {
  API_BASE_URL,
  apiFetch,
  readErrorMessage,
  toList,
} from "../adminApi";
import AdminShell from "../layout/AdminShell";
import AdminPagination from "../components/AdminPagination";
import "./usermanagement.css";

const USERS_URL = `${API_BASE_URL}/api/accounts/admin/users/`;
const PAGE_SIZE = 10;

const formatDate = (value) => {
  if (!value) return "—";

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const titleCase = (value) =>
  value ? value.charAt(0) + value.slice(1).toLowerCase() : "";

const mapUser = (user) => ({
  id: user.id,
  fullName: user.full_name || user.username,
  username: user.username,
  email: user.email || "—",
  phone: user.phone || "—",
  role: titleCase(user.user_type),
  joined: formatDate(user.date_joined),
  reports: user.report_count,
  approved: user.approved_count,
  pending: user.pending_count,
  rejected: user.rejected_count,
  status: user.is_active ? "Active" : "Suspended",
});

const fetchUsers = async ({
  page = 1,
  search = "",
  role = "All",
  status = "All",
} = {}) => {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("page_size", String(PAGE_SIZE));

  if (search) params.set("search", search);
  if (role !== "All") params.set("user_type", role.toUpperCase());
  if (status === "Active") params.set("status", "active");
  if (status === "Suspended") params.set("status", "inactive");

  const response = await apiFetch(`${USERS_URL}?${params.toString()}`);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(readErrorMessage(data, response.status));
  }

  return {
    rows: toList(data).map(mapUser),
    count: typeof data?.count === "number" ? data.count : toList(data).length,
  };
};

const fetchUserStats = async () => {
  const response = await apiFetch(`${API_BASE_URL}/api/analytics/users/`);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(readErrorMessage(data, response.status));
  }

  return data;
};

function UserManagement() {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedUser, setSelectedUser] = useState(null);
  const [editingUser, setEditingUser] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;

    fetchUsers({
      page,
      search,
      role: roleFilter,
      status: statusFilter,
    })
      .then(({ rows, count }) => {
        if (cancelled) return;
        setUsers(rows);
        setTotal(count);
        setError("");
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, search, roleFilter, statusFilter]);

  useEffect(() => {
    let cancelled = false;

    fetchUserStats()
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch(() => {
        // The table still works when the summary cards cannot load.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const refreshUsers = async () => {
    const { rows, count } = await fetchUsers({
      page,
      search,
      role: roleFilter,
      status: statusFilter,
    });

    if (rows.length === 0 && page > 1) {
      setPage(page - 1);
      return;
    }

    setUsers(rows);
    setTotal(count);

    try {
      setStats(await fetchUserStats());
    } catch {
      // Keep the previous summary if the refresh fails.
    }
  };

  const totalUsers = stats?.total_users ?? total;
  const contributors = stats?.total_contributors ?? 0;
  const shoppers = stats?.total_shoppers ?? 0;
  const suspendedUsers = stats?.inactive_users ?? 0;

  const toggleStatus = async (id) => {
    const target = users.find((user) => user.id === id);
    if (!target) return;

    setActionError("");

    try {
      const response = await apiFetch(`${USERS_URL}${id}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: target.status !== "Active" }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(readErrorMessage(data, response.status));
      }

      await refreshUsers();
      setSelectedUser(null);
    } catch (err) {
      setActionError(err.message);
    }
  };

  const saveUser = async (event) => {
    event.preventDefault();
    setActionError("");

    try {
      const response = await apiFetch(`${USERS_URL}${editingUser.id}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: editingUser.fullName.trim(),
          email: editingUser.email === "—" ? "" : editingUser.email.trim(),
          phone: editingUser.phone.trim(),
          user_type: editingUser.role.toUpperCase(),
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(readErrorMessage(data, response.status));
      }

      await refreshUsers();
      setEditingUser(null);
    } catch (err) {
      setActionError(err.message);
    }
  };

  return (
    <AdminShell
      title="User Management"
      subtitle="Manage and monitor SokoMart registered users."
      actions={
        <div className="admin-search">
          <span>⌕</span>
          <input
            type="text"
            placeholder="Search users..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
      }
    >



        {/* PAGE CONTENT */}
        <div className="admin-content">

          <div className="dashboard-heading">
            <div>
              <h1>Registered Users</h1>
              <p>
                View user accounts, monitor contributor activity
                and manage account access.
              </p>
            </div>

            <span className="dashboard-date">
              👥 User Administration
            </span>
          </div>

          {/* STATISTICS */}
          <section className="statistics-grid user-statistics">

            <div className="stat-card">
              <div className="stat-top">
                <span>Total Users</span>
                <div className="stat-icon green">♙</div>
              </div>
              <h2>{totalUsers}</h2>
              <small>All registered accounts</small>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Contributors</span>
                <div className="stat-icon blue">♧</div>
              </div>
              <h2>{contributors}</h2>
              <small>Price contributors</small>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Shoppers</span>
                <div className="stat-icon orange">🛒</div>
              </div>
              <h2>{shoppers}</h2>
              <small>Platform shoppers</small>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Suspended Accounts</span>
                <div className="stat-icon red">⊘</div>
              </div>
              <h2>{suspendedUsers}</h2>
              <small>Restricted accounts</small>
            </div>

          </section>

          {/* USER MANAGEMENT TABLE */}
          <section className="reports-section users-section">

            <div className="reports-header">

              <div>
                <h3>All Users</h3>
                <p>
                  {total} user(s) found in the records.
                </p>
              </div>

              <div className="user-filters">

                <select
                  value={roleFilter}
                  onChange={(e) => {
                    setRoleFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="All">All Roles</option>
                  <option value="Shopper">Shoppers</option>
                  <option value="Contributor">Contributors</option>
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="All">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Suspended">Suspended</option>
                </select>

              </div>

            </div>

            <div className="table-container">

              <table className="reports-table users-table">

                <thead>
                  <tr>
                    <th>USER</th>
                    <th>CONTACT</th>
                    <th>ROLE</th>
                    <th>REPORTS</th>
                    <th>DATE JOINED</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>

                  {loading && (
                    <tr>
                      <td colSpan="7" className="empty-state">
                        Loading users…
                      </td>
                    </tr>
                  )}

                  {!loading && error && (
                    <tr>
                      <td colSpan="7" className="empty-state users-error">
                        {error}
                      </td>
                    </tr>
                  )}

                  {!loading && actionError && (
                    <tr>
                      <td colSpan="7" className="empty-state users-error">
                        {actionError}
                      </td>
                    </tr>
                  )}

                  {!loading && !error && users.map((user) => (

                      <tr key={user.id}>

                        <td>
                          <div className="user-identity">
                            <div className="user-avatar">
                              {user.fullName.charAt(0)}
                            </div>
                            <div>
                              <strong>{user.fullName}</strong>
                              <small>@{user.username}</small>
                            </div>
                          </div>
                        </td>

                        <td>
                          <div className="user-contact">
                            <span>{user.email}</span>
                            <small>{user.phone}</small>
                          </div>
                        </td>

                        <td>
                          <span className={`role-badge ${user.role.toLowerCase()}`}>
                            {user.role}
                          </span>
                        </td>

                        <td>{user.reports}</td>

                        <td>{user.joined}</td>

                        <td>
                          <span className={`status-badge ${user.status.toLowerCase()}`}>
                            {user.status}
                          </span>
                        </td>

                        <td>
                          <div className="user-actions">

                            <button
                              className="user-view-button"
                              title="View user"
                              onClick={() => setSelectedUser(user)}
                            >
                              View
                            </button>

                            <button
                              className="user-edit-button"
                              title="Edit user"
                              onClick={() => setEditingUser({ ...user })}
                            >
                              Edit
                            </button>

                            <button
                              className={
                                user.status === "Active"
                                  ? "user-suspend-button"
                                  : "user-activate-button"
                              }
                              title={
                                user.status === "Active"
                                  ? "Suspend user"
                                  : "Activate user"
                              }
                              onClick={() => toggleStatus(user.id)}
                            >
                              {user.status === "Active" ? "Suspend" : "Activate"}
                            </button>

                          </div>
                        </td>

                      </tr>

                    ))
                  }

                  {!loading && !error && users.length === 0 && (
                    <tr>
                      <td colSpan="7" className="empty-state">
                        No users match your search or filters.
                      </td>
                    </tr>
                  )}

                </tbody>

              </table>

            </div>

            <AdminPagination
              page={page}
              totalPages={Math.max(1, Math.ceil(total / PAGE_SIZE))}
              total={total}
              label="users"
              onPageChange={setPage}
            />

          </section>


        </div>

      {/* USER DETAILS MODAL */}
      {selectedUser && (
        <div
          className="user-modal-overlay"
          onClick={() => setSelectedUser(null)}
        >
          <div
            className="user-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="user-modal-header">
              <div>
                <h2>User Profile</h2>
                <p>Registered account information</p>
              </div>
              <button onClick={() => setSelectedUser(null)}>×</button>
            </div>

            <div className="user-profile-heading">
              <div className="user-large-avatar">
                {selectedUser.fullName.charAt(0)}
              </div>
              <div>
                <h3>{selectedUser.fullName}</h3>
                <p>@{selectedUser.username}</p>
                <span className={`status-badge ${selectedUser.status.toLowerCase()}`}>
                  {selectedUser.status}
                </span>
              </div>
            </div>

            <div className="user-detail-grid">
              <div>
                <small>Email Address</small>
                <strong>{selectedUser.email}</strong>
              </div>
              <div>
                <small>Phone Number</small>
                <strong>{selectedUser.phone}</strong>
              </div>
              <div>
                <small>Account Role</small>
                <strong>{selectedUser.role}</strong>
              </div>
              <div>
                <small>Date Joined</small>
                <strong>{selectedUser.joined}</strong>
              </div>
            </div>

            <div className="contribution-panel">
              <h3>Contribution Activity</h3>

              <div className="contribution-stats">
                <div>
                  <strong>{selectedUser.reports}</strong>
                  <small>Total Reports</small>
                </div>
                <div>
                  <strong>{selectedUser.approved}</strong>
                  <small>Approved</small>
                </div>
                <div>
                  <strong>{selectedUser.pending}</strong>
                  <small>Pending</small>
                </div>
                <div>
                  <strong>{selectedUser.rejected}</strong>
                  <small>Rejected</small>
                </div>
              </div>
            </div>

            <div className="user-modal-actions">
              <button
                className="user-edit-button"
                onClick={() => {
                  setEditingUser({ ...selectedUser });
                  setSelectedUser(null);
                }}
              >
                Edit User
              </button>

              <button
                className={
                  selectedUser.status === "Active"
                    ? "user-suspend-button"
                    : "user-activate-button"
                }
                onClick={() => toggleStatus(selectedUser.id)}
              >
                {selectedUser.status === "Active"
                  ? "Suspend Account"
                  : "Activate Account"}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* EDIT USER MODAL */}
      {editingUser && (
        <div
          className="user-modal-overlay"
          onClick={() => setEditingUser(null)}
        >
          <form
            className="user-modal edit-user-modal"
            onSubmit={saveUser}
            onClick={(e) => e.stopPropagation()}
          >

            <div className="user-modal-header">
              <div>
                <h2>Edit User</h2>
                <p>Update the user's account information.</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
              >
                ×
              </button>
            </div>

            <label>Full Name</label>
            <input
              value={editingUser.fullName}
              onChange={(e) =>
                setEditingUser({
                  ...editingUser,
                  fullName: e.target.value,
                })
              }
              required
            />

            <label>Username</label>
            <input
              value={editingUser.username}
              readOnly
              aria-readonly="true"
            />
            <small className="user-field-hint">
              Usernames cannot be changed.
            </small>

            <label>Email Address</label>
            <input
              type="email"
              value={editingUser.email}
              onChange={(e) =>
                setEditingUser({
                  ...editingUser,
                  email: e.target.value,
                })
              }
            />

            <label>Phone Number</label>
            <input
              value={editingUser.phone}
              onChange={(e) =>
                setEditingUser({
                  ...editingUser,
                  phone: e.target.value,
                })
              }
              required
            />

            <label>Account Role</label>
            <select
              value={editingUser.role}
              onChange={(e) =>
                setEditingUser({
                  ...editingUser,
                  role: e.target.value,
                })
              }
            >
              <option value="Shopper">Shopper</option>
              <option value="Contributor">Contributor</option>
            </select>

            <div className="edit-form-actions">
              <button
                type="button"
                className="user-cancel-button"
                onClick={() => setEditingUser(null)}
              >
                Cancel
              </button>
              <button type="submit" className="user-save-button">
                Save Changes
              </button>
            </div>

          </form>
        </div>
      )}

    </AdminShell>
  );
}

export default UserManagement;
