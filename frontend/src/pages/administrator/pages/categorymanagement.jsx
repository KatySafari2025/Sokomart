
import { useEffect, useMemo, useState } from 'react';
import {
  API_BASE_URL,
  apiFetch,
  readErrorMessage,
  toList,
} from "../adminApi";
import AdminShell from "../layout/AdminShell";
import './categorymanagement.css';

const CATEGORIES_URL = `${API_BASE_URL}/api/commodities/categories/`;

const mapCategory = (category) => ({
  id: category.id,
  name: category.name,
  description: category.description || "",
  commodityCount: category.commodity_count ?? 0,
  dateCreated: category.created_at ? category.created_at.slice(0, 10) : '',
});

const fetchCategories = async () => {
  const response = await apiFetch(CATEGORIES_URL);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(readErrorMessage(data, response.status));
  }

  return toList(data).map(mapCategory);
};

function CategoryManagement() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  });
  const [formError, setFormError] = useState('');

  useEffect(() => {
    let cancelled = false;

    fetchCategories()
      .then((rows) => {
        if (cancelled) return;
        setCategories(rows);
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

  const refreshCategories = async () => {
    const rows = await fetchCategories();
    setCategories(rows);
  };

  const filteredCategories = useMemo(() => {
    return categories.filter((category) =>
      category.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [categories, searchTerm]);

  const totalCommodities = categories.reduce(
    (total, category) => total + category.commodityCount,
    0
  );

  const largestCategory = categories.length
    ? categories.reduce((largest, category) =>
        category.commodityCount > largest.commodityCount
          ? category
          : largest
      )
    : null;

  const openAddModal = () => {
    setEditingCategory(null);
    setFormData({ name: '', description: '' });
    setFormError('');
    setShowModal(true);
  };

  const openEditModal = (category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description,
    });
    setFormError('');
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingCategory(null);
    setFormData({ name: '', description: '' });
    setFormError('');
  };

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const trimmedName = formData.name.trim();
    const trimmedDescription = formData.description.trim();

    if (!trimmedName || !trimmedDescription) {
      setFormError('Please provide both a category name and description.');
      return;
    }

    const duplicate = categories.some(
      (category) =>
        category.name.toLowerCase() === trimmedName.toLowerCase() &&
        category.id !== editingCategory?.id
    );

    if (duplicate) {
      setFormError('A category with this name already exists.');
      return;
    }

    try {
      const response = await apiFetch(
        editingCategory
          ? `${CATEGORIES_URL}${editingCategory.id}/`
          : CATEGORIES_URL,
        {
          method: editingCategory ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: trimmedName,
            description: trimmedDescription,
          }),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(readErrorMessage(data, response.status));
      }

      await refreshCategories();
      closeModal();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const confirmDelete = async () => {
    if (!categoryToDelete) return;

    if (categoryToDelete.commodityCount > 0) {
      return;
    }

    setDeleteError('');

    try {
      const response = await apiFetch(
        `${CATEGORIES_URL}${categoryToDelete.id}/`,
        { method: 'DELETE' }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(readErrorMessage(data, response.status));
      }

      await refreshCategories();
      setCategoryToDelete(null);
    } catch (err) {
      setDeleteError(err.message);
    }
  };

  const formatDate = (date) => {
    return new Date(`${date}T00:00:00`).toLocaleDateString('en-KE', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <AdminShell
      title="Category Management"
      eyebrow="Administrator Panel"
      actions={
        <div className="admin-search">
          <span>⌕</span>
          <input
            type="text"
            placeholder="Search categories..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>
      }
    >


      {/* MAIN CONTENT */}

        {/* PAGE CONTENT */}
        <section className="admin-content">

          <div className="dashboard-heading category-page-heading">
            <div>
              <p className="category-breadcrumb">
                Dashboard / Category Management
              </p>
              <h1>Category Management</h1>
              <p className="category-subtitle">
                Organise and manage the grocery categories available on SokoMart.
              </p>
            </div>

            <button
              className="add-category-button"
              type="button"
              onClick={openAddModal}
            >
              <span>＋</span> Add Category
            </button>
          </div>

          {/* SUMMARY CARDS */}
          <div className="category-statistics">

            <div className="category-stat-card">
              <div className="category-stat-icon">▤</div>
              <div>
                <p>Total Categories</p>
                <h2>{categories.length}</h2>
                <small>Available grocery categories</small>
              </div>
            </div>

            <div className="category-stat-card">
              <div className="category-stat-icon">▧</div>
              <div>
                <p>Total Commodities</p>
                <h2>{totalCommodities}</h2>
                <small>Across all categories</small>
              </div>
            </div>

            <div className="category-stat-card">
              <div className="category-stat-icon">★</div>
              <div>
                <p>Largest Category</p>
                <h2 className="largest-category-name">
                  {largestCategory?.name || 'None'}
                </h2>
                <small>
                  {largestCategory
                    ? `${largestCategory.commodityCount} commodities`
                    : 'No commodities yet'}
                </small>
              </div>
            </div>

          </div>

          {/* CATEGORY TABLE */}
          <section className="category-table-section">

            <div className="category-table-header">
              <div>
                <h2>All Categories</h2>
                <p>View and manage the categories in your system.</p>
              </div>

              <span className="category-count">
                {filteredCategories.length} categories
              </span>
            </div>

            <div className="category-search-mobile">
              <input
                type="text"
                placeholder="Search category name..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>

            <div className="category-table-wrapper">
              <table className="category-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Description</th>
                    <th>Commodities</th>
                    <th>Date Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan="5" className="category-empty-state">
                        Loading categories…
                      </td>
                    </tr>
                  )}

                  {!loading && error && (
                    <tr>
                      <td colSpan="5" className="category-empty-state categories-error">
                        {error}
                      </td>
                    </tr>
                  )}

                  {!loading && !error && filteredCategories.map((category) => (
                    <tr key={category.id}>
                      <td>
                        <div className="category-name-cell">
                          <div className="category-letter">
                            {category.name.charAt(0).toUpperCase()}
                          </div>
                          <strong>{category.name}</strong>
                        </div>
                      </td>

                      <td className="category-description-cell">
                        {category.description}
                      </td>

                      <td>
                        <span className="commodity-count-badge">
                          {category.commodityCount}
                        </span>
                      </td>

                      <td>{formatDate(category.dateCreated)}</td>

                      <td>
                        <div className="category-actions">
                          <button
                            type="button"
                            className="category-edit-button"
                            onClick={() => openEditModal(category)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="category-delete-button"
                            onClick={() => {
                              setDeleteError('');
                              setCategoryToDelete(category);
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {!loading && !error && filteredCategories.length === 0 && (
                    <tr>
                      <td colSpan="5" className="category-empty-state">
                        No categories found. Try another search or add a new category.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

          </section>


        </section>
      {/* ADD / EDIT CATEGORY MODAL */}
      {showModal && (
        <div className="category-modal-overlay" onClick={closeModal}>
          <div
            className="category-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="category-modal-header">
              <div>
                <h2>
                  {editingCategory ? 'Edit Category' : 'Add New Category'}
                </h2>
                <p>
                  {editingCategory
                    ? 'Update the category information below.'
                    : 'Enter the details for the new grocery category.'}
                </p>
              </div>

              <button
                type="button"
                className="category-modal-close"
                onClick={closeModal}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="category-form-group">
                <label htmlFor="categoryName">Category Name</label>
                <input
                  id="categoryName"
                  type="text"
                  name="name"
                  placeholder="e.g. Vegetables"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="category-form-group">
                <label htmlFor="categoryDescription">Description</label>
                <textarea
                  id="categoryDescription"
                  name="description"
                  placeholder="Describe the types of commodities in this category..."
                  value={formData.description}
                  onChange={handleInputChange}
                  rows="4"
                  required
                />
              </div>

              {formError && (
                <p className="category-form-error">{formError}</p>
              )}

              <div className="category-form-actions">
                <button
                  type="button"
                  className="category-cancel-button"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button type="submit" className="category-save-button">
                  {editingCategory ? 'Save Changes' : 'Add Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {categoryToDelete && (
        <div
          className="category-modal-overlay"
          onClick={() => setCategoryToDelete(null)}
        >
          <div
            className="category-modal delete-category-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="delete-category-icon">!</div>

            <h2>Delete Category?</h2>

            <p>
              Are you sure you want to delete{' '}
              <strong>{categoryToDelete.name}</strong>?
            </p>

            {categoryToDelete.commodityCount > 0 ? (
              <p className="delete-warning">
                This category currently contains {categoryToDelete.commodityCount}{' '}
                commodities. You cannot delete it while commodities are linked
                to it. Reassign or remove those commodities first.
              </p>
            ) : (
              <p className="delete-warning">
                This action permanently removes the category.
              </p>
            )}

            {deleteError && (
              <p className="delete-warning categories-error">{deleteError}</p>
            )}

            <div className="category-form-actions">
              <button
                type="button"
                className="category-cancel-button"
                onClick={() => setCategoryToDelete(null)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="category-confirm-delete-button"
                onClick={confirmDelete}
                disabled={categoryToDelete.commodityCount > 0}
              >
                Delete Category
              </button>
            </div>
          </div>
        </div>
      )}

    </AdminShell>
  );
}

export default CategoryManagement;
