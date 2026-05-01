const DEFAULT_DATE_LOCALE = 'ru-RU';

const LOCALE_ALIASES = {
  kz: 'kk',
  'kz-kz': 'kk-KZ',
};

const MANUAL_MONTH_NAMES = {
  az: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  kk: ["қаңтар", 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
};

const MANUAL_FORMATTERS = {
  az: ({ day, month, year }) => `${day} ${month} ${year}`,
  en: ({ day, month, year }) => `${month} ${day}, ${year}`,
  kk: ({ day, month, year }) => `${year} ж. ${day} ${month}`,
  ru: ({ day, month, year }) => `${day} ${month} ${year} г.`,
};

const MALFORMED_MONTH_TOKEN = /(^|\W)[ML]\d{1,2}(\W|$)/i;

function canonicalizeLocale(locale) {
  const normalizedLocale = String(locale || '').trim().replace(/_/g, '-');
  if (!normalizedLocale) return '';

  try {
    return Intl.getCanonicalLocales(normalizedLocale)[0] || normalizedLocale;
  } catch {
    return normalizedLocale;
  }
}

function getLanguageCode(locale) {
  return canonicalizeLocale(locale).toLowerCase().split('-')[0];
}

function getLocaleCandidates(locale, fallbackLocale) {
  const normalizedLocale = String(locale || '').trim().replace(/_/g, '-');
  const loweredLocale = normalizedLocale.toLowerCase();
  const languageCode = loweredLocale.split('-')[0];
  const aliasedLocale = LOCALE_ALIASES[loweredLocale] || LOCALE_ALIASES[languageCode] || normalizedLocale;
  const aliasedLanguageCode = String(aliasedLocale || '').toLowerCase().split('-')[0];

  return [
    canonicalizeLocale(aliasedLocale),
    canonicalizeLocale(aliasedLanguageCode),
    canonicalizeLocale(normalizedLocale),
    canonicalizeLocale(languageCode),
    canonicalizeLocale(fallbackLocale),
  ].filter(Boolean);
}

export function resolveDateLocale(locale, fallbackLocale = DEFAULT_DATE_LOCALE) {
  const candidates = getLocaleCandidates(locale, fallbackLocale);
  const supportedLocales = Intl.DateTimeFormat.supportedLocalesOf(candidates);

  return supportedLocales[0] || canonicalizeLocale(fallbackLocale) || DEFAULT_DATE_LOCALE;
}

function hasMalformedMonthToken(formattedValue) {
  return MALFORMED_MONTH_TOKEN.test(String(formattedValue || ''));
}

function formatNumericDate(date) {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear());

  return `${day}.${month}.${year}`;
}

function formatManually(date, locale, options) {
  const languageCode = getLanguageCode(locale);
  const monthNames = MANUAL_MONTH_NAMES[languageCode];
  const formatDate = MANUAL_FORMATTERS[languageCode];

  if (!monthNames || !formatDate) {
    return formatNumericDate(date);
  }

  const day = options.day === '2-digit' ? String(date.getDate()).padStart(2, '0') : String(date.getDate());
  const year = options.year === '2-digit' ? String(date.getFullYear()).slice(-2) : String(date.getFullYear());
  const monthIndex = date.getMonth();

  let month = String(monthIndex + 1);
  if (options.month === '2-digit') {
    month = month.padStart(2, '0');
  } else if (options.month === 'long') {
    month = monthNames[monthIndex] || month;
  }

  return formatDate({ day, month, year });
}

export function formatLocalizedDate(dateValue, locale, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  if (!dateValue) return '';

  const date = new Date(dateValue);
  const resolvedLocale = resolveDateLocale(locale);
  const formattedDate = date.toLocaleDateString(resolvedLocale, options);

  if (!hasMalformedMonthToken(formattedDate)) {
    return formattedDate;
  }

  return formatManually(date, resolvedLocale, options);
}