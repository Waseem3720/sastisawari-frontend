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

async function request(method, path, body, { auth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = auth ? getToken() : "";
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

function upload(path, file, { fields = {}, fieldName = "file", onProgress } = {}) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    Object.entries(fields).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        form.append(key, value);
      }
    });
    form.append(fieldName, file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${BASE_URL}${path}`, true);

    const token = getToken();
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);

    if (typeof onProgress === "function") {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      };
    }

    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        data = null;
      }

      if (xhr.status < 200 || xhr.status >= 300 || (data && data.success === false)) {
        const message = data?.message || xhr.statusText || "Upload failed";
        return reject(new ApiError(message, xhr.status));
      }

      if (data && data.success === true && Object.prototype.hasOwnProperty.call(data, "data")) {
        return resolve(data.data);
      }
      return resolve(data);
    };

    xhr.onerror = () => reject(new ApiError("Server se connection nahi ho saka.", 0));
    xhr.ontimeout = () => reject(new ApiError("Image upload timed out.", 0));
    xhr.timeout = 120000;

    xhr.send(form);
  });
}

export const api = {
  get: (path, options) => request("GET", path, undefined, options),
  post: (path, body, options) => request("POST", path, body, options),
  put: (path, body, options) => request("PUT", path, body, options),
  delete: (path, options) => request("DELETE", path, undefined, options),
  upload,
};
