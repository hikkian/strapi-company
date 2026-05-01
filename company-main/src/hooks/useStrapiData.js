import { useState, useEffect, useCallback } from 'react';

const LEGACY_BRAND = ['deo', 'nix'].join('');
const LEGACY_BRAND_TITLE = `${LEGACY_BRAND.charAt(0).toUpperCase()}${LEGACY_BRAND.slice(1)}`;
const LEGACY_HOST = `${LEGACY_BRAND}.kz`;
const escapedLegacyHost = LEGACY_HOST.replace('.', '\\.');

const BRAND_TEXT_REPLACEMENTS = [
  [new RegExp(`\\b[\\w.+-]+@${escapedLegacyHost}\\b`, 'gi'), 'support@company.local'],
  [new RegExp(`https?:\\/\\/${escapedLegacyHost}`, 'gi'), 'https://company.local'],
  [new RegExp(`\\b${LEGACY_BRAND_TITLE}\\b`, 'g'), 'Company'],
  [new RegExp(`\\b${LEGACY_BRAND}\\b`, 'g'), 'company'],
];

function sanitizeBranding(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeBranding);
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [key, sanitizeBranding(nestedValue)])
    );
  }

  if (typeof value !== 'string') {
    return value;
  }

  return BRAND_TEXT_REPLACEMENTS.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), value);
}

/**
 * Generic hook for fetching data from Strapi.
 * Returns { data, loading, error, refetch }.
 *
 * @param {Function} fetchFn - async function that returns data (e.g. () => getHomePage())
 * @param {Array} deps - dependency array for re-fetching
 */
export function useStrapiData(fetchFn, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(!hasLoadedOnce);
    setError(null);
    try {
      const result = await fetchFn();
      setData(sanitizeBranding(result));
      setHasLoadedOnce(true);
    } catch (err) {
      console.warn('Strapi fetch failed:', err.message);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [hasLoadedOnce, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}

export default useStrapiData;
