
import { useEffect, useState } from 'react';
import {
  API_BASE_URL,
  apiFetch,
  readErrorMessage,
  toList,
} from "../adminApi";
import AdminShell from "../layout/AdminShell";
import AdminPagination from "../components/AdminPagination";
import './pricereportmanagement.css';

const REPORTS_URL = `${API_BASE_URL}/api/price-reports/reports/`;
const REVIEWS_URL = `${API_BASE_URL}/api/price-reports/reviews/`;

const UNIT_LABELS = {
  KG: 'kg',
  GRAM: 'g',
  LITRE: 'litre',
  ML: 'ml',
  PIECE: 'piece',
  BUNCH: 'bunch',
  PACKET: 'packet',
};

const titleCase = (value) =>
  value ? value.charAt(0) + value.slice(1).toLowerCase() : '';

const reportReference = (id) => `PR-${String(id).padStart(3, '0')}`;

const mapReport = (report) => ({
  rawId: report.id,
  id: reportReference(report.id),
  commodity: report.commodity_name,
  category: report.category_name,
  contributor: report.user_name,
  email: report.user_email || '—',
  market: report.market_name,
  price: Number(report.price),
  unit: UNIT_LABELS[report.unit] || report.unit,
  dateObserved: report.date_observed,
  dateSubmitted: report.submitted_at
    ? report.submitted_at.slice(0, 10)
    : '',
  notes: report.notes || '',
  status: titleCase(report.status),
  images: [],
  reviewHistory: [],
});

const mapReviewHistory = (review) => ({
  administrator: review.admin_name,
  decision: titleCase(review.decision),
  comments: review.comments || 'No comment provided.',
  date: review.reviewed_at
    ? new Date(review.reviewed_at).toLocaleString('en-KE', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—',
});

const PAGE_SIZE = 10;

const fetchReports = async ({
  page = 1,
  search = '',
  status = 'All',
  category = 'All',
  market = 'All',
  date = '',
} = {}) => {
  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('page_size', String(PAGE_SIZE));

  if (search) params.set('search', search);
  if (status !== 'All') params.set('status', status.toUpperCase());
  if (category !== 'All') params.set('category', category);
  if (market !== 'All') params.set('market', market);
  if (date) params.set('date', date);

  const response = await apiFetch(`${REPORTS_URL}?${params.toString()}`);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(readErrorMessage(data, response.status));
  }

  return {
    rows: toList(data).map(mapReport),
    count: typeof data?.count === 'number' ? data.count : toList(data).length,
  };
};

const fetchReportStats = async () => {
  const response = await apiFetch(`${API_BASE_URL}/api/analytics/reports/`);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(readErrorMessage(data, response.status));
  }

  return data;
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

const fetchReportDetails = async (report) => {
  const [detailResponse, reviewsResponse] = await Promise.all([
    apiFetch(`${REPORTS_URL}${report.rawId}/`),
    apiFetch(`${REVIEWS_URL}?report=${report.rawId}`),
  ]);

  const detail = await detailResponse.json().catch(() => null);

  if (!detailResponse.ok) {
    throw new Error(readErrorMessage(detail, detailResponse.status));
  }

  const reviews = await reviewsResponse.json().catch(() => null);

  if (!reviewsResponse.ok) {
    throw new Error(readErrorMessage(reviews, reviewsResponse.status));
  }

  return {
    ...report,
    notes: detail.notes || '',
    images: (detail.images || []).map((image) => image.image),
    reviewHistory: toList(reviews).map(mapReviewHistory),
  };
};

function PriceReportManagement() {
  const [reports, setReports] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [stats, setStats] = useState(null);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [marketOptions, setMarketOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [marketFilter, setMarketFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');

  const [selectedReport, setSelectedReport] = useState(null);
  const [modalType, setModalType] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [imageViewer, setImageViewer] = useState(null);
  const [historyReport, setHistoryReport] = useState(null);

  // Debounce the search box.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;

    fetchReports({
      page,
      search: searchTerm,
      status: statusFilter,
      category: categoryFilter,
      market: marketFilter,
      date: dateFilter,
    })
      .then(({ rows, count }) => {
        if (cancelled) return;
        setReports(rows);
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
  }, [page, searchTerm, statusFilter, categoryFilter, marketFilter, dateFilter]);

  useEffect(() => {
    let cancelled = false;

    Promise.all([fetchReportStats(), fetchFilterOptions()])
      .then(([nextStats, options]) => {
        if (cancelled) return;
        setStats(nextStats);
        setCategoryOptions(options.categories);
        setMarketOptions(options.markets);
      })
      .catch(() => {
        // The table still works if option lists cannot be loaded.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const refreshReports = async () => {
    const { rows, count } = await fetchReports({
      page,
      search: searchTerm,
      status: statusFilter,
      category: categoryFilter,
      market: marketFilter,
      date: dateFilter,
    });

    if (rows.length === 0 && page > 1) {
      setPage(page - 1);
      return;
    }

    setReports(rows);
    setTotal(count);

    try {
      setStats(await fetchReportStats());
    } catch {
      // Keep the previous summary if the refresh fails.
    }
  };

  const totalReports = stats?.total_reports ?? total;
  const pendingReports = stats?.pending_reports ?? 0;
  const approvedReports = stats?.approved_reports ?? 0;
  const rejectedReports = stats?.rejected_reports ?? 0;

  const closeModal = () => {
    setModalType('');
    setSelectedReport(null);
    setRejectionReason('');
    setReviewComment('');
    setReviewError('');
  };

  const openReviewModal = (report, type) => {
    if (report.status !== 'Pending') {
      setSuccessMessage('This report has already been reviewed.');
      return;
    }

    setSelectedReport(report);
    setModalType(type);
    setRejectionReason('');
    setReviewComment('');
    setReviewError('');
  };

  const submitReview = async () => {
    if (!selectedReport) return;

    if (modalType === 'reject' && !rejectionReason.trim()) {
      setReviewError('Please provide a reason for rejecting this report.');
      return;
    }

    const decision = modalType === 'approve' ? 'APPROVED' : 'REJECTED';
    const comments =
      modalType === 'reject'
        ? rejectionReason.trim()
        : reviewComment.trim();

    setSubmitting(true);
    setReviewError('');

    try {
      const response = await apiFetch(
        `${REPORTS_URL}${selectedReport.rawId}/review/`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ decision, comments }),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(readErrorMessage(data, response.status));
      }

      await refreshReports();
      window.dispatchEvent(new Event("admin-data-changed"));
      setSuccessMessage(
        `${selectedReport.id} has been ${
          decision === 'APPROVED' ? 'approved' : 'rejected'
        } successfully.`
      );
      closeModal();
    } catch (err) {
      setReviewError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openDetails = async (report) => {
    setActionError('');

    try {
      const enriched = await fetchReportDetails(report);
      setSelectedReport(enriched);
      setModalType('details');
    } catch (err) {
      setActionError(err.message);
    }
  };

  const openHistory = async (report) => {
    setActionError('');

    try {
      const enriched = await fetchReportDetails(report);
      setHistoryReport(enriched);
      setModalType('history');
    } catch (err) {
      setActionError(err.message);
    }
  };

  const changeImage = (direction) => {
    setImageViewer((previous) => {
      if (!previous) return previous;

      const nextIndex =
        (previous.index + direction + previous.images.length) %
        previous.images.length;

      return { ...previous, index: nextIndex };
    });
  };

  const formatDate = (date) => {
    if (!date) return '—';

    return new Date(`${date}T00:00:00`).toLocaleDateString('en-KE', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearchTerm('');
    setStatusFilter('All');
    setCategoryFilter('All');
    setMarketFilter('All');
    setDateFilter('');
    setPage(1);
  };

  const statusClass = (status) => {
    if (status === 'Approved') return 'pr-status-approved';
    if (status === 'Rejected') return 'pr-status-rejected';
    return 'pr-status-pending';
  };

  return (
    <AdminShell
      title="Price Report Management"
      eyebrow="Administrator workspace"
    >
      {/* Sidebar */}

      {/* Main content */}
        <section className="admin-content pr-content">
          {/* Heading */}
          <div className="pr-heading">
            <div>
              <span className="pr-eyebrow">SUBMISSION MODERATION</span>
              <h1>Price Reports</h1>
              <p>
                Review community-submitted grocery prices and manage their
                approval status.
              </p>
            </div>

            <div className="pr-heading-note">
              <span>✓</span>
              <div>
                <strong>Quality control</strong>
                <small>Verify reports before publication</small>
              </div>
            </div>
          </div>

          {successMessage && (
            <div className="pr-alert">
              <span>✓</span>
              {successMessage}
              <button
                onClick={() => setSuccessMessage('')}
                aria-label="Dismiss message"
              >
                ×
              </button>
            </div>
          )}

          {/* Statistics */}
          <div className="pr-statistics">
            <div className="pr-stat-card">
              <div className="pr-stat-icon pr-total-icon">▤</div>
              <div>
                <span>Total Reports</span>
                <h2>{totalReports}</h2>
                <small>All submissions</small>
              </div>
            </div>

            <div className="pr-stat-card">
              <div className="pr-stat-icon pr-pending-icon">◷</div>
              <div>
                <span>Pending Reports</span>
                <h2>{pendingReports}</h2>
                <small>Awaiting review</small>
              </div>
            </div>

            <div className="pr-stat-card">
              <div className="pr-stat-icon pr-approved-icon">✓</div>
              <div>
                <span>Approved Reports</span>
                <h2>{approvedReports}</h2>
                <small>Accepted submissions</small>
              </div>
            </div>

            <div className="pr-stat-card">
              <div className="pr-stat-icon pr-rejected-icon">×</div>
              <div>
                <span>Rejected Reports</span>
                <h2>{rejectedReports}</h2>
                <small>Declined submissions</small>
              </div>
            </div>
          </div>

          {/* Reports table */}
          <section className="pr-table-section">
            <div className="pr-table-heading">
              <div>
                <h2>Submitted Price Reports</h2>
                <p>Review, verify and manage contributor submissions.</p>
              </div>
              <span className="pr-record-count">
                {total} records
              </span>
            </div>

            {/* Filters */}
            <div className="pr-filters">
              <div className="pr-search">
                <span>⌕</span>
                <input
                  type="text"
                  placeholder="Search ID, commodity, contributor or market..."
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
                  <option value={market.id} key={market.id}>
                    {market.name}
                  </option>
                ))}
              </select>

              <input
                className="pr-date-filter"
                type="date"
                aria-label="Filter by submission date"
                value={dateFilter}
                onChange={(event) => {
                  setDateFilter(event.target.value);
                  setPage(1);
                }}
              />

              <button className="pr-clear-button" onClick={clearFilters}>
                Clear
              </button>
            </div>

            <div className="pr-table-wrapper">
              <table className="pr-table">
                <thead>
                  <tr>
                    <th>REPORT</th>
                    <th>COMMODITY</th>
                    <th>CONTRIBUTOR</th>
                    <th>MARKET</th>
                    <th>PRICE</th>
                    <th>OBSERVED</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan="8" className="pr-empty">
                        Loading price reports…
                      </td>
                    </tr>
                  )}

                  {!loading && error && (
                    <tr>
                      <td colSpan="8" className="pr-empty reports-error">
                        {error}
                      </td>
                    </tr>
                  )}

                  {!loading && actionError && (
                    <tr>
                      <td colSpan="8" className="pr-empty reports-error">
                        {actionError}
                      </td>
                    </tr>
                  )}

                  {!loading && !error && reports.map((report) => (
                      <tr key={report.id}>
                        <td>
                          <strong className="pr-report-id">{report.id}</strong>
                          <small className="pr-submitted-date">
                            Submitted {formatDate(report.dateSubmitted)}
                          </small>
                        </td>

                        <td>
                          <div className="pr-commodity-cell">
                            <strong>{report.commodity}</strong>
                            <small>{report.category}</small>
                          </div>
                        </td>

                        <td>
                          <strong className="pr-contributor">
                            {report.contributor}
                          </strong>
                        </td>

                        <td>{report.market}</td>

                        <td>
                          <strong className="pr-price">
                            KSh {report.price.toLocaleString('en-KE')}
                          </strong>
                          <small className="pr-unit">/ {report.unit}</small>
                        </td>

                        <td>{formatDate(report.dateObserved)}</td>

                        <td>
                          <span className={`pr-status ${statusClass(report.status)}`}>
                            <span />
                            {report.status}
                          </span>
                        </td>

                        <td>
                          <div className="pr-actions">
                            <button
                              className="pr-action-view"
                              onClick={() => openDetails(report)}
                            >
                              View
                            </button>
                            <button
                              className="pr-action-more"
                              onClick={() => openHistory(report)}
                              title="Review history"
                            >
                              History
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  }

                  {!loading && !error && reports.length === 0 && (
                    <tr>
                      <td colSpan="8" className="pr-empty">
                        <span>⌕</span>
                        <strong>No price reports found</strong>
                        <p>Try changing your search or filters.</p>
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
              label="reports"
              onPageChange={setPage}
            />

            <div className="pr-table-footer">
              <span>
                Showing {reports.length} of {total} reports
              </span>
              <span>Price reports are stored in the SokoMart database.</span>
            </div>
          </section>

        </section>
      {/* Report details modal */}
      {modalType === 'details' && selectedReport && (
        <div className="pr-overlay" onClick={closeModal}>
          <div
            className="pr-modal pr-details-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="pr-modal-header">
              <div>
                <span className="pr-eyebrow">SUBMISSION DETAILS</span>
                <h2>Price Report {selectedReport.id}</h2>
                <p>Review the information submitted by the contributor.</p>
              </div>
              <button className="pr-close" onClick={closeModal}>×</button>
            </div>

            <div className="pr-details-banner">
              <div>
                <span>Reported price</span>
                <strong>
                  KSh {selectedReport.price.toLocaleString('en-KE')}
                  <small> / {selectedReport.unit}</small>
                </strong>
              </div>
              <span className={`pr-status ${statusClass(selectedReport.status)}`}>
                <span />
                {selectedReport.status}
              </span>
            </div>

            <div className="pr-detail-grid">
              <div>
                <label>Commodity</label>
                <strong>{selectedReport.commodity}</strong>
              </div>
              <div>
                <label>Category</label>
                <strong>{selectedReport.category}</strong>
              </div>
              <div>
                <label>Contributor</label>
                <strong>{selectedReport.contributor}</strong>
              </div>
              <div>
                <label>Contributor email</label>
                <strong>{selectedReport.email}</strong>
              </div>
              <div>
                <label>Market</label>
                <strong>{selectedReport.market}</strong>
              </div>
              <div>
                <label>Date observed</label>
                <strong>{formatDate(selectedReport.dateObserved)}</strong>
              </div>
              <div>
                <label>Date submitted</label>
                <strong>{formatDate(selectedReport.dateSubmitted)}</strong>
              </div>
              <div>
                <label>Evidence images</label>
                <strong>{selectedReport.images.length} attached</strong>
              </div>
            </div>

            <div className="pr-notes-block">
              <label>Contributor notes</label>
              <p>{selectedReport.notes || 'No additional notes provided.'}</p>
            </div>

            <div className="pr-evidence-section">
              <div>
                <h3>Submission evidence</h3>
                <p>Photographs attached to this price report.</p>
              </div>
              {selectedReport.images.length > 0 ? (
                <div className="pr-evidence-grid">
                  {selectedReport.images.map((image, index) => (
                    <button
                      className="pr-evidence-image"
                      key={`${selectedReport.id}-${index}`}
                      onClick={() => {
                        setModalType('');
                        setImageViewer({
                          reportId: selectedReport.id,
                          images: selectedReport.images,
                          index,
                        });
                      }}
                    >
                      <img src={image} alt={`Evidence ${index + 1}`} />
                      <span>View image ↗</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="pr-no-evidence">
                  No evidence images were attached to this report.
                </div>
              )}
            </div>

            {selectedReport.status === 'Pending' ? (
              <div className="pr-modal-actions">
                <button
                  className="pr-reject-button"
                  onClick={() => openReviewModal(selectedReport, 'reject')}
                >
                  Reject Report
                </button>
                <button
                  className="pr-approve-button"
                  onClick={() => openReviewModal(selectedReport, 'approve')}
                >
                  ✓ Approve Report
                </button>
              </div>
            ) : (
              <div className="pr-reviewed-notice">
                This report has already been reviewed. See its review history
                for the recorded decision.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Approve / reject modal */}
      {(modalType === 'approve' || modalType === 'reject') &&
        selectedReport && (
          <div className="pr-overlay" onClick={closeModal}>
            <div
              className="pr-modal pr-review-modal"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="pr-modal-header">
                <div>
                  <span className="pr-eyebrow">ADMINISTRATIVE REVIEW</span>
                  <h2>
                    {modalType === 'approve'
                      ? 'Approve Price Report'
                      : 'Reject Price Report'}
                  </h2>
                  <p>
                    {selectedReport.id} · {selectedReport.commodity} ·{' '}
                    {selectedReport.market}
                  </p>
                </div>
                <button className="pr-close" onClick={closeModal}>×</button>
              </div>

              {modalType === 'approve' ? (
                <div className="pr-approval-message">
                  <div className="pr-approval-icon">✓</div>
                  <h3>Confirm approval?</h3>
                  <p>
                    This report will be marked as approved and become eligible
                    for public price comparisons.
                  </p>
                  <label htmlFor="pr-approval-comment">
                    Review comment <span>(optional)</span>
                  </label>
                  <textarea
                    id="pr-approval-comment"
                    value={reviewComment}
                    onChange={(event) => setReviewComment(event.target.value)}
                    placeholder="Add an optional review comment..."
                    rows="3"
                  />
                </div>
              ) : (
                <div className="pr-rejection-content">
                  <div className="pr-rejection-warning">
                    <strong>Important:</strong> Rejected reports will not appear
                    in public price comparisons. Provide a clear reason for
                    rejecting this submission.
                  </div>
                  <label htmlFor="pr-rejection-reason">
                    Rejection reason <span>*</span>
                  </label>
                  <textarea
                    id="pr-rejection-reason"
                    value={rejectionReason}
                    onChange={(event) => setRejectionReason(event.target.value)}
                    placeholder="Explain why this price report is being rejected..."
                    rows="5"
                  />
                </div>
              )}

              {reviewError && (
                <p className="pr-review-error">{reviewError}</p>
              )}

              <div className="pr-modal-actions">
                <button className="pr-cancel-button" onClick={closeModal}>
                  Cancel
                </button>
                <button
                  className={
                    modalType === 'approve'
                      ? 'pr-approve-button'
                      : 'pr-reject-button'
                  }
                  onClick={submitReview}
                  disabled={submitting}
                >
                  {submitting
                    ? 'Saving…'
                    : modalType === 'approve'
                    ? 'Confirm Approval'
                    : 'Confirm Rejection'}
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Review history modal */}
      {modalType === 'history' && historyReport && (
        <div className="pr-overlay" onClick={closeModal}>
          <div
            className="pr-modal pr-history-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="pr-modal-header">
              <div>
                <span className="pr-eyebrow">AUDIT TRAIL</span>
                <h2>Review History</h2>
                <p>
                  {historyReport.id} · {historyReport.commodity}
                </p>
              </div>
              <button className="pr-close" onClick={closeModal}>×</button>
            </div>

            {historyReport.reviewHistory.length > 0 ? (
              <div className="pr-history-list">
                {historyReport.reviewHistory.map((review, index) => (
                  <div className="pr-history-item" key={`${historyReport.id}-${index}`}>
                    <div
                      className={`pr-history-marker ${
                        review.decision === 'Approved'
                          ? 'history-approved'
                          : 'history-rejected'
                      }`}
                    >
                      {review.decision === 'Approved' ? '✓' : '×'}
                    </div>
                    <div className="pr-history-body">
                      <div className="pr-history-title">
                        <strong>{review.decision}</strong>
                        <span>{review.date}</span>
                      </div>
                      <p>{review.comments}</p>
                      <small>Reviewed by {review.administrator}</small>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="pr-no-history">
                <span>◷</span>
                <strong>No review history yet</strong>
                <p>This report is still awaiting an administrator decision.</p>
              </div>
            )}

            <div className="pr-modal-actions">
              <button className="pr-cancel-button" onClick={closeModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Evidence image viewer */}
      {imageViewer && (
        <div
          className="pr-image-overlay"
          onClick={() => setImageViewer(null)}
        >
          <div
            className="pr-image-viewer"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="pr-image-viewer-header">
              <div>
                <strong>Report evidence</strong>
                <span>
                  {imageViewer.reportId} · Image {imageViewer.index + 1} of{' '}
                  {imageViewer.images.length}
                </span>
              </div>
              <button onClick={() => setImageViewer(null)}>×</button>
            </div>

            <div className="pr-image-stage">
              {imageViewer.images.length > 1 && (
                <button
                  className="pr-image-arrow"
                  onClick={() => changeImage(-1)}
                  aria-label="Previous image"
                >
                  ‹
                </button>
              )}
              <img
                src={imageViewer.images[imageViewer.index]}
                alt={`Evidence for ${imageViewer.reportId}`}
              />
              {imageViewer.images.length > 1 && (
                <button
                  className="pr-image-arrow"
                  onClick={() => changeImage(1)}
                  aria-label="Next image"
                >
                  ›
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

export default PriceReportManagement;
