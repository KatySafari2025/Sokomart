
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

export const apiFetch = async (url, options = {}) => {
  let accessToken = localStorage.getItem("access");
  const refreshToken = localStorage.getItem("refresh");

  // Function for sending an authenticated request
  const sendRequest = (token) => {
    return fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: `Bearer ${token}`,
      },
    });
  };

  // First attempt using the current access token
  let response = await sendRequest(accessToken);

  // If authentication is successful, return the response
  if (response.status !== 401) {
    return response;
  }

  // No refresh token available
  if (!refreshToken) {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");

    throw new Error("Your session has expired. Please log in again.");
  }

  // Request a new access token
  const refreshResponse = await fetch(
    `${API_BASE_URL}/api/accounts/token/refresh/`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        refresh: refreshToken,
      }),
    }
  );

  if (!refreshResponse.ok) {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");

    throw new Error("Your session has expired. Please log in again.");
  }

  const refreshData = await refreshResponse.json();

  // Save the new access token
  accessToken = refreshData.access;
  localStorage.setItem("access", accessToken);

  // Retry the original request with the new token
  response = await sendRequest(accessToken);

  return response;
};
