
import React, { useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "./components/navbar";
import SiteFooter from "../../components/SiteFooter";
import { commodities } from "../../data/commodities";
import "./home.css";

function Home() {
  const [search, setSearch] = useState("");

  const markets = [
    {
      id: "1",
      name: "Kilifi Market",
      location: "Kilifi Town",
      image: "/images/kilifi_market.png",
      description: "Explore fresh produce and everyday essentials."
    },
    {
      id: "2",
      name: "Mnarani Market",
      location: "Mnarani",
      image: "/images/Mnarani_market.png",
      description: "Discover grocery options around Mnarani."
    },
    {
      id: "3",
      name: "Charo Wa Mae Market",
      location: "Charo Wa Mae",
      image: "/images/Charowamae_market.png",
      description: "Compare locally reported grocery prices."
    },
    {
      id: "4",
      name: "Tezo Market",
      location: "Tezo",
      image: "/images/Tezo_market.png",
      description: "Find everyday shopping essentials."
    }
  ];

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
            <h2>9+</h2>
            <p>Groceries to explore</p>
          </div>
        </div>

        <div className="stat-item">
          <span className="stat-icon">🏪</span>
          <div>
            <h2>4</h2>
            <p>Local markets</p>
          </div>
        </div>

        <div className="stat-item">
          <span className="stat-icon">📊</span>
          <div>
            <h2>--</h2>
            <p>Community reports</p>
          </div>
        </div>

        <div className="stat-item">
          <span className="stat-icon">🕒</span>
          <div>
            <h2>--</h2>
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

          {commodities.map((item) => (
            <Link
              to={`/commodity/${item.id}`}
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
