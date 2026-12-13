
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  FaSearch,
  FaMapMarkerAlt,
  FaArrowDown,
  FaArrowUp,
  FaChartLine,
  FaShoppingBasket,
  FaCalendarAlt,
  FaFilter,
  FaArrowRight,
} from "react-icons/fa";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import Navbar from "./components/navbar";
import SiteFooter from "../../components/SiteFooter";
import {
  buildLatestPrices,
  buildPriceHistory,
  fetchApprovedReports,
  fetchMarkets,
} from "./marketData";
import "./prices.css";

function Prices() {
  const [searchParams] = useSearchParams();
  const requestedCommodity = searchParams.get("commodity");

  const [reports, setReports] = useState([]);
  const [apiMarkets, setApiMarkets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCommodity, setSelectedCommodity] =
    useState("All Commodities");
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [selectedMarket, setSelectedMarket] = useState("All Markets");

  useEffect(() => {
    let cancelled = false;

    Promise.all([fetchApprovedReports(), fetchMarkets()])
      .then(([reportRows, marketRows]) => {
        if (cancelled) return;

        const records = buildLatestPrices(reportRows);
        const names = [...new Set(records.map((item) => item.commodity))];

        setReports(reportRows);
        setApiMarkets(marketRows);

        if (requestedCommodity) {
          setSelectedCommodity(requestedCommodity);
        } else if (names.length) {
          setSelectedCommodity((current) =>
            current === "All Commodities" ? names[0] : current
          );
        }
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
  }, [requestedCommodity]);

  const priceRecords = useMemo(
    () => buildLatestPrices(reports),
    [reports]
  );

  const commodityNames = [
    ...new Set([
      ...(requestedCommodity ? [requestedCommodity] : []),
      ...priceRecords.map((item) => item.commodity),
    ]),
  ];

  const categories = [
    "All Categories",
    ...new Set(priceRecords.map((item) => item.category)),
  ];

  const markets = [
    "All Markets",
    ...new Set([
      ...apiMarkets.map((market) => market.name),
      ...priceRecords.map((item) => item.market),
    ]),
  ];

  const filteredRecords = useMemo(() => {
    return priceRecords.filter((item) => {
      const matchesSearch = item.commodity
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

      const matchesCommodity =
        selectedCommodity === "All Commodities" ||
        item.commodity === selectedCommodity;

      const matchesCategory =
        selectedCategory === "All Categories" ||
        item.category === selectedCategory;

      const matchesMarket =
        selectedMarket === "All Markets" ||
        item.market === selectedMarket;

      return (
        matchesSearch &&
        matchesCommodity &&
        matchesCategory &&
        matchesMarket
      );
    });
  }, [priceRecords, searchTerm, selectedCommodity, selectedCategory, selectedMarket]);

  const comparablePrices = filteredRecords.filter(
    (item) => item.commodity === selectedCommodity
  );

  const cheapestRecord = comparablePrices.length
    ? comparablePrices.reduce((lowest, item) =>
        item.price < lowest.price ? item : lowest
      )
    : null;

  const highestRecord = comparablePrices.length
    ? comparablePrices.reduce((highest, item) =>
        item.price > highest.price ? item : highest
      )
    : null;

  const priceDifference =
    cheapestRecord && highestRecord
      ? highestRecord.price - cheapestRecord.price
      : 0;

  // Trend data lives on the shared commodity dataset. `commodityNames`
  // above only holds the label list, so never read history from it.
  const chartCommodity =
    selectedCommodity === "All Commodities"
      ? commodityNames[0] ?? ""
      : selectedCommodity;

  const chartData = buildPriceHistory(reports, chartCommodity || null);

  const chartUnit =
    priceRecords.find((item) => item.commodity === chartCommodity)?.unit ||
    "kg";

  return (
    <div className="prices-page">
      {/* NAVIGATION */}
      <Navbar />

      {/* HERO */}
      <section className="prices-hero">
        <div className="prices-hero-content">
          <span className="prices-eyebrow">SMART SHOPPING STARTS HERE</span>
          <h1>Compare Prices. <span>Save More.</span></h1>
          <p>
            Discover and compare grocery prices across markets in
            Kilifi County before making your shopping decisions.
          </p>

          <a href="#price-comparison" className="prices-hero-button">
            Compare Prices <FaArrowRight />
          </a>
        </div>

        <div className="prices-hero-image">
          <img
            src="/images/grocery.png"
            alt="Fresh groceries in a shopping basket"
          />
        </div>
      </section>

      {/* SEARCH AND FILTERS */}
      <section className="prices-filter-section" id="price-comparison">
        <div className="prices-section-heading">
          <div>
            <span className="prices-eyebrow">PRICE FINDER</span>
            <h2>Find the Best Grocery Prices</h2>
            <p>Choose a commodity and compare prices from different markets.</p>
          </div>
        </div>

        <div className="prices-filter-box">
          <div className="prices-search-field">
            <FaSearch />
            <input
              type="text"
              placeholder="Search for a commodity..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="prices-select-field">
            <FaShoppingBasket />
            <select
              value={selectedCommodity}
              onChange={(e) => setSelectedCommodity(e.target.value)}
            >
              <option value="All Commodities">All Commodities</option>
              {commodityNames.map((commodity) => (
                <option key={commodity} value={commodity}>
                  {commodity}
                </option>
              ))}
            </select>
          </div>

          <div className="prices-select-field">
            <FaFilter />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div className="prices-select-field">
            <FaMapMarkerAlt />
            <select
              value={selectedMarket}
              onChange={(e) => setSelectedMarket(e.target.value)}
            >
              {markets.map((market) => (
                <option key={market} value={market}>
                  {market}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {loading && (
        <p className="prices-status">Loading approved prices…</p>
      )}

      {error && (
        <p className="prices-status prices-status-error">{error}</p>
      )}

      {/* PRICE HIGHLIGHTS */}
      <section className="prices-highlights">
        <div className="price-highlight-card cheapest">
          <div className="price-highlight-icon">
            <FaArrowDown />
          </div>
          <div>
            <span>Cheapest reported price</span>
            <h3>
              {cheapestRecord
                ? `KSh ${cheapestRecord.price}`
                : "No data"}
            </h3>
            <p>
              {cheapestRecord
                ? cheapestRecord.market
                : "Try changing your filters"}
            </p>
          </div>
        </div>

        <div className="price-highlight-card expensive">
          <div className="price-highlight-icon">
            <FaArrowUp />
          </div>
          <div>
            <span>Highest reported price</span>
            <h3>
              {highestRecord
                ? `KSh ${highestRecord.price}`
                : "No data"}
            </h3>
            <p>
              {highestRecord
                ? highestRecord.market
                : "Try changing your filters"}
            </p>
          </div>
        </div>

        <div className="price-highlight-card difference">
          <div className="price-highlight-icon">
            <FaChartLine />
          </div>
          <div>
            <span>Price difference</span>
            <h3>
              {cheapestRecord
                ? `KSh ${priceDifference}`
                : "No data"}
            </h3>
            <p>Between selected market prices</p>
          </div>
        </div>
      </section>

      {/* PRICE COMPARISON TABLE */}
      <section className="price-table-section">
        <div className="prices-section-heading">
          <div>
            <span className="prices-eyebrow">MARKET COMPARISON</span>
            <h2>Price Comparison</h2>
            <p>Compare the reported prices of groceries in Kilifi County.</p>
          </div>
          <span className="prices-location">
            <FaMapMarkerAlt /> Kilifi County
          </span>
        </div>

        <div
          className="price-table-container"
          tabIndex={0}
          role="region"
          aria-label="Price comparison table. Scroll horizontally to see all columns."
        >
          <table className="price-comparison-table">
            <thead>
              <tr>
                <th>Commodity</th>
                <th>Market</th>
                <th>Price</th>
                <th>Unit</th>
                <th>Date Reported</th>
                <th>Price Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredRecords.map((item) => (
                <tr key={item.id}>
                  <td className="price-commodity-name">
                    {item.commodity}
                  </td>
                  <td>{item.market}</td>
                  <td className="price-amount">
                    KSh {item.price}
                  </td>
                  <td>Per {item.unit}</td>
                  <td>
                    <FaCalendarAlt className="table-calendar-icon" />
                    {item.date}
                  </td>
                  <td>
                    {cheapestRecord?.id === item.id &&
                    selectedMarket === "All Markets" ? (
                      <span className="lowest-price-label">Lowest</span>
                    ) : (
                      <span className="normal-price-label">Reported</span>
                    )}
                  </td>
                </tr>
              ))}

              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan="6" className="no-price-results">
                    No matching price records found. Try changing your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="price-table-hint">
          <FaArrowRight aria-hidden="true" /> Swipe or scroll to see all
          columns
        </p>

        <p className="price-table-note">
          <FaCalendarAlt /> Prices are community-reported. Always check
          the observation date before making a shopping decision.
        </p>
      </section>

      {/* PRICE TREND CHART */}
      <section className="price-trend-section">
        <div className="prices-section-heading">
          <div>
            <span className="prices-eyebrow">PRICE MOVEMENT</span>
            <h2>Understand Price Trends</h2>
            <p>
              Explore how the price of {chartCommodity.toLowerCase()} changes
              across markets.
            </p>
          </div>
        </div>

        <div className="price-chart-card">
          <div className="price-chart-heading">
            <div>
              <h3>{chartCommodity} Price Trend</h3>
              <span>Community-reported prices · KSh per {chartUnit}</span>
            </div>
            <span className="chart-period">Last 7 days</span>
          </div>

          <div className="price-chart">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E3E5D8"
                  />
                  <XAxis
                    dataKey="day"
                    tick={{ fill: "#626A56", fontSize: 12 }}
                    tickLine={false}
                    axisLine={{ stroke: "#D8DCCB" }}
                  />
                  <YAxis
                    tick={{ fill: "#626A56", fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    width={48}
                    domain={["dataMin - 8", "dataMax + 8"]}
                  />
                  <Tooltip
                    formatter={(value) => [`KSh ${value}`, "Price"]}
                    contentStyle={{
                      background: "#FFFFFF",
                      border: "1px solid #E3E5D8",
                      borderRadius: 10,
                      boxShadow: "0 8px 20px rgba(30, 45, 10, 0.08)",
                      fontSize: 12,
                    }}
                    labelStyle={{ color: "#17210B", fontWeight: 700 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="price"
                    name="Community average"
                    stroke="#6F8E2A"
                    strokeWidth={3}
                    dot={{
                      r: 4,
                      fill: "#FFFFFF",
                      stroke: "#6F8E2A",
                      strokeWidth: 2,
                    }}
                    activeDot={{ r: 6 }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="price-chart-empty">
                No trend data available for{" "}
                {chartCommodity || "this commodity"} yet.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="prices-contribution">
        <div>
          <span className="prices-eyebrow">HELP YOUR COMMUNITY</span>
          <h2>Know a grocery price? Share it.</h2>
          <p>
            Help other shoppers make better decisions by submitting
            the prices you observe at your local market.
          </p>
        </div>

        <Link to="/login" className="prices-contribute-button">
          Submit a Price <FaArrowRight />
        </Link>
      </section>

      {/* FOOTER */}
      <SiteFooter />
    </div>
  );
}

export default Prices;
