
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  API_BASE_URL,
  apiFetch,
  readErrorMessage,
  toList,
} from "../adminApi";
import AdminShell from "../layout/AdminShell";
import './marketmanagement.css';

const MARKETS_URL = `${API_BASE_URL}/api/markets/markets/`;

const mapMarket = (market) => ({
  id: market.id,
  name: market.name,
  county: market.county || 'Kilifi',
  location: market.location,
  description: market.description || "",
  image: market.image || '',
  isActive: market.is_active,
  reports: market.report_count ?? 0,
  dateAdded: market.created_at ? market.created_at.slice(0, 10) : '',
});

const fetchMarkets = async () => {
  const response = await apiFetch(MARKETS_URL);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(readErrorMessage(data, response.status));
  }

  return toList(data).map(mapMarket);
};

const emptyForm = {
  name: '',
  county: 'Kilifi',
  location: '',
  description: '',
  image: '',
};

function MarketManagement() {
  const [markets, setMarkets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [showModal, setShowModal] = useState(false);
  const [editingMarket, setEditingMarket] = useState(null);
  const [viewingMarket, setViewingMarket] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [imageName, setImageName] = useState('');
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [confirmDelete, setConfirmDelete] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    fetchMarkets()
      .then((rows) => {
        if (cancelled) return;
        setMarkets(rows);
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
  }, []);

  const refreshMarkets = async () => {
    const rows = await fetchMarkets();
    setMarkets(rows);
  };

  const totalMarkets = markets.length;
  const activeMarkets = markets.filter((market) => market.isActive).length;
  const inactiveMarkets = totalMarkets - activeMarkets;
  const totalReports = markets.reduce(
    (total, market) => total + market.reports,
    0
  );

  const filteredMarkets = useMemo(() => {
    return markets.filter((market) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        market.name.toLowerCase().includes(search) ||
        market.location.toLowerCase().includes(search) ||
        market.county.toLowerCase().includes(search);

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && market.isActive) ||
        (statusFilter === 'inactive' && !market.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [markets, searchTerm, statusFilter]);

  const openAddModal = () => {
    setEditingMarket(null);
    setFormData(emptyForm);
    setImageName('');
    setImageFile(null);
    setRemoveImage(false);
    setFormError('');
    setShowModal(true);
  };

  const openEditModal = (market) => {
    setEditingMarket(market);
    setFormData({
      name: market.name,
      county: market.county,
      location: market.location,
      description: market.description,
      image: market.image,
    });
    setImageName('');
    setImageFile(null);
    setRemoveImage(false);
    setFormError('');
    setShowModal(true);
    setViewingMarket(null);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingMarket(null);
    setFormData(emptyForm);
    setImageName('');
    setImageFile(null);
    setRemoveImage(false);
    setFormError('');
  };

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleImageChange = (event) => {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFormError('Please select a valid image file.');
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFormError('Image size must not exceed 5 MB.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onloadend = () => {
      setFormData((previous) => ({
        ...previous,
        image: reader.result,
      }));
      setImageName(file.name);
      setImageFile(file);
      setRemoveImage(false);
      setFormError('');
    };

    reader.readAsDataURL(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const trimmedName = formData.name.trim();
    const trimmedLocation = formData.location.trim();

    if (!trimmedName || !trimmedLocation) {
      setFormError('Market name and location are required.');
      return;
    }

    const duplicate = markets.some(
      (market) =>
        market.name.toLowerCase() === trimmedName.toLowerCase() &&
        market.id !== editingMarket?.id
    );

    if (duplicate) {
      setFormError('A market with this name already exists.');
      return;
    }

    try {
      let options;

      if (imageFile) {
        const payload = new FormData();
        payload.append('name', trimmedName);
        payload.append('county', formData.county.trim() || 'Kilifi');
        payload.append('location', trimmedLocation);
        payload.append('description', formData.description.trim());
        payload.append('image', imageFile);
        options = { body: payload };
      } else {
        const body = {
          name: trimmedName,
          county: formData.county.trim() || 'Kilifi',
          location: trimmedLocation,
          description: formData.description.trim(),
        };

        if (editingMarket && removeImage) {
          body.image = null;
        }

        options = {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        };
      }

      const response = await apiFetch(
        editingMarket ? `${MARKETS_URL}${editingMarket.id}/` : MARKETS_URL,
        {
          method: editingMarket ? 'PATCH' : 'POST',
          ...options,
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(readErrorMessage(data, response.status));
      }

      await refreshMarkets();
      setSuccessMessage(
        editingMarket
          ? 'Market details updated successfully.'
          : 'New market added successfully.'
      );
      closeModal();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setFormError(err.message);
    }
  };

  const toggleMarketStatus = async (marketId) => {
    const target = markets.find((market) => market.id === marketId);
    if (!target) return;

    setActionError('');

    try {
      const response = await apiFetch(`${MARKETS_URL}${marketId}/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !target.isActive }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(readErrorMessage(data, response.status));
      }

      const rows = await fetchMarkets();
      setMarkets(rows);
      setViewingMarket(
        (previous) =>
          rows.find((market) => market.id === previous?.id) || null
      );
      setSuccessMessage('Market status updated successfully.');
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;

    setDeleteError('');

    try {
      const response = await apiFetch(`${MARKETS_URL}${confirmDelete.id}/`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(readErrorMessage(data, response.status));
      }

      await refreshMarkets();
      setConfirmDelete(null);
      setViewingMarket(null);
      setSuccessMessage('Market deleted successfully.');
    } catch (err) {
      setDeleteError(err.message);
    }
  };

  const formatDate = (date) => {
    if (!date) return '—';

    return new Date(`${date}T00:00:00`).toLocaleDateString('en-KE', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <AdminShell
      title="Market Management"
      eyebrow="Administrator workspace"
    >
      {/* Sidebar */}

      {/* Main content */}
        <section className="admin-content market-content">
          <div className="dashboard-heading market-heading">
            <div>
              <span className="market-eyebrow">LOCATION DIRECTORY</span>
              <h1>Manage Markets</h1>
              <p>
                Manage the markets where shoppers compare prices and
                contributors submit grocery price reports.
              </p>
            </div>

            <button className="market-primary-button" onClick={openAddModal}>
              <span>＋</span> Add New Market
            </button>
          </div>

          {successMessage && (
            <div className="market-alert">
              <span>✓</span>
              {successMessage}
              <button onClick={() => setSuccessMessage('')} aria-label="Dismiss">
                ×
              </button>
            </div>
          )}

          {/* Statistics */}
          <div className="market-statistics">
            <div className="market-stat-card">
              <div className="market-stat-icon green-icon">⌖</div>
              <div>
                <span>Total Markets</span>
                <h2>{totalMarkets}</h2>
                <small>Registered locations</small>
              </div>
            </div>

            <div className="market-stat-card">
              <div className="market-stat-icon active-icon">✓</div>
              <div>
                <span>Active Markets</span>
                <h2>{activeMarkets}</h2>
                <small>Accepting price reports</small>
              </div>
            </div>

            <div className="market-stat-card">
              <div className="market-stat-icon inactive-icon">Ⅱ</div>
              <div>
                <span>Inactive Markets</span>
                <h2>{inactiveMarkets}</h2>
                <small>Not accepting submissions</small>
              </div>
            </div>

            <div className="market-stat-card">
              <div className="market-stat-icon reports-icon">▤</div>
              <div>
                <span>Total Price Reports</span>
                <h2>{totalReports}</h2>
                <small>Across all markets</small>
              </div>
            </div>
          </div>

          {/* Market table */}
          <section className="market-table-section">
            <div className="market-table-heading">
              <div>
                <h2>All Markets</h2>
                <p>View and manage registered market locations.</p>
              </div>
              <span className="market-count">
                {filteredMarkets.length} {filteredMarkets.length === 1 ? 'market' : 'markets'}
              </span>
            </div>

            <div className="market-toolbar">
              <div className="market-search">
                <span>⌕</span>
                <input
                  type="text"
                  placeholder="Search market name or location..."
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                />
              </div>

              <select
                className="market-filter"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div className="market-table-wrapper">
              <table className="market-table">
                <thead>
                  <tr>
                    <th>MARKET</th>
                    <th>LOCATION</th>
                    <th>COUNTY</th>
                    <th>PRICE REPORTS</th>
                    <th>DATE ADDED</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan="7" className="market-empty">
                        Loading markets…
                      </td>
                    </tr>
                  )}

                  {!loading && error && (
                    <tr>
                      <td colSpan="7" className="market-empty markets-error">
                        {error}
                      </td>
                    </tr>
                  )}

                  {!loading && actionError && (
                    <tr>
                      <td colSpan="7" className="market-empty markets-error">
                        {actionError}
                      </td>
                    </tr>
                  )}

                  {!loading && !error && filteredMarkets.map((market) => (
                      <tr key={market.id}>
                        <td>
                          <div className="market-name-cell">
                            <div className="market-thumbnail">
                              {market.image ? (
                                <img src={market.image} alt={market.name} />
                              ) : (
                                <span>⌖</span>
                              )}
                            </div>
                            <strong>{market.name}</strong>
                          </div>
                        </td>
                        <td>{market.location}</td>
                        <td>{market.county}</td>
                        <td>
                          <span className="report-count">{market.reports}</span>
                        </td>
                        <td>{formatDate(market.dateAdded)}</td>
                        <td>
                          <span
                            className={`market-status ${
                              market.isActive ? 'status-active' : 'status-inactive'
                            }`}
                          >
                            <span />
                            {market.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td>
                          <div className="market-actions">
                            <button
                              className="market-action view-action"
                              title="View market"
                              onClick={() => setViewingMarket(market)}
                            >
                              View
                            </button>
                            <button
                              className="market-action edit-action"
                              title="Edit market"
                              onClick={() => openEditModal(market)}
                            >
                              Edit
                            </button>
                            {/* <button
                              className="market-action delete-action"
                              title={
                                market.reports > 0
                                  ? 'Cannot delete a market with price reports'
                                  : 'Delete market'
                              }
                              onClick={() => {
                               setDeleteError('');
                               setConfirmDelete(market);
                             }}
                              disabled={market.reports > 0}
                            >
                              Delete
                            </button> */}

                            <button
                               className="market-action delete-action"
                               title="Delete market"
                               onClick={() => setConfirmDelete(market)}
                            >
                               Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  }

                  {!loading && !error && filteredMarkets.length === 0 && (
                    <tr>
                      <td colSpan="7" className="market-empty">
                        <span>⌕</span>
                        <strong>No markets found</strong>
                        <p>Try changing your search or status filter.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

        </section>
      {/* Add / Edit modal */}
      {showModal && (
        <div className="market-modal-overlay" onClick={closeModal}>
          <div
            className="market-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="market-modal-header">
              <div>
                <span className="market-eyebrow">MARKET DIRECTORY</span>
                <h2>{editingMarket ? 'Edit Market' : 'Add New Market'}</h2>
                <p>
                  {editingMarket
                    ? 'Update the information for this market.'
                    : 'Enter the details of the new market location.'}
                </p>
              </div>
              <button className="market-close-button" onClick={closeModal}>
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="market-form-grid">
                <div className="market-form-group">
                  <label htmlFor="market-name">Market Name *</label>
                  <input
                    id="market-name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="e.g. Kilifi Market"
                    required
                  />
                </div>

                <div className="market-form-group">
                  <label htmlFor="market-county">County *</label>
                  <input
                    id="market-county"
                    name="county"
                    value={formData.county}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="market-form-group full-width">
                  <label htmlFor="market-location">Location *</label>
                  <input
                    id="market-location"
                    name="location"
                    value={formData.location}
                    onChange={handleInputChange}
                    placeholder="e.g. Kilifi Town"
                    required
                  />
                </div>

                <div className="market-form-group full-width">
                  <label htmlFor="market-description">Description</label>
                  <textarea
                    id="market-description"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    placeholder="Write a short description of this market..."
                    rows="4"
                  />
                </div>

                <div className="market-form-group full-width">
                  <label>Market Image</label>
                  <div className="market-upload-area">
                    {formData.image ? (
                      <div className="market-image-preview">
                        <img src={formData.image} alt="Market preview" />
                        <div>
                          <strong>{imageName || 'Current market image'}</strong>
                          <button
                            type="button"
                            onClick={() => {
                              setFormData((previous) => ({
                                ...previous,
                                image: '',
                              }));
                              setImageName('');
                              setImageFile(null);
                              setRemoveImage(true);
                              if (fileInputRef.current) {
                                fileInputRef.current.value = '';
                              }
                            }}
                          >
                            Remove image
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="market-upload-button"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <span>＋</span>
                        <strong>Upload market image</strong>
                        <small>PNG, JPG or WEBP · Maximum 5 MB</small>
                      </button>
                    )}

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      hidden
                    />
                  </div>
                </div>
              </div>

              {formError && <p className="market-form-error">{formError}</p>}

              <div className="market-modal-actions">
                <button
                  type="button"
                  className="market-secondary-button"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="market-primary-button">
                  {editingMarket ? 'Save Changes' : 'Add Market'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View details modal */}
      {viewingMarket && (
        <div
          className="market-modal-overlay"
          onClick={() => setViewingMarket(null)}
        >
          <div
            className="market-modal market-details-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="market-modal-header">
              <div>
                <span className="market-eyebrow">MARKET INFORMATION</span>
                <h2>Market Details</h2>
                <p>Review this market's information and activity.</p>
              </div>
              <button
                className="market-close-button"
                onClick={() => setViewingMarket(null)}
              >
                ×
              </button>
            </div>

            <div className="market-details-image">
              {viewingMarket.image ? (
                <img src={viewingMarket.image} alt={viewingMarket.name} />
              ) : (
                <span>⌖</span>
              )}
            </div>

            <div className="market-details-title">
              <div>
                <h3>{viewingMarket.name}</h3>
                <p>{viewingMarket.location}, {viewingMarket.county} County</p>
              </div>
              <span
                className={`market-status ${
                  viewingMarket.isActive ? 'status-active' : 'status-inactive'
                }`}
              >
                <span />
                {viewingMarket.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>

            <div className="market-details-stats">
              <div>
                <span>Price reports</span>
                <strong>{viewingMarket.reports}</strong>
              </div>
              <div>
                <span>Date added</span>
                <strong>{formatDate(viewingMarket.dateAdded)}</strong>
              </div>
            </div>

            <div className="market-description-block">
              <label>Description</label>
              <p>{viewingMarket.description || 'No description provided.'}</p>
            </div>

            <div className="market-modal-actions">
              <button
                className="market-secondary-button"
                onClick={() => toggleMarketStatus(viewingMarket.id)}
              >
                {viewingMarket.isActive ? 'Deactivate Market' : 'Activate Market'}
              </button>
              <button
                className="market-primary-button"
                onClick={() => openEditModal(viewingMarket)}
              >
                Edit Market
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {confirmDelete && (
        <div
          className="market-modal-overlay"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="market-confirm-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="market-delete-icon">!</div>
            <h2>Delete Market?</h2>
            <p>
              Are you sure you want to delete <strong>{confirmDelete.name}</strong>?
              This action cannot be undone.
            </p>

            {confirmDelete.reports > 0 && (
              <div className="market-delete-warning">
                This market has {confirmDelete.reports} associated price reports.
                It cannot be deleted because those historical records must be
                preserved. Deactivate it instead.
              </div>
            )}

            {deleteError && (
              <div className="market-delete-warning markets-error">
                {deleteError}
              </div>
            )}

            <div className="market-modal-actions">
              <button
                className="market-secondary-button"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>
              <button
                className="market-danger-button"
                onClick={handleDelete}
                disabled={confirmDelete.reports > 0}
              >
                Delete Market
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

export default MarketManagement;
