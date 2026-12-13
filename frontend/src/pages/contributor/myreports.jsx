import { API_BASE_URL, apiFetch } from "../api";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaClipboardList,
  FaCheckCircle,
  FaClock,
  FaTimesCircle,
  FaSearch,
  FaFilter,
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaEye,
  FaChevronLeft,
  FaChevronRight,
  FaSort,
  FaDownload,
  FaShoppingBasket,
} from "react-icons/fa";
import SiteFooter from "../../components/SiteFooter";
import ContributorSidebar from "./ContributorSidebar";
import ContributorTopbar from "./ContributorTopbar";
import useContributorLogout from "./useContributorLogout";
import "./dashboard.css";
import "./myreports.css";



const PAGE_SIZE = 5;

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

const formatDate = (value) => {
  if (!value) return "\u2014";

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) return value;

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Convert an API report into the shape this page renders.
const formatReport = (report) => ({
  id: report.id,
  commodity: report.commodity_name,
  category: report.category_name,
  categoryId: String(report.category_id),
  market: report.market_name,
  price: Number(report.price),
  quantity: Number(report.quantity),
  unit: UNIT_LABELS[report.unit] || report.unit,
  date: formatDate(report.date_observed),
  status: titleCase(report.status),
  submitted: formatDate(report.submitted_at),
  submittedAt: report.submitted_at,
});

// Turn a DRF error payload into a readable one-line message.
const readErrorMessage = (data, status) => {
  if (typeof data === "string" && data.trim()) return data;
  if (data && data.detail) return data.detail;
  if (data && typeof data === "object") {
    const messages = Object.entries(data).map(([field, value]) => {
      const text = Array.isArray(value) ? value.join(" ") : String(value);
      return `${field}: ${text}`;
    });

    if (messages.length) return messages.join(" ");
  }

  return `Request failed (${status}). Please try again.`;
};

function MyReports() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const handleLogout = useContributorLogout();
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortOrder, setSortOrder] = useState("newest");
  const [currentPage, setCurrentPage] = useState(1);

  const [reports, setReports] = useState([]);
  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [filteredCount, setFilteredCount] = useState(0);  const [contributorName, setContributorName] = useState("");
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  // Debounce the search box so typing does not fire a request per key.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setCurrentPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load the contributor's name and the category filter options once.
  useEffect(() => {
    const loadAccountAndCategories = async () => {
      try {
        const [profileResponse, categoriesResponse] = await Promise.all([
          apiFetch(`${API_BASE_URL}/api/accounts/profile/`),
          apiFetch(`${API_BASE_URL}/api/commodities/categories/`),
        ]);

        if (profileResponse.ok) {
          const profile = await profileResponse.json();
          setContributorName(profile.full_name || profile.username || "");
        }

        if (categoriesResponse.ok) {
          const data = await categoriesResponse.json();
          setCategories(Array.isArray(data) ? data : data.results || []);
        }
      } catch (err) {
        console.error("Error loading account or categories:", err);
      }
    };

    loadAccountAndCategories();
  }, []);

  const buildQuery = useCallback(
    ({ withPaging = true } = {}) => {
      const params = new URLSearchParams();

      if (searchTerm) params.set("search", searchTerm);
      if (selectedStatus !== "All") {
        params.set("status", selectedStatus.toUpperCase());
      }
      if (selectedCategory !== "All") {
        params.set("category", selectedCategory);
      }

      params.set("ordering", sortOrder);

      if (withPaging) {
        params.set("page", String(currentPage));
        params.set("page_size", String(PAGE_SIZE));
      } else {
        params.set("page_size", "0");
      }

      return params.toString();
    },
    [searchTerm, selectedStatus, selectedCategory, sortOrder, currentPage]
  );

  // Fetch the current page of reports from the API.
  useEffect(() => {
    let cancelled = false;

    const fetchMyReports = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await apiFetch(
          `${API_BASE_URL}/api/price-reports/reports/mine/?${buildQuery()}`
        );

        const data = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(readErrorMessage(data, response.status));
        }

        if (cancelled) return;

        setReports((data.results || []).map(formatReport));
        setSummary(
          data.summary || {
            total: 0,
            pending: 0,
            approved: 0,
            rejected: 0,
          }
        );
        setFilteredCount(data.count || 0);
      } catch (err) {
        if (!cancelled) {
          console.error("Error fetching reports:", err);
          setError(err.message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchMyReports();

    return () => {
      cancelled = true;
    };
  }, [buildQuery]);

  const categoryOptions = [
    { id: "All", name: "All categories" },
    ...categories.map((category) => ({
      id: String(category.id),
      name: category.name,
    })),
  ];

  // Server-side pagination.
  const totalPages = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE));

  const safePage = Math.min(currentPage, totalPages);

  const startIndex = (safePage - 1) * PAGE_SIZE;

  const visibleReports = reports;

  const resetFilters = () => {
    setSearchInput("");
    setSearchTerm("");
    setSelectedStatus("All");
    setSelectedCategory("All");
    setSortOrder("newest");
    setCurrentPage(1);
  };

  const updateSearch = (value) => {
    setSearchInput(value);
    setCurrentPage(1);
  };

  const updateStatus = (value) => {
    setSelectedStatus(value);
    setCurrentPage(1);
  };

  const updateCategory = (value) => {
    setSelectedCategory(value);
    setCurrentPage(1);
  };

  // Export every report matching the current filters as a CSV file.
  const exportReports = async () => {
    setExporting(true);
    setError("");

    try {
      const response = await apiFetch(
        `${API_BASE_URL}/api/price-reports/reports/mine/?${buildQuery({
          withPaging: false,
        })}`
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(readErrorMessage(data, response.status));
      }

      const headers = [
        "Report ID",
        "Commodity",
        "Category",
        "Market",
        "Price (KSh)",
        "Quantity",
        "Unit",
        "Observation Date",
        "Submission Date",
        "Status",
      ];

      const rows = (Array.isArray(data) ? data : data.results || [])
        .map(formatReport)
        .map((report) => [
          report.id,
          report.commodity,
          report.category,
          report.market,
          report.price,
          report.quantity,
          report.unit,
          report.date,
          report.submitted,
          report.status,
        ]);

      const csvContent = [headers, ...rows]
        .map((row) =>
          row
            .map((value) => `"${String(value).replace(/"/g, '""')}"`)
            .join(",")
        )
        .join("\n");

      const blob = new Blob([csvContent], {
        type: "text/csv;charset=utf-8;",
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "sokomart-my-reports.csv";
      link.click();

      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Error exporting reports:", err);
      setError(err.message);
    } finally {
      setExporting(false);
    }
  };

  const closeSidebar = () => setSidebarOpen(false);

  const firstName = contributorName
    ? contributorName.split(" ")[0]
    : "Contributor";

  return (
    <div className="contributor-dashboard my-reports-page">
      <ContributorSidebar
        name={contributorName}
        isOpen={sidebarOpen}
        onClose={closeSidebar}
        onLogout={handleLogout}
      />

      <main className="contributor-main my-reports-main">
        <ContributorTopbar
          title="My Reports"
          breadcrumb="Workspace / My Reports"
          firstName={firstName}
          onOpenSidebar={() => setSidebarOpen(true)}
        />

        <section className="reports-intro">
          <div>
            <span className="reports-eyebrow">CONTRIBUTION HISTORY</span>
            <h1>My Price Reports</h1>
            <p>
              View, search and track the grocery prices you have submitted
              to Sokomart.
            </p>
          </div>
        </section>

        {/* SUMMARY CARDS */}
        <section className="reports-summary-grid">
          <button
            className={`reports-summary-card ${
              selectedStatus === "All" ? "selected" : ""
            }`}
            onClick={() => updateStatus("All")}
          >
            <div className="reports-summary-icon all-reports-icon">
              <FaClipboardList />
            </div>
            <div>
              <span>Total Reports</span>
              <h3>{summary.total}</h3>
              <small>All submissions</small>
            </div>
          </button>

          <button
            className={`reports-summary-card ${
              selectedStatus === "Approved" ? "selected" : ""
            }`}
            onClick={() => updateStatus("Approved")}
          >
            <div className="reports-summary-icon approved-reports-icon">
              <FaCheckCircle />
            </div>
            <div>
              <span>Approved</span>
              <h3>{summary.approved}</h3>
              <small>Accepted reports</small>
            </div>
          </button>

          <button
            className={`reports-summary-card ${
              selectedStatus === "Pending" ? "selected" : ""
            }`}
            onClick={() => updateStatus("Pending")}
          >
            <div className="reports-summary-icon pending-reports-icon">
              <FaClock />
            </div>
            <div>
              <span>Pending</span>
              <h3>{summary.pending}</h3>
              <small>Awaiting review</small>
            </div>
          </button>

          <button
            className={`reports-summary-card ${
              selectedStatus === "Rejected" ? "selected" : ""
            }`}
            onClick={() => updateStatus("Rejected")}
          >
            <div className="reports-summary-icon rejected-reports-icon">
              <FaTimesCircle />
            </div>
            <div>
              <span>Rejected</span>
              <h3>{summary.rejected}</h3>
              <small>Not accepted</small>
            </div>
          </button>
        </section>

        {/* FILTERS */}
        <section className="reports-list-section">
          <div className="reports-list-heading">
            <div>
              <h2>All Submissions</h2>
              <p>
                You have {filteredCount} matching report
                {filteredCount === 1 ? "" : "s"}.
              </p>
            </div>

            <button
              className="reports-export-button"
              onClick={exportReports}
              disabled={filteredCount === 0 || exporting}
            >
              <FaDownload /> Export CSV
            </button>
          </div>

          <div className="reports-filters">
            <div className="reports-search-box">
              <FaSearch />
              <input
                type="text"
                placeholder="Search commodity or market..."
                value={searchInput}
                onChange={(e) => updateSearch(e.target.value)}
              />
            </div>

            <div className="reports-filter-control">
              <FaFilter />
              <select
                value={selectedStatus}
                onChange={(e) => updateStatus(e.target.value)}
              >
                <option value="All">All statuses</option>
                <option value="Approved">Approved</option>
                <option value="Pending">Pending</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div className="reports-filter-control">
              <FaShoppingBasket />
              <select
                value={selectedCategory}
                onChange={(e) => updateCategory(e.target.value)}
              >
                {categoryOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="reports-filter-control">
              <FaSort />
              <select
                value={sortOrder}
                onChange={(e) => {
                  setSortOrder(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </div>

            <button
              className="reports-clear-button"
              onClick={resetFilters}
            >
              Clear filters
            </button>
          </div>

          {/* REPORTS TABLE */}
          <div className="my-reports-table-container">
            <table className="my-reports-table">
              <thead>
                <tr>
                  <th>Report ID</th>
                  <th>Commodity</th>
                  <th>Market</th>
                  <th>Price</th>
                  <th>Quantity</th>
                  <th>Observed On</th>
                  <th>Submitted On</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
<tbody>
  {loading ? (
    <tr>
      <td colSpan="9" className="reports-empty-state">
        <strong>Loading your reports...</strong>
        <span>Please wait while we retrieve your reports.</span>
      </td>
    </tr>
  ) : error ? (
    <tr>
      <td colSpan="9" className="reports-empty-state">
        <strong>Unable to load reports</strong>
        <span>{error}</span>
      </td>
    </tr>
  ) : (
    <>
      {visibleReports.map((report) => (
        <tr key={report.id}>
          <td className="report-id">#{report.id}</td>

          <td>
            <div className="my-report-commodity">
              <strong>{report.commodity}</strong>
              <small>{report.category}</small>
            </div>
          </td>

          <td>
            <span className="my-report-market">
              <FaMapMarkerAlt />
              {report.market}
            </span>
          </td>

          <td className="my-report-price">
            KSh {report.price}
          </td>

          <td>
            {report.quantity} {report.unit}
          </td>

          <td>
            <span className="my-report-date">
              <FaCalendarAlt />
              {report.date}
            </span>
          </td>

          <td>{report.submitted}</td>

          <td>
            <span
              className={`my-report-status ${report.status.toLowerCase()}`}
            >
              {report.status}
            </span>
          </td>

          <td>
            <Link
              to={`/contributor/report-details/${report.id}`}
              className="my-report-view-button"
              title="View report details"
            >
              <FaEye /> View
            </Link>
          </td>
        </tr>
      ))}

      {visibleReports.length === 0 && (
        <tr>
          <td colSpan="9" className="reports-empty-state">
            <FaClipboardList />
            <strong>No reports found</strong>
            <span>
              Try changing your search or filters.
            </span>
            <button onClick={resetFilters}>
              Clear filters
            </button>
          </td>
        </tr>
      )}
    </>
  )}
</tbody>

            </table>
          </div>

          {/* PAGINATION */}
          <div className="reports-pagination">
            <span>
              Showing{" "}
              {filteredCount === 0 ? 0 : startIndex + 1}
              {" "}to{" "}
              {Math.min(startIndex + PAGE_SIZE, filteredCount)}
              {" "}of {filteredCount} reports
            </span>

            <div className="reports-pagination-controls">
              <button
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                disabled={safePage === 1}
                aria-label="Previous page"
              >
                <FaChevronLeft />
              </button>

              <span>
                Page {safePage} of {totalPages}
              </span>

              <button
                onClick={() =>
                  setCurrentPage((page) => Math.min(totalPages, page + 1))
                }
                disabled={safePage === totalPages || filteredCount === 0}
                aria-label="Next page"
              >
                <FaChevronRight />
              </button>
            </div>
          </div>
        </section>

        {/* INFORMATION */}
        <section className="reports-information">
          <div className="reports-information-icon">
            <FaClock />
          </div>
          <div>
            <h3>Understanding your report statuses</h3>
            <p>
              <strong>Pending:</strong> Your report is waiting for an
              administrator to review it.
              {" "}
              <strong>Approved:</strong> Your report has been accepted
              and can be used in public price comparisons.
              {" "}
              <strong>Rejected:</strong> Your report was not accepted.
              Check its details for the administrator's reason.
            </p>
          </div>
        </section>

        {/* FOOTER */}
        <SiteFooter variant="compact" />
      </main>
    </div>
  );
}

export default MyReports;
