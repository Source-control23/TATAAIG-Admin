import axios from "axios";

/**
 * Axios interceptor registration bridge
 * Allows toast notifications from axios interceptors (which run outside React)
 */
let toastFn = null;

export function registerToast(fn) {
  toastFn = fn;
}

function notify(message, severity = "error") {
  if (toastFn) {
    toastFn(message, severity);
  } else {
    // Fallback if toast provider not initialized
    console.warn("[Toast]", severity.toUpperCase(), message);
  }
}

/**
 * Create axios client with base configuration
 * - Uses VITE_API_BASE_URL from .env
 * - Includes auth token in every request
 * - Comprehensive error handling
 */
const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

/**
 * Request Interceptor: Attach auth token to every request
 */
axiosClient.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Response Interceptor: Centralized error handling
 * Maps HTTP status codes and errors to user-friendly messages
 */
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    let message = "Something went wrong. Please try again.";
    let severity = "error";

    // Handle response errors (4xx, 5xx)
    if (error.response) {
      const { status, data, config } = error.response;

      // Avoid showing error toast for login failures (let the page handle it)
      const isLoginRequest =
        config.url?.includes("Auth/loginPortal") ||
        config.url?.includes("login");

      if (status === 400) {
        message = data?.message || "Invalid request. Please check your input.";
      } else if (status === 401) {
        message = "Your session has expired. Please log in again.";
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");
        // Only redirect if not already on login page
        if (window.location.pathname !== "/login") {
          setTimeout(() => {
            window.location.assign("/login");
          }, 1000);
        }
      } else if (status === 403) {
        message =
          "You don't have permission to access this. Contact your administrator.";
      } else if (status === 404) {
        message = "The requested resource was not found.";
      } else if (status === 409) {
        message = data?.message || "This action conflicts with existing data.";
      } else if (status >= 500 && status < 600) {
        message = "Server error. Please try again in a moment.";
      } else if (data?.message) {
        message = data.message;
      }

      // Show toast only for non-login requests (login errors are handled in the component)
      if (!isLoginRequest) {
        notify(message, severity);
      }
    }
    // Handle request errors (no response received)
    else if (error.request) {
      if (error.code === "ECONNABORTED") {
        message = "Request timeout. The server took too long to respond.";
      } else {
        message =
          "Network error. Please check your internet connection.";
      }
      notify(message, severity);
    }
    // Handle other errors
    else if (error.message) {
      message = error.message;
      notify(message, severity);
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
