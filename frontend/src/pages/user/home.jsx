
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "./components/navbar";
import SiteFooter from "../../components/SiteFooter";
import { fetchMarkets } from "./marketData";
import { API_BASE_URL, apiFetch } from "../api";
import "./home.css";

function Home() {
  const [search, setSearch] = useState("");

  const [markets, setMarkets] = useState([]);
  const [marketsError, setMarketsError] = useState("");

  useEffect(() => {
    let cancelled = false;

    fetchMarkets()
      .then((rows) => {
        if (cancelled) return;

        setMarkets(
          rows.map((market) => ({
            id: market.id,
            name: market.name,
            location: market.location,
            image: market.image || "/images/grocery.png",
            description:
              market.description ||
              "Explore grocery prices reported by the local community.",
          }))
        );
      })
      .catch((err) => {
        if (!cancelled) setMarketsError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const [popularGroceries, setPopularGroceries] = useState([]);
  const [groceriesError, setGroceriesError] = useState("");

  useEffect(() => {
    let cancelled = false;

    apiFetch(`${API_BASE_URL}/api/commodities/items/popular/`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Unable to load popular groceries.");
        }

        return response.json();
      })
      .then((rows) => {
        if (cancelled) return;

        setPopularGroceries(
          (Array.isArray(rows) ? rows : rows?.results || []).map((item) => ({
            id: item.id,
            name: item.name,
            category: item.category_name,
            image: item.image || "/images/grocery.png",
          }))
        );
      })
      .catch((err) => {
        if (!cancelled) setGroceriesError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const [stats, setStats] = useState(null);

  useEffect(() => {
    let cancelled = false;

    apiFetch(`${API_BASE_URL}/api/analytics/public/`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancelled && data) setStats(data);
      })
      .catch(() => {
        // The hero counters fall back to dashes.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();

    if (search.trim()) {
      console.log("Searching for:", search.trim());
      // You can connect this to the Explore page later.
    }
  };

  return (
    <div className="home-page">

      {/* Navigation */}
      <Navbar />

      {/* Hero Section */}
      <section className="hero-section">

        <div className="hero-content">

          <span className="hero-label">
            <span className="label-dot"></span>
            SMART SHOPPING IN KILIFI COUNTY
          </span>

          <h1>
            Your market.
            <br />
            Your prices.
            <br />
            <span>Your smarter choice.</span>
          </h1>

          <p>
            Grocery shopping should not mean spending more.
            Compare everyday prices across local markets,
            discover affordable options and make every
            shilling count.
          </p>

          <form className="hero-search" onSubmit={handleSearch}>
            <span className="search-icon">⌕</span>

            <input
              type="text"
              placeholder="Search for tomatoes, rice, onions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <button type="submit">
              Search <span>→</span>
            </button>
          </form>

          <div className="hero-note">
            <span>✓ Community-reported prices</span>
            <span>✓ Local market information</span>
          </div>

          <div className="hero-trust">
            <div className="trust-icon">🌱</div>
            <div>
              <strong>Powered by the community</strong>
              <p>Helping shoppers make informed decisions.</p>
            </div>
          </div>

        </div>

        <div className="hero-visual">

          <div className="hero-image">
            <img
              src="/images/grocery.png"
              alt="Fresh vegetables and groceries"
            />
          </div>

          <div className="floating-card floating-card-top">
            <span className="floating-icon">🥬</span>
            <div>
              <strong>Shop fresh</strong>
              <p>Explore everyday essentials</p>
            </div>
          </div>

          <div className="floating-card floating-card-bottom">
            <span className="floating-icon">🛒</span>
            <div>
              <strong>Spend wisely</strong>
              <p>Compare before you shop</p>
            </div>
          </div>

          <div className="hero-decoration"></div>

        </div>

      </section>

      {/* Statistics */}
      <section className="stats-section">

        <div className="stat-item">
          <span className="stat-icon">🥕</span>
          <div>
            <h2>{stats?.total_commodities ?? "—"}</h2>
            <p>Groceries to explore</p>
          </div>
        </div>

        <div className="stat-item">
          <span className="stat-icon">🏪</span>
          <div>
            <h2>{stats?.total_markets ?? "—"}</h2>
            <p>Local markets</p>
          </div>
        </div>

        <div className="stat-item">
          <span className="stat-icon">📊</span>
          <div>
            <h2>{stats?.approved_reports ?? "—"}</h2>
            <p>Community reports</p>
          </div>
        </div>

        <div className="stat-item">
          <span className="stat-icon">🕒</span>
          <div>
            <h2>{stats?.recent_reports ?? "—"}</h2>
            <p>Recent price updates</p>
          </div>
        </div>

      </section>

      {/* Popular Groceries */}
      <section className="groceries-section">

        <div className="section-heading">
          <div>
            <span className="section-label">FRESH FINDS FOR YOU</span>
            <h2>Explore popular groceries</h2>
            <p>
              From fresh vegetables to everyday essentials,
              find what you need.
            </p>
          </div>

          <Link to="/explore" className="view-all-button">
            View all groceries <span>→</span>
          </Link>
        </div>

        <div className="grocery-grid">

          {popularGroceries.length === 0 && (
            <p className="market-loading">
              {groceriesError || "Loading popular groceries…"}
            </p>
          )}

          {popularGroceries.map((item) => (
            <Link
              to={`/prices?commodity=${encodeURIComponent(item.name)}`}
              className="grocery-card"
              key={item.id}
            >

              <div className="grocery-image">
                <img src={item.image} alt={item.name} />

                <span className="grocery-category">
                  {item.category}
                </span>
              </div>

              <div className="grocery-card-content">
                <h3>{item.name}</h3>
                <button id="compare-button">
                <span className="grocery-view">
                  Compare prices <span>→</span>
                </span>
                </button>
              </div>

            </Link>
          ))}

        </div>

      </section>

      {/* Markets */}
      <section className="markets-section">

        <div className="section-heading">
          <div>
            <span className="section-label">SHOP AROUND YOU</span>
            <h2>Discover local markets</h2>
            <p>
              Explore markets around Kilifi County and discover
              where to shop.
            </p>
          </div>

          <Link to="/market" className="view-all-button market-view-button">
            View all markets <span>→</span>
          </Link>
        </div>

        <div className="market-grid">

          {markets.length === 0 && (
            <p className="market-loading">
              {marketsError || "Loading markets…"}
            </p>
          )}

          {markets.map((market, index) => (
            <Link
              to={`/marketdetails/${market.id}`}
              className="market-card"
              key={market.id}
            >

              <div className="market-image">
                <img
                  src={market.image}
                  alt={market.name}
                />

                <span className="market-number">
                  0{index + 1}
                </span>

                <div className="market-image-overlay">
                  <span className="market-location">
                    <span>📍</span> {market.location}
                  </span>

                  <h3>{market.name}</h3>
                </div>
              </div>

              <div className="market-card-content">
                <p>{market.description}</p>
                <span className="market-explore">
                  Explore market <span>→</span>
                </span>
              </div>

            </Link>
          ))}

        </div>

      </section>

      {/* Community Section */}
      <section className="community-section">

        <div className="community-decoration">🌿</div>

        <div className="community-content">
          <span className="section-label">
            BE PART OF THE COMMUNITY
          </span>

          <h2>
            Your market knowledge
            <br />
            can make a difference.
          </h2>

          <p>
            Seen the price of tomatoes at your local market?
            Share it with other shoppers and help everyone
            make better shopping decisions.
          </p>

          <Link to="/register" className="community-button">
            Join the community <span>→</span>
          </Link>
        </div>

        <div className="community-illustration">
          <span>🥬</span>
          <span>🥕</span>
          <span>🍅</span>
          <span>🧅</span>
        </div>

      </section>

      {/* Footer */}
      <SiteFooter />

    </div>
  );
}

export default Home;
