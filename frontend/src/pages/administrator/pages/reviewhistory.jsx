
import { useEffect, useState } from "react";
import {
  API_BASE_URL,
  apiFetch,
  readErrorMessage,
  toList,
} from "../adminApi";
import AdminShell from "../layout/AdminShell";
import AdminPagination from "../components/AdminPagination";
import "./reviewhistory.css";

const REVIEWS_URL = `${API_BASE_URL}/api/price-reports/reviews/`;

const UNIT_LABELS = {
  KG: "kg",
  GRAM: "g",
  LITRE: "litre",
  ML: "ml",
  PIECE: "piece",
  BUNCH: "bunch",
  PACKET: "packet",
};

const titleCase = (value) =>
  value ? value.charAt(0) + value.slice(1).toLowerCase() : "";

const dateParts = (value) => {
  if (!value) return { label: "—", time: "—", iso: "" };

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return { label: String(value), time: "—", iso: "" };
  }

  return {
    label: parsed.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    time: parsed.toLocaleTimeString("en-KE", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    iso: parsed.toISOString().slice(0, 10),
  };
};

const mapReview = (review) => {
  const submitted = dateParts(review.report_submitted_at);
  const reviewed = dateParts(review.reviewed_at);

  return {
    id: review.id,
    reviewId: `REV-${String(review.id).padStart(3, "0")}`,
    reportId: `PR-${String(review.report).padStart(3, "0")}`,
    commodity: review.report_commodity,
    category: review.report_category,
    contributor: review.report_contributor,
    reviewer: review.admin_name,
    market: review.report_market,
    price: Number(review.report_price),
    unit: UNIT_LABELS[review.report_unit] || review.report_unit,
    decision: titleCase(review.decision),
    comments: review.comments || "No comment provided.",
    submittedDate: submitted.label,
    reviewedDate: reviewed.label,
    reviewedTime: reviewed.time,
    reviewedAt: reviewed.iso,
  };
};

const PAGE_SIZE = 10;

const fetchReviews = async ({
  page = 1,
  pageSize = PAGE_SIZE,
  search = "",
  decision = "All",
  reviewer = "All",
  dateFrom = "",
  dateTo = "",
} = {}) => {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("page_size", String(pageSize));

  if (search) params.set("search", search);
  if (decision !== "All") params.set("decision", decision.toUpperCase());
  if (reviewer !== "All") params.set("reviewer", reviewer);
  if (dateFrom) params.set("date_from", dateFrom);
  if (dateTo) params.set("date_to", dateTo);

  const response = await apiFetch(`${REVIEWS_URL}?${params.toString()}`);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(readErrorMessage(data, response.status));
  }

  return {
    rows: toList(data).map(mapReview),
    count: typeof data?.count === "number" ? data.count : toList(data).length,
    summary: data?.summary || { total: 0, approved: 0, rejected: 0 },
    reviewers: data?.reviewers || [],
  };
};

function ReviewHistory() {
  const [reviews, setReviews] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [summary, setSummary] = useState({
    total: 0,
    approved: 0,
    rejected: 0,
  });
  const [reviewers, setReviewers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [decisionFilter, setDecisionFilter] = useState("All");
  const [reviewerFilter, setReviewerFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedReview, setSelectedReview] = useState(null);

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

    fetchReviews({
      page,
      search,
      decision: decisionFilter,
      reviewer: reviewerFilter,
      dateFrom: startDate,
      dateTo: endDate,
    })
      .then(({ rows, count, summary: nextSummary, reviewers: nextReviewers }) => {
        if (cancelled) return;
        setReviews(rows);
        setTotal(count);
        setSummary(nextSummary);
        setReviewers(nextReviewers);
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
  }, [page, search, decisionFilter, reviewerFilter, startDate, endDate]);

  const totalReviews = summary.total;
  const approvedReviews = summary.approved;
  const rejectedReviews = summary.rejected;
  const totalReviewers = reviewers.length;

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setDecisionFilter("All");
    setReviewerFilter("All");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const exportCSV = async () => {
    let allRows;

    try {
      const result = await fetchReviews({
        page: 1,
        pageSize: 0,
        search,
        decision: decisionFilter,
        reviewer: reviewerFilter,
        dateFrom: startDate,
        dateTo: endDate,
      });
      allRows = result.rows;
    } catch (err) {
      setError(err.message);
      return;
    }

    const headers = [
      'Review ID',
      'Report ID',
      'Commodity',
      'Category',
      'Contributor',
      'Reviewer',
      'Market',
      'Price',
      'Unit',
      'Decision',
      'Comments',
      'Submitted Date',
      'Reviewed Date',
      'Reviewed Time',
    ];

    const rows = allRows.map((review) => [
      review.reviewId,
      review.reportId,
      review.commodity,
      review.category,
      review.contributor,
      review.reviewer,
      review.market,
      review.price,
      review.unit,
      review.decision,
      review.comments,
      review.submittedDate,
      review.reviewedDate,
      review.reviewedTime,
    ]);

    const escapeCSV = (value) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`;

    const csvContent = [
      headers.map(escapeCSV).join(','),
      ...rows.map((row) => row.map(escapeCSV).join(',')),
    ].join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], {
      type: 'text/csv;charset=utf-8;',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'sokomart-review-history.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell
      title="Review History"
      eyebrow="Administrator /"
      pageClassName="review-history-page"
    >

        <section className="admin-content">
          <div className="review-history-heading">
            <div>
              <p className="page-eyebrow">AUDIT & ACCOUNTABILITY</p>
              <h1>Report Review History</h1>
              <p>
                Track administrator decisions and review the history of
                submitted price reports.
              </p>
            </div>

            <button
              className="export-review-button"
              onClick={exportCSV}
              disabled={total === 0}
            >
              <span>⇩</span> Export CSV
            </button>
          </div>

          <div className="review-statistics">
            <div className="review-stat-card">
              <div className="review-stat-icon total">▤</div>
              <div>
                <span>Total Reviews</span>
                <h2>{totalReviews}</h2>
                <small>All recorded decisions</small>
              </div>
            </div>

            <div className="review-stat-card">
              <div className="review-stat-icon approved">✓</div>
              <div>
                <span>Approved Reports</span>
                <h2>{approvedReviews}</h2>
                <small>Accepted submissions</small>
              </div>
            </div>

            <div className="review-stat-card">
              <div className="review-stat-icon rejected">×</div>
              <div>
                <span>Rejected Reports</span>
                <h2>{rejectedReviews}</h2>
                <small>Declined submissions</small>
              </div>
            </div>

            <div className="review-stat-card">
              <div className="review-stat-icon reviewers">♙</div>
              <div>
                <span>Active Reviewers</span>
                <h2>{totalReviewers}</h2>
                <small>Administrators with recorded reviews</small>
              </div>
            </div>
          </div>

          <section className="review-history-section">
            <div className="review-table-heading">
              <div>
                <h2>Review Records</h2>
                <p>Historical decisions recorded by administrators.</p>
              </div>
              <span className="review-record-count">
                {total} records
              </span>
            </div>

            <div className="review-filters">
              <div className="review-search">
                <span>⌕</span>
                <input
                  type="text"
                  placeholder="Search report, commodity, contributor..."
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                />
              </div>

              <select
                value={decisionFilter}
                onChange={(event) => setDecisionFilter(event.target.value)}
              >
                <option value="All">All decisions</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>

              <select
                value={reviewerFilter}
                onChange={(event) => setReviewerFilter(event.target.value)}
              >
                <option value="All">All reviewers</option>
                {reviewers.map((reviewer) => (
                  <option key={reviewer} value={reviewer}>
                    {reviewer}
                  </option>
                ))}
              </select>

              <input
                type="date"
                aria-label="Review start date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
              />

              <input
                type="date"
                aria-label="Review end date"
                value={endDate}
                min={startDate || undefined}
                onChange={(event) => setEndDate(event.target.value)}
              />

              <button className="reset-review-filters" onClick={resetFilters}>
                Reset
              </button>
            </div>

            <div className="review-table-wrapper">
              <table className="review-history-table">
                <thead>
                  <tr>
                    <th>Review ID</th>
                    <th>Price Report</th>
                    <th>Commodity</th>
                    <th>Contributor</th>
                    <th>Reviewed By</th>
                    <th>Decision</th>
                    <th>Review Date</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan="8">Loading review history…</td>
                    </tr>
                  )}

                  {!loading && error && (
                    <tr>
                      <td colSpan="8" className="reviews-error">
                        {error}
                      </td>
                    </tr>
                  )}

                  {!loading && !error && reviews.map((review) => (
                      <tr key={review.id}>
                        <td className="review-id-cell">{review.reviewId}</td>
                        <td>
                          <span className="report-reference">
                            {review.reportId}
                          </span>
                        </td>
                        <td>
                          <strong>{review.commodity}</strong>
                          <small className="review-category">
                            {review.category}
                          </small>
                        </td>
                        <td>{review.contributor}</td>
                        <td>{review.reviewer}</td>
                        <td>
                          <span
                            className={`review-decision ${review.decision.toLowerCase()}`}
                          >
                            {review.decision}
                          </span>
                        </td>
                        <td>
                          <span className="review-date">
                            {review.reviewedDate}
                          </span>
                          <small className="review-time">
                            {review.reviewedTime}
                          </small>
                        </td>
                        <td>
                          <button
                            className="review-details-button"
                            onClick={() => setSelectedReview(review)}
                          >
                            View details
                          </button>
                        </td>
                      </tr>
                    ))
                  }

                  {!loading && !error && reviews.length === 0 && (
                    <tr>
                      <td colSpan="8">
                        <div className="empty-review-history">
                          <span>▤</span>
                          <h3>No review records found</h3>
                          <p>
                            Try changing your search or selected filters.
                          </p>
                          <button onClick={resetFilters}>
                            Clear filters
                          </button>
                        </div>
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
              label="reviews"
              onPageChange={setPage}
            />

            <div className="review-table-footer">
              <span>
                Showing {reviews.length} of {totalReviews} review
                records
              </span>
              <span>Historical records are read-only</span>
            </div>
          </section>
        </section>

      {selectedReview && (
        <div
          className="review-modal-backdrop"
          onClick={() => setSelectedReview(null)}
        >
          <div
            className="review-details-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="review-modal-header">
              <div>
                <span>REVIEW RECORD</span>
                <h2>{selectedReview.reviewId}</h2>
              </div>
              <button
                onClick={() => setSelectedReview(null)}
                aria-label="Close details"
              >
                ×
              </button>
            </div>

            <div className="review-modal-content">
              <div className="review-modal-status">
                <div>
                  <span>Review decision</span>
                  <strong
                    className={`review-decision ${selectedReview.decision.toLowerCase()}`}
                  >
                    {selectedReview.decision}
                  </strong>
                </div>
                <div>
                  <span>Associated report</span>
                  <strong>{selectedReview.reportId}</strong>
                </div>
              </div>

              <h3>Price Report Information</h3>
              <div className="review-detail-grid">
                <div>
                  <span>Commodity</span>
                  <strong>{selectedReview.commodity}</strong>
                </div>
                <div>
                  <span>Category</span>
                  <strong>{selectedReview.category}</strong>
                </div>
                <div>
                  <span>Submitted by</span>
                  <strong>{selectedReview.contributor}</strong>
                </div>
                <div>
                  <span>Market</span>
                  <strong>{selectedReview.market}</strong>
                </div>
                <div>
                  <span>Reported price</span>
                  <strong>
                    KSh {selectedReview.price.toLocaleString('en-KE')} / {selectedReview.unit}
                  </strong>
                </div>
                <div>
                  <span>Submission date</span>
                  <strong>{selectedReview.submittedDate}</strong>
                </div>
              </div>

              <h3>Administrator Review</h3>
              <div className="review-detail-grid">
                <div>
                  <span>Reviewed by</span>
                  <strong>{selectedReview.reviewer}</strong>
                </div>
                <div>
                  <span>Review date</span>
                  <strong>{selectedReview.reviewedDate}</strong>
                </div>
                <div>
                  <span>Review time</span>
                  <strong>{selectedReview.reviewedTime}</strong>
                </div>
              </div>

              <div className="review-comment-box">
                <span>
                  {selectedReview.decision === 'Rejected'
                    ? 'REJECTION REASON'
                    : 'REVIEW COMMENT'}
                </span>
                <p>{selectedReview.comments}</p>
              </div>

              <a
                className="review-linked-report"
                href="/admin/price-reports"
              >
                Go to Price Report Management ↗
              </a>
            </div>

            <div className="review-modal-footer">
              <span>This historical record cannot be edited.</span>
              <button onClick={() => setSelectedReview(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

export default ReviewHistory;
