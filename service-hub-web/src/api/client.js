// Thin fetch wrapper: JWT auth, single-flight token refresh, DRF error parsing.

const BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const STORAGE_KEY = "servicehub.auth";

const listeners = new Set();

function read() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

export const tokenStore = {
  get: read,
  set(next) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...read(), ...next }));
    } catch {
      /* storage unavailable: session lasts until reload */
    }
    listeners.forEach((fn) => fn());
  },
  clear() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    listeners.forEach((fn) => fn());
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};

/** DRF returns {detail}, {field: [msgs]}, or a bare list of messages. */
function parseError(data, status) {
  const fields = {};
  let message = "";

  if (typeof data === "string") {
    message = data.length < 300 ? data : "";
  } else if (Array.isArray(data)) {
    message = data.filter((m) => typeof m === "string").join(" ");
  } else if (data && typeof data === "object") {
    if (typeof data.detail === "string") message = data.detail;
    for (const [key, value] of Object.entries(data)) {
      if (key === "detail") continue;
      const text = Array.isArray(value)
        ? value.map((v) => (typeof v === "string" ? v : JSON.stringify(v))).join(" ")
        : typeof value === "string"
        ? value
        : "";
      if (text) fields[key] = text;
    }
    if (!message) {
      message = fields.non_field_errors || Object.values(fields)[0] || "";
    }
  }

  if (!message) {
    if (status === 0) message = "Can't reach the server. Check your connection and try again.";
    else if (status === 401) message = "Your session has ended. Please sign in again.";
    else if (status === 403) message = "You don't have permission to do that.";
    else if (status === 404) message = "We couldn't find what you were looking for.";
    else if (status >= 500) message = "The server hit a problem. Try again in a moment.";
    else message = "Something went wrong. Try again.";
  }
  return { message, fields };
}

export class ApiError extends Error {
  constructor(status, data) {
    const { message, fields } = parseError(data, status);
    super(message);
    this.status = status;
    this.data = data;
    this.fields = fields;
  }
}

let refreshing = null;

async function refreshAccess() {
  const { refresh } = read();
  if (!refresh) throw new ApiError(401, null);
  if (!refreshing) {
    refreshing = fetch(`${BASE}/api/v1/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    })
      .then(async (res) => {
        if (!res.ok) throw new ApiError(401, null);
        const data = await res.json();
        tokenStore.set({ access: data.access, ...(data.refresh ? { refresh: data.refresh } : {}) });
      })
      .catch((err) => {
        tokenStore.clear();
        throw err;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

/**
 * request(path, { method, body, auth, headers, query, signal })
 * auth: true  -> send the access token when signed in (default)
 *       false -> never send it (public endpoints; an expired token would 401)
 */
export async function request(path, opts = {}) {
  const { method = "GET", body, auth = true, headers = {}, query, signal } = opts;

  let url = `${BASE}${path}`;
  if (query) {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") params.set(k, v);
    });
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  }

  const send = async () => {
    const h = { Accept: "application/json", ...headers };
    if (body !== undefined) h["Content-Type"] = "application/json";
    const { access } = read();
    if (auth && access) h.Authorization = `Bearer ${access}`;
    try {
      return await fetch(url, {
        method,
        headers: h,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal,
      });
    } catch (err) {
      if (err.name === "AbortError") throw err;
      throw new ApiError(0, null);
    }
  };

  let res = await send();

  if (res.status === 401 && auth && read().refresh) {
    try {
      await refreshAccess();
      res = await send();
    } catch {
      /* fall through with the 401 */
    }
  }

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}
