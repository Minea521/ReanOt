const buildTimeApiBase =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "");

/**
 * API origin with no trailing slash. Empty = same-origin `/api/...`
 * This uses the standard Vite environment variable approach.
 */
export const API_ORIGIN = buildTimeApiBase || "";

export function apiUrl(path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${API_ORIGIN}${p}`;
}
