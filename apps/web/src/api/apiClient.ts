/**
 * FILE: apps/web/src/api/apiClient.ts
 * PURPOSE: The one function (`api`) every page uses to talk to the backend; adds cookies, the security header and retries once after refreshing the login.
 * USED BY: App.tsx and all pages.
 *
 * HOW TO CHANGE (quick edits):
 *  - To call a new backend route -> in a page write: api('/route', 'POST', { data }).
 *  - To change the base address -> the `/api` prefix in the first fetch (Vite proxies it to port 4001, see vite.config.ts).
 *  - To change the error text when the server is down -> the "Unexpected server response" message.
 */
/** Base URL for the backend API (empty string uses same-origin /api or Vite dev proxy). */
const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

/** Calls the backend. Returns the JSON result or throws Error(message). */
export async function api<T = any>(
  path: string,
  method = 'GET',
  body?: unknown,
  retry = true,
): Promise<T> {
  const response = await fetch(`${API_BASE}/api${path}`, {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'X-CareerCompass': '1' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 401 && retry && !path.startsWith('/auth/')) {
    const refreshed = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-CareerCompass': '1' },
    });
    const refreshedType = refreshed.headers.get('content-type')?.toLowerCase() ?? '';
    if (refreshed.ok && refreshedType.includes('application/json'))
      return api<T>(path, method, body, false);
  }
  if (response.status === 204) return undefined as T;
  const contentType = response.headers.get('content-type')?.toLowerCase() ?? '';
  if (!contentType.includes('application/json'))
    throw new Error('Unexpected server response. Check that the API is running.');
  const data = await response
    .json()
    .catch(() => ({ message: 'Unexpected server response. Check that the API is running.' }));
  if (!response.ok) throw new Error(data.message ?? 'The request failed.');
  return data;
}
