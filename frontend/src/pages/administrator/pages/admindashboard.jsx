
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AdminShell from "../layout/AdminShell";
import {
  API_BASE_URL,
  apiFetch,
  readErrorMessage,
  toList,
} from "../adminApi";
import "./admindashboard.css";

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

const reportReference = (id) => `PR-${String(id).padStart(3, "0")}`;

const fetchDashboardData = async () => {
  const [overviewResponse, reportsResponse] = await Promise.all([
    apiFetch(`${API_BASE_URL}/api/analytics/overview/`),
    apiFetch(`${API_BASE_URL}/api/price-reports/reports/`),
  ]);

  const overviewData = await overviewResponse.json().catch(() => null);

  if (!overviewResponse.ok) {
    throw new Error(readErrorMessage(overviewData, overviewResponse.status));
  }

  const reportsData = await reportsResponse.json().catch(() => null);

  if (!reportsResponse.ok) {
    throw new Error(readErrorMessage(reportsData, reportsResponse.status));
  }

  const rows = toList(reportsData).map((report) => ({
    rawId: report.id,
    id: reportReference(report.id),
    commodity: report.commodity_name,
    contributor: report.user_name,
    market: report.market_name,
    price: Number(report.price),
    date: formatDate(report.date_observed),
    status: titleCase(report.status),
  }));

  return { overview: overviewData, rows };
};

function AdminDashboard() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const [overview, setOverview] = useState(null);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [reviewingId, setReviewingId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    fetchDashboardData()
      .then((data) => {
        if (cancelled) return;
        setOverview(data.overview);
        setReports(data.rows);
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

  const refreshDashboard = async () => {
    const data = await fetchDashboardData();
    setOverview(data.overview);
    setReports(data.rows);
  };

  const reviewReport = async (report, decision) => {
    setReviewingId(report.rawId);
    setActionError("");

    try {
      const response = await apiFetch(
        `${API_BASE_URL}/api/price-reports/reports/${report.rawId}/review/`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision,
            comments:
              decision === "APPROVED"
                ? "Approved from the administrator dashboard."
                : "Rejected from the administrator dashboard.",
          }),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(readErrorMessage(data, response.status));
      }

      await refreshDashboard();
      window.dispatchEvent(new Event("admin-data-changed"));
    } catch (err) {
      setActionError(err.message);
    } finally {
      setReviewingId(null);
    }
  };

  const pendingCount = overview?.pending_reports ?? 0;
  const approvedCount = overview?.approved_reports ?? 0;
  const rejectedCount = overview?.rejected_reports ?? 0;
  const totalReports = overview?.total_reports ?? 0;

  const recentReports = useMemo(() => reports.slice(0, 8), [reports]);

  const filteredReports = useMemo(() => {
    return recentReports.filter((report) => {
      const matchesSearch =
        report.commodity.toLowerCase().includes(search.toLowerCase()) ||
        report.contributor.toLowerCase().includes(search.toLowerCase()) ||
        report.market.toLowerCase().includes(search.toLowerCase()) ||
        report.id.toLowerCase().includes(search.toLowerCase());

      const matchesFilter =
        filter === "All" || report.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [recentReports, search, filter]);

  const statistics = [
    {
      title: "Total Users",
      value: overview?.total_users ?? "—",
      icon: "♙",
      color: "green",
      change: "Registered accounts",
    },
    {
      title: "Contributors",
      value: overview?.total_contributors ?? "—",
      icon: "♧",
      color: "blue",
      change: "Price contributors",
    },
    {
      title: "Commodities",
      value: overview?.total_commodities ?? "—",
      icon: "▦",
      color: "orange",
      change: "In the catalogue",
    },
    {
      title: "Markets",
      value: overview?.total_markets ?? "—",
      icon: "⌖",
      color: "purple",
      change: "Kilifi County",
    },
    {
      title: "Pending Reports",
      value: pendingCount,
      icon: "◷",
      color: "red",
      change: "Needs attention",
    },
  ];

  return (
    <AdminShell
      title="Dashboard Overview"
      subtitle="Welcome back! Here's what's happening at SokoMart."
      actions={
        <div className="admin-search">
          <span>⌕</span>
          <input
            type="text"
            placeholder="Search dashboard..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      }
    >
      {/* PAGE CONTENT */}
      <div className="admin-content">

          <div className="dashboard-heading">
            <div>
              <h1>Overview</h1>
              <p>Monitor and manage your SokoMart platform.</p>
            </div>

            <span className="dashboard-date">
              📅{" "}
              {new Date().toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
            </span>
          </div>

          {/* STATISTICS */}
          <section className="statistics-grid">

            {statistics.map((item, index) => (
              <div className="stat-card" key={index}>

                <div className="stat-top">
                  <span>{item.title}</span>
                  <div className={`stat-icon ${item.color}`}>
                    {item.icon}
                  </div>
                </div>

                <h2>{item.value}</h2>
                <small>{item.change}</small>

              </div>
            ))}

          </section>

          {/* REPORT OVERVIEW */}
          <section className="overview-grid">

            <div className="overview-card">

              <div className="section-title">
                <div>
                  <h3>Price Report Overview</h3>
                  <p>Current report moderation status</p>
                </div>
              </div>

              <div className="report-summary">

                <div className="summary-item">
                  <span className="summary-dot pending-dot"></span>
                  <div>
                    <strong>{pendingCount}</strong>
                    <small>Pending</small>
                  </div>
                </div>

                <div className="summary-item">
                  <span className="summary-dot approved-dot"></span>
                  <div>
                    <strong>{approvedCount}</strong>
                    <small>Approved</small>
                  </div>
                </div>

                <div className="summary-item">
                  <span className="summary-dot rejected-dot"></span>
                  <div>
                    <strong>{rejectedCount}</strong>
                    <small>Rejected</small>
                  </div>
                </div>

              </div>

              <div className="status-bar">
                <div
                  className="bar-approved"
                  style={{
                    width: `${totalReports ? (approvedCount / totalReports) * 100 : 0}%`,
                  }}
                ></div>

                <div
                  className="bar-pending"
                  style={{
                    width: `${totalReports ? (pendingCount / totalReports) * 100 : 0}%`,
                  }}
                ></div>

                <div
                  className="bar-rejected"
                  style={{
                    width: `${totalReports ? (rejectedCount / totalReports) * 100 : 0}%`,
                  }}
                ></div>
              </div>

              <p className="overview-footer">
                Based on {totalReports} price report{totalReports === 1 ? "" : "s"}
              </p>

            </div>

            {/* QUICK ACTIONS */}
            <div className="overview-card">

              <h3>Quick Actions</h3>
              <p>Frequently used management tools</p>

              <div className="quick-actions">

                <Link to="/admin/commodities" className="quick-action">
                  <span>＋</span>
                  Add Commodity
                </Link>

                <Link to="/admin/markets" className="quick-action">
                  <span>⌖</span>
                  Manage Markets
                </Link>

                <Link to="/admin/users" className="quick-action">
                  <span>♙</span>
                  Manage Users
                </Link>

                <Link to="/admin/price-reports" className="quick-action">
                  <span>☷</span>
                  Review Reports
                </Link>

              </div>

            </div>

          </section>

          {/* RECENT PRICE REPORTS */}
          <section className="reports-section">

            <div className="reports-header">

              <div>
                <h3>Recent Price Submissions</h3>
                <p>Monitor and review community-submitted prices.</p>
              </div>

              <div className="report-controls">

                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  <option value="All">All Reports</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>

                <Link to="/admin/price-reports" className="view-all">
                  View All →
                </Link>

              </div>

            </div>

            <div className="table-container">

              <table className="reports-table">

                <thead>
                  <tr>
                    <th>Report ID</th>
                    <th>Commodity</th>
                    <th>Contributor</th>
                    <th>Market</th>
                    <th>Price (KSh)</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>

                  {loading && (
                    <tr>
                      <td colSpan="8" className="empty-state">
                        Loading recent reports…
                      </td>
                    </tr>
                  )}

                  {!loading && error && (
                    <tr>
                      <td colSpan="8" className="empty-state reports-error">
                        {error}
                      </td>
                    </tr>
                  )}

                  {!loading && actionError && (
                    <tr>
                      <td colSpan="8" className="empty-state reports-error">
                        {actionError}
                      </td>
                    </tr>
                  )}

                  {!loading && !error && filteredReports.map((report) => (

                      <tr key={report.id}>
                        <td>{report.id}</td>
                        <td><strong>{report.commodity}</strong></td>
                        <td>{report.contributor}</td>
                        <td>{report.market}</td>
                        <td>KSh {report.price}</td>
                        <td>{report.date}</td>

                        <td>
                          <span className={`status-badge ${report.status.toLowerCase()}`}>
                            {report.status}
                          </span>
                        </td>

                        <td>
                          {report.status === "Pending" ? (
                            <div className="action-buttons">
                              <button
                                className="approve-button"
                                onClick={() =>
                                  reviewReport(report, "APPROVED")
                                }
                                title="Approve report"
                                disabled={reviewingId === report.rawId}
                              >
                                ✓
                              </button>

                              <button
                                className="reject-button"
                                onClick={() =>
                                  reviewReport(report, "REJECTED")
                                }
                                title="Reject report"
                                disabled={reviewingId === report.rawId}
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <span className="completed-action">Reviewed</span>
                          )}
                        </td>

                      </tr>

                    ))
                  }

                  {!loading && !error && filteredReports.length === 0 && (
                    <tr>
                      <td colSpan="8" className="empty-state">
                        No matching reports found.
                      </td>
                    </tr>
                  )}

                </tbody>

              </table>

            </div>

          </section>

        </div>
    </AdminShell>
  );
}

export default AdminDashboard;

