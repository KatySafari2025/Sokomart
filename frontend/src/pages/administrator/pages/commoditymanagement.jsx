
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  API_BASE_URL,
  apiFetch,
  readErrorMessage,
  toList,
} from "../adminApi";
import AdminShell from "../layout/AdminShell";
import './commoditymanagement.css';

const COMMODITIES_URL = `${API_BASE_URL}/api/commodities/items/`;
const CATEGORIES_URL = `${API_BASE_URL}/api/commodities/categories/`;

const mapCommodity = (commodity) => ({
  id: commodity.id,
  name: commodity.name,
  description: commodity.description || "",
  category: commodity.category_name,
  categoryId: String(commodity.category),
  image: commodity.image || '',
  is_active: commodity.is_active,
  created_at: commodity.created_at
    ? commodity.created_at.slice(0, 10)
    : '',
});

const fetchCommodities = async () => {
  const response = await apiFetch(COMMODITIES_URL);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(readErrorMessage(data, response.status));
  }

  return toList(data).map(mapCommodity);
};

const fetchCategoryOptions = async () => {
  const response = await apiFetch(CATEGORIES_URL);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(readErrorMessage(data, response.status));
  }

  return toList(data).map((category) => ({
    id: category.id,
    name: category.name,
  }));
};

function CommodityManagement() {
  const [commodities, setCommodities] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);
  const imageInputRef = useRef(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [showModal, setShowModal] = useState(false);
  const [editingCommodity, setEditingCommodity] = useState(null);
  const [viewingCommodity, setViewingCommodity] = useState(null);
  const [commodityToDelete, setCommodityToDelete] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    image: '',
  });

  const [formError, setFormError] = useState('');

  useEffect(() => {
    let cancelled = false;

    Promise.all([fetchCommodities(), fetchCategoryOptions()])
      .then(([rows, categoryRows]) => {
        if (cancelled) return;
        setCommodities(rows);
        setCategories(categoryRows);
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

  const refreshCommodities = async () => {
    const rows = await fetchCommodities();
    setCommodities(rows);
  };

  const refreshCategories = async () => {
    const rows = await fetchCategoryOptions();
    setCategories(rows);
  };

  const filteredCommodities = useMemo(() => {
    return commodities.filter((commodity) => {
      const matchesSearch = commodity.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

      const matchesCategory =
        categoryFilter === 'All' ||
        commodity.category === categoryFilter;

      const matchesStatus =
        statusFilter === 'All' ||
        (statusFilter === 'Active' && commodity.is_active) ||
        (statusFilter === 'Inactive' && !commodity.is_active);

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [commodities, searchTerm, categoryFilter, statusFilter]);

  const activeCount = commodities.filter(
    (commodity) => commodity.is_active
  ).length;

  const inactiveCount = commodities.length - activeCount;

  const representedCategories = new Set(
    commodities.map((commodity) => commodity.category)
  ).size;

  const openAddModal = () => {
    setEditingCommodity(null);
    setImageFile(null);
    setRemoveImage(false);
    setFormData({
      name: '',
      description: '',
      category: '',
      image: '',
    });
    setFormError('');
    setShowModal(true);
  };

  const openEditModal = (commodity) => {
    setEditingCommodity(commodity);
    setImageFile(null);
    setRemoveImage(false);
    setFormData({
      name: commodity.name,
      description: commodity.description,
      category: commodity.categoryId,
      image: commodity.image,
    });
    setFormError('');
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingCommodity(null);
    setImageFile(null);
    setRemoveImage(false);
    setFormError('');
    setFormData({
      name: '',
      description: '',
      category: '',
      image: '',
    });
  };

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFormError('Please select a valid image file.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFormError('Image size must not exceed 5 MB.');
      return;
    }

    const reader = new FileReader();

    reader.onloadend = () => {
      setFormData((previous) => ({
        ...previous,
        image: reader.result,
      }));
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
    const trimmedDescription = formData.description.trim();

    if (!trimmedName || !trimmedDescription || !formData.category) {
      setFormError('Please complete all required fields.');
      return;
    }

    const duplicate = commodities.some(
      (commodity) =>
        commodity.name.toLowerCase() === trimmedName.toLowerCase() &&
        commodity.id !== editingCommodity?.id
    );

    if (duplicate) {
      setFormError('A commodity with this name already exists.');
      return;
    }

    try {
      let options;

      if (imageFile) {
        const payload = new FormData();
        payload.append('name', trimmedName);
        payload.append('description', trimmedDescription);
        payload.append('category', formData.category);
        payload.append('image', imageFile);
        options = { body: payload };
      } else {
        const body = {
          name: trimmedName,
          description: trimmedDescription,
          category: formData.category,
        };

        if (editingCommodity && removeImage) {
          body.image = null;
        }

        options = {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        };
      }

      const response = await apiFetch(
        editingCommodity
          ? `${COMMODITIES_URL}${editingCommodity.id}/`
          : COMMODITIES_URL,
        {
          method: editingCommodity ? 'PATCH' : 'POST',
          ...options,
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(readErrorMessage(data, response.status));
      }

      await refreshCommodities();
      closeModal();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const toggleStatus = async (id) => {
    const target = commodities.find((commodity) => commodity.id === id);
    if (!target) return;

    setActionError('');

    try {
      const response = await apiFetch(`${COMMODITIES_URL}${id}/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !target.is_active }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(readErrorMessage(data, response.status));
      }

      const rows = await fetchCommodities();
      setCommodities(rows);
      setViewingCommodity(
        (previous) =>
          rows.find((commodity) => commodity.id === previous?.id) || null
      );
    } catch (err) {
      setActionError(err.message);
    }
  };

  const confirmDelete = async () => {
    if (!commodityToDelete) return;

    setDeleteError('');

    try {
      const response = await apiFetch(
        `${COMMODITIES_URL}${commodityToDelete.id}/`,
        { method: 'DELETE' }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(readErrorMessage(data, response.status));
      }

      await refreshCommodities();
      await refreshCategories();
      setCommodityToDelete(null);
      setViewingCommodity(null);
    } catch (err) {
      setDeleteError(err.message);
    }
  };

  const formatDate = (date) =>
    new Date(`${date}T00:00:00`).toLocaleDateString('en-KE', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  return (
    <AdminShell
      title="Commodity Management"
      subtitle="Manage grocery products listed on the SokoMart platform."
      actions={
        <div className="admin-search">
          <span>⌕</span>
          <input
            type="text"
            placeholder="Search commodities..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>
      }
    >


      {/* MAIN CONTENT */}

        {/* PAGE CONTENT */}
        <section className="admin-content">

          <div className="dashboard-heading commodity-page-heading">
            <div>
              <p className="commodity-breadcrumb">
                Dashboard / Commodity Management
              </p>
              <h1>Commodity Management</h1>
              <p className="commodity-subtitle">
                Manage grocery products listed on the SokoMart platform.
              </p>
            </div>

            <button
              className="add-commodity-button"
              type="button"
              onClick={openAddModal}
            >
              <span>＋</span> Add Commodity
            </button>
          </div>

          {/* SUMMARY CARDS */}
          <div className="commodity-statistics">

            <div className="commodity-stat-card">
              <div className="commodity-stat-icon">▧</div>
              <div>
                <p>Total Commodities</p>
                <h2>{commodities.length}</h2>
                <small>Registered grocery products</small>
              </div>
            </div>

            <div className="commodity-stat-card">
              <div className="commodity-stat-icon">✓</div>
              <div>
                <p>Active Commodities</p>
                <h2>{activeCount}</h2>
                <small>Available to shoppers</small>
              </div>
            </div>

            <div className="commodity-stat-card">
              <div className="commodity-stat-icon inactive-icon">Ⅱ</div>
              <div>
                <p>Inactive Commodities</p>
                <h2>{inactiveCount}</h2>
                <small>Currently unavailable</small>
              </div>
            </div>

            <div className="commodity-stat-card">
              <div className="commodity-stat-icon">▤</div>
              <div>
                <p>Categories Used</p>
                <h2>{representedCategories}</h2>
                <small>Categories with commodities</small>
              </div>
            </div>

          </div>

          {/* FILTERS */}
          <section className="commodity-list-section">

            <div className="commodity-list-header">
              <div>
                <h2>All Commodities</h2>
                <p>View, update and organise your grocery products.</p>
              </div>

              <span className="commodity-result-count">
                {filteredCommodities.length} results
              </span>
            </div>

            <div className="commodity-filters">

              <div className="commodity-search">
                <span>⌕</span>
                <input
                  type="text"
                  placeholder="Search by commodity name..."
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                aria-label="Filter by category"
              >
                <option value="All">All Categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Filter by status"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>

            </div>

            {/* COMMODITY TABLE */}
            <div className="commodity-table-wrapper">
              <table className="commodity-table">
                <thead>
                  <tr>
                    <th>Commodity</th>
                    <th>Category</th>
                    <th>Date Added</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan="5" className="commodity-empty-state">
                        Loading commodities…
                      </td>
                    </tr>
                  )}

                  {!loading && error && (
                    <tr>
                      <td colSpan="5" className="commodity-empty-state commodities-error">
                        {error}
                      </td>
                    </tr>
                  )}

                  {!loading && actionError && (
                    <tr>
                      <td colSpan="5" className="commodity-empty-state commodities-error">
                        {actionError}
                      </td>
                    </tr>
                  )}

                  {!loading && !error && filteredCommodities.map((commodity) => (
                    <tr key={commodity.id}>

                      <td>
                        <div className="commodity-product-cell">
                          <div className="commodity-thumbnail">
                            {commodity.image ? (
                              <img
                                src={commodity.image}
                                alt={commodity.name}
                              />
                            ) : (
                              <span>
                                {commodity.name.charAt(0).toUpperCase()}
                              </span>
                            )}
                          </div>

                          <div>
                            <strong>{commodity.name}</strong>
                            <small>
                              {commodity.description.length > 48
                                ? `${commodity.description.slice(0, 48)}...`
                                : commodity.description}
                            </small>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="commodity-category-badge">
                          {commodity.category}
                        </span>
                      </td>

                      <td>{formatDate(commodity.created_at)}</td>

                      <td>
                        <span
                          className={`commodity-status ${
                            commodity.is_active ? 'active' : 'inactive'
                          }`}
                        >
                          <span></span>
                          {commodity.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td>
                        <div className="commodity-actions">
                          <button
                            type="button"
                            className="commodity-view-button"
                            onClick={() => setViewingCommodity(commodity)}
                          >
                            View
                          </button>

                          <button
                            type="button"
                            className="commodity-edit-button"
                            onClick={() => openEditModal(commodity)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="commodity-delete-button"
                            onClick={() => {
                              setDeleteError('');
                              setCommodityToDelete(commodity);
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>

                    </tr>
                  ))}

                  {!loading && !error && filteredCommodities.length === 0 && (
                    <tr>
                      <td colSpan="5" className="commodity-empty-state">
                        No commodities found. Try changing your search or filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

          </section>


        </section>
      {/* ADD / EDIT MODAL */}
      {showModal && (
        <div className="commodity-modal-overlay" onClick={closeModal}>
          <div
            className="commodity-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="commodity-modal-header">
              <div>
                <h2>
                  {editingCommodity ? 'Edit Commodity' : 'Add New Commodity'}
                </h2>
                <p>
                  {editingCommodity
                    ? 'Update the commodity information.'
                    : 'Enter the details of the grocery product.'}
                </p>
              </div>

              <button
                type="button"
                className="commodity-modal-close"
                onClick={closeModal}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="commodity-form-group">
                <label htmlFor="commodityName">Commodity Name</label>
                <input
                  id="commodityName"
                  type="text"
                  name="name"
                  placeholder="e.g. Tomatoes"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="commodity-form-group">
                <label htmlFor="commodityCategory">Category</label>
                <select
                  id="commodityCategory"
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={String(category.id)}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="commodity-form-group">
                <label htmlFor="commodityDescription">Description</label>
                <textarea
                  id="commodityDescription"
                  name="description"
                  placeholder="Describe this commodity..."
                  value={formData.description}
                  onChange={handleInputChange}
                  rows="3"
                  required
                />
              </div>

              <div className="commodity-form-group">
                <label htmlFor="commodityImage">Commodity Image</label>
                <input
                  id="commodityImage"
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                />
                <small className="commodity-image-hint">
                  Accepted image formats. Maximum size: 5 MB.
                </small>

                {formData.image && (
                  <div className="commodity-image-preview">
                    <img src={formData.image} alt="Commodity preview" />
                    <button
                      type="button"
                      onClick={() => {
                        setFormData((previous) => ({
                          ...previous,
                          image: '',
                        }));
                        setImageFile(null);
                        setRemoveImage(true);
                        if (imageInputRef.current) {
                          imageInputRef.current.value = '';
                        }
                      }}
                    >
                      Remove image
                    </button>
                  </div>
                )}
              </div>

              {formError && (
                <p className="commodity-form-error">{formError}</p>
              )}

              <div className="commodity-form-actions">
                <button
                  type="button"
                  className="commodity-cancel-button"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="commodity-save-button"
                >
                  {editingCommodity ? 'Save Changes' : 'Add Commodity'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* VIEW COMMODITY MODAL */}
      {viewingCommodity && (
        <div
          className="commodity-modal-overlay"
          onClick={() => setViewingCommodity(null)}
        >
          <div
            className="commodity-modal commodity-details-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="commodity-modal-header">
              <div>
                <h2>Commodity Details</h2>
                <p>Information about this grocery product.</p>
              </div>

              <button
                type="button"
                className="commodity-modal-close"
                onClick={() => setViewingCommodity(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="commodity-details-image">
              {viewingCommodity.image ? (
                <img
                  src={viewingCommodity.image}
                  alt={viewingCommodity.name}
                />
              ) : (
                <span>
                  {viewingCommodity.name.charAt(0).toUpperCase()}
                </span>
              )}
            </div>

            <h3 className="commodity-details-name">
              {viewingCommodity.name}
            </h3>

            <p className="commodity-details-description">
              {viewingCommodity.description}
            </p>

            <div className="commodity-details-grid">
              <div>
                <small>Category</small>
                <strong>{viewingCommodity.category}</strong>
              </div>

              <div>
                <small>Date Added</small>
                <strong>{formatDate(viewingCommodity.created_at)}</strong>
              </div>

              <div>
                <small>Status</small>
                <strong>
                  {viewingCommodity.is_active ? 'Active' : 'Inactive'}
                </strong>
              </div>
            </div>

            <div className="commodity-form-actions">
              <button
                type="button"
                className="commodity-cancel-button"
                onClick={() => setViewingCommodity(null)}
              >
                Close
              </button>

              <button
                type="button"
                className="commodity-edit-button"
                onClick={() => {
                  const selected = commodities.find(
                    (item) => item.id === viewingCommodity.id
                  );
                  setViewingCommodity(null);
                  if (selected) openEditModal(selected);
                }}
              >
                Edit Commodity
              </button>

              <button
                type="button"
                className="commodity-toggle-button"
                onClick={() => toggleStatus(viewingCommodity.id)}
              >
                {viewingCommodity.is_active ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION */}
      {commodityToDelete && (
        <div
          className="commodity-modal-overlay"
          onClick={() => setCommodityToDelete(null)}
        >
          <div
            className="commodity-modal commodity-delete-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="commodity-delete-icon">!</div>

            <h2>Delete Commodity?</h2>

            <p>
              Are you sure you want to delete{' '}
              <strong>{commodityToDelete.name}</strong>?
            </p>

            <p className="commodity-delete-warning">
              This action permanently removes the commodity.
            </p>

            {deleteError && (
              <p className="commodity-delete-warning commodities-error">
                {deleteError}
              </p>
            )}

            <div className="commodity-form-actions">
              <button
                type="button"
                className="commodity-cancel-button"
                onClick={() => setCommodityToDelete(null)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="commodity-confirm-delete-button"
                onClick={confirmDelete}
              >
                Delete Commodity
              </button>
            </div>
          </div>
        </div>
      )}

    </AdminShell>
  );
}

export default CommodityManagement;