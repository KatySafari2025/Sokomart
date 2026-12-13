
import { useEffect, useState } from "react";
import {
  API_BASE_URL,
  apiFetch,
  readErrorMessage,
  toList,
} from "../adminApi";
import AdminShell from "../layout/AdminShell";
import AdminPagination from "../components/AdminPagination";
import './reportimages.css';

const IMAGES_URL = `${API_BASE_URL}/api/price-reports/images/`;

const titleCase = (value) =>
  value ? value.charAt(0) + value.slice(1).toLowerCase() : "";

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

const mapImage = (image) => ({
  id: image.id,
  reportId: `PR-${String(image.report).padStart(3, "0")}`,
  commodity: image.report_commodity,
  category: image.report_category,
  contributor: image.report_contributor,
  market: image.report_market,
  date: formatDate(image.report_submitted_at),
  status: titleCase(image.report_status),
  url: image.image,
  description: image.report_notes || "No description was provided for this report.",
});

const PAGE_SIZE = 10;

const fetchImages = async ({
  page = 1,
  search = "",
  status = "All",
  category = "All",
  market = "All",
} = {}) => {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("page_size", String(PAGE_SIZE));

  if (search) params.set("search", search);
  if (status !== "All") params.set("status", status.toUpperCase());
  if (category !== "All") params.set("category", category);
  if (market !== "All") params.set("market", market);

  const response = await apiFetch(`${IMAGES_URL}?${params.toString()}`);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(readErrorMessage(data, response.status));
  }

  return {
    rows: toList(data).map(mapImage),
    count: typeof data?.count === "number" ? data.count : toList(data).length,
    summary: data?.summary || {
      total: 0,
      pending: 0,
      reports_with_images: 0,
    },
  };
};

const fetchFilterOptions = async () => {
  const [categoriesResponse, marketsResponse] = await Promise.all([
    apiFetch(`${API_BASE_URL}/api/commodities/categories/`),
    apiFetch(`${API_BASE_URL}/api/markets/markets/`),
  ]);

  const categories = await categoriesResponse.json().catch(() => null);
  const markets = await marketsResponse.json().catch(() => null);

  return {
    categories: toList(categories).map((item) => ({
      id: String(item.id),
      name: item.name,
    })),
    markets: toList(markets).map((item) => ({
      id: String(item.id),
      name: item.name,
    })),
  };
};

function ReportImages() {
  const [images, setImages] = useState([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState({
    total: 0,
    pending: 0,
    reports_with_images: 0,
  });
  const [page, setPage] = useState(1);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [marketOptions, setMarketOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [marketFilter, setMarketFilter] = useState("All");
  const [selectedImage, setSelectedImage] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [notice, setNotice] = useState("");

  // Debounce the search box.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;

    fetchImages({
      page,
      search,
      status: statusFilter,
      category: categoryFilter,
      market: marketFilter,
    })
      .then(({ rows, count, summary: nextSummary }) => {
        if (cancelled) return;
        setImages(rows);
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
  }, [page, search, statusFilter, categoryFilter, marketFilter]);

  useEffect(() => {
    let cancelled = false;

    fetchFilterOptions()
      .then((options) => {
        if (cancelled) return;
        setCategoryOptions(options.categories);
        setMarketOptions(options.markets);
      })
      .catch(() => {
        // Filters still work with the defaults.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const refreshImages = async () => {
    const { rows, count, summary: nextSummary } = await fetchImages({
      page,
      search,
      status: statusFilter,
      category: categoryFilter,
      market: marketFilter,
    });

    if (rows.length === 0 && page > 1) {
      setPage(page - 1);
      return;
    }

    setImages(rows);
    setTotal(count);
    setSummary(nextSummary);
  };

  const totalImages = summary.total;
  const reportsWithImages = summary.reports_with_images;
  const pendingImages = summary.pending;

  const openImage = (image) => {
    setSelectedImage(image);
  };

  const closeImage = () => {
    setSelectedImage(null);
  };

  const navigateImage = (direction) => {
    if (!selectedImage || images.length === 0) return;

    const currentIndex = images.findIndex(
      (image) => image.id === selectedImage.id
    );

    const nextIndex =
      (currentIndex + direction + images.length) %
      images.length;

    setSelectedImage(images[nextIndex]);
  };

  const confirmImageRemoval = async () => {
    if (!deleteTarget) return;

    setActionError("");

    try {
      const response = await apiFetch(`${IMAGES_URL}${deleteTarget.id}/`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(readErrorMessage(data, response.status));
      }

      if (selectedImage?.id === deleteTarget.id) {
        setSelectedImage(null);
      }

      await refreshImages();
      setNotice(`Image attached to ${deleteTarget.reportId} was removed.`);
      setDeleteTarget(null);
    } catch (err) {
      setDeleteTarget(null);
      setActionError(err.message);
    }
  };

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatusFilter("All");
    setCategoryFilter("All");
    setMarketFilter("All");
    setPage(1);
  };

  return (
    <AdminShell
      title="Report Images"
      eyebrow="Administrator /"
      pageClassName="report-images-page"
    >

        <section className="admin-content">
          <div className="report-images-heading">
            <div>
              <p className="page-eyebrow">CONTENT MODERATION</p>
              <h1>Report Images Management</h1>
              <p>
                Review and manage evidence images submitted with grocery
                price reports.
              </p>
            </div>
          </div>

          {notice && (
            <div className="image-notice">
              <span>{notice}</span>
              <button onClick={() => setNotice('')}>×</button>
            </div>
          )}

          {error && (
            <div className="image-notice image-notice-error">
              <span>{error}</span>
            </div>
          )}

          {actionError && (
            <div className="image-notice image-notice-error">
              <span>{actionError}</span>
            </div>
          )}

          <div className="image-statistics">
            <div className="image-stat-card">
              <div className="image-stat-icon green">▣</div>
              <div>
                <span>Total Images</span>
                <h2>{totalImages}</h2>
                <small>Available evidence images</small>
              </div>
            </div>

            <div className="image-stat-card">
              <div className="image-stat-icon beige">▤</div>
              <div>
                <span>Reports with Images</span>
                <h2>{reportsWithImages}</h2>
                <small>Unique reports with evidence</small>
              </div>
            </div>

            <div className="image-stat-card">
              <div className="image-stat-icon orange">◷</div>
              <div>
                <span>Pending Image Reviews</span>
                <h2>{pendingImages}</h2>
                <small>Images linked to pending reports</small>
              </div>
            </div>
          </div>

          <section className="image-gallery-section">
            <div className="gallery-heading">
              <div>
                <h2>Evidence Gallery</h2>
                <p>Browse images attached to submitted price reports.</p>
              </div>
              <span className="gallery-count">
                {total} images
              </span>
            </div>

            <div className="image-filters">
              <div className="image-search">
                <span>⌕</span>
                <input
                  type="text"
                  placeholder="Search report, commodity, contributor..."
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                />
              </div>

              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="All">All statuses</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(event) => {
                  setCategoryFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="All">All categories</option>
                {categoryOptions.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>

              <select
                value={marketFilter}
                onChange={(event) => {
                  setMarketFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="All">All markets</option>
                {marketOptions.map((market) => (
                  <option key={market.id} value={market.id}>
                    {market.name}
                  </option>
                ))}
              </select>

              <button className="reset-image-filters" onClick={resetFilters}>
                Reset
              </button>
            </div>

            <div className="evidence-gallery">
              {loading && (
                <p className="gallery-status">Loading evidence images…</p>
              )}

              {!loading && !error && images.map((image) => (
                  <article className="evidence-card" key={image.id}>
                    <button
                      className="evidence-image-button"
                      onClick={() => openImage(image)}
                      title="View image"
                    >
                      <img src={image.url} alt={image.commodity} />
                      <span className="image-view-overlay">View image</span>
                    </button>

                    <div className="evidence-card-content">
                      <div className="evidence-card-title">
                        <div>
                          <h3>{image.commodity}</h3>
                          <span>{image.reportId}</span>
                        </div>
                        <span
                          className={`image-status ${image.status.toLowerCase()}`}
                        >
                          {image.status}
                        </span>
                      </div>

                      <div className="evidence-meta">
                        <p><span>Contributor</span>{image.contributor}</p>
                        <p><span>Market</span>{image.market}</p>
                        <p><span>Date submitted</span>{image.date}</p>
                      </div>

                      <div className="evidence-card-actions">
                        <button
                          className="view-evidence-button"
                          onClick={() => openImage(image)}
                        >
                          View details
                        </button>
                        <button
                          className="remove-evidence-button"
                          onClick={() => setDeleteTarget(image)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </article>
                ))}

              {!loading && !error && images.length === 0 && (
                <div className="empty-gallery">
                  <span>▣</span>
                  <h3>No images found</h3>
                  <p>
                    No evidence images match your search or selected filters.
                  </p>
                  <button onClick={resetFilters}>Clear filters</button>
                </div>
              )}
            </div>

            <AdminPagination
              page={page}
              totalPages={Math.max(1, Math.ceil(total / PAGE_SIZE))}
              total={total}
              label="images"
              onPageChange={setPage}
            />
          </section>
        </section>

      {selectedImage && (
        <div className="image-modal-backdrop" onClick={closeImage}>
          <div
            className="image-viewer-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="image-viewer-header">
              <div>
                <span>REPORT EVIDENCE</span>
                <h2>{selectedImage.commodity} · {selectedImage.reportId}</h2>
              </div>
              <button onClick={closeImage} aria-label="Close viewer">×</button>
            </div>

            <div className="image-viewer-body">
              <button
                className="image-navigation previous"
                onClick={() => navigateImage(-1)}
                aria-label="Previous image"
              >
                ‹
              </button>

              <img
                src={selectedImage.url}
                alt={`${selectedImage.commodity} evidence`}
              />

              <button
                className="image-navigation next"
                onClick={() => navigateImage(1)}
                aria-label="Next image"
              >
                ›
              </button>
            </div>

            <div className="image-viewer-details">
              <div>
                <p><span>Contributor</span>{selectedImage.contributor}</p>
                <p><span>Market</span>{selectedImage.market}</p>
                <p><span>Category</span>{selectedImage.category}</p>
                <p><span>Date submitted</span>{selectedImage.date}</p>
              </div>
              <div>
                <span
                  className={`image-status ${selectedImage.status.toLowerCase()}`}
                >
                  {selectedImage.status}
                </span>
                <p className="image-description">
                  {selectedImage.description}
                </p>
                <a
                  className="linked-report-button"
                  href="/admin/price-reports"
                  title="Open Price Report Management"
                >
                  Go to Price Reports ↗
                </a>
              </div>
            </div>

            <div className="image-viewer-footer">
              <button
                className="remove-evidence-button"
                onClick={() => setDeleteTarget(selectedImage)}
              >
                Remove this image
              </button>
              <button className="close-viewer-button" onClick={closeImage}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="image-modal-backdrop"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="delete-image-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="delete-image-icon">!</div>
            <h2>Remove evidence image?</h2>
            <p>
              Are you sure you want to remove this image attached to report
              <strong> {deleteTarget.reportId}</strong>? This action cannot
              be undone.
            </p>
            <p className="delete-image-note">
              The associated price report will not be deleted.
            </p>
            <div className="delete-image-actions">
              <button
                className="cancel-delete-button"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                className="confirm-delete-button"
                onClick={confirmImageRemoval}
              >
                Yes, remove image
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

export default ReportImages;