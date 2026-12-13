
import React, { useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "./components/navbar";
import SiteFooter from "../../components/SiteFooter";
import {
  commodities,
  commodityCategories,
  commodityMarketNames,
} from "../../data/commodities";
import "./explore.css";

function Explore() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [market, setMarket] = useState("All Markets");

  const categories = commodityCategories;
  const markets = commodityMarketNames;

  // Filter commodities based on search, category and market.
  const filteredGroceries = commodities.filter((item) => {
    const matchesSearch = item.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      category === "All" || item.category === category;

    const matchesMarket =
      market === "All Markets" ||
      item.markets.some((entry) => entry.name === market);

    return matchesSearch && matchesCategory && matchesMarket;
  });

  return (
    <div className="explore-page">

      {/* Navigation */}
      <Navbar />

      {/* Page Heading */}
      <section className="explore-hero">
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
        {filteredGroceries.length > 0 ? (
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
                      KSh {item.latestPrice} / {item.unit}
                    </strong>
                  </div>

                  <p className="market-name">
                    📍 {item.latestMarket}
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
        ) : (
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
        )}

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
