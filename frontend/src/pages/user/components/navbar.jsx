
import { NavLink } from "react-router-dom";
import "./navbar.css";

// Shared navigation links for every shopper-facing page.
const navLinks = [
  { label: "Home", to: "/home" },
  { label: "Explore", to: "/explore" },
  { label: "Market", to: "/market" },
  { label: "Prices", to: "/prices" },
];

function Navbar() {
  return (
    <nav className="home-navbar">
      <div className="navbar-left">
        <NavLink to="/home" className="home-logo">
          <span className="logo-icon">🌿</span>
          <span>SokoMart</span>
        </NavLink>

        <div className="nav-links">
          {navLinks.map((link) => (
            <NavLink
              key={link.label}
              to={link.to}
              end
              className={({ isActive }) => (isActive ? "active" : undefined)}
            >
              {link.label}
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
