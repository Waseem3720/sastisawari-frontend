/**
 * Central API client. All requests route through the configured API Gateway URL.
 * Base URL: VITE_API_BASE_URL in .env (e.g. https://api.yourdomain.com/api/v1).
 */
const rawBaseUrl = import.meta.env.VITE_API_BASE_URL;
if (!rawBaseUrl) {
  throw new Error("VITE_API_BASE_URL must be configured in .env");
}
const BASE_URL = String(rawBaseUrl).replace(/\/+$/, "");
const TOKEN_KEY = "sasti-sawari-admin-token";

export function getToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setToken(token) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request(method, path, body) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Server se connection nahi ho saka.", 0);
  }

  if (!response.ok) {
    let message = response.statusText || "Request failed";
    try {
      const data = await response.json();
      message = data?.message || message;
    } catch {
      /* body JSON nahi tha */
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) return null;
  const data = await response.json();
  // Backend ka standard envelope { success, message, data } unwrap karo.
  if (data && data.success === true && Object.prototype.hasOwnProperty.call(data, "data")) {
    return data.data;
  }
  return data;
}

export const api = {
  get: (path) => request("GET", path),
  post: (path, body) => request("POST", path, body),
  put: (path, body) => request("PUT", path, body),
  delete: (path) => request("DELETE", path),
};
