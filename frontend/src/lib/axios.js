import axios from "axios";

/**
 * API base URL resolution.
 *
 * - Same-origin deployment (Render serves the built SPA and the API): empty
 *   base URL, requests go to "/api/...".
 * - Local development: Vite proxies "/api" to the backend (see vite.config.js),
 *   so the empty base URL also works.
 * - Separate frontend host (e.g. Vercel) : set VITE_API_URL to the backend
 *   origin, e.g. "https://global-connect-networking-platform-doty.onrender.com".
 *
 * The previous implementation hardcoded "http://localhost:5002", which made
 * every production login fail because browsers cannot reach localhost.
 */
const envBase = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "")
  .trim()
  .replace(/\/+$/, "");

export const API_BASE_URL = envBase;

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 20000,
});

// Attach the JWT to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Centralised handling of expired / invalid sessions.
const AUTH_FAILURE_CODES = new Set(["NO_TOKEN", "TOKEN_EXPIRED", "TOKEN_INVALID", "USER_NOT_FOUND"]);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const code = error.response?.data?.code;
    const url = error.config?.url || "";
    const isAuthEndpoint = url.includes("/api/auth/login") || url.includes("/api/auth/register");

    if (status === 401 && !isAuthEndpoint) {
      localStorage.removeItem("token");
      if (!code || AUTH_FAILURE_CODES.has(code)) {
        window.dispatchEvent(new CustomEvent("auth:logout"));
      }
    }
    return Promise.reject(error);
  }
);

/** Turn a relative /uploads path into an absolute URL when needed. */
export const resolveMediaUrl = (url) => {
  if (!url) return "";
  if (/^(https?:)?\/\//i.test(url) || url.startsWith("data:")) return url;
  return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
};

/** Human readable error message from an axios error. */
export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.response?.data?.error) return error.response.data.error;
  if (error?.code === "ECONNABORTED") return "The request timed out. Please check your connection and retry.";
  if (error?.message === "Network Error") return "Cannot reach the server. Please check your connection and retry.";
  return error?.message || fallback;
};

export default api;
