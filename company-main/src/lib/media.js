/**
 * Helper to build full media URLs from Strapi media objects.
 * Strapi v5 returns media with `url` like `/uploads/filename.jpg`.
 */

const STRAPI_URL = import.meta.env.VITE_STRAPI_URL || '';

/**
 * Get the full URL for a Strapi media object.
 * @param {object|string|null} media - Strapi media object or URL string
 * @returns {string|null}
 */
export function getStrapiMedia(media) {
  if (!media) return null;

  // If it's already a full URL
  if (typeof media === 'string') {
    if (media.startsWith('http')) return media;
    return `${STRAPI_URL}${media}`;
  }

  // Strapi v5 flattened format
  const url = media.url;
  if (!url) return null;
  if (url.startsWith('http')) return url;
  return `${STRAPI_URL}${url}`;
}

/**
 * Get responsive image data from Strapi media formats.
 * @param {object} media - Strapi media object
 * @param {string} size - 'thumbnail' | 'small' | 'medium' | 'large'
 * @returns {string|null}
 */
export function getStrapiMediaFormat(media, size = 'medium') {
  if (!media) return null;
  const format = media.formats?.[size];
  if (format) return getStrapiMedia(format);
  return getStrapiMedia(media);
}

export default getStrapiMedia;
