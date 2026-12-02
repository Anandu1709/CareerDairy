/**
 * Browser-side API client.
 * Fetches a short-lived JWT from /api/token (Next.js route handler),
 * then uses it on every request to the FastAPI backend.
 */

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000";

// Simple in-memory token cache
let _cached: { token: string; expiresAt: number } | null = null;

async function getToken(): Promise<string> {
  const now = Date.now();
  if (_cached && _cached.expiresAt - 60_000 > now) return _cached.token;

  const res = await fetch("/api/token", { method: "POST" });
  if (!res.ok) throw new Error("Session expired — please sign in again.");

  const { token } = (await res.json()) as { token: string };
  _cached = { token, expiresAt: now + 14 * 60 * 1000 };
  return token;
}

export function clearTokenCache() {
  _cached = null;
}

type Opts = Omit<RequestInit, "body"> & { body?: unknown };

async function request<T>(path: string, opts: Opts = {}): Promise<T> {
  const token = await getToken();
  const { body, headers, ...rest } = opts;

  const res = await fetch(`${BACKEND_URL}/api${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(headers as Record<string, string>),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    const msg =
      (payload as { error?: { message?: string } })?.error?.message ??
      `HTTP ${res.status}`;
    throw new Error(msg);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const apiClient = {
  get: <T>(path: string) => request<T>(path, { method: "GET" }),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: "POST", body }),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, { method: "PUT", body }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  /** Raw fetch for CSV/blob downloads */
  fetchRaw: async (path: string): Promise<Response> => {
    const token = await getToken();
    return fetch(`${BACKEND_URL}/api${path}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },
};
