
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaSearch,
  FaMapMarkerAlt,
  FaArrowRight,
  FaStore,
  FaMapMarkedAlt
} from "react-icons/fa";

import Navbar from "./components/navbar";
import SiteFooter from "../../components/SiteFooter";
import { fetchMarkets } from "./marketData";
import "./market.css";

function Market() {
  const [markets, setMarkets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("All Locations");

  useEffect(() => {
    let cancelled = false;

    fetchMarkets()
      .then((rows) => {
        if (cancelled) return;

        setMarkets(
          rows.map((market) => ({
            id: market.id,
            name: market.name,
            town: market.location,
            county: market.county?.includes("County")
              ? market.county
              : `${market.county} County`,
            image: market.image || "/images/grocery.png",
            description:
              market.description ||
              "Explore grocery prices reported by the local community.",
            type: "Local Market",
          }))
        );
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

  const locationOptions = [
    "All Locations",
    ...new Set(markets.map((market) => market.town).filter(Boolean)),
  ];

  const filteredMarkets = markets.filter((market) => {
    const matchesSearch =
      market.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      market.town.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesLocation =
      selectedLocation === "All Locations" ||
      market.town === selectedLocation;

    return matchesSearch && matchesLocation;
  });

  return (
    <div className="markets-page">

      {/* Navigation */}
      <Navbar />

      <main>

        {/* Hero section */}
        <section className="markets-hero">
          <div className="markets-hero-content">

            <span className="markets-hero-tag">
              <FaStore /> LOCAL MARKETS, BETTER CHOICES
            </span>

            <h1>
              Discover Local
              <span> Markets</span>
            </h1>

            <p>
              Find grocery markets around Kilifi County.
              Explore local shopping locations and compare
              community-reported prices before you shop.
            </p>

            <div className="markets-search-area">
              <FaSearch />

              <input
                type="text"
                placeholder="Search for a market or town..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

              <button
                type="button"
                onClick={() => setSearchTerm(searchTerm.trim())}
              >
                Search
              </button>
            </div>

            <div className="markets-hero-location">
              <FaMapMarkerAlt />
              Currently exploring Kilifi County, Kenya
            </div>

          </div>

          <div className="markets-hero-image">
            <img
              src="/images/grocery.png"
              alt="Fresh groceries in a shopping basket"
            />
          </div>
        </section>

        {/* Market directory */}
        <section className="markets-directory">

          <div className="markets-section-heading">
            <div>
              <span className="markets-small-heading">
                FIND YOUR MARKET
              </span>

              <h2>Browse Local Markets</h2>

              <p>
                Explore markets and discover the grocery prices
                reported by their communities.
              </p>
            </div>

            <div className="markets-count">
              <FaStore />
              {filteredMarkets.length} markets found
            </div>
          </div>

          {/* Filters */}
          <div className="markets-filters">

            <div className="market-filter-label">
              <FaMapMarkerAlt />
              <span>Filter by location:</span>
            </div>

            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
            >
              {locationOptions.map((location) => (
                <option key={location} value={location}>
                  {location}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="clear-market-filters"
              onClick={() => {
                setSearchTerm("");
                setSelectedLocation("All Locations");
              }}
            >
              Clear filters
            </button>

          </div>

          {/* Market cards */}
          {loading && (
            <p className="market-loading">Loading markets…</p>
          )}

          {!loading && error && (
            <p className="market-loading">{error}</p>
          )}

          {!loading && !error && filteredMarkets.length > 0 ? (

            <div className="markets-grid">

              {filteredMarkets.map((market) => (

                <article className="market-tile" key={market.id}>

                  <div className="market-tile-image">
                    <img
                      src={market.image}
                      alt={market.name}
                      onError={(e) => {
                        e.currentTarget.style.visibility = "hidden";
                      }}
                    />

                    <span className="market-tile-badge">
                      {market.type}
                    </span>
                  </div>

                  <div className="market-tile-content">

                    <span className="market-tile-location">
                      <FaMapMarkerAlt />
                      {market.town}, {market.county}
                    </span>

                    <h3>{market.name}</h3>

                    <p>{market.description}</p>

                    <div className="market-tile-footer">

                      <span className="market-tile-kind">
                        <FaStore />
                        Grocery Market
                      </span>

                      <Link
                        to={`/marketdetails/${market.id}`}
                        className="market-tile-link"
                      >
                        View Market
                        <FaArrowRight />
                      </Link>

                    </div>

                  </div>

                </article>

              ))}

            </div>

          ) : !loading && !error ? (

            <div className="no-markets-found">
              <FaSearch />
              <h3>No markets found</h3>
              <p>
                Try another market name or change your location filter.
              </p>

              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setSelectedLocation("All Locations");
                }}
              >
                View All Markets
              </button>
            </div>

          ) : null}

        </section>

        {/* Map introduction */}
        <section className="markets-map-section">

          <div className="markets-map-text">
            <span className="markets-small-heading">
              EXPLORE BY LOCATION
            </span>

            <h2>Find Markets Around Kilifi County</h2>

            <p>
              Sokomart aims to make it easier to discover local
              grocery markets and understand where they are located.
              A geographical map will help shoppers explore
              participating markets.
            </p>

            <div className="markets-map-feature">
              <FaMapMarkedAlt />
              <span>Market locations and geographical information</span>
            </div>
          </div>

          <div className="markets-map-placeholder">
            <FaMapMarkedAlt />

            <h3>Explore Market Locations</h3>

            <p>
              Interactive market map coming soon.
            </p>

            <span>Kilifi County, Kenya</span>
          </div>

        </section>

        {/* Contribution banner */}
        <section className="markets-contribution">

          <div className="markets-contribution-icon">
            🌿
          </div>

          <div className="markets-contribution-text">
            <h2>Help Your Community Shop Smarter</h2>

            <p>
              Visit a local market? Share the prices you observe
              and help other shoppers make informed decisions.
            </p>
          </div>

          <Link
            to="/register"
            className="markets-contribution-btn"
          >
            Join the Community
            <FaArrowRight />
          </Link>

        </section>

      </main>

      {/* Footer */}
      <SiteFooter />

    </div>
  );
}

export default Market;
