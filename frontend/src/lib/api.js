const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api/v1";

export const AUTH_EXPIRED_EVENT = "eventin:auth-expired";

function isPublicAuthRequest(path) {
  return path.startsWith("/auth/login") || path.startsWith("/auth/register");
}

export async function api(path, options = {}) {
  const { method = "GET", body, token, headers = {} } = options;

  const authToken = token === undefined ? localStorage.getItem("eventin_token") : token;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      ...(body !== undefined
        ? {
            "Content-Type": "application/json",
          }
        : {}),
      ...(authToken
        ? {
            Authorization: `Bearer ${authToken}`,
          }
        : {}),
      ...headers,
    },
    ...(body !== undefined
      ? {
          body: JSON.stringify(body),
        }
      : {}),
  });

  const data = response.status === 204 ? null : await response.json().catch(() => null);

  if (response.status === 401 && !isPublicAuthRequest(path)) {
    localStorage.removeItem("eventin_token");
    localStorage.removeItem("eventin_user");
    window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
  }

  if (!response.ok) {
    const error = new Error(data?.message || `Request failed (${response.status})`);

    error.status = response.status;
    error.errors = data?.errors || {};

    throw error;
  }

  return data;
}
