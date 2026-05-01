import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { buildDefaultBreadcrumbItems, ensureHomeBreadcrumb } from '../lib/breadcrumbs';
import { useHomeBreadcrumbLabel } from '../hooks/useHomeBreadcrumbLabel';
import { useTheme } from '../contexts/ThemeContext.jsx';

const splitHeroTitle = ({ title, titlePrimary, titleAccent }) => {
  const hasStructuredTitle = typeof titlePrimary !== 'undefined' || typeof titleAccent !== 'undefined';

  if (hasStructuredTitle) {
    return {
      primary: titlePrimary || title || '',
      accent: titleAccent || '',
      legacyTitle: null,
    };
  }

  if (typeof title === 'string') {
    const [primaryPart, ...accentParts] = title
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);

    if (primaryPart && accentParts.length > 0) {
      return {
        primary: primaryPart,
        accent: accentParts.join(', '),
        legacyTitle: null,
      };
    }
  }

  return {
    primary: '',
    accent: '',
    legacyTitle: title,
  };
};

/**
 * Renders the shared.hero component from Strapi.
 * Matches the visual style of PageHero from ParticleBackground.jsx.
 */
const CmsHero = ({ data, breadcrumb, breadcrumbLink, breadcrumbItems, locale = 'ru' }) => {
  if (!data) return null;

  const { theme } = useTheme();
  const homeLabel = useHomeBreadcrumbLabel(locale);
  const resolvedTitle = splitHeroTitle(data);

  const rawItems = (Array.isArray(breadcrumbItems) && breadcrumbItems.length > 0)
    ? breadcrumbItems
    : buildDefaultBreadcrumbItems({ locale, currentLabel: breadcrumb, currentLink: breadcrumbLink || null, homeLabel });
  const items = ensureHomeBreadcrumb(rawItems, locale, homeLabel);

  return (
    <>
      <header className={`relative pt-28 pb-12 lg:pt-36 lg:pb-16 overflow-hidden ${theme === 'dark' ? 'bg-[#192429]' : 'bg-[#EFF0F1]'}`}>
        <div className="container mx-auto px-6 relative z-10">
          {items.length > 0 && (
            <nav className="flex items-center gap-2 text-sm text-slate-500 mb-10">
              {items.map((item, index) => {
                const isLast = index === items.length - 1;
                return (
                  <React.Fragment key={`${item.label}-${index}`}>
                    {item?.to && !isLast ? (
                      <Link to={item.to} className="hover:text-[#00EAEA] transition-colors">
                        {item.label}
                      </Link>
                    ) : (
                      <span className={isLast ? `${theme === 'dark' ? 'text-white' : 'text-[#324752]'} font-medium` : ''}>{item.label}</span>
                    )}
                    {!isLast && <ChevronRight className="w-4 h-4" />}
                  </React.Fragment>
                );
              })}
            </nav>
          )}

          <div className="max-w-3xl">
            {data.badgeText && (
              <div className="flex items-center gap-3 text-xs font-mono uppercase tracking-[0.3em] text-[#00EAEA] mb-5">
                <div className="w-6 h-[1px] bg-[#00EAEA]" />
                {data.badgeText}
              </div>
            )}

            <h1 className={`text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-6 leading-[1.1] ${theme === 'dark' ? 'text-white' : 'text-[#324752]'}`}>
              {resolvedTitle.legacyTitle ?? (
                <>
                  {resolvedTitle.primary}
                  {resolvedTitle.accent && (
                    <>
                      <br />
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00EAEA] to-[#00A8B5]">
                        {resolvedTitle.accent}
                      </span>
                    </>
                  )}
                </>
              )}
            </h1>

            {data.subtitle && (
              <p className={`text-lg leading-relaxed font-light max-w-2xl ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                {data.subtitle}
              </p>
            )}
          </div>
        </div>
      </header>
      <div className={`w-full h-px bg-gradient-to-r from-transparent ${theme === 'dark' ? 'via-white/10' : 'via-[#324752]/10'} to-transparent mb-12`} />
    </>
  );
};

export default CmsHero;
