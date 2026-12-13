import { useEffect, useState } from "react";
import {
  FaCheckCircle,
  FaExclamationCircle,
  FaUserCircle,
  FaEnvelope,
  FaPhone,
  FaIdBadge,
  FaCalendarAlt,
  FaSave,
} from "react-icons/fa";
import SiteFooter from "../../components/SiteFooter";
import ContributorSidebar from "./ContributorSidebar";
import ContributorTopbar from "./ContributorTopbar";
import useContributorLogout from "./useContributorLogout";
import { API_BASE_URL, apiFetch } from "../api";
import { invalidateContributorName } from "./contributorProfile";
import "./dashboard.css";
import "./profile.css";

const PROFILE_URL = `${API_BASE_URL}/api/accounts/profile/`;

const formatDate = (value) => {
  if (!value) return "Not available";

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) return value;

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Turn a DRF error payload into a readable one-line message.
const readErrorMessage = (data, status) => {
  if (typeof data === "string" && data.trim()) return data;
  if (data && data.detail) return data.detail;
  if (data && typeof data === "object") {
    const messages = Object.entries(data).map(([field, value]) => {
      const text = Array.isArray(value) ? value.join(" ") : String(value);
      return `${field}: ${text}`;
    });

    if (messages.length) return messages.join(" | ");
  }

  return `Request failed (${status}). Please try again.`;
};

function Profile() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const handleLogout = useContributorLogout();

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Load the signed-in contributor's profile once.
  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      setLoading(true);
      setLoadError("");

      try {
        const response = await apiFetch(PROFILE_URL);
        const data = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(readErrorMessage(data, response.status));
        }

        if (cancelled) return;

        setProfile(data);
        setForm({
          full_name: data.full_name || "",
          email: data.email || "",
          phone: data.phone || "",
        });
      } catch (err) {
        if (!cancelled) {
          console.error("Error loading profile:", err);
          setLoadError(err.message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  const contributorName = form.full_name || profile?.full_name || "";
  const displayName = contributorName || profile?.username || "Contributor";
  const firstName = displayName.split(" ")[0];

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({ ...current, [name]: value }));
    setSuccessMessage("");
    setSaveError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.full_name.trim() || !form.phone.trim()) {
      setSaveError("Full name and phone number are required.");
      return;
    }

    setSaving(true);
    setSaveError("");
    setSuccessMessage("");

    try {
      const response = await apiFetch(PROFILE_URL, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(readErrorMessage(data, response.status));
      }

      setProfile(data);
      setForm({
        full_name: data.full_name || "",
        email: data.email || "",
        phone: data.phone || "",
      });
      invalidateContributorName();
      setSuccessMessage("Your profile has been updated.");
    } catch (err) {
      console.error("Error updating profile:", err);
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="contributor-dashboard">
      <ContributorSidebar
        name={displayName}
        isOpen={sidebarOpen}
        onClose={closeSidebar}
        onLogout={handleLogout}
      />

      <main className="contributor-main profile-main">
        <ContributorTopbar
          title="My Profile"
          breadcrumb="Workspace / My Profile"
          firstName={firstName}
          onOpenSidebar={() => setSidebarOpen(true)}
        />

        <section className="profile-intro">
          <div>
            <span className="dashboard-eyebrow">ACCOUNT SETTINGS</span>
            <h1>Your Contributor Profile</h1>
            <p>
              Review the details linked to your account and update the ones you
              can change.
            </p>
          </div>
        </section>

        {loading && (
          <div className="profile-card profile-placeholder">
            Loading your profile…
          </div>
        )}

        {!loading && loadError && (
          <div className="profile-card profile-placeholder profile-error">
            <FaExclamationCircle />
            <span>{loadError}</span>
          </div>
        )}

        {!loading && !loadError && (
          <>
            {/* IDENTITY CARD */}
            <section className="profile-card profile-summary">
              <div className="profile-avatar-large">
                {firstName.charAt(0)}
              </div>

              <div className="profile-summary-text">
                <h2>{displayName}</h2>
                <p>@{profile?.username}</p>
                <span className="profile-role-badge">Contributor</span>
              </div>

              <div className="profile-meta">
                <div>
                  <span>Account type</span>
                  <strong>Price contributor</strong>
                </div>
                <div>
                  <span>Member since</span>
                  <strong>{formatDate(profile?.date_joined)}</strong>
                </div>
              </div>
            </section>

            {/* EDITABLE DETAILS */}
            <section className="profile-card">
              <div className="profile-card-heading">
                <div>
                  <h2>Account details</h2>
                  <p>Update the information administrators use to contact you.</p>
                </div>
              </div>

              {successMessage && (
                <div className="profile-alert profile-alert-success">
                  <FaCheckCircle />
                  <span>{successMessage}</span>
                </div>
              )}

              {saveError && (
                <div className="profile-alert profile-alert-error">
                  <FaExclamationCircle />
                  <span>{saveError}</span>
                </div>
              )}

              <form className="profile-form" onSubmit={handleSubmit}>
                <label className="profile-field">
                  <span>
                    <FaUserCircle /> Full name
                  </span>
                  <input
                    type="text"
                    name="full_name"
                    value={form.full_name}
                    onChange={handleChange}
                    maxLength={150}
                    required
                  />
                </label>

                <label className="profile-field">
                  <span>
                    <FaEnvelope /> Email address
                  </span>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                  />
                </label>

                <label className="profile-field">
                  <span>
                    <FaPhone /> Phone number
                  </span>
                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    maxLength={15}
                    required
                  />
                </label>

                <label className="profile-field profile-field-readonly">
                  <span>
                    <FaIdBadge /> Username
                  </span>
                  <input
                    type="text"
                    value={profile?.username || ""}
                    readOnly
                    tabIndex={-1}
                  />
                  <small>Usernames cannot be changed.</small>
                </label>

                <div className="profile-actions">
                  <button
                    type="submit"
                    className="profile-save-button"
                    disabled={saving}
                  >
                    <FaSave />
                    {saving ? "Saving…" : "Save changes"}
                  </button>

                  <p>
                    <FaCalendarAlt /> Joined {formatDate(profile?.date_joined)}
                  </p>
                </div>
              </form>
            </section>
          </>
        )}

        {/* FOOTER */}
        <SiteFooter variant="compact" />
      </main>
    </div>
  );
}

export default Profile;
