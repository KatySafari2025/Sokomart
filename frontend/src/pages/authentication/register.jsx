
import React, { useState } from "react";
import { Link, useNavigate} from "react-router-dom";
import { API_BASE_URL } from "../api";
import {
  FaLeaf,
  FaShoppingBasket,
  FaChartLine,
  FaMapMarkerAlt,
  FaUser,
  FaStore,
  FaUserShield
} from "react-icons/fa";
import "./register.css";

function Register() {
  const navigate = useNavigate(); 

  const [formData, setFormData] = useState({
    full_name: "",
    username: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    user_type: "user",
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

    // Check whether passwords match
    if (formData.password !== formData.confirmPassword) {
        alert("Passwords do not match.");
        return;
    }

    // Prepare data for Django
    const registrationData = {
        full_name: formData.full_name,
        username: formData.username,
        email: formData.email,
        phone: formData.phone,
        user_type: formData.user_type,
        password: formData.password,
    };

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/accounts/register/`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(registrationData),
            }
        );

        const data = await response.json();

        if (!response.ok) {
            const errors = Object.entries(data)
                .map(([field, messages]) => {
                    const message = Array.isArray(messages)
                        ? messages.join(", ")
                        : messages;

                    return `${field}: ${message}`;
                })
                .join("\n");

            alert(errors || "Registration failed. Please try again.");
            return;
        }

alert("Account created successfully! Redirecting to login...");

navigate("/");

        setFormData({
            full_name: "",
            username: "",
            email: "",
            phone: "",
            password: "",
            confirmPassword: "",
            user_type: "",
        });

    } catch (error) {
        console.error("Registration error:", error);
        alert(
            "Unable to connect to the server. Please check that Django is running."
        );
    }
};

    // Django registration API will be connected later.


  return (
    <div className="register-page">
      <div className="register-container">

        {/* LEFT BRANDING PANEL */}
        <section className="register-welcome">

          <Link to="/" className="register-brand">
            <span className="brand-icon">
              <FaLeaf />
            </span>
            <span>SokoMart</span>
          </Link>

          <div className="welcome-content">
            <span className="welcome-tag">
              FRESH • LOCAL • SMART
            </span>

            <h1>
              Shop smarter.
              <span> Save more.</span>
            </h1>

            <p>
              Discover affordable groceries, compare prices
              across local markets and make every shopping
              decision count.
            </p>
          </div>

          {/* FEATURE HIGHLIGHTS */}
          <div className="welcome-features">

            <div className="welcome-feature">
              <span><FaShoppingBasket /></span>
              <div>
                <h4>Compare prices</h4>
                <p>Find better grocery deals.</p>
              </div>
            </div>

            <div className="welcome-feature">
              <span><FaMapMarkerAlt /></span>
              <div>
                <h4>Explore local markets</h4>
                <p>Discover markets around Kilifi.</p>
              </div>
            </div>

            <div className="welcome-feature">
              <span><FaChartLine /></span>
              <div>
                <h4>Make smarter choices</h4>
                <p>Shop with better information.</p>
              </div>
            </div>

          </div>

          {/* GROCERY IMAGE */}
          <div className="welcome-image">
            <img
              src="/images/grocery.png"
              alt="Fresh vegetables and groceries"
            />
            <div className="image-caption">
              <span>🌿</span>
              <p>Fresh choices. Better prices.</p>
            </div>
          </div>

          <div className="welcome-footer">
            Your community. Your markets. Your smarter shopping.
          </div>

        </section>

        {/* RIGHT REGISTRATION SECTION */}
        <section className="register-form-section">

          <div className="form-heading">
            <span className="form-tag">GET STARTED TODAY</span>
            <h2>Create your account</h2>
            <p>
              Join the Sokomart community and start shopping smarter.
            </p>
          </div>

          <form onSubmit={handleSubmit}>

            <div className="form-grid">

              <div className="form-group">
                <label htmlFor="fullName">Full name</label>
                <input
                  id="fullName"
                  type="text"
                  name="full_name"
                  placeholder="Enter your full name"
                  value={formData.full_name}
                  onChange={handleChange}
                  autoComplete="name"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="username">Username</label>
                <input
                  id="username"
                  type="text"
                  name="username"
                  placeholder="Choose a username"
                  value={formData.username}
                  onChange={handleChange}
                  autoComplete="username"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="email">Email address</label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  placeholder="example@email.com"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="phone">Phone number</label>
                <input
                  id="phone"
                  type="tel"
                  name="phone"
                  placeholder="0712345678"
                  value={formData.phone}
                  onChange={handleChange}
                  autoComplete="tel"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  name="password"
                  placeholder="Create a password"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">
                  Confirm password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  name="confirmPassword"
                  placeholder="Repeat your password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </div>

            </div>

            {/* ROLE SELECTION */}
            <div className="form-group role-group">
              <label className="role-heading">
                How would you like to use Sokomart?
              </label>

              <div className="role-options">

                <label className="role-option">
                  <input
                    type="radio"
                    name="user_type"
                    value="SHOPPER"
                    checked={formData.user_type === "SHOPPER"}
                    onChange={handleChange}
                    required
                  />
                  <span className="role-icon">
                    <FaUser />
                  </span>
                  <span className="role-text">
                    <strong>Shopper</strong>
                    <small>Compare prices</small>
                  </span>
                </label>

                <label className="role-option">
                  <input
                    type="radio"
                    name="user_type"
                    value="CONTRIBUTOR"
                    checked={formData.user_type === "CONTRIBUTOR"}
                    onChange={handleChange}
                    required
                  />
                  <span className="role-icon">
                    <FaStore />
                  </span>
                  <span className="role-text">
                    <strong>Contributor</strong>
                    <small>Submit prices</small>
                  </span>
                </label>

              </div>
            </div>

            <button type="submit" className="register-btn">
              Create Account <span>→</span>
            </button>

            <p className="login-link">
              Already have an account?
              <Link to="/"> Login</Link>
            </p>

            <p className="form-terms">
              By creating an account, you agree to use Sokomart
              responsibly and provide accurate information.
            </p>

          </form>

        </section>
      </div>
    </div>
  );
}

export default Register;

