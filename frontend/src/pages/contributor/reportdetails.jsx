
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { API_BASE_URL, apiFetch } from "../api";
import {
  FaShoppingBasket,
  FaArrowLeft,
  FaPrint,
  FaCheckCircle,
  FaClock,
  FaTimesCircle,
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaTag,
  FaWeightHanging,
  FaMoneyBillWave,
  FaInfoCircle,
  FaCamera,
  FaFileAlt,
  FaShieldAlt,
  FaExclamationCircle,
  FaPlusCircle,
} from "react-icons/fa";

import SiteFooter from "../../components/SiteFooter";
import ContributorSidebar from "./ContributorSidebar";
import ContributorTopbar from "./ContributorTopbar";
import useContributorLogout from "./useContributorLogout";
import "./dashboard.css";
import "./reportdetails.css";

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

const formatTime = (value) => {
  if (!value) return "Not available";

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleTimeString("en-KE", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Convert the report API payload into the shape this page renders.
const mapReport = (data) => {
  const review = data.latest_review;
  const firstImage =
    data.images && data.images.length ? data.images[0].image : null;

  return {
    id: data.id,
    reference: `SP-${String(data.id).padStart(7, "0")}`,
    commodity: data.commodity_name,
    category: data.category_name,
    market: data.market_name,
    price: Number(data.price),
    quantity: Number(data.quantity),
    unit: UNIT_LABELS[data.unit] || data.unit,
    observationDate: data.date_observed,
    submittedDate: data.submitted_at
      ? String(data.submitted_at).slice(0, 10)
      : null,
    submittedTime: formatTime(data.submitted_at),
    status: titleCase(data.status),
    notes: data.notes || "",
    reviewer: review && review.reviewer_name ? review.reviewer_name : null,
    reviewDate:
      review && review.reviewed_at
        ? String(review.reviewed_at).slice(0, 10)
        : null,
    feedback: review ? review.comments : null,
    photo: firstImage,
  };
};

const formatDate = (date) => {
  if (!date) return "Not available";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-KE", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const statusClass = (status) => {
  if (status === "Approved") return "approved";
  if (status === "Rejected") return "rejected";
  return "pending";
};

function ReportDetails() {
  const { id } = useParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const handleLogout = useContributorLogout();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadReport = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await apiFetch(
          `${API_BASE_URL}/api/price-reports/reports/${id}/`
        );

        if (response.status === 404) {
          if (!cancelled) {
            setReport(null);
            setError("not-found");
          }
          return;
        }

        const data = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(
            (data && data.detail) ||
              `Request failed (${response.status}). Please try again.`
          );
        }

        if (!cancelled) {
          setReport(mapReport(data));
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Error fetching report:", err);
          setError(err.message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadReport();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="report-not-found">
        <div className="not-found-icon">
          <FaClock />
        </div>
        <h2>Loading report...</h2>
        <p>Please wait while we retrieve this price report.</p>
      </div>
    );
  }

  if (error && error !== "not-found") {
    return (
      <div className="report-not-found">
        <div className="not-found-icon">
          <FaExclamationCircle />
        </div>
        <h2>Unable to load report</h2>
        <p>{error}</p>
        <Link to="/contributor/my-reports">
          <FaArrowLeft /> Back to My Reports
        </Link>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="report-not-found">
        <div className="not-found-icon">
          <FaFileAlt />
        </div>
        <h2>Report Not Found</h2>
        <p>
          We could not find a report with this reference. It may not exist
          or the report ID may be incorrect.
        </p>
        <Link to="/contributor/my-reports">
          <FaArrowLeft /> Back to My Reports
        </Link>
      </div>
    );
  }

  const isApproved = report.status === "Approved";
  const isRejected = report.status === "Rejected";
  const isPending = report.status === "Pending";

  return (
    <div className="contributor-dashboard report-details-page">
      <ContributorSidebar
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        onLogout={handleLogout}
      />

      <main className="contributor-main report-details-main">
        <ContributorTopbar
          title="Report Details"
          breadcrumb="Workspace / Report Details"
          onOpenSidebar={() => setMenuOpen(true)}
          trailing={
            <button
              type="button"
              className="report-print-btn"
              onClick={handlePrint}
            >
              <FaPrint /> Print Report
            </button>
          }
        />

        <section className="report-details-content">

          <Link to="/contributor/my-reports" className="back-to-reports">
            <FaArrowLeft /> Back to My Reports
          </Link>

          {/* Report heading */}
          <div className="report-hero-card">
            <div className="report-hero-left">
              <div className="report-product-icon">
                <FaShoppingBasket />
              </div>

              <div>
                <span className="report-reference">
                  REPORT #{report.reference}
                </span>
                <h1>{report.commodity}</h1>
                <p>
                  {report.category} <span>•</span> {report.market}
                </p>
              </div>
            </div>

            <div className={`report-status-badge ${statusClass(report.status)}`}>
              {isApproved && <FaCheckCircle />}
              {isPending && <FaClock />}
              {isRejected && <FaTimesCircle />}
              {report.status}
            </div>
          </div>

          {/* Status message */}
          <div className={`report-status-message ${statusClass(report.status)}`}>
            {isApproved && (
              <>
                <FaCheckCircle />
                <div>
                  <strong>Your report has been approved!</strong>
                  <p>
                    This report has passed the administrator's review and
                    can be used in public price comparisons.
                  </p>
                </div>
              </>
            )}

            {isPending && (
              <>
                <FaClock />
                <div>
                  <strong>Your report is awaiting review.</strong>
                  <p>
                    An administrator will review the submitted information
                    before it becomes available to shoppers.
                  </p>
                </div>
              </>
            )}

            {isRejected && (
              <>
                <FaExclamationCircle />
                <div>
                  <strong>Your report was not approved.</strong>
                  <p>
                    Review the administrator's feedback below and correct
                    the information before submitting a new report.
                  </p>
                </div>
              </>
            )}
          </div>

          <div className="report-details-grid">

            {/* Left column */}
            <div className="report-details-left">

              <div className="report-panel">
                <div className="report-panel-heading">
                  <div className="panel-heading-icon">
                    <FaFileAlt />
                  </div>
                  <div>
                    <h3>Price Report Information</h3>
                    <p>Details of the price you submitted.</p>
                  </div>
                </div>

                <div className="report-information-grid">
                  <div className="report-information-item">
                    <span><FaTag /> Commodity</span>
                    <strong>{report.commodity}</strong>
                  </div>

                  <div className="report-information-item">
                    <span><FaShoppingBasket /> Category</span>
                    <strong>{report.category}</strong>
                  </div>

                  <div className="report-information-item">
                    <span><FaMapMarkerAlt /> Market</span>
                    <strong>{report.market}</strong>
                  </div>

                  <div className="report-information-item">
                    <span><FaCalendarAlt /> Date Observed</span>
                    <strong>{formatDate(report.observationDate)}</strong>
                  </div>

                  <div className="report-information-item">
                    <span><FaCalendarAlt /> Date Submitted</span>
                    <strong>{formatDate(report.submittedDate)}</strong>
                  </div>

                  <div className="report-information-item">
                    <span><FaClock /> Submission Time</span>
                    <strong>{report.submittedTime}</strong>
                  </div>
                </div>
              </div>

              <div className="report-panel price-breakdown-panel">
                <div className="report-panel-heading">
                  <div className="panel-heading-icon">
                    <FaMoneyBillWave />
                  </div>
                  <div>
                    <h3>Price Breakdown</h3>
                    <p>The price and quantity reported.</p>
                  </div>
                </div>

                <div className="price-highlight">
                  <span>Reported Price</span>
                  <h2>
                    KSh {report.price.toLocaleString("en-KE", {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 2,
                    })}
                  </h2>
                  <p>
                    For {report.quantity} {report.unit}
                  </p>
                </div>

                <div className="price-breakdown-row">
                  <span><FaWeightHanging /> Quantity</span>
                  <strong>{report.quantity} {report.unit}</strong>
                </div>

                <div className="price-breakdown-row">
                  <span><FaMoneyBillWave /> Total reported amount</span>
                  <strong>
                    KSh {(report.price * report.quantity).toLocaleString("en-KE")}
                  </strong>
                </div>
              </div>

              <div className="report-panel">
                <div className="report-panel-heading">
                  <div className="panel-heading-icon">
                    <FaInfoCircle />
                  </div>
                  <div>
                    <h3>Additional Information</h3>
                    <p>Notes provided with your submission.</p>
                  </div>
                </div>

                <div className="report-notes">
                  {report.notes || "No additional notes were provided."}
                </div>
              </div>

              <div className="report-panel">
                <div className="report-panel-heading">
                  <div className="panel-heading-icon">
                    <FaCamera />
                  </div>
                  <div>
                    <h3>Supporting Evidence</h3>
                    <p>Photo attached to this report.</p>
                  </div>
                </div>

                {report.photo ? (
                  <img
                    src={report.photo}
                    alt={`${report.commodity} price evidence`}
                    className="report-evidence-image"
                  />
                ) : (
                  <div className="no-evidence">
                    <FaCamera />
                    <p>No photo was attached to this report.</p>
                    <span>Photo evidence is optional.</span>
                  </div>
                )}
              </div>

            </div>

            {/* Right column */}
            <div className="report-details-right">

              <div className="report-panel review-panel">
                <div className="report-panel-heading">
                  <div className="panel-heading-icon">
                    <FaShieldAlt />
                  </div>
                  <div>
                    <h3>Review Status</h3>
                    <p>Track the progress of your report.</p>
                  </div>
                </div>

                <div className="review-timeline">
                  <div className="timeline-item completed">
                    <div className="timeline-marker">
                      <FaCheckCircle />
                    </div>
                    <div>
                      <strong>Report Submitted</strong>
                      <p>{formatDate(report.submittedDate)}</p>
                      <span>Your report was received.</span>
                    </div>
                  </div>

                  <div className={`timeline-item ${isPending ? "current" : "completed"}`}>
                    <div className="timeline-marker">
                      {isPending ? <FaClock /> : <FaCheckCircle />}
                    </div>
                    <div>
                      <strong>Administrator Review</strong>
                      <p>
                        {isPending
                          ? "Awaiting review"
                          : formatDate(report.reviewDate)}
                      </p>
                      <span>
                        {isPending
                          ? "Your report is waiting in the review queue."
                          : "The administrator has reviewed this report."}
                      </span>
                    </div>
                  </div>

                  <div className={`timeline-item ${
                    isApproved ? "completed" : isRejected ? "rejected-step" : "upcoming"
                  }`}>
                    <div className="timeline-marker">
                      {isApproved ? (
                        <FaCheckCircle />
                      ) : isRejected ? (
                        <FaTimesCircle />
                      ) : (
                        <FaClock />
                      )}
                    </div>
                    <div>
                      <strong>
                        {isRejected ? "Report Rejected" : "Final Decision"}
                      </strong>
                      <p>
                        {isPending
                          ? "Pending"
                          : formatDate(report.reviewDate)}
                      </p>
                      <span>
                        {isApproved
                          ? "Your report was approved."
                          : isRejected
                          ? "Your report was not approved."
                          : "A decision has not yet been made."}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {report.status !== "Pending" && (
                <div className={`review-feedback-panel ${isRejected ? "rejected-feedback" : "approved-feedback"}`}>
                  <div className="feedback-heading">
                    {isRejected ? <FaExclamationCircle /> : <FaCheckCircle />}
                    <h3>Administrator Feedback</h3>
                  </div>

                  <p>{report.feedback || "No additional feedback was provided."}</p>

                  {report.reviewer && (
                    <div className="reviewer-information">
                      <span>Reviewed by</span>
                      <strong>{report.reviewer}</strong>
                    </div>
                  )}
                </div>
              )}

              {isRejected && (
                <div className="resubmit-help-card">
                  <div className="resubmit-help-icon">
                    <FaInfoCircle />
                  </div>
                  <h3>What should you do next?</h3>
                  <p>
                    Use the administrator's feedback to correct the
                    information. Then submit a new price report with
                    the updated details.
                  </p>
                  <Link to="/contributor/submit-price">
                    <FaPlusCircle /> Submit a New Report
                  </Link>
                </div>
              )}

              <div className="report-reference-card">
                <span>Report Reference</span>
                <strong>{report.reference}</strong>
                <p>Keep this reference for future enquiries.</p>
              </div>

            </div>
          </div>

          <div className="report-bottom-actions">
            <Link to="/contributor/my-reports" className="report-back-btn">
              <FaArrowLeft /> Back to My Reports
            </Link>

            <button onClick={handlePrint} className="report-print-bottom">
              <FaPrint /> Print Details
            </button>
          </div>

          <SiteFooter variant="compact" />

        </section>
      </main>
    </div>
  );
}

export default ReportDetails;
