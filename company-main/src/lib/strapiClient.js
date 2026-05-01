/**
 * Strapi v5 REST API client.
 * Uses Vite proxy (/api → http://localhost:1337/api) to avoid CORS.
 * Falls back to direct URL if VITE_STRAPI_URL is set.
 */

const STRAPI_URL = import.meta.env.VITE_STRAPI_URL || '';
const API_BASE = `${STRAPI_URL}/api`;

/**
 * Generic fetch wrapper for Strapi REST API.
 * @param {string} endpoint - e.g. '/home-page', '/products'
 * @param {object} params  - query params object (populate, filters, locale, etc.)
 * @returns {Promise<object>} parsed JSON response
 */
export async function strapiGet(endpoint, params = {}) {
  const url = new URL(`${API_BASE}${endpoint}`, window.location.origin);

  // Convert params to URLSearchParams
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    if (typeof value === 'object') {
      // Handle nested objects like populate, filters
      flattenParams(key, value, url.searchParams);
    } else {
      url.searchParams.set(key, String(value));
    }
  }

  const res = await fetch(url.toString(), {
    headers: { 'Content-Type': 'application/json' },
  });

  if (!res.ok) {
    throw new Error(`Strapi API error: ${res.status} ${res.statusText} – ${endpoint}`);
  }

  return res.json();
}

/**
 * Generic POST wrapper for Strapi REST API.
 * @param {string} endpoint - e.g. '/newsletter/subscribe'
 * @param {object} payload - request body
 * @returns {Promise<object>} parsed JSON response
 */
export async function strapiPost(endpoint, payload = {}) {
  const url = new URL(`${API_BASE}${endpoint}`, window.location.origin);
  const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData;

  const res = await fetch(url.toString(), {
    method: 'POST',
    headers: isFormData ? undefined : { 'Content-Type': 'application/json' },
    body: isFormData ? payload : JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message = data?.error?.message || `Strapi API error: ${res.status} ${res.statusText} - ${endpoint}`;
    throw new Error(message);
  }

  return data;
}

/**
 * Flatten nested objects into bracket notation for Strapi query params.
 * e.g. { filters: { slug: { $eq: 'abc' } } } → filters[slug][$eq]=abc
 */
function flattenParams(prefix, obj, searchParams) {
  if (obj === null || obj === undefined) return;
  if (typeof obj !== 'object') {
    searchParams.set(prefix, String(obj));
    return;
  }
  if (Array.isArray(obj)) {
    obj.forEach((item, i) => {
      flattenParams(`${prefix}[${i}]`, item, searchParams);
    });
    return;
  }
  for (const [key, value] of Object.entries(obj)) {
    flattenParams(`${prefix}[${key}]`, value, searchParams);
  }
}

export default strapiGet;
