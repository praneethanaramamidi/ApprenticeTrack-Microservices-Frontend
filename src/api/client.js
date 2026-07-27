// Axios instance pointed at the API Gateway.
// - Attaches the JWT bearer token to every request.
// - Transparently refreshes an expired access token once, then retries.
// - On unrecoverable auth failure, triggers a global "session expired" handler
//   (wired up by AuthContext to redirect the user back to the login screen).

import axios from 'axios';
import { tokenStorage } from '../auth/tokenStorage';

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:2004';

const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
});

// AuthContext registers a callback here so we can redirect on session expiry
// without creating a circular import between the client and the context.
let onAuthFailure = () => {};
export function setOnAuthFailure(cb) {
  onAuthFailure = cb;
}

// --- Request: attach bearer token ------------------------------------------
api.interceptors.request.use((config) => {
  const token = tokenStorage.getAccess();
  if (token && !config.skipAuth) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// --- Response: refresh-on-401 with request queueing ------------------------
let isRefreshing = false;
let pendingQueue = [];

function flushQueue(error, token) {
  pendingQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token);
  });
  pendingQueue = [];
}

function forceLogout() {
  tokenStorage.clear();
  onAuthFailure();
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    // Never try to refresh for the auth endpoints themselves (login/refresh/etc).
    const isAuthEndpoint = original?.url?.includes('/api/auth/');

    if (status !== 401 || isAuthEndpoint || original?._retry) {
      return Promise.reject(error);
    }

    const refreshToken = tokenStorage.getRefresh();
    if (!refreshToken) {
      forceLogout();
      return Promise.reject(error);
    }

    // A refresh is already in flight — queue this request until it resolves.
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push({ resolve, reject });
      }).then((token) => {
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      });
    }

    original._retry = true;
    isRefreshing = true;

    try {
      // Use a bare axios call so we don't recurse through these interceptors.
      const { data } = await axios.post(`${baseURL}/api/auth/refresh`, {
        refreshToken,
      });
      tokenStorage.setAccess(data.accessToken);
      if (data.refreshToken) tokenStorage.setRefresh(data.refreshToken);
      flushQueue(null, data.accessToken);
      original.headers.Authorization = `Bearer ${data.accessToken}`;
      return api(original);
    } catch (refreshError) {
      flushQueue(refreshError, null);
      forceLogout();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;
