import { Link } from "react-router-dom";
import "./SiteFooter.css";

// Shared footer used across SokoMart.
// - "full" (default): public/shopper pages get the branded site footer.
// - "compact": contributor and administrator panels get a slim footer
//   that fits inside their content area.
const exploreLinks = [
  { label: "Home", to: "/home" },
  { label: "Groceries", to: "/explore" },
  { label: "Markets", to: "/market" },
  { label: "Compare prices", to: "/prices" },
];

const communityLinks = [
  { label: "Create an account", to: "/register" },
  { label: "Log in", to: "/" },
];

function SiteFooter({ variant = "full" }) {
  if (variant === "compact") {
    return (
      <footer className="site-footer-compact">
        <p>© 2026 Sokomart. All rights reserved.</p>
        <p>Shop smarter. Compare prices. Save more.</p>
      </footer>
    );
  }

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">

        <div className="site-footer-top">

          <div className="site-footer-brand">
            <Link to="/home" className="site-footer-logo">
              <span aria-hidden="true">🌿</span>
              SokoMart
            </Link>

            <p>
              Shop smarter. Compare prices. Save more.
              Community-reported grocery prices from local
              markets across Kilifi County.
            </p>
          </div>

          <nav className="site-footer-column" aria-label="Explore SokoMart">
            <h4>Explore</h4>
            {exploreLinks.map((link) => (
              <Link key={link.label} to={link.to}>
                {link.label}
              </Link>
            ))}
          </nav>

          <nav className="site-footer-column" aria-label="Join SokoMart">
            <h4>Community</h4>
            {communityLinks.map((link) => (
              <Link key={link.label} to={link.to}>
                {link.label}
              </Link>
            ))}
          </nav>

        </div>

        <div className="site-footer-bottom">
          <p>© 2026 Sokomart. All rights reserved.</p>
          <p>
            Made for smarter local shopping
            <span aria-hidden="true"> 🌱</span>
          </p>
        </div>

      </div>
    </footer>
  );
}

export default SiteFooter;
