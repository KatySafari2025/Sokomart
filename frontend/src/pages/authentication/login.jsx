
import React, { useState } from "react";
import { Link, useNavigate} from "react-router-dom";
import { API_BASE_URL } from "../api";
import "./login.css";

function Login() {
  const navigate = useNavigate();

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);


  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
        // Step 1: Authenticate with Django
        const loginResponse = await fetch(
            `${API_BASE_URL}/api/accounts/token/`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    username: formData.username,
                    password: formData.password,
                }),
            }
        );

        const loginData = await loginResponse.json();

        if (!loginResponse.ok) {
            throw new Error(
                loginData.detail || "Invalid username or password."
            );
        }

        // Step 2: Store authentication tokens
        localStorage.setItem("access", loginData.access);
        localStorage.setItem("refresh", loginData.refresh);

        // Step 3: Retrieve the logged-in user's profile
        const profileResponse = await fetch(
            `${API_BASE_URL}/api/accounts/profile/`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${loginData.access}`,
                    "Content-Type": "application/json",
                },
            }
        );

        if (!profileResponse.ok) {
            throw new Error("Unable to retrieve your account details.");
        }

        const user = await profileResponse.json();

        // Step 4: Redirect according to account type
        if (user.is_staff) {
            navigate("/admin/dashboard");
        } else if (user.user_type === "CONTRIBUTOR") {
            navigate("/contributor/dashboard");
        } else if (user.user_type === "SHOPPER") {
            navigate("/home");
        } else {
            throw new Error("Your account type is not recognized.");
        }

    } catch (err) {
        localStorage.removeItem("access");
        localStorage.removeItem("refresh");

        setError(err.message);
    } finally {
        setLoading(false);
    }
};

    // Django authentication will be connected later.


  return (
    <div className="login-page">
      <div className="login-container">

        {/* LEFT WELCOME SECTION */}
        <div className="login-welcome">

          <div className="brand">
            <span className="brand-icon">🌿</span>
            <h2>SokoMart</h2>
          </div>

          <div className="welcome-content">
            <span className="welcome-tag">
              FRESH • LOCAL • SMART
            </span>

            <h1>
              Welcome<br />Back!
            </h1>

            <p>
              Your smarter shopping experience starts here.
              Compare grocery prices, discover local markets
              and make informed shopping decisions.
            </p>
          </div>

          <div className="welcome-image">
            <img
              src="/images/grocery.png"
              alt="Fresh vegetables and groceries"
            />
          </div>

          <div className="welcome-footer">
            <p>
              Fresh choices. Better prices. Stronger communities.
            </p>
          </div>

        </div>

        {/* RIGHT LOGIN FORM */}
        <div className="login-form-section">

          <div className="form-heading">
            <span className="form-tag">YOUR ACCOUNT</span>
            <h2>Welcome Back</h2>
            <p>Enter your account details to continue.</p>
          </div>

          <form onSubmit={handleSubmit}>

            {/* USERNAME */}
            <div className="form-group">
              <label htmlFor="username">Username</label>

              <input
                id="username"
                type="text"
                name="username"
                placeholder="Enter your username"
                value={formData.username}
                onChange={handleChange}
                autoComplete="username"
                required
              />
            </div>

            {/* PASSWORD */}
            <div className="form-group">
              <label htmlFor="password">Password</label>

              <input
                id="password"
                type="password"
                name="password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                autoComplete="current-password"
                required
              />
            </div>

            {/* FORGOT PASSWORD */}
            <div className="forgot-password">
              <Link to="/forgot-password">
                Forgot password?
              </Link>
            </div>

            {error && (
    <p style={{ color: "red", marginBottom: "15px" }}>
        {error}
    </p>
)}

            {/* LOGIN BUTTON */}
            <button type="submit" className="login-btn" disabled={loading}>
              {loading ? "Logging in..." : "Login"}
            </button>

            {/* REGISTRATION LINK */}
            <p className="register-link">
              Don't have an account?
              <Link to="/register"> Create Account</Link>
            </p>

          </form>

        </div>
      </div>
    </div>
  );
}

export default Login;


   