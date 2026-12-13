
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Navbar from "./components/navbar";
import {
  FaArrowLeft,
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaChartLine,
  FaArrowDown,
  FaArrowUp,
  FaShoppingBasket
} from "react-icons/fa";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

import SiteFooter from "../../components/SiteFooter";
import { API_BASE_URL, apiFetch } from "../api";
import {
  UNIT_LABELS,
  buildPriceHistory,
  formatDate,
  fetchApprovedReports,
} from "./marketData";
import "./commodity.css";

function CommodityDetails() {
  const { id } = useParams();
  const [commodity, setCommodity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      apiFetch(`${API_BASE_URL}/api/commodities/items/${id}/`),
      fetchApprovedReports({ commodityId: id }),
    ])
      .then(async ([response, reports]) => {
        const data = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "Commodity not found."
              : data?.detail ||
                `Could not load the commodity (${response.status}).`
          );
        }

        if (cancelled) return;

        const ordered = [...reports].sort((a, b) => {
          const aKey = `${a.date_observed}|${a.submitted_at || ""}`;
          const bKey = `${b.date_observed}|${b.submitted_at || ""}`;
          return bKey.localeCompare(aKey);
        });

        const latestByMarket = new Map();

        ordered.forEach((report) => {
          if (!latestByMarket.has(report.market)) {
            latestByMarket.set(report.market, report);
          }
        });

        const prices = reports.map((report) => Number(report.price));
        const unitCode = ordered[0]?.unit || "KG";

        setCommodity({
          id: data.id,
          name: data.name,
          category: data.category_name,
          description:
            data.description ||
            "Community-reported grocery prices from local markets.",
          image: data.image || "/images/grocery.png",
          unit: UNIT_LABELS[unitCode] || String(unitCode).toLowerCase(),
          reports: reports.length,
          markets: [...latestByMarket.values()].map((report) => ({
            name: report.market_name,
            price: Number(report.price),
            date: formatDate(report.date_observed),
          })),
          lowestPrice: prices.length ? Math.min(...prices) : null,
          highestPrice: prices.length ? Math.max(...prices) : null,
          averagePrice: prices.length
            ? Math.round(
                prices.reduce((total, price) => total + price, 0) /
                  prices.length
              )
            : null,
          history: buildPriceHistory(reports),
        });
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
  }, [id]);

  if (loading) {
    return (
      <div className="commodity-not-found">
        <h2>Loading commodity…</h2>
        <p>Fetching the latest reported prices.</p>
        <Link to="/explore" className="back-btn">
          Back to Explore
        </Link>
      </div>
    );
  }

  if (error || !commodity) {
    return (
      <div className="commodity-not-found">
        <h2>{error || "Commodity not found"}</h2>
        <p>We could not find the commodity you are looking for.</p>
        <Link to="/explore" className="back-btn">
          Back to Explore
        </Link>
      </div>
    );
  }

  const cheapestMarket = [...commodity.markets].sort(
    (a, b) => a.price - b.price
  )[0];

  return (
    <div className="commodity-details-page">

      {/* Navigation */}
      <Navbar />

      <main className="commodity-content">

        {/* Breadcrumb */}
        <div className="commodity-breadcrumb">
          <Link to="/explore">
            <FaArrowLeft /> Back to Explore
          </Link>
          <span>/</span>
          <span>{commodity.category}</span>
          <span>/</span>
          <strong>{commodity.name}</strong>
        </div>

        {/* Commodity introduction */}
        <section className="commodity-intro">

          <div className="commodity-photo">
            <img
              src={commodity.image}
              alt={commodity.name}
              onError={(e) => {
                e.currentTarget.style.visibility = "hidden";
              }}
            />
          </div>

          <div className="commodity-intro-info">
            <span className="commodity-tag">
              {commodity.category}
            </span>

            <h1>{commodity.name}</h1>

            <p>{commodity.description}</p>

            <div className="commodity-unit">
              Standard unit: <strong>Per {commodity.unit}</strong>
            </div>

            <div className="commodity-report-info">
              <FaChartLine />
              {commodity.reports} community reports
            </div>

            <Link to="/contributor/submit-price" className="submit-price-btn">
              <FaShoppingBasket />
              Submit a Price
            </Link>

            <br />

            <Link
              to={`/prices?commodity=${encodeURIComponent(commodity.name)}`}
              className="compare-prices-btn"
            >
              Compare all prices →
            </Link>
          </div>

        </section>

        {/* Price overview */}
        <section className="price-overview">
          <div className="section-heading">
            <div>
              <h2>Price Overview</h2>
              <p>Understand the latest reported prices.</p>
            </div>
            <span className="price-unit-label">
              Prices per {commodity.unit}
            </span>
          </div>

          <div className="price-summary-grid">

            <div className="price-summary-card lowest">
              <span>Lowest Price</span>
              <h2>KSh {commodity.lowestPrice ?? "—"}</h2>
              <small><FaArrowDown /> Lowest reported price</small>
            </div>

            <div className="price-summary-card average">
              <span>Average Price</span>
              <h2>KSh {commodity.averagePrice ?? "—"}</h2>
              <small>Across available reports</small>
            </div>

            <div className="price-summary-card highest">
              <span>Highest Price</span>
              <h2>KSh {commodity.highestPrice ?? "—"}</h2>
              <small><FaArrowUp /> Highest reported price</small>
            </div>

            <div className="price-summary-card reports">
              <span>Community Reports</span>
              <h2>{commodity.reports}</h2>
              <small>Approved reports</small>
            </div>

          </div>
        </section>

        {/* Market comparison */}
        <section className="market-comparison">
          <div className="section-heading">
            <div>
              <h2>Compare Prices by Market</h2>
              <p>See how much {commodity.name.toLowerCase()} costs in different markets.</p>
            </div>
          </div>

          <div className="comparison-table-wrapper">
            <table className="comparison-table">
              <thead>
                <tr>
                  <th>Market</th>
                  <th>Price per {commodity.unit}</th>
                  <th>Last Reported</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {commodity.markets.map((market, index) => (
                  <tr key={index}>
                    <td>
                      <span className="market-name">
                        <FaMapMarkerAlt />
                        {market.name}
                      </span>
                    </td>

                    <td className="market-price">
                      KSh {market.price}
                    </td>

                    <td>
                      <span className="market-date">
                        <FaCalendarAlt />
                        {market.date}
                      </span>
                    </td>

                    <td>
                      {market.name === cheapestMarket.name ? (
                        <span className="cheapest-badge">
                          Cheapest
                        </span>
                      ) : (
                        <span className="normal-badge">
                          Available
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
                {commodity.markets.length === 0 && (
                  <tr>
                    <td colSpan="4" className="no-price-results">
                      No approved price reports for this commodity yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {cheapestMarket && (
          <div className="cheapest-market-note">
            <FaArrowDown />
            <p>
              <strong>{cheapestMarket.name}</strong> has the lowest
              reported price at KSh {cheapestMarket.price} per {commodity.unit}.
            </p>
          </div>
          )}
        </section>

        {/* Price history */}
        <section className="price-history">
          <div className="section-heading">
            <div>
              <h2>Price History</h2>
              <p>Follow changes in reported prices over time.</p>
            </div>
            <span className="history-period">Last 7 days</span>
          </div>

          <div className="history-chart">
            {commodity.history.length === 0 ? (
              <p className="price-chart-empty">
                No approved price trend is available yet.
              </p>
            ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={commodity.history}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip
                  formatter={(value) => [`KSh ${value}`, "Price"]}
                />
                <Line
                  type="monotone"
                  dataKey="price"
                  stroke="#6F8E2A"
                  strokeWidth={3}
                  dot={{ r: 5 }}
                  activeDot={{ r: 7 }}
                />
              </LineChart>
            </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* Community information */}
        <section className="community-note">
          <div className="community-icon">🌿</div>
          <div>
            <h3>Powered by the Community</h3>
            <p>
              Prices displayed on Sokomart are community-reported.
              Check the observation dates and report counts before
              making your shopping decisions.
            </p>
          </div>
          <Link to="/contributor/submit-price">
            Contribute a Price
          </Link>
        </section>

      </main>

      {/* Footer */}
      <SiteFooter />

    </div>
  );
}

export default CommodityDetails;
