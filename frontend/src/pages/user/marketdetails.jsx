
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  FaArrowLeft,
  FaArrowRight,
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaSearch,
  FaStore,
  FaChartLine,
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

import Navbar from "./components/navbar";
import { API_BASE_URL, apiFetch } from "../api";
import {
  buildLatestPrices,
  buildPriceHistory,
  fetchApprovedReports,
  fetchCommodities,
} from "./marketData";
import SiteFooter from "../../components/SiteFooter";
import "./marketdetails.css";

function MarketDetails() {
  const { id } = useParams();
  const [market, setMarket] = useState(null);
  const [commodityCards, setCommodityCards] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Categories");

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      apiFetch(`${API_BASE_URL}/api/markets/markets/${id}/`),
      fetchApprovedReports({ marketId: id }),
      fetchCommodities(),
    ])
      .then(async ([marketResponse, reports, commodityRows]) => {
        const marketData = await marketResponse.json().catch(() => null);

        if (!marketResponse.ok) {
          throw new Error(
            marketResponse.status === 404
              ? "Market not found."
              : marketData?.detail ||
                `Could not load the market (${marketResponse.status}).`
          );
        }

        if (cancelled) return;

        const images = new Map(
          commodityRows.map((item) => [item.id, item.image || ""])
        );

        setCommodityCards(
          buildLatestPrices(reports).map((row) => ({
            id: String(row.commodityId),
            name: row.commodity,
            category: row.category,
            image: images.get(row.commodityId) || "",
            price: row.price,
            unit: row.unit,
            date: row.date,
          }))
        );

        setHistory(buildPriceHistory(reports));

        const county = marketData.county || "Kilifi";

        setMarket({
          ...marketData,
          town: marketData.location,
          county: county.includes("County") ? county : `${county} County`,
          locationDescription: `Located in ${marketData.location}, ${county} County, Kenya.`,
          image: marketData.image || "/images/grocery.png",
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
      <div className="market-details-not-found">
        <FaStore />
        <h2>Loading market…</h2>
        <p>Fetching the latest market and price information.</p>
        <Link to="/market">Back to Markets</Link>
      </div>
    );
  }

  if (error || !market) {
    return (
      <div className="market-details-not-found">
        <FaStore />
        <h2>{error || "Market not found"}</h2>
        <p>We could not find the market you are looking for.</p>
        <Link to="/market">Back to Markets</Link>
      </div>
    );
  }

  const filteredCommodities = commodityCards.filter((item) => {
    const matchesSearch = item.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    const matchesCategory =
      selectedCategory === "All Categories" ||
      item.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const categories = [
    "All Categories",
    ...new Set(commodityCards.map((item) => item.category)),
  ];

  const averagePrice = commodityCards.length
    ? commodityCards.reduce((total, item) => total + item.price, 0) /
      commodityCards.length
    : 0;

  return (
    <div className="market-details-page">

      {/* Navigation */}
      <Navbar />

      <main>

        {/* Market hero */}
        <section className="md-hero">

          <div className="md-hero-image">
            <img
              src={market.image}
              alt={market.name}
              onError={(e) => {
                e.currentTarget.style.visibility = "hidden";
              }}
            />
          </div>

          <div className="md-hero-overlay">

            <div className="md-hero-content">

              <Link to="/market" className="md-back-link">
                <FaArrowLeft /> Back to Markets
              </Link>

              <span className="md-market-label">
                <FaStore /> LOCAL GROCERY MARKET
              </span>

              <h1>{market.name}</h1>

              <p>
                <FaMapMarkerAlt />
                {market.town}, {market.county}, Kenya
              </p>

              <span className="md-location-tag">
                Community price information
              </span>

            </div>

          </div>

        </section>

        <div className="md-content">

          {/* Market introduction */}
          <section className="md-introduction">

            <div>
              <span className="md-section-label">
                ABOUT THIS MARKET
              </span>

              <h2>Explore {market.name}</h2>

              <p>{market.description}</p>

              <div className="md-location-description">
                <FaMapMarkerAlt />
                {market.locationDescription}
              </div>
            </div>

            <div className="md-market-info-card">
              <div className="md-info-icon">
                <FaStore />
              </div>

              <div>
                <span>Market location</span>
                <strong>{market.town}</strong>
                <small>{market.county}, Kenya</small>
              </div>
            </div>

          </section>

          {/* Overview statistics */}
          <section className="md-overview">

            <div className="md-section-heading">
              <div>
                <h2>Market Overview</h2>
                <p>A quick look at the available price information.</p>
              </div>
            </div>

            <div className="md-stats-grid">

              <div className="md-stat-card">
                <div className="md-stat-icon">
                  <FaShoppingBasket />
                </div>
                <span>Listed commodities</span>
                <h3>{commodityCards.length}</h3>
                <small>From approved price reports</small>
              </div>

              <div className="md-stat-card">
                <div className="md-stat-icon">
                  <FaChartLine />
                </div>
                <span>Average listed price</span>
                <h3>
                  KSh {averagePrice.toFixed(0)}
                </h3>
                <small>Across different commodity units</small>
              </div>

              <div className="md-stat-card">
                <div className="md-stat-icon">
                  <FaMapMarkerAlt />
                </div>
                <span>Location</span>
                <h3>{market.town}</h3>
                <small>{market.county}</small>
              </div>

            </div>
          </section>

          {/* Commodity listings */}
          <section className="md-commodities">

            <div className="md-section-heading">
              <div>
                <h2>Commodities and Prices</h2>
                <p>
                  Browse available commodities and their latest
                  reported prices at this market.
                </p>
              </div>

              <Link to="/explore" className="md-explore-link">
                Explore all commodities <FaArrowRight />
              </Link>
            </div>

            {/* Search and category filter */}
            <div className="md-filters">

              <div className="md-search">
                <FaSearch />
                <input
                  type="text"
                  placeholder="Search commodities..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <select
                value={selectedCategory}
                onChange={(e) =>
                  setSelectedCategory(e.target.value)
                }
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>

            </div>

            {filteredCommodities.length > 0 ? (

              <div className="md-commodity-grid">

                {filteredCommodities.map((item) => (

                  <article className="md-commodity-card" key={item.id}>

                    <div className="md-commodity-image">
                      <img
                        src={item.image}
                        alt={item.name}
                        onError={(e) => {
                          e.currentTarget.style.visibility = "hidden";
                        }}
                      />
                      <span>{item.category}</span>
                    </div>

                    <div className="md-commodity-body">

                      <h3>{item.name}</h3>

                      <div className="md-commodity-price">
                        <span>Latest reported price</span>
                        <strong>
                          KSh {item.price}
                          <small> / {item.unit}</small>
                        </strong>
                      </div>

                      <div className="md-report-date">
                        <FaCalendarAlt />
                        Observed: {item.date}
                      </div>

                      <Link
                        to={`/commodity/${item.id}`}
                        className="md-view-commodity"
                      >
                        View commodity details
                        <FaArrowRight />
                      </Link>

                    </div>

                  </article>

                ))}

              </div>

            ) : (

              <div className="md-empty-state">
                <FaSearch />
                <h3>No commodities found</h3>
                <p>Try another search or category.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm("");
                    setSelectedCategory("All Categories");
                  }}
                >
                  Clear filters
                </button>
              </div>

            )}

          </section>

          {/* Price trend */}
          <section className="md-price-trend">

            <div className="md-section-heading">
              <div>
                <h2>Price Trends</h2>
                <p>
                  Average approved prices reported at {market.name}.
                </p>
              </div>

              <span className="md-trend-period">
                Last 7 days
              </span>
            </div>

            <div className="md-chart-container">
              {history.length === 0 ? (
                <p className="price-chart-empty">
                  No approved price reports are available for this market yet.
                </p>
              ) : (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={history}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip
                    formatter={(value) => [
                      `KSh ${value}`,
                      "Average price"
                    ]}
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

          {/* Community contribution */}
          <section className="md-contribution">

            <div className="md-contribution-icon">🌿</div>

            <div className="md-contribution-text">
              <h2>Help Keep Market Prices Updated</h2>
              <p>
                Have you visited {market.name} recently?
                Share the grocery prices you observed and help
                other shoppers make better decisions.
              </p>
            </div>

            <Link
              to="/register"
              className="md-contribution-button"
            >
              Join the Community <FaArrowRight />
            </Link>

          </section>

          <div className="md-data-note">
            <strong>About these prices:</strong> Price information
            should be based on approved community reports. Always
            check the observation date before making shopping
            decisions. The figures shown come from approved community
            price reports.
          </div>

        </div>

      </main>

      {/* Footer */}
      <SiteFooter />

    </div>
  );
}

export default MarketDetails;
