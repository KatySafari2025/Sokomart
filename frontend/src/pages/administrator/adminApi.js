import { API_BASE_URL, apiFetch } from "../api";

export { API_BASE_URL, apiFetch };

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
