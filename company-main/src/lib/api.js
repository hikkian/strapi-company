/**
 * High-level API functions for fetching Strapi content.
 * Each function returns the `data` portion of the Strapi response,
 * normalized for easy consumption.
 *
 * Strapi v5 response shape:
 *   Single type: { data: { id, documentId, ...attributes } }
 *   Collection:  { data: [{ id, documentId, ...attributes }], meta: { pagination } }
 */

import { strapiGet, strapiPost } from './strapiClient';

// ─── Helpers ────────────────────────────────────────────────
const DEEP = { populate: '*' };

function unwrap(res) {
  // Strapi v5: attributes are flattened into data directly
  return res?.data ?? null;
}

export async function getLocales() {
  const res = await strapiGet('/i18n/locales');
  const rawLocales = Array.isArray(res) ? res : res?.data;

  if (!Array.isArray(rawLocales)) return [];

  const normalized = rawLocales
    .map((item) => {
      if (typeof item === 'string') {
        return { code: item.toLowerCase(), isDefault: false };
      }

      if (!item?.code) return null;
      return {
        code: String(item.code).toLowerCase(),
        isDefault: Boolean(item.isDefault),
      };
    })
    .filter(Boolean);

  const uniqueCodes = [];
  const seen = new Set();

  for (const localeItem of normalized) {
    if (seen.has(localeItem.code)) continue;
    seen.add(localeItem.code);
    uniqueCodes.push(localeItem.code);
  }

  const defaultLocale = normalized.find((localeItem) => localeItem.isDefault)?.code;
  if (defaultLocale && seen.has(defaultLocale)) {
    return [defaultLocale, ...uniqueCodes.filter((code) => code !== defaultLocale)];
  }

  return uniqueCodes;
}

// ─── Single-type pages ──────────────────────────────────────

export async function getHomePage(locale = 'ru') {
  const res = await strapiGet('/home-page', { ...DEEP, locale });
  return unwrap(res);
}

export async function getAboutPage(locale = 'ru') {
  const res = await strapiGet('/about-page', { ...DEEP, locale });
  return unwrap(res);
}

export async function getCasesPage(locale = 'ru') {
  const res = await strapiGet('/cases-page', { ...DEEP, locale });
  return unwrap(res);
}

export async function getContactsPage(locale = 'ru') {
  const res = await strapiGet('/contacts-page', { ...DEEP, locale });
  return unwrap(res);
}

export async function getProductsPage(locale = 'ru') {
  const res = await strapiGet('/products-page', { ...DEEP, locale });
  return unwrap(res);
}

export async function getLibraryPage(locale = 'ru') {
  const res = await strapiGet('/library-page', { ...DEEP, locale });
  return unwrap(res);
}

export async function getMediaPage(locale = 'ru') {
  const res = await strapiGet('/media-page', { ...DEEP, locale });
  return unwrap(res);
}

export async function getHeader(locale = 'ru') {
  const res = await strapiGet('/header', { ...DEEP, locale });
  return unwrap(res);
}

export async function getFooter(locale = 'ru') {
  const res = await strapiGet('/footer', { ...DEEP, locale });
  return unwrap(res);
}

export async function getChatWidget(locale = 'ru') {
  const res = await strapiGet('/chat-widget', { ...DEEP, locale });
  return unwrap(res);
}

export async function getNotFoundPage(locale = 'ru') {
  const res = await strapiGet('/not-found-page', { ...DEEP, locale });
  return unwrap(res);
}

// ─── Collection types ───────────────────────────────────────

export async function getProducts(locale = 'ru') {
  const res = await strapiGet('/products', {
    ...DEEP,
    locale,
    'sort[0]': 'title:asc',
  });
  return unwrap(res) || [];
}

export async function getProductBySlug(slug, locale = 'ru') {
  const res = await strapiGet('/products', {
    ...DEEP,
    locale,
    'filters[slug][$eq]': slug,
  });
  const items = unwrap(res);
  return Array.isArray(items) ? items[0] || null : null;
}

export async function getProductCategories(locale = 'ru') {
  const res = await strapiGet('/category-products', {
    populate: '*',
    locale,
  });
  return unwrap(res) || [];
}

export async function getCases(locale = 'ru') {
  const res = await strapiGet('/cases', {
    ...DEEP,
    locale,
    'sort[0]': 'sortOrder:asc',
    'sort[1]': 'createdAt:desc',
  });
  return unwrap(res) || [];
}

export async function getCaseBySlug(slug, locale = 'ru') {
  const res = await strapiGet('/cases', {
    ...DEEP,
    locale,
    'filters[slug][$eq]': slug,
  });
  const items = unwrap(res);
  return Array.isArray(items) ? items[0] || null : null;
}

export async function getCaseTaxonomies(locale = 'ru') {
  const res = await strapiGet('/case-taxonomies', {
    ...DEEP,
    locale,
    'sort[0]': 'group:asc',
    'sort[1]': 'sortOrder:asc',
    'sort[2]': 'title:asc',
  });
  return unwrap(res) || [];
}

export async function getTestimonials(locale = 'ru') {
  const res = await strapiGet('/testimonials', {
    ...DEEP,
    locale,
  });
  return unwrap(res) || [];
}

export async function getMediaPosts(locale = 'ru') {
  const res = await strapiGet('/media-posts', {
    ...DEEP,
    locale,
    'sort[0]': 'createdAt:desc',
  });
  return unwrap(res) || [];
}

export async function getMediaPostBySlug(slug, locale = 'ru') {
  const res = await strapiGet('/media-posts', {
    ...DEEP,
    locale,
    'filters[slug][$eq]': slug,
  });
  const items = unwrap(res);
  return Array.isArray(items) ? items[0] || null : null;
}

export async function getMediaCategories(locale = 'ru') {
  const res = await strapiGet('/category-medias', {
    populate: '*',
    locale,
  });
  return unwrap(res) || [];
}

export async function getLibraryResources(locale = 'ru') {
  const res = await strapiGet('/library-resources', {
    ...DEEP,
    locale,
    'sort[0]': 'title:asc',
  });
  return unwrap(res) || [];
}

export async function getLibraryCategories(locale = 'ru') {
  const res = await strapiGet('/library-categories', {
    populate: '*',
    locale,
  });
  return unwrap(res) || [];
}

export async function getVacancies(locale = 'ru') {
  const res = await strapiGet('/vacancies', {
    ...DEEP,
    locale,
    'sort[0]': 'order:asc',
  });
  return unwrap(res) || [];
}

export async function getOffices(locale = 'ru') {
  const res = await strapiGet('/offices', {
    populate: '*',
    locale,
  });
  return unwrap(res) || [];
}

export async function getUniversalPageBySlug(slug, locale = 'ru') {
  const res = await strapiGet('/universal-pages', {
    ...DEEP,
    locale,
    'filters[slug][$eq]': slug,
  });
  const items = unwrap(res);
  return Array.isArray(items) ? items[0] || null : null;
}

export async function subscribeToNewsletter({ email, locale = 'ru', source = 'website' }) {
  return strapiPost('/newsletter/subscribe', { email, locale, source });
}

export async function submitLeadForm({
  fullName,
  phone,
  email,
  message,
  direction,
  source = 'website',
  locale = 'ru',
}) {
  return strapiPost('/lead', {
    fullName,
    phone,
    email,
    message,
    direction,
    source,
    locale,
  });
}

export async function requestLibraryAccess({
  resourceId,
  name,
  email,
  about,
  consent,
  locale = 'ru',
}) {
  const formData = new FormData();
  formData.append('resourceId', String(resourceId));
  formData.append('name', name);
  formData.append('email', email);
  formData.append('about', about);
  formData.append('consent', String(consent));
  formData.append('locale', locale);

  return strapiPost('/library/access-request', formData);
}
