const TOKEN_KEY = "vjf_jwt_token";
const API_BASE = (window.VJF_API_BASE || "").replace(/\/$/, "");

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

let useStaticDemo = window.location.hostname.endsWith("github.io") && !API_BASE;

export async function api(path, options = {}) {
  if (useStaticDemo) {
    const { handleStaticApi } = await import("./staticDemoBackend.js");
    return handleStaticApi(path, options, getToken());
  }

  const token = getToken();
  const headers = new Headers(options.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);

  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_BASE}/api${path}`, {
    ...options,
    headers,
  });

  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    // Static host returned HTML 404/200 instead of Express JSON API
    if (res.status === 404 || res.status === 405) {
      useStaticDemo = true;
      const { handleStaticApi } = await import("./staticDemoBackend.js");
      return handleStaticApi(path, options, getToken());
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}
