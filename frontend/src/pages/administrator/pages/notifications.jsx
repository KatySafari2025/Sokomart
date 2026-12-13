
import { useEffect, useState } from 'react';
import {
  API_BASE_URL,
  apiFetch,
  readErrorMessage,
  toList,
} from "../adminApi";
import AdminShell from "../layout/AdminShell";
import AdminPagination from "../components/AdminPagination";
import './notifications.css';

const NOTIFICATIONS_URL = `${API_BASE_URL}/api/accounts/admin/notifications/`;
const USERS_URL = `${API_BASE_URL}/api/accounts/admin/users/`;

const filterTypes = ['Report Status', 'Price Update', 'Account', 'System', 'General'];
const createTypes = ['General', 'Price Update', 'Account', 'System'];

const TYPE_LABELS = {
  APPROVAL: 'Report Status',
  REJECTION: 'Report Status',
  PRICE_UPDATE: 'Price Update',
  ACCOUNT: 'Account',
  SYSTEM: 'System',
  GENERAL: 'General',
};

const TYPE_VALUES = {
  General: 'GENERAL',
  'Price Update': 'PRICE_UPDATE',
  Account: 'ACCOUNT',
  System: 'SYSTEM',
};

const TYPE_QUERY = {
  'Report Status': 'APPROVAL,REJECTION',
  'Price Update': 'PRICE_UPDATE',
  Account: 'ACCOUNT',
  System: 'SYSTEM',
  General: 'GENERAL',
};

const PAGE_SIZE = 10;

const AUDIENCE_VALUES = {
  'All Users': 'ALL',
  Shopper: 'SHOPPER',
  Contributor: 'CONTRIBUTOR',
  Individual: 'USER',
};

const titleCase = (value) =>
  value ? value.charAt(0) + value.slice(1).toLowerCase() : '';

const mapNotification = (notification) => ({
  id: notification.id,
  reference: `NTF-${String(notification.id).padStart(3, "0")}`,
  recipient:
    notification.user_name || notification.username || 'Unknown user',
  username: notification.username,
  role: titleCase(notification.user_type),
  title: notification.title,
  message: notification.message,
  type: TYPE_LABELS[notification.notification_type] || 'General',
  isRead: notification.is_read,
  createdAt: notification.created_at,
});

const mapRecipient = (user) => ({
  id: String(user.id),
  name: user.full_name || user.username,
  username: user.username,
  role: titleCase(user.user_type),
});

const fetchNotifications = async ({
  page = 1,
  search = '',
  type = 'All',
  status = 'All',
  date = '',
} = {}) => {
  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('page_size', String(PAGE_SIZE));

  if (search) params.set('search', search);
  if (type !== 'All') params.set('notification_type', TYPE_QUERY[type] || type);
  if (status === 'Read') params.set('is_read', 'true');
  if (status === 'Unread') params.set('is_read', 'false');
  if (date) params.set('date', date);

  const response = await apiFetch(`${NOTIFICATIONS_URL}?${params.toString()}`);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(readErrorMessage(data, response.status));
  }

  return {
    rows: toList(data).map(mapNotification),
    count: typeof data?.count === 'number' ? data.count : toList(data).length,
    summary: data?.summary || { total: 0, unread: 0, read: 0, type_count: 0 },
  };
};

const fetchRecipients = async () => {
  const response = await apiFetch(`${USERS_URL}?page_size=100`);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(readErrorMessage(data, response.status));
  }

  return toList(data).map(mapRecipient);
};

const formatDate = (date) =>
  new Date(date).toLocaleString('en-KE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [recipients, setRecipients] = useState([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState({
    total: 0,
    unread: 0,
    read: 0,
    type_count: 0,
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [saving, setSaving] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [viewingNotification, setViewingNotification] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [formError, setFormError] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    message: "",
    type: "System",
    audience: "All Users",
    recipient: "",
  });

  // Debounce the search box so typing does not fire a request per key.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Recipient options for individual notifications.
  useEffect(() => {
    let cancelled = false;

    fetchRecipients()
      .then((people) => {
        if (!cancelled) setRecipients(people);
      })
      .catch(() => {
        // The composer still supports audience-wide sends.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchNotifications({
      page,
      search: searchTerm,
      type: typeFilter,
      status: statusFilter,
      date: dateFilter,
    })
      .then(({ rows, count, summary: nextSummary }) => {
        if (cancelled) return;
        setNotifications(rows);
        setTotal(count);
        setSummary(nextSummary);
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
  }, [page, searchTerm, typeFilter, statusFilter, dateFilter]);

  const refreshNotifications = async () => {
    const { rows, count, summary: nextSummary } = await fetchNotifications({
      page,
      search: searchTerm,
      type: typeFilter,
      status: statusFilter,
      date: dateFilter,
    });

    if (rows.length === 0 && page > 1) {
      setPage(page - 1);
      return;
    }

    setNotifications(rows);
    setTotal(count);
    setSummary(nextSummary);
    window.dispatchEvent(new Event("admin-data-changed"));
  };

  const totalUnread = summary.unread;
  const totalRead = summary.read;
  const uniqueTypes = summary.type_count;

  const allFilteredSelected =
    notifications.length > 0 &&
    notifications.every((item) => selectedIds.includes(item.id));

  const showMessage = (message) => {
    setSuccessMessage(message);
    window.setTimeout(() => setSuccessMessage(''), 3500);
  };

  const resetFilters = () => {
    setSearchInput("");
    setSearchTerm("");
    setTypeFilter("All");
    setStatusFilter("All");
    setDateFilter("");
    setPage(1);
    setSelectedIds([]);
  };

  const toggleSelect = (id) => {
    setSelectedIds((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds((previous) =>
        previous.filter(
          (id) => !notifications.some((item) => item.id === id)
        )
      );
    } else {
      setSelectedIds((previous) => [
        ...new Set([
          ...previous,
          ...notifications.map((item) => item.id),
        ]),
      ]);
    }
  };

  const updateReadState = async (id, isRead) => {
    setActionError('');

    try {
      const response = await apiFetch(`${NOTIFICATIONS_URL}${id}/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_read: isRead }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(readErrorMessage(data, response.status));
      }

      await refreshNotifications();
      setViewingNotification((previous) =>
        previous?.id === id ? { ...previous, isRead } : previous
      );
    } catch (err) {
      setActionError(err.message);
    }
  };

  const markAsRead = (id) => updateReadState(id, true);

  const toggleReadStatus = (id) => {
    const target = notifications.find((item) => item.id === id);
    if (!target) return;

    updateReadState(id, !target.isRead);
  };

  const markAllAsRead = async () => {
    if (totalUnread === 0) return;

    setActionError('');

    try {
      const response = await apiFetch(`${NOTIFICATIONS_URL}bulk-read/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(readErrorMessage(data, response.status));
      }

      await refreshNotifications();
      setViewingNotification((previous) =>
        previous ? { ...previous, isRead: true } : previous
      );
      setSelectedIds([]);
      showMessage('All notifications have been marked as read.');
    } catch (err) {
      setActionError(err.message);
    }
  };

  const markSelectedAsRead = async () => {
    if (selectedIds.length === 0) return;

    setActionError('');

    try {
      const response = await apiFetch(`${NOTIFICATIONS_URL}bulk-read/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(readErrorMessage(data, response.status));
      }

      await refreshNotifications();
      setSelectedIds([]);
      showMessage('Selected notifications marked as read.');
    } catch (err) {
      setActionError(err.message);
    }
  };

  const deleteNotification = async (id) => {
    setActionError('');

    try {
      const response = await apiFetch(`${NOTIFICATIONS_URL}${id}/`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(readErrorMessage(data, response.status));
      }

      await refreshNotifications();
      setSelectedIds((previous) =>
        previous.filter((item) => item !== id)
      );

      if (viewingNotification?.id === id) {
        setViewingNotification(null);
      }

      setConfirmDelete(null);
      showMessage('Notification deleted successfully.');
    } catch (err) {
      setActionError(err.message);
      setConfirmDelete(null);
    }
  };

  const deleteSelected = async () => {
    if (selectedIds.length === 0) return;

    const count = selectedIds.length;
    setActionError('');

    try {
      const response = await apiFetch(`${NOTIFICATIONS_URL}bulk-delete/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(readErrorMessage(data, response.status));
      }

      await refreshNotifications();

      if (selectedIds.includes(viewingNotification?.id)) {
        setViewingNotification(null);
      }

      setSelectedIds([]);
      setConfirmDelete(null);
      showMessage(`${count} notification(s) deleted successfully.`);
    } catch (err) {
      setActionError(err.message);
      setConfirmDelete(null);
    }
  };

  const handleCreateNotification = async (event) => {
    event.preventDefault();
    setFormError('');

    const title = formData.title.trim();
    const message = formData.message.trim();

    if (!title || !message) {
      setFormError('Please provide both a notification title and message.');
      return;
    }

    if (formData.audience === 'Individual' && !formData.recipient) {
      setFormError('Please select a recipient.');
      return;
    }

    const payload = {
      title,
      message,
      notification_type: TYPE_VALUES[formData.type] || 'GENERAL',
      audience: AUDIENCE_VALUES[formData.audience] || 'ALL',
    };

    if (formData.audience === 'Individual') {
      payload.user_id = Number(formData.recipient);
    }

    setSaving(true);

    try {
      const response = await apiFetch(NOTIFICATIONS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(readErrorMessage(data, response.status));
      }

      await refreshNotifications();
      setShowCreateModal(false);
      setFormData({
        title: '',
        message: '',
        type: 'System',
        audience: 'All Users',
        recipient: '',
      });

      resetFilters();
      showMessage(
        `Notification sent to ${data.created} recipient(s).`
      );
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const openDetails = (notification) => {
    setViewingNotification(notification);

    if (!notification.isRead) {
      markAsRead(notification.id);
    }
  };

  const getTypeClass = (type) => {
    switch (type) {
      case 'Report Status':
        return 'type-report';
      case 'Price Update':
        return 'type-price';
      case 'Account':
        return 'type-account';
      default:
        return 'type-system';
    }
  };

  return (
    <AdminShell
      title="Notification Management"
      subtitle="Manage platform notifications and user communication"
    >

        <section className="admin-content notification-content">
          <div className="notification-heading">
            <div>
              <span className="page-eyebrow">COMMUNICATION CENTRE</span>
              <h1>Notifications</h1>
              <p>Keep track of messages sent to SokoMart users.</p>
            </div>

            <button
              className="create-notification-btn"
              onClick={() => {
                setFormError('');
                setShowCreateModal(true);
              }}
            >
              <span>＋</span> Create Notification
            </button>
          </div>

          {successMessage && (
            <div className="notification-success">
              <span>✓</span> {successMessage}
            </div>
          )}

          <div className="notification-stats">
            <div className="notification-stat-card">
              <div className="notification-stat-icon stat-total">▤</div>
              <div>
                <span>Total Notifications</span>
                <h2>{notifications.length}</h2>
                <small>All user notifications</small>
              </div>
            </div>

            <div className="notification-stat-card">
              <div className="notification-stat-icon stat-unread">●</div>
              <div>
                <span>Unread</span>
                <h2>{totalUnread}</h2>
                <small>Awaiting user attention</small>
              </div>
            </div>

            <div className="notification-stat-card">
              <div className="notification-stat-icon stat-read">✓</div>
              <div>
                <span>Read</span>
                <h2>{totalRead}</h2>
                <small>Already viewed</small>
              </div>
            </div>

            <div className="notification-stat-card">
              <div className="notification-stat-icon stat-types">◈</div>
              <div>
                <span>Notification Types</span>
                <h2>{uniqueTypes}</h2>
                <small>Active message categories</small>
              </div>
            </div>
          </div>

          <section className="notification-management-panel">
            <div className="notification-panel-heading">
              <div>
                <h2>All Notifications</h2>
                <p>Search, filter and manage notifications sent to users.</p>
              </div>

              <button
                className="mark-all-btn"
                onClick={markAllAsRead}
                disabled={totalUnread === 0}
              >
                ✓ Mark all as read
              </button>
            </div>

            <div className="notification-filters">
              <div className="notification-search">
                <span>⌕</span>
                <input
                  type="text"
                  placeholder="Search title, recipient, message or ID..."
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                />
              </div>

              <select
                value={typeFilter}
                onChange={(event) => {
                  setTypeFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="All">All types</option>
                {filterTypes.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="All">All statuses</option>
                <option value="Unread">Unread</option>
                <option value="Read">Read</option>
              </select>

              <input
                className="notification-date-filter"
                type="date"
                value={dateFilter}
                onChange={(event) => {
                  setDateFilter(event.target.value);
                  setPage(1);
                }}
                aria-label="Filter by date"
              />

              <button className="reset-filter-btn" onClick={resetFilters}>
                Reset
              </button>
            </div>

            {selectedIds.length > 0 && (
              <div className="bulk-actions">
                <span>{selectedIds.length} notification(s) selected</span>
                <div>
                  <button onClick={markSelectedAsRead}>
                    ✓ Mark as read
                  </button>
                  <button
                    className="bulk-delete-btn"
                    onClick={() => setConfirmDelete({ bulk: true })}
                  >
                    Delete selected
                  </button>
                  <button
                    className="bulk-clear-btn"
                    onClick={() => setSelectedIds([])}
                  >
                    Clear selection
                  </button>
                </div>
              </div>
            )}

            <div className="notification-table-wrapper">
              <table className="notification-table">
                <thead>
                  <tr>
                    <th>
                      <input
                        type="checkbox"
                        checked={allFilteredSelected}
                        onChange={toggleSelectAll}
                        aria-label="Select all filtered notifications"
                      />
                    </th>
                    <th>Notification</th>
                    <th>Recipient</th>
                    <th>Type</th>
                    <th>Date sent</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan="7" className="notification-loading">
                        Loading notifications…
                      </td>
                    </tr>
                  )}

                  {!loading && error && (
                    <tr>
                      <td colSpan="7" className="notification-loading notifications-error">
                        {error}
                      </td>
                    </tr>
                  )}

                  {!loading && actionError && (
                    <tr>
                      <td colSpan="7" className="notification-loading notifications-error">
                        {actionError}
                      </td>
                    </tr>
                  )}

                  {!loading && !error && notifications.map((notification) => (
                    <tr
                      key={notification.id}
                      className={!notification.isRead ? 'unread-row' : ''}
                    >
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(notification.id)}
                          onChange={() => toggleSelect(notification.id)}
                          aria-label={`Select ${notification.id}`}
                        />
                      </td>

                      <td>
                        <div className="notification-title-cell">
                          <span className={`notification-indicator ${!notification.isRead ? 'indicator-unread' : ''}`} />
                          <div>
                            <strong>{notification.title}</strong>
                            <small>{notification.reference}</small>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="recipient-cell">
                          <strong>{notification.recipient}</strong>
                          <small>{notification.role}</small>
                        </div>
                      </td>

                      <td>
                        <span className={`notification-type ${getTypeClass(notification.type)}`}>
                          {notification.type}
                        </span>
                      </td>

                      <td className="notification-date-cell">
                        {formatDate(notification.createdAt)}
                      </td>

                      <td>
                        <span className={`notification-status ${notification.isRead ? 'status-read' : 'status-unread'}`}>
                          {notification.isRead ? 'Read' : 'Unread'}
                        </span>
                      </td>

                      <td>
                        <div className="notification-row-actions">
                          <button
                            title="View details"
                            onClick={() => openDetails(notification)}
                          >
                            View
                          </button>
                          <button
                            title={notification.isRead ? 'Mark unread' : 'Mark read'}
                            onClick={() => toggleReadStatus(notification.id)}
                          >
                            {notification.isRead ? 'Unread' : 'Read'}
                          </button>
                          <button
                            className="notification-delete-action"
                            title="Delete notification"
                            onClick={() => setConfirmDelete(notification)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {!loading && !error && notifications.length === 0 && (
                <div className="notification-empty-state">
                  <div>♧</div>
                  <h3>No notifications found</h3>
                  <p>Try changing your search or filter settings.</p>
                  <button onClick={resetFilters}>Clear filters</button>
                </div>
              )}
            </div>

            <AdminPagination
              page={page}
              totalPages={Math.max(1, Math.ceil(total / PAGE_SIZE))}
              total={total}
              label="notifications"
              onPageChange={setPage}
            />

            <div className="notification-table-footer">
              <span>
                Showing <strong>{notifications.length}</strong> of{' '}
                <strong>{total}</strong> notifications
              </span>
              <span>{totalUnread} unread notification(s)</span>
            </div>
          </section>
        </section>

      {showCreateModal && (
        <div className="notification-modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="notification-modal create-modal" onClick={(event) => event.stopPropagation()}>
            <div className="notification-modal-header">
              <div>
                <span className="page-eyebrow">COMMUNICATION CENTRE</span>
                <h2>Create Notification</h2>
                <p>Compose a message for SokoMart users.</p>
              </div>
              <button onClick={() => setShowCreateModal(false)}>×</button>
            </div>

            <form onSubmit={handleCreateNotification}>
              <label>
                Notification title
                <input
                  type="text"
                  maxLength={150}
                  placeholder="Enter notification title"
                  value={formData.title}
                  onChange={(event) =>
                    setFormData({ ...formData, title: event.target.value })
                  }
                  required
                />
              </label>

              <label>
                Message
                <textarea
                  rows="5"
                  maxLength={1000}
                  placeholder="Write your notification message..."
                  value={formData.message}
                  onChange={(event) =>
                    setFormData({ ...formData, message: event.target.value })
                  }
                  required
                />
                <small className="character-count">
                  {formData.message.length}/1000 characters
                </small>
              </label>

              <div className="notification-form-grid">
                <label>
                  Notification type
                  <select
                    value={formData.type}
                    onChange={(event) =>
                      setFormData({ ...formData, type: event.target.value })
                    }
                  >
                    {createTypes.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Send to
                  <select
                    value={formData.audience}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        audience: event.target.value,
                        recipient: '',
                      })
                    }
                  >
                    <option value="All Users">All users</option>
                    <option value="Shopper">All shoppers</option>
                    <option value="Contributor">All contributors</option>
                    <option value="Individual">Individual user</option>
                  </select>
                </label>
              </div>

              {formData.audience === 'Individual' && (
                <label>
                  Select recipient
                  <select
                    value={formData.recipient}
                    onChange={(event) =>
                      setFormData({ ...formData, recipient: event.target.value })
                    }
                    required
                  >
                    <option value="">Choose a user</option>
                    {recipients.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name} ({user.role})
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {formError && (
                <div className="notification-form-error">{formError}</div>
              )}

              <div className="notification-modal-actions">
                <button
                  type="button"
                  className="notification-cancel-btn"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="notification-submit-btn"
                  disabled={saving}
                >
                  {saving ? 'Sending…' : 'Create Notification'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewingNotification && (
        <div className="notification-modal-overlay" onClick={() => setViewingNotification(null)}>
          <div className="notification-modal detail-modal" onClick={(event) => event.stopPropagation()}>
            <div className="notification-modal-header">
              <div>
                <span className="page-eyebrow">NOTIFICATION DETAILS</span>
                <h2>{viewingNotification.title}</h2>
                <p>{viewingNotification.id}</p>
              </div>
              <button onClick={() => setViewingNotification(null)}>×</button>
            </div>

            <div className="notification-detail-body">
              <div className="notification-detail-badges">
                <span className={`notification-type ${getTypeClass(viewingNotification.type)}`}>
                  {viewingNotification.type}
                </span>
                <span className={`notification-status ${viewingNotification.isRead ? 'status-read' : 'status-unread'}`}>
                  {viewingNotification.isRead ? 'Read' : 'Unread'}
                </span>
              </div>

              <div className="notification-message-box">
                <span>MESSAGE</span>
                <p>{viewingNotification.message}</p>
              </div>

              <div className="notification-detail-grid">
                <div>
                  <small>Recipient</small>
                  <strong>{viewingNotification.recipient}</strong>
                </div>
                <div>
                  <small>Username</small>
                  <strong>{viewingNotification.username}</strong>
                </div>
                <div>
                  <small>User role</small>
                  <strong>{viewingNotification.role}</strong>
                </div>
                <div>
                  <small>Date created</small>
                  <strong>{formatDate(viewingNotification.createdAt)}</strong>
                </div>
              </div>
            </div>

            <div className="notification-modal-actions">
              <button
                className="notification-cancel-btn"
                onClick={() => setViewingNotification(null)}
              >
                Close
              </button>
              <button
                className="notification-submit-btn"
                onClick={() => toggleReadStatus(viewingNotification.id)}
              >
                Mark as {viewingNotification.isRead ? 'unread' : 'read'}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="notification-modal-overlay" onClick={() => setConfirmDelete(null)}>
          <div className="notification-modal confirm-notification-modal" onClick={(event) => event.stopPropagation()}>
            <div className="delete-warning-icon">!</div>
            <h2>
              {confirmDelete.bulk ? 'Delete selected notifications?' : 'Delete notification?'}
            </h2>
            <p>
              {confirmDelete.bulk
                ? `You are about to permanently delete ${selectedIds.length} selected notification(s). This action cannot be undone.`
                : `You are about to delete "${confirmDelete.title}". This action cannot be undone.`}
            </p>

            <div className="notification-modal-actions">
              <button
                className="notification-cancel-btn"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>
              <button
                className="notification-danger-btn"
                onClick={() =>
                  confirmDelete.bulk
                    ? deleteSelected()
                    : deleteNotification(confirmDelete.id)
                }
              >
                Yes, delete
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

export default Notifications;
