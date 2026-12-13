import { useEffect, useState } from "react";
import { API_BASE_URL, apiFetch } from "../api";
import { Link } from "react-router-dom";
import {
  FaClipboardList,
  FaCamera,
  FaCheckCircle,
  FaInfoCircle,
  FaCloudUploadAlt,
  FaPlusCircle,
  FaShoppingBasket,
} from "react-icons/fa";

import SiteFooter from "../../components/SiteFooter";
import ContributorSidebar from "./ContributorSidebar";
import ContributorTopbar from "./ContributorTopbar";
import useContributorLogout from "./useContributorLogout";
import "./dashboard.css";
import "./submitprice.css";

const readApiError = (data, status) => {
  if (typeof data === "string" && data.trim()) return data;
  if (data?.detail) return data.detail;

  if (data && typeof data === "object") {
    const messages = Object.entries(data).map(([field, value]) => {
      const text = Array.isArray(value) ? value.join(" ") : String(value);
      return `${field}: ${text}`;
    });

    if (messages.length) return messages.join(" | ");
  }

  return `Request failed (${status}).`;
};

const initialForm = {
  commodity: "",
  category: "",
  market: "",
  price: "",
  quantity: "1",
  unit: "KG",
  observationDate: new Date().toLocaleDateString("en-CA"),
  notes: "",
};

function SubmitPrice() {
  const [menuOpen, setMenuOpen] = useState(false);
  const handleLogout = useContributorLogout();
  const [form, setForm] = useState(initialForm);
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [errors, setErrors] = useState({});
  const [submittedReport, setSubmittedReport] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState("");

  const [commodities, setCommodities] = useState([]);
  const [markets, setMarkets] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [optionsError, setOptionsError] = useState("");
  useEffect(() => {
  const fetchFormOptions = async () => {
    try {
      setLoadingOptions(true);
      setOptionsError("");

      const [commoditiesResponse, marketsResponse] = await Promise.all([

        apiFetch(`${API_BASE_URL}/api/commodities/items/`),
        apiFetch(`${API_BASE_URL}/api/markets/`),
      ]);

      if (!commoditiesResponse.ok || !marketsResponse.ok) {
        throw new Error("Unable to load commodities and markets.");
      }


const commoditiesData = await commoditiesResponse.json();
const marketsData = await marketsResponse.json();

const marketsUrl = marketsData.markets;

if (!marketsUrl) {
  throw new Error("Markets data URL was not provided.");
}

const actualMarketsResponse = await apiFetch(marketsUrl);

if (!actualMarketsResponse.ok) {
  throw new Error("Unable to load market records.");
}

const actualMarketsData = await actualMarketsResponse.json();

setCommodities(
  Array.isArray(commoditiesData)
    ? commoditiesData
    : commoditiesData.results || []
);

setMarkets(
  Array.isArray(actualMarketsData)
    ? actualMarketsData
    : actualMarketsData.results || []
);

    } catch (error) {
      console.error("Error loading form options:", error);
      setOptionsError(error.message);
    } finally {
      setLoadingOptions(false);
    }
  };

  fetchFormOptions();
}, []);


  const handleChange = (event) => {
    const { name, value } = event.target;

    if (name === "commodity") {
      const selected = commodities.find(
  (item) => String(item.id) === value
);
     

      setForm((previous) => ({
        ...previous,
        commodity: value,
        category: selected ? selected.category_name : "",
      }));
    } else {
      setForm((previous) => ({
        ...previous,
        [name]: value,
      }));
    }

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!form.commodity) newErrors.commodity = "Please select a commodity.";
    if (!form.market) newErrors.market = "Please select a market.";

    if (!form.price || Number(form.price) <= 0) {
      newErrors.price = "Enter a valid price greater than zero.";
    }

    if (!form.quantity || Number(form.quantity) <= 0) {
      newErrors.quantity = "Enter a valid quantity greater than zero.";
    }

    if (!form.observationDate) {
      newErrors.observationDate = "Please select the observation date.";
    } else if (
      form.observationDate >
      new Date().toLocaleDateString("en-CA")
    ) {
      newErrors.observationDate = "The observation date cannot be in the future.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handlePhotoChange = (event) => {
    const selectedFile = event.target.files[0];

    if (!selectedFile) return;

    if (!selectedFile.type.startsWith("image/")) {
      setErrors((previous) => ({
        ...previous,
        photo: "Please select an image file.",
      }));
      event.target.value = "";
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setErrors((previous) => ({
        ...previous,
        photo: "Image size must not exceed 5 MB.",
      }));
      event.target.value = "";
      return;
    }

    setPhoto(selectedFile);
    setPhotoPreview("");

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoPreview(reader.result);
      }
    };
    reader.readAsDataURL(selectedFile);

    setErrors((previous) => ({
      ...previous,
      photo: "",
    }));
  };

  const clearPhoto = () => {
    setPhoto(null);
    setPhotoPreview("");
  };

const handleSubmit = async (event) => {
  event.preventDefault();

  if (!validateForm()) return;

  setIsSubmitting(true);
  setSubmissionError("");

  try {
    const response = await apiFetch(
      `${API_BASE_URL}/api/price-reports/reports/`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          commodity: Number(form.commodity),
          market: Number(form.market),
          price: form.price,
          quantity: form.quantity,
          unit: form.unit,
          date_observed: form.observationDate,
          notes: form.notes,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      const errorMessage =
        typeof data === "object"
          ? Object.entries(data)
              .map(([field, messages]) =>
                `${field}: ${
                  Array.isArray(messages)
                    ? messages.join(", ")
                    : messages
                }`
              )
              .join(" | ")
          : "Unable to submit your report.";

      throw new Error(errorMessage);
    }

    let photoUploadError = "";

    if (photo) {
      try {
        const imageData = new FormData();
        imageData.append("report", String(data.id));
        imageData.append("image", photo);

        const imageResponse = await apiFetch(
          `${API_BASE_URL}/api/price-reports/images/`,
          {
            method: "POST",
            body: imageData,
          }
        );

        const imagePayload = await imageResponse.json().catch(() => null);

        if (!imageResponse.ok) {
          photoUploadError = readApiError(
            imagePayload,
            imageResponse.status
          );
        }
      } catch (err) {
        photoUploadError = err.message;
      }
    }

    setSubmittedReport({
      ...data,
      reference: `SP-${data.id}`,
      photoName: photo && !photoUploadError ? photo.name : null,
      photoUploadError,
    });

  } catch (error) {
    console.error("Error submitting price report:", error);
    setSubmissionError(error.message);
  } finally {
    setIsSubmitting(false);
  }
};


  const handleReset = () => {
    setForm(initialForm);
    setPhoto(null);
    setPhotoPreview("");
    setErrors({});
    setSubmittedReport(null);
  };

  return (
    <div className="contributor-dashboard submit-price-page">
      <ContributorSidebar
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        onLogout={handleLogout}
      />

      <main className="contributor-main submit-price-main">
        <ContributorTopbar
          title="Submit a Price"
          breadcrumb="Workspace / Submit Price"
          onOpenSidebar={() => setMenuOpen(true)}
          showSubmitButton={false}
          trailing={
            <Link to="/contributor/my-reports" className="view-reports-link">
              <FaClipboardList />
              My Reports
            </Link>
          }
        />

        <section className="submit-page-content">

          {submittedReport ? (
            <div className="submission-success">
              <div className="success-icon">
                <FaCheckCircle />
              </div>

              <h2>Price Submitted Successfully!</h2>
              <p>
                Your price report has been recorded and is now awaiting
                administrator review.
              </p>

              <div className="success-report-details">
                <h3>Submission Summary</h3>

                <div>
                  <span>Reference Number</span>
                  <strong>{submittedReport.reference}</strong>
                </div>

                <div>
                  <span>Commodity</span>
                  <strong>{submittedReport.commodity}</strong>
                </div>

                <div>
                  <span>Market</span>
                  <strong>{submittedReport.market}</strong>
                </div>

                <div>
                  <span>Reported Price</span>
                  <strong>
                    KSh {submittedReport.price.toLocaleString()} /{" "}
                    {submittedReport.quantity} {submittedReport.unit}
                  </strong>
                </div>

                <div>
                  <span>Observation Date</span>
                  <strong>{submittedReport.observationDate}</strong>
                </div>

                <div>
                  <span>Status</span>
                  <strong className="pending-text">Pending Review</strong>
                </div>

                <div>
                  <span>Evidence Photo</span>
                  <strong
                    className={
                      submittedReport.photoUploadError
                        ? "photo-upload-failed"
                        : ""
                    }
                  >
                    {submittedReport.photoUploadError
                      ? "Upload failed"
                      : submittedReport.photoName
                      ? "Uploaded"
                      : "Not attached"}
                  </strong>
                </div>
              </div>

              {submittedReport.photoUploadError && (
                <p className="photo-upload-warning">
                  The report was saved, but the photo could not be uploaded:{" "}
                  {submittedReport.photoUploadError}
                </p>
              )}

              <div className="success-actions">
                <button onClick={handleReset} className="submit-another-btn">
                  <FaPlusCircle /> Submit Another Price
                </button>

                <Link to="/contributor/my-reports" className="success-reports-btn">
                  View My Reports
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="submit-intro">
                <div>
                  <h2>Share a Market Price</h2>
                  <p>
                    Help shoppers make informed decisions by reporting
                    the prices you observe in local markets.
                  </p>
                </div>
                <div className="submit-intro-icon">
                  <FaShoppingBasket />
                </div>
              </div>

              <div className="submission-notice">
                <FaInfoCircle />
                <p>
                  Provide accurate prices and select the correct measurement
                  unit. Your report will remain pending until reviewed by an
                  administrator.
                </p>
              </div>

              <form className="submit-price-form" onSubmit={handleSubmit}>
                {submissionError && (
                  <div className="error-message">
                    {submissionError}
                  </div>
                )}

                {optionsError && (
                  <div className="error-message">{optionsError}</div>
                )}
                <div className="form-section-heading">
                  <span>01</span>
                  <div>
                    <h3>Commodity Information</h3>
                    <p>Choose the grocery item you observed.</p>
                  </div>
                </div>

                <div className="submit-form-grid">
                  <div className="submit-field">
                    <label htmlFor="commodity">Commodity *</label>
                    <select
                      id="commodity"
                      name="commodity"
                      value={form.commodity}
                      onChange={handleChange}
                      className={errors.commodity ? "input-error" : ""}
                    >
                      <option value="">Select commodity</option>
                        {commodities.map((item) => (
                        <option key={item.id} value={item.id}>
                         {item.name}
                      </option>
                    ))}
                   
                    </select>
                    {errors.commodity && (
                      <small className="field-error">{errors.commodity}</small>
                    )}
                  </div>

                  <div className="submit-field">
                    <label htmlFor="category">Category</label>
                    <input
                      id="category"
                      type="text"
                      value={form.category}
                      placeholder="Automatically selected"
                      readOnly
                    />
                  </div>

                  <div className="submit-field">
                    <label htmlFor="market">Market *</label>
                    <select
                      id="market"
                      name="market"
                      value={form.market}
                      onChange={handleChange}
                      className={errors.market ? "input-error" : ""}
                    >
                      <option value="">Select market</option>
                      {markets.map((market) => (
                      <option key={market.id} value={market.id}>
                       {market.name}
                      </option>
                     ))}
                    
                    </select>
                    {errors.market && (
                      <small className="field-error">{errors.market}</small>
                    )}
                  </div>

                  <div className="submit-field">
                    <label htmlFor="observationDate">Date Observed *</label>
                    <input
                      id="observationDate"
                      type="date"
                      name="observationDate"
                      value={form.observationDate}
                      max={new Date().toLocaleDateString("en-CA")}
                      onChange={handleChange}
                      className={errors.observationDate ? "input-error" : ""}
                    />
                    {errors.observationDate && (
                      <small className="field-error">
                        {errors.observationDate}
                      </small>
                    )}
                  </div>
                </div>

                <div className="form-divider" />

                <div className="form-section-heading">
                  <span>02</span>
                  <div>
                    <h3>Price Information</h3>
                    <p>Enter the price and quantity you observed.</p>
                  </div>
                </div>

                <div className="submit-form-grid price-grid">
                  <div className="submit-field">
                    <label htmlFor="price">Price (KSh) *</label>
                    <div className="price-input-wrapper">
                      <span>KSh</span>
                      <input
                        id="price"
                        type="number"
                        name="price"
                        min="0.01"
                        step="0.01"
                        value={form.price}
                        onChange={handleChange}
                        placeholder="e.g. 80"
                        className={errors.price ? "input-error" : ""}
                      />
                    </div>
                    {errors.price && (
                      <small className="field-error">{errors.price}</small>
                    )}
                  </div>

                  <div className="submit-field">
                    <label htmlFor="quantity">Quantity *</label>
                    <input
                      id="quantity"
                      type="number"
                      name="quantity"
                      min="0.01"
                      step="0.01"
                      value={form.quantity}
                      onChange={handleChange}
                      placeholder="e.g. 1"
                      className={errors.quantity ? "input-error" : ""}
                    />
                    {errors.quantity && (
                      <small className="field-error">{errors.quantity}</small>
                    )}
                  </div>

                  <div className="submit-field">
                    <label htmlFor="unit">Measurement Unit *</label>
                    <select
                      id="unit"
                      name="unit"
                      value={form.unit}
                      onChange={handleChange}
                    >

                      <option value="KG">Kilogram (kg)</option>
                      <option value="GRAM">Gram (g)</option>
                      <option value="LITRE">Litre</option>
                      <option value="ML">Millilitre (ml)</option>
                      <option value="PIECE">Piece</option>
                      <option value="BUNCH">Bunch</option>
                      <option value="PACKET">Packet</option>

                    </select>
                  </div>
                </div>

                <div className="price-preview">
                  <FaInfoCircle />
                  <span>
                    You are reporting KSh{" "}
                    {form.price && Number(form.price) > 0
                      ? Number(form.price).toLocaleString()
                      : "0"}{" "}
                    for {form.quantity || "0"} {form.unit}.
                    Enter the actual quantity and unit used by the seller.
                  </span>
                </div>

                <div className="form-divider" />

                <div className="form-section-heading">
                  <span>03</span>
                  <div>
                    <h3>Additional Information</h3>
                    <p>Add optional details to support your report.</p>
                  </div>
                </div>

                <div className="submit-field full-width-field">
                  <label htmlFor="notes">Notes (Optional)</label>
                  <textarea
                    id="notes"
                    name="notes"
                    rows="4"
                    value={form.notes}
                    onChange={handleChange}
                    placeholder="For example: Mention the quality, variety, or any other useful details..."
                  />
                </div>

                <div className="submit-field full-width-field photo-field">
                  <label>Upload a Photo (Optional)</label>

                  <label htmlFor="photo" className="photo-upload-area">
                    {photoPreview ? (
                      <img
                        src={photoPreview}
                        alt="Selected evidence"
                        className="photo-preview"
                      />
                    ) : (
                      <>
                        <FaCloudUploadAlt />
                        <strong>Click to upload a photo</strong>
                        <span>PNG, JPG or JPEG · Maximum 5 MB</span>
                      </>
                    )}
                  </label>

                  <input
                    id="photo"
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    hidden
                  />

                  {photo && (
                    <div className="selected-photo">
                      <FaCamera />
                      <span>{photo.name}</span>
                      <button
                        type="button"
                        onClick={clearPhoto}
                      >
                        Remove
                      </button>
                    </div>
                  )}

                  {errors.photo && (
                    <small className="field-error">{errors.photo}</small>
                  )}
                </div>

                <div className="form-bottom-notice">
                  <FaInfoCircle />
                  <span>
                    By submitting, you confirm that the information reflects
                    the price you observed at the selected market.
                  </span>
                </div>

                <div className="submit-form-actions">
                  <button
                    type="button"
                    className="reset-form-btn"
                    onClick={handleReset}
                  >
                    Clear Form
                  </button>

                  <button type="submit" disabled={isSubmitting || loadingOptions}>
                     {isSubmitting ? "Submitting..." : "Submit Price Report"}
                  </button>
                </div>
              </form>
            </>
          )}

          <SiteFooter variant="compact" />
        </section>
      </main>
    </div>
  );
}

export default SubmitPrice;
