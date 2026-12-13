import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaPlusCircle,
  FaClipboardList,
  FaUser,
  FaCheckCircle,
  FaClock,
  FaTimesCircle,
  FaArrowRight,
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaChartLine,
  FaExclamationTriangle,
  FaShoppingBasket,
} from "react-icons/fa";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import SiteFooter from "../../components/SiteFooter";
import ContributorSidebar from "./ContributorSidebar";
import ContributorTopbar from "./ContributorTopbar";
import useContributorLogout from "./useContributorLogout";
import useCountUp from "./useCountUp";
import { API_BASE_URL, apiFetch } from "../api";
import "./dashboard.css";

const PREVIEW_SIZE = 5;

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

const formatRelativeDate = (value) => {
  if (!value) return "\u2014";

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return formatDate(value);

  const seconds = Math.round((Date.now() - parsed.getTime()) / 1000);

  if (seconds < 60) return "Just now";
  if (seconds < 3600) {
    const mins = Math.floor(seconds / 60);
    return mins === 1 ? "1 minute ago" : `${mins} minutes ago`;
  }
  if (seconds < 86400) {
    const hours = Math.floor(seconds / 3600);
    return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  }
  if (seconds < 604800) {
    const days = Math.floor(seconds / 86400);
    return days === 1 ? "1 day ago" : `${days} days ago`;
  }

  return formatDate(value);
};

const formatReport = (report) => ({
  id: report.id,
  commodity: report.commodity_name,
  category: report.category_name || "",
  market: report.market_name,
  marketId: report.market,
  price: Number(report.price),
  unit: UNIT_LABELS[report.unit] || report.unit,
  date: formatDate(report.date_observed),
  relativeDate: formatRelativeDate(report.submitted_at || report.date_observed),
  submittedAt: report.submitted_at,
  status: titleCase(report.status),
  latestReview: report.latest_review || null,
});

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

const startOfDay = (date) => {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
};

const buildWeekChart = (reports) => {
  const today = startOfDay(new Date());
  const days = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(today);
    day.setDate(today.getDate() - offset);
    days.push({
      key: day.toISOString().slice(0, 10),
      label: day.toLocaleDateString("en-GB", { weekday: "short" }),
      count: 0,
    });
  }

  const index = Object.fromEntries(days.map((day, i) => [day.key, i]));

  reports.forEach((report) => {
    if (!report.submittedAt) return;
    const parsed = new Date(report.submittedAt);
    if (Number.isNaN(parsed.getTime())) return;
    const key = startOfDay(parsed).toISOString().slice(0, 10);
    if (index[key] !== undefined) days[index[key]].count += 1;
  });

  return days;
};

const countThisWeek = (reports) => {
  // Match the chart window exactly: the last 7 calendar days including today.
  const windowStart = startOfDay(new Date());
  windowStart.setDate(windowStart.getDate() - 6);
  const cutoff = windowStart.getTime();

  return reports.filter((report) => {
    if (!report.submittedAt) return false;
    const parsed = new Date(report.submittedAt);
    return !Number.isNaN(parsed.getTime()) && parsed.getTime() >= cutoff;
  }).length;
};

const startOfWeek = (date) => {
  const day = startOfDay(date);
  // Monday-first week.
  day.setDate(day.getDate() - ((day.getDay() + 6) % 7));
  return day;
};

const previousWeek = (date) => {
  const copy = new Date(date);
  copy.setDate(copy.getDate() - 7);
  return copy;
};

// Consecutive weeks (ending now, or last week if this week is quiet)
// in which the contributor submitted at least one report.
const countWeekStreak = (reports) => {
  const weeks = new Set();

  reports.forEach((report) => {
    if (!report.submittedAt) return;
    const parsed = new Date(report.submittedAt);
    if (Number.isNaN(parsed.getTime())) return;
    weeks.add(startOfWeek(parsed).getTime());
  });

  if (weeks.size === 0) return 0;

  let cursor = startOfWeek(new Date());
  if (!weeks.has(cursor.getTime())) cursor = previousWeek(cursor);

  let streak = 0;

  while (weeks.has(cursor.getTime())) {
    streak += 1;
    cursor = previousWeek(cursor);
  }

  return streak;
};

const LEVELS = [
  { name: "Market Scout", min: 0 },
  { name: "Price Guide", min: 5 },
  { name: "Market Analyst", min: 15 },
  { name: "Kilifi Price Champion", min: 30 },
];

const getContributorLevel = (approved) => {
  let index = 0;

  LEVELS.forEach((level, position) => {
    if (approved >= level.min) index = position;
  });

  const current = LEVELS[index];
  const next = LEVELS[index + 1] || null;

  return {
    number: index + 1,
    name: current.name,
    next,
    progress: next
      ? Math.min(
          100,
          Math.round(((approved - current.min) / (next.min - current.min)) * 100)
        )
      : 100,
    remaining: next ? Math.max(0, next.min - approved) : 0,
  };
};

function CountUpValue({ value }) {
  return <>{useCountUp(value)}</>;
}

const ApprovalRing = ({ approved, total }) => {
  const rate = total > 0 ? Math.round((approved / total) * 100) : 0;
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (rate / 100) * circumference;

  return (
    <div className="approval-ring-wrap">
      <div className="approval-ring" aria-hidden="true">
        <svg viewBox="0 0 120 120">
          <circle
            className="approval-ring-track"
            cx="60"
            cy="60"
            r={radius}
          />
          <circle
            className="approval-ring-progress"
            cx="60"
            cy="60"
            r={radius}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="approval-ring-value">{rate}%</div>
      </div>
      <div className="approval-ring-meta">
        <span>Approval rate</span>
        <strong>
          {approved} of {total} accepted
        </strong>
      </div>
    </div>
  );
};

function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const handleLogout = useContributorLogout();

  const [contributorName, setContributorName] = useState("");
  const [reports, setReports] = useState([]);
  const [allReports, setAllReports] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      setLoading(true);
      setError("");

      try {
        const [profileResponse, previewResponse] = await Promise.all([
          apiFetch(`${API_BASE_URL}/api/accounts/profile/`),
          apiFetch(
            `${API_BASE_URL}/api/price-reports/reports/mine/?page_size=${PREVIEW_SIZE}`
          ),
        ]);

        if (cancelled) return;

        if (profileResponse.ok) {
          const profile = await profileResponse.json();
          setContributorName(profile.full_name || profile.username || "");
        }

        const previewData = await previewResponse.json().catch(() => null);

        if (!previewResponse.ok) {
          throw new Error(
            previewData?.detail ||
              `Could not load your reports (${previewResponse.status}).`
          );
        }

        if (cancelled) return;

        const previewRows = (previewData.results || []).map(formatReport);
        const nextSummary = previewData.summary || {
          total: 0,
          pending: 0,
          approved: 0,
          rejected: 0,
        };

        setReports(previewRows);
        setSummary(nextSummary);

        let analyticsRows = previewRows;

        if ((previewData.count || nextSummary.total) > PREVIEW_SIZE) {
          const allResponse = await apiFetch(
            `${API_BASE_URL}/api/price-reports/reports/mine/?page_size=0`
          );
          const allData = await allResponse.json().catch(() => null);

          if (allResponse.ok && Array.isArray(allData)) {
            analyticsRows = allData.map(formatReport);
          }
        }

        if (!cancelled) setAllReports(analyticsRows);
      } catch (err) {
        if (!cancelled) {
          console.error("Error loading contributor dashboard:", err);
          setError(err.message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, []);

  const firstName = contributorName
    ? contributorName.split(" ")[0]
    : "Contributor";

  const totalReports = summary.total;
  const approvedReports = summary.approved;
  const pendingReports = summary.pending;
  const rejectedReports = summary.rejected;

  const marketsCovered = useMemo(() => {
    const ids = new Set(
      allReports.map((report) => report.marketId || report.market).filter(Boolean)
    );
    return ids.size;
  }, [allReports]);

  const weekDelta = useMemo(
    () => countThisWeek(allReports),
    [allReports]
  );

  const chartData = useMemo(
    () => buildWeekChart(allReports),
    [allReports]
  );

  const rejectedNeedingAttention = useMemo(() => {
    return allReports.find((report) => report.status === "Rejected") || null;
  }, [allReports]);

  const streakWeeks = useMemo(
    () => countWeekStreak(allReports),
    [allReports]
  );

  const level = useMemo(
    () => getContributorLevel(approvedReports),
    [approvedReports]
  );

  const impactLine =
    totalReports > 0
      ? `You've shared ${totalReports} price${totalReports === 1 ? "" : "s"} across ${marketsCovered || 1} market${marketsCovered === 1 ? "" : "s"}.`
      : "Start sharing grocery prices from your local markets to help shoppers across Kilifi.";

  const levelMessage = (() => {
    if (loading) return "Loading your contribution stats.";
    if (!level.next) {
      return "Top level reached — thank you for your contributions!";
    }
    if (approvedReports === 0) {
      return `Get your first report approved to start climbing towards ${level.next.name}.`;
    }
    return `${level.remaining} more approved ${
      level.remaining === 1 ? "report" : "reports"
    } to ${level.next.name}.`;
  })();

  const closeSidebar = () => setSidebarOpen(false);

  const stats = [
    {
      key: "total",
      label: "All submissions",
      value: totalReports,
      description: "Total price reports submitted",
      icon: <FaClipboardList />,
      iconClass: "total-icon",
      delta: weekDelta,
    },
    {
      key: "approved",
      label: "Accepted reports",
      value: approvedReports,
      description: "Approved by administrators",
      icon: <FaCheckCircle />,
      iconClass: "approved-icon",
      delta: null,
    },
    {
      key: "pending",
      label: "Under review",
      value: pendingReports,
      description: "Awaiting administrator review",
      icon: <FaClock />,
      iconClass: "pending-icon",
      delta: null,
    },
    {
      key: "rejected",
      label: "Not accepted",
      value: rejectedReports,
      description: "Rejected price reports",
      icon: <FaTimesCircle />,
      iconClass: "rejected-icon",
      delta: null,
    },
  ];

  const renderReportRow = (report) => (
    <tr key={report.id}>
      <td>
        <div className="report-commodity">
          <div className="report-initial" aria-hidden="true">
            {(report.commodity || "?").charAt(0).toUpperCase()}
          </div>
          <div className="report-commodity-meta">
            <strong>{report.commodity}</strong>
            {report.category && (
              <span className="category-chip">{report.category}</span>
            )}
          </div>
        </div>
      </td>
      <td>
        <span className="report-market">
          <FaMapMarkerAlt />
          {report.market}
        </span>
      </td>
      <td className="report-price">
        KSh {report.price}
        <small> / {report.unit}</small>
      </td>
      <td>
        <span className="report-date" title={report.date}>
          <FaCalendarAlt />
          {report.relativeDate}
        </span>
      </td>
      <td>
        <span className={`report-status ${report.status.toLowerCase()}`}>
          {report.status}
        </span>
      </td>
      <td>
        <Link
          to={`/contributor/report-details/${report.id}`}
          className="report-view-link"
        >
          View
        </Link>
      </td>
    </tr>
  );

  const renderMobileCard = (report) => (
    <article className="recent-mobile-card" key={report.id}>
      <div className="recent-mobile-top">
        <div className="report-commodity">
          <div className="report-initial" aria-hidden="true">
            {(report.commodity || "?").charAt(0).toUpperCase()}
          </div>
          <div className="report-commodity-meta">
            <strong>{report.commodity}</strong>
            {report.category && (
              <span className="category-chip">{report.category}</span>
            )}
          </div>
        </div>
        <div className="recent-mobile-price">
          KSh {report.price}
          <small> / {report.unit}</small>
        </div>
      </div>

      <div className="recent-mobile-meta">
        <span className="report-market">
          <FaMapMarkerAlt />
          {report.market}
        </span>
        <span className="report-date">
          <FaCalendarAlt />
          {report.relativeDate}
        </span>
        <span className={`report-status ${report.status.toLowerCase()}`}>
          {report.status}
        </span>
      </div>

      <Link
        to={`/contributor/report-details/${report.id}`}
        className="report-view-link"
      >
        View details <FaArrowRight />
      </Link>
    </article>
  );

  return (
    <div className="contributor-dashboard">
      <ContributorSidebar
        name={contributorName}
        isOpen={sidebarOpen}
        onClose={closeSidebar}
        onLogout={handleLogout}
      />

      <main className="contributor-main dashboard-main">
        <ContributorTopbar
          title="Contributor Dashboard"
          breadcrumb="Workspace / Dashboard"
          firstName={firstName}
          onOpenSidebar={() => setSidebarOpen(true)}
        />

        <section className="contributor-hero">
          <div className="contributor-hero-text">
            <span className="dashboard-eyebrow">YOUR CONTRIBUTION MATTERS</span>
            <h1>
              {getGreeting()}, {firstName}!
            </h1>
            <p>{impactLine}</p>

            {!loading && !error && reports.length > 0 && (
              <p className="contributor-hero-meta">
                <FaCalendarAlt />
                Latest report: {reports[0].commodity} · {reports[0].relativeDate}
              </p>
            )}
          </div>

          <div className="contributor-hero-actions">
            <Link
              to="/contributor/submit-price"
              className="welcome-submit-button"
            >
              <FaPlusCircle />
              Submit a New Price
            </Link>

            <Link
              to="/contributor/my-reports"
              className="hero-secondary-link"
            >
              View my reports <FaArrowRight />
            </Link>
          </div>
        </section>

        <section className="contributor-statistics">
          {loading
            ? [0, 1, 2, 3].map((placeholder) => (
                <div
                  className="contributor-stat-card stat-skeleton"
                  key={placeholder}
                  aria-hidden="true"
                >
                  <span className="skeleton skeleton-badge" />
                  <span className="skeleton skeleton-number" />
                  <span className="skeleton skeleton-caption" />
                </div>
              ))
            : stats.map((stat) => (
                <div
                  className={`contributor-stat-card stat-${stat.key}`}
                  key={stat.key}
                >
                  <div className="stat-card-top">
                    <div className={`stat-icon ${stat.iconClass}`}>
                      {stat.icon}
                    </div>
                    <span className="stat-card-caption">{stat.label}</span>
                  </div>
                  <h3>
                    <CountUpValue value={stat.value} />
                  </h3>
                  <p>{stat.description}</p>
                  {stat.key === "total" && (
                    <span
                      className={`stat-delta ${
                        weekDelta > 0 ? "is-up" : "is-flat"
                      }`}
                    >
                      {weekDelta > 0
                        ? `+${weekDelta} this week`
                        : "No new reports this week"}
                    </span>
                  )}
                </div>
              ))}
        </section>

        <section className="impact-strip" aria-label="Contributor level">
          <div className="impact-level">
            <div className="impact-badge" aria-hidden="true">
              {loading ? "…" : level.number}
            </div>

            <div className="impact-level-text">
              <span className="impact-eyebrow">CONTRIBUTOR LEVEL</span>
              <h2>{loading ? "Checking your progress…" : level.name}</h2>

              <div
                className="impact-progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={loading ? 0 : level.progress}
                aria-label={`Level progress: ${loading ? 0 : level.progress}%`}
              >
                <span style={{ width: `${loading ? 0 : level.progress}%` }} />
              </div>

              <small>{levelMessage}</small>
            </div>
          </div>

          <div className="impact-stats">
            <div className="impact-stat">
              <span>Markets</span>
              <strong>
                {loading ? "—" : <CountUpValue value={marketsCovered} />}
              </strong>
              <small>covered</small>
            </div>

            <div className="impact-stat">
              <span>Approved</span>
              <strong>
                {loading ? "—" : <CountUpValue value={approvedReports} />}
              </strong>
              <small>reports</small>
            </div>

            <div className="impact-stat">
              <span>Streak</span>
              <strong>
                {loading ? "—" : <CountUpValue value={streakWeeks} />}
              </strong>
              <small>{streakWeeks === 1 ? "week" : "weeks"}</small>
            </div>
          </div>
        </section>

        <section className="contributor-insights">
          <div className="dashboard-section-heading">
            <div>
              <h2>Activity insights</h2>
              <p>A quick look at your recent contribution rhythm.</p>
            </div>
          </div>

          <div className="insights-grid">
            <div className="insight-card">
              <h3>Last 7 days</h3>
              <p>Submissions by day</p>
              {loading ? (
                <span className="skeleton skeleton-row" style={{ height: 160 }} />
              ) : (
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E3E5D8" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: "#626A56", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: "#626A56", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={28}
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(111, 142, 42, 0.08)" }}
                      contentStyle={{
                        borderRadius: 10,
                        border: "1px solid #E3E5D8",
                        fontSize: 12,
                      }}
                    />
                    <Bar
                      dataKey="count"
                      name="Reports"
                      fill="#6F8E2A"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={36}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="insight-card">
              <h3>Acceptance</h3>
              <p>Share of reports approved so far</p>
              {loading ? (
                <span className="skeleton skeleton-row" style={{ height: 160 }} />
              ) : (
                <ApprovalRing approved={approvedReports} total={totalReports} />
              )}
            </div>
          </div>
        </section>

        {!loading && rejectedNeedingAttention && (
          <section className="needs-attention">
            <div className="needs-attention-icon">
              <FaExclamationTriangle />
            </div>
            <div>
              <h3>Needs attention</h3>
              <p>
                <strong>{rejectedNeedingAttention.commodity}</strong> at{" "}
                {rejectedNeedingAttention.market} was rejected.
                {rejectedNeedingAttention.latestReview?.comments
                  ? ` Reviewer note: “${rejectedNeedingAttention.latestReview.comments}”`
                  : " Open the report to see the reviewer’s feedback."}
              </p>
              <Link
                to={`/contributor/report-details/${rejectedNeedingAttention.id}`}
                className="needs-attention-link"
              >
                Fix and resubmit <FaArrowRight />
              </Link>
            </div>
          </section>
        )}

        <section className="contributor-quick-actions">
          <div className="dashboard-section-heading">
            <div>
              <h2>Quick Actions</h2>
              <p>Manage your contributions easily.</p>
            </div>
          </div>

          <div className="quick-action-grid">
            <Link
              to="/contributor/submit-price"
              className="quick-action-card"
            >
              <div className="quick-action-icon">
                <FaPlusCircle />
              </div>
              <div>
                <h3>Submit a Price</h3>
                <p>Share a grocery price from a local market.</p>
              </div>
              <FaArrowRight className="quick-action-arrow" />
            </Link>

            <Link
              to="/contributor/my-reports"
              className="quick-action-card"
            >
              <div className="quick-action-icon reports-action-icon">
                <FaClipboardList />
              </div>
              <div>
                <h3>View My Reports</h3>
                <p>Check the status of your submitted prices.</p>
              </div>
              <FaArrowRight className="quick-action-arrow" />
            </Link>

            <Link
              to="/contributor/profile"
              className="quick-action-card"
            >
              <div className="quick-action-icon profile-action-icon">
                <FaUser />
              </div>
              <div>
                <h3>Manage Profile</h3>
                <p>View and update your account information.</p>
              </div>
              <FaArrowRight className="quick-action-arrow" />
            </Link>
          </div>
        </section>

        <section className="contributor-recent-section">
          <div className="dashboard-section-heading recent-heading">
            <div>
              <h2>Recent Submissions</h2>
              <p>Keep track of the grocery prices you have reported.</p>
            </div>

            <Link to="/contributor/my-reports" className="view-all-link">
              View all <FaArrowRight />
            </Link>
          </div>

          <div className="recent-reports-container">
            <table className="recent-reports-table">
              <thead>
                <tr>
                  <th>Commodity</th>
                  <th>Market</th>
                  <th>Price</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {loading &&
                  [0, 1, 2].map((placeholder) => (
                    <tr key={placeholder} aria-hidden="true">
                      <td colSpan="6">
                        <span className="skeleton skeleton-row" />
                      </td>
                    </tr>
                  ))}

                {!loading && error && (
                  <tr>
                    <td colSpan="6" className="empty-reports">
                      {error}
                    </td>
                  </tr>
                )}

                {!loading && !error && reports.length === 0 && (
                  <tr>
                    <td colSpan="6">
                      <div className="recent-empty-state">
                        <div className="empty-icon">
                          <FaShoppingBasket />
                        </div>
                        <h3>No prices yet</h3>
                        <p>
                          You have not submitted any prices. Share your first
                          market observation to get started.
                        </p>
                        <Link
                          to="/contributor/submit-price"
                          className="welcome-submit-button"
                        >
                          <FaPlusCircle />
                          Submit your first price
                        </Link>
                      </div>
                    </td>
                  </tr>
                )}

                {!loading && !error && reports.map(renderReportRow)}
              </tbody>
            </table>

            <div className="recent-mobile-list">
              {loading &&
                [0, 1, 2].map((placeholder) => (
                  <div className="recent-mobile-card" key={placeholder}>
                    <span className="skeleton skeleton-row" />
                  </div>
                ))}

              {!loading && error && (
                <div className="recent-empty-state">
                  <p>{error}</p>
                </div>
              )}

              {!loading && !error && reports.length === 0 && (
                <div className="recent-empty-state">
                  <div className="empty-icon">
                    <FaShoppingBasket />
                  </div>
                  <h3>No prices yet</h3>
                  <p>
                    You have not submitted any prices. Share your first market
                    observation to get started.
                  </p>
                  <Link
                    to="/contributor/submit-price"
                    className="welcome-submit-button"
                  >
                    <FaPlusCircle />
                    Submit your first price
                  </Link>
                </div>
              )}

              {!loading && !error && reports.map(renderMobileCard)}
            </div>
          </div>
        </section>

        <section className="contributor-reminder">
          <div className="reminder-icon">
            <FaChartLine />
          </div>
          <div>
            <h3>Make every contribution count!</h3>
            <p>
              Submit accurate prices, select the correct market and measurement
              unit, and report the date you observed the price.
            </p>
          </div>
          <Link to="/contributor/submit-price">
            Contribute <FaArrowRight />
          </Link>
        </section>

        <SiteFooter variant="compact" />
      </main>
    </div>
  );
}

export default Dashboard;
