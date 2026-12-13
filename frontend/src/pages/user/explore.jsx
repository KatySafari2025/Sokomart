
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "./components/navbar";
import SiteFooter from "../../components/SiteFooter";
import {
  UNIT_LABELS,
  fetchApprovedReports,
  fetchCommodities,
  fetchMarkets,
} from "./marketData";
import "./explore.css";

function Explore() {
  const [commodities, setCommodities] = useState([]);
  const [apiMarkets, setApiMarkets] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [market, setMarket] = useState("All Markets");

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      fetchCommodities(),
      fetchMarkets(),
      fetchApprovedReports(),
    ])
      .then(([commodityRows, marketRows, reportRows]) => {
        if (cancelled) return;
        setCommodities(commodityRows);
        setApiMarkets(marketRows);
        setReports(reportRows);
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

  const latestByCommodity = new Map();
  const marketsByCommodity = new Map();

  [...reports]
    .sort((a, b) => {
      const aKey = `${a.date_observed}|${a.submitted_at || ""}`;
      const bKey = `${b.date_observed}|${b.submitted_at || ""}`;
      return bKey.localeCompare(aKey);
    })
    .forEach((report) => {
      if (!latestByCommodity.has(report.commodity)) {
        latestByCommodity.set(report.commodity, report);
      }

      const names = marketsByCommodity.get(report.commodity) || new Set();
      names.add(report.market_name);
      marketsByCommodity.set(report.commodity, names);
    });

  const items = commodities
    .filter((commodity) => commodity.is_active)
    .map((commodity) => {
      const report = latestByCommodity.get(commodity.id);

      return {
        id: commodity.id,
        name: commodity.name,
        category: commodity.category_name,
        image: commodity.image || "/images/grocery.png",
        unit: report ? UNIT_LABELS[report.unit] || report.unit : null,
        latestPrice: report ? Number(report.price) : null,
        latestMarket: report ? report.market_name : null,
        marketNames: marketsByCommodity.get(commodity.id) || new Set(),
      };
    });

  const categories = [
    "All",
    ...new Set(items.map((item) => item.category).filter(Boolean)),
  ];

  const markets = [
    "All Markets",
    ...new Set([
      ...apiMarkets.map((entry) => entry.name),
      ...items.flatMap((item) => [...item.marketNames]),
    ]),
  ];

  const filteredGroceries = items.filter((item) => {
    const matchesSearch = item.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      category === "All" || item.category === category;

    const matchesMarket =
      market === "All Markets" || item.marketNames.has(market);

    return matchesSearch && matchesCategory && matchesMarket;
  });

  return (
    <div className="explore-page">

      {/* Navigation */}
      <Navbar />

      {/* Page Heading */}
      <section className="explore-hero">
        <div className="explore-hero-content">
          <span className="section-label">DISCOVER YOUR ESSENTIALS</span>
          <h1>Explore groceries</h1>
          <p>
            Find everyday groceries and discover their latest
            reported prices across local markets in Kilifi County.
          </p>

          {/* Search */}
          <div className="explore-search">
            <span>🔍</span>
            <input
              type="text"
              placeholder="Search for tomatoes, rice, onions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button onClick={() => setSearch("")}>Clear</button>
            )}
          </div>
        </div>

        <div className="explore-hero-image">
          <img
            src="/images/grocery.png"
            alt="Fresh groceries in a shopping basket"
          />
        </div>
      </section>

      {/* Catalogue */}
      <section className="explore-content">

        <div className="explore-toolbar">
          <div className="category-filters">
            <span className="filter-heading">Categories</span>

            <div className="category-buttons">
              {categories.map((item) => (
                <button
                  key={item}
                  className={
                    category === item
                      ? "category-btn selected"
                      : "category-btn"
                  }
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Market Filter */}
          <div className="market-filter">
            <label htmlFor="market-select">Filter by market</label>
            <select
              id="market-select"
              value={market}
              onChange={(e) => setMarket(e.target.value)}
            >
              {markets.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Results heading */}
        <div className="results-heading">
          <div>
            <h2>Available groceries</h2>
            <p>
              Showing {filteredGroceries.length} commodities
            </p>
          </div>

          <span className="results-location">
            📍 Kilifi County
          </span>
        </div>

        {/* Grocery Cards */}
        {loading && (
          <p className="explore-loading">Loading groceries…</p>
        )}

        {!loading && error && (
          <p className="explore-loading">{error}</p>
        )}

        {!loading && !error && filteredGroceries.length > 0 ? (
          <div className="explore-grid">
            {filteredGroceries.map((item) => (
              <div className="explore-card" key={item.id}>

                <div className="explore-image">
                  <img
                    src={item.image}
                    alt={item.name}
                    onError={(e) => {
                      e.currentTarget.style.visibility = "hidden";
                    }}
                  />
                  <span className="commodity-category">
                    {item.category}
                  </span>
                </div>

                <div className="explore-card-content">
                  <h3>{item.name}</h3>

                  <div className="price-preview">
                    <span>Latest reported price</span>
                    <strong>
                      {item.latestPrice !== null
                        ? `KSh ${item.latestPrice} / ${item.unit}`
                        : "No approved price yet"}
                    </strong>
                  </div>

                  <p className="market-name">
                    {item.latestMarket
                      ? `📍 ${item.latestMarket}`
                      : "No market reports yet"}
                  </p>

                  <Link
                    to={`/commodity/${item.id}`}
                    className="details-btn"
                  >
                    View Details →
                  </Link>
                </div>

              </div>
            ))}
          </div>
        ) : !loading && !error ? (
          <div className="no-results">
            <span>🔍</span>
            <h3>No groceries found</h3>
            <p>Try another search or change your filters.</p>
            <button
              onClick={() => {
                setSearch("");
                setCategory("All");
                setMarket("All Markets");
              }}
            >
              Clear all filters
            </button>
          </div>
        ) : null}

      </section>

      {/* Contribution Banner */}
      <section className="explore-contribution">
        <div>
          <span className="section-label">COMMUNITY CONTRIBUTION</span>
          <h2>Know a grocery price in your local market?</h2>
          <p>
            Share it with the SokoMart community and help
            other shoppers make informed decisions.
          </p>
        </div>

        <Link to="/register" className="contribution-btn">
          Submit a Price →
        </Link>
      </section>

      {/* Footer */}
      <SiteFooter />

    </div>
  );
}

export default Explore;
