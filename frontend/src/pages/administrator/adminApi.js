import { API_BASE_URL, apiFetch as rawApiFetch } from "../api";

export { API_BASE_URL };

// All administrator pages use this wrapper. A 403 means the current token is
// no longer a staff session (for example after switching accounts in another
// tab), so the safest response is to end the session and return to login.
export const apiFetch = async (url, options = {}) => {
  const response = await rawApiFetch(url, options);

  if (response.status === 403) {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    window.location.replace("/");

    throw new Error(
      "Your session is no longer authorized. Please log in again."
    );
  }

  return response;
};

// Normalises DRF list responses (plain array or paginated { results }).
export const toList = (data) =>
  Array.isArray(data) ? data : data?.results || [];

// Turns a DRF error payload into a readable one-line message.
export const readErrorMessage = (data, status) => {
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
