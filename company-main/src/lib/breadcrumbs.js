const HOME_LABELS = {
  ru: 'Главная',
  en: 'Home',
  kk: 'Басты бет',
  kz: 'Басты бет',
};

function normalizeLocale(locale) {
  return String(locale || 'ru').toLowerCase().split('-')[0];
}

export function getHomeLabel(locale = 'ru') {
  const code = normalizeLocale(locale);
  return HOME_LABELS[code] || HOME_LABELS.en;
}

export function buildDefaultBreadcrumbItems({ locale = 'ru', currentLabel, currentLink = null, homeLabel }) {
  if (!currentLabel) return [];

  return [
    { label: homeLabel || getHomeLabel(locale), to: '/' },
    { label: currentLabel, to: currentLink },
  ];
}

export function ensureHomeBreadcrumb(items = [], locale = 'ru', homeLabel) {
  const normalized = Array.isArray(items) ? items.filter(Boolean) : [];
  if (normalized.length === 0) return normalized;

  const first = normalized[0];
  if (first?.to === '/') return normalized;

  return [{ label: homeLabel || getHomeLabel(locale), to: '/' }, ...normalized];
}
