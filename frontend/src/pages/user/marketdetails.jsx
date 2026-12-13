
import React, { useState } from "react";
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
import SiteFooter from "../../components/SiteFooter";
import "./marketdetails.css";

// Demonstration data for the proposed pilot markets.
// Replace with API data from Django later.
const marketData = {
  "1": {
    id: "1",
    name: "Kilifi Market",
    town: "Kilifi Town",
    county: "Kilifi County",
    image: "/images/kilifi_market.png",
    description:
      "Explore community-reported grocery prices from Kilifi Market. Compare the cost of everyday household groceries and make informed shopping decisions.",
    locationDescription:
      "Located in Kilifi Town, within Kilifi County, Kenya.",
    commodities: [
      {
        id: "1",
        name: "Tomatoes",
        category: "Vegetables",
        image: "/images/tomatoes.png",
        price: 60,
        unit: "kg",
        date: "02 Dec 2026"
      },
      {
        id: "2",
        name: "Onions",
        category: "Vegetables",
        image: "/images/onions.png",
        price: 80,
        unit: "kg",
        date: "02 Dec 2026"
      },
      {
        id: "3",
        name: "Potatoes",
        category: "Vegetables",
        image: "/images/potatoes.png",
        price: 70,
        unit: "kg",
        date: "02 Dec 2026"
      },
      {
        id: "4",
        name: "Rice",
        category: "Grains",
        image: "/images/rice.jpg",
        price: 150,
        unit: "kg",
        date: "02 Dec 2026"
      },
            {
        id: "5",
        name: "Beans",
        category: "Legumes",
        image: "/images/beans.png",
        price: 140,
        unit: "kg",
        date: "30 Nov 2026"
      },
      {
        id: "6",
        name: "Cabbage",
        category: "Vegetables",
        image: "/images/cabbage.png",
        price: 170,
        unit: "kg",
        date: "30 Nov 2026"
      },
      {
        id: "7",
        name: "Cooking Oil",
        category: "Essentials",
        image: "/images/cooking_oil.png",
        price: 260,
        unit: "litre",
        date: "30 Nov 2026"
      },
    ],
    history: [
      { day: "Mon", price: 70 },
      { day: "Tue", price: 75 },
      { day: "Wed", price: 68 },
      { day: "Thu", price: 85 },
      { day: "Fri", price: 80 },
      { day: "Sat", price: 90 },
      { day: "Sun", price: 80 }
    ]
  },

  "2": {
    id: "2",
    name: "Mnarani Market",
    town: "Mnarani",
    county: "Kilifi County",
    image: "/images/Mnarani_market.png",
    description:
      "Explore grocery prices reported by the community around Mtwapa. Discover available commodities and compare their prices.",
    locationDescription:
      "Located in Mtwapa, Kilifi County, Kenya.",
    commodities: [
      {
        id: "1",
        name: "Tomatoes",
        category: "Vegetables",
        image: "/images/tomatoes.png",
        price: 80,
        unit: "kg",
        date: "01 Dec 2026"
      },
      {
        id: "2",
        name: "Onions",
        category: "Vegetables",
        image: "/images/onions.png",
        price: 100,
        unit: "kg",
        date: "01 Dec 2026"
      },
      {
        id: "3",
        name: "Potatoes",
        category: "Vegetables",
        image: "/images/potatoes.png",
        price: 75,
        unit: "kg",
        date: "01 Dec 2026"
      },
      {
        id: "4",
        name: "Rice",
        category: "Grains",
        image: "/images/rice.jpg",
        price: 175,
        unit: "kg",
        date: "01 Dec 2026"
      },
            {
        id: "5",
        name: "Beans",
        category: "Legumes",
        image: "/images/beans.png",
        price: 180,
        unit: "kg",
        date: "30 Nov 2026"
      },
      {
        id: "6",
        name: "Cabbage",
        category: "Vegetables",
        image: "/images/cabbage.png",
        price: 150,
        unit: "kg",
        date: "30 Nov 2026"
      },
      {
        id: "7",
        name: "Cooking Oil",
        category: "Essentials",
        image: "/images/cooking_oil.png",
        price: 260,
        unit: "litre",
        date: "30 Nov 2026"
      },
    ],
    history: [
      { day: "Mon", price: 85 },
      { day: "Tue", price: 80 },
      { day: "Wed", price: 90 },
      { day: "Thu", price: 95 },
      { day: "Fri", price: 88 },
      { day: "Sat", price: 100 },
      { day: "Sun", price: 95 }
    ]
  },

  "3": {
    id: "3",
    name: "Charo Wa Mae Market",
    town: "Charo Wa Mae",
    county: "Kilifi County",
    image: "/images/Charowamae_market.png",
    description:
      "Discover community-reported grocery prices in Charo Wa Mae. Explore the latest available price information for household shopping.",
    locationDescription:
      "Located in Charo Wa Mae, Kilifi County, Kenya.",
    commodities: [
      {
        id: "1",
        name: "Tomatoes",
        category: "Vegetables",
        image: "/images/tomatoes.png",
        price: 100,
        unit: "kg",
        date: "30 Nov 2026"
      },
      {
        id: "2",
        name: "Onions",
        category: "Vegetables",
        image: "/images/onions.png",
        price: 120,
        unit: "kg",
        date: "30 Nov 2026"
      },
      {
        id: "3",
        name: "Potatoes",
        category: "Vegetables",
        image: "/images/potatoes.png",
        price: 90,
        unit: "kg",
        date: "30 Nov 2026"
      },
      {
        id: "4",
        name: "Rice",
        category: "Grains",
        image: "/images/rice.png",
        price: 200,
        unit: "kg",
        date: "30 Nov 2026"
      },
            {
        id: "5",
        name: "Beans",
        category: "Legumes",
        image: "/images/beans.png",
        price: 140,
        unit: "kg",
        date: "30 Nov 2026"
      },
      {
        id: "6",
        name: "Cabbage",
        category: "Vegetables",
        image: "/images/cabbage.png",
        price: 120,
        unit: "kg",
        date: "30 Nov 2026"
      },
      {
        id: "7",
        name: "Cooking Oil",
        category: "Essentials",
        image: "/images/cooking_oil.png",
        price: 300,
        unit: "litre",
        date: "30 Nov 2026"
      },
    ],
    history: [
      { day: "Mon", price: 95 },
      { day: "Tue", price: 100 },
      { day: "Wed", price: 105 },
      { day: "Thu", price: 110 },
      { day: "Fri", price: 105 },
      { day: "Sat", price: 115 },
      { day: "Sun", price: 110 }
    ]
  },

    "4": {
    id: "4",
    name: "Tezo Market",
    town: "Tezo",
    county: "Kilifi County",
    image: "/images/Tezo_market.png",
    description:
      "Discover community-reported grocery prices in Tezo. Explore the latest available price information for household shopping.",
    locationDescription:
      "Located in Tezo, Kilifi County, Kenya.",
    commodities: [
      {
        id: "1",
        name: "Tomatoes",
        category: "Vegetables",
        image: "/images/tomatoes.png",
        price: 100,
        unit: "kg",
        date: "30 Nov 2026"
      },
      {
        id: "2",
        name: "Onions",
        category: "Vegetables",
        image: "/images/onions.png",
        price: 120,
        unit: "kg",
        date: "30 Nov 2026"
      },
      {
        id: "3",
        name: "Potatoes",
        category: "Vegetables",
        image: "/images/potatoes.png",
        price: 90,
        unit: "kg",
        date: "30 Nov 2026"
      },
      {
        id: "4",
        name: "Rice",
        category: "Grains",
        image: "/images/rice.png",
        price: 200,
        unit: "kg",
        date: "30 Nov 2026"
      },
      {
        id: "5",
        name: "Beans",
        category: "Legumes",
        image: "/images/beans.png",
        price: 160,
        unit: "kg",
        date: "30 Nov 2026"
      },
      {
        id: "6",
        name: "Cabbage",
        category: "Vegetables",
        image: "/images/cabbage.png",
        price: 150,
        unit: "kg",
        date: "30 Nov 2026"
      },
      {
        id: "7",
        name: "Cooking Oil",
        category: "Essentials",
        image: "/images/cooking_oil.png",
        price: 280,
        unit: "litre",
        date: "30 Nov 2026"
      },
    

    ],
    history: [
      { day: "Mon", price: 95 },
      { day: "Tue", price: 100 },
      { day: "Wed", price: 105 },
      { day: "Thu", price: 110 },
      { day: "Fri", price: 105 },
      { day: "Sat", price: 115 },
      { day: "Sun", price: 110 }
    ]
  }
};

function MarketDetails() {
  const { id } = useParams();

  const market = marketData[id];

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState("All Categories");

  if (!market) {
    return (
      <div className="market-details-not-found">
        <FaStore />
        <h2>Market not found</h2>
        <p>We could not find the market you are looking for.</p>
        <Link to="/markets/${market.id}">Back to Markets</Link>
      </div>
    );
  }

  const filteredCommodities = market.commodities.filter(
    (item) => {
      const matchesSearch = item.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

      const matchesCategory =
        selectedCategory === "All Categories" ||
        item.category === selectedCategory;

      return matchesSearch && matchesCategory;
    }
  );

  const categories = [
    "All Categories",
    ...new Set(market.commodities.map((item) => item.category))
  ];

  const averagePrice =
    market.commodities.reduce(
      (total, item) => total + item.price,
      0
    ) / market.commodities.length;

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

              <Link to="/markets/${market.id}" className="md-back-link">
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
                <h3>{market.commodities.length}</h3>
                <small>With sample price records</small>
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
                  Example trend for tomatoes at {market.name}.
                </p>
              </div>

              <span className="md-trend-period">
                Sample 7-day view
              </span>
            </div>

            <div className="md-chart-container">
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={market.history}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip
                    formatter={(value) => [
                      `KSh ${value}`,
                      "Tomato price"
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
            decisions. The figures currently shown are demonstration
            data, not verified market prices.
          </div>

        </div>

      </main>

      {/* Footer */}
      <SiteFooter />

    </div>
  );
}

export default MarketDetails;
