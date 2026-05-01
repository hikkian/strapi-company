import { useStrapiData } from './useStrapiData';
import { useLocale } from './useLocale';
import { getHomePage } from '../lib/api';
import { getHomeLabel } from '../lib/breadcrumbs';

export function useHomeBreadcrumbLabel(localeOverride) {
  const { locale: localeFromContext } = useLocale();
  const locale = localeOverride || localeFromContext || 'ru';
  const { data: cmsHome } = useStrapiData(() => getHomePage(locale), [locale]);

  return cmsHome?.pageName || getHomeLabel(locale);
}
