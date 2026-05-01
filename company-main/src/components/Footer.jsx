import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail } from 'lucide-react';
import { useLocale } from '../hooks/useLocale';
import useStrapiData from '../hooks/useStrapiData';
import { getFooter } from '../lib/api';
import getStrapiMedia from '../lib/media';
import { useTheme } from '../contexts/ThemeContext.jsx';

const CompanyMark = ({ className = "h-10 w-auto", theme }) => (
  <span
    className={[className, "inline-flex items-center whitespace-nowrap font-black uppercase tracking-[0.26em]", theme === "dark" ? "text-white" : "text-[#324752]"].join(" ")}
    aria-label="Company"
  >
    Company
  </span>
);

const isExternalHref = (url = '') => /^https?:\/\//i.test(url);

function renderFooterLink(item, className) {
  if (!item?.label || !item?.url) return null;

  if (item.isExternal || item.openInNewTab || isExternalHref(item.url)) {
    return (
      <a
        href={item.url}
        target={item.openInNewTab || item.isExternal || isExternalHref(item.url) ? '_blank' : undefined}
        rel={item.openInNewTab || item.isExternal || isExternalHref(item.url) ? 'noreferrer' : undefined}
        className={className}
      >
        {item.label}
      </a>
    );
  }

  return (
    <Link to={item.url} className={className}>
      {item.label}
    </Link>
  );
}

const Footer = ({ theme: themeProp }) => {
  const { theme: themeCtx } = useTheme();
  const theme = themeProp ?? themeCtx;
  const { locale } = useLocale();
  const { data: cmsFooter, loading: footerLoading } = useStrapiData(() => getFooter(locale), [locale]);

  const privacyPolicyFileUrl = getStrapiMedia(cmsFooter?.privacyPolicyFile);
  const termsOfUseFileUrl = getStrapiMedia(cmsFooter?.termsOfUseFile);

  const footerData = {
    ...(cmsFooter || {}),
    socialLinks: Array.isArray(cmsFooter?.socialLinks)
      ? cmsFooter.socialLinks.filter((item) => item?.label && item?.url)
      : [],
    productsLinks: Array.isArray(cmsFooter?.productsLinks)
      ? cmsFooter.productsLinks.filter((item) => item?.label && item?.url)
      : [],
    companyLinks: Array.isArray(cmsFooter?.companyLinks)
      ? cmsFooter.companyLinks.filter((item) => item?.label && item?.url)
      : [],
    policyLink: privacyPolicyFileUrl
      ? {
          label: cmsFooter?.privacyPolicyLabel,
          url: privacyPolicyFileUrl,
          openInNewTab: true,
        }
      : null,
    termsLink: termsOfUseFileUrl
      ? {
          label: cmsFooter?.termsOfUseLabel,
          url: termsOfUseFileUrl,
          openInNewTab: true,
        }
      : null,
  };
  const hasProductsSection = footerData.productsTitle || footerData.productsLinks.length > 0;
  const hasCompanySection = footerData.companyTitle || footerData.companyLinks.length > 0;
  const hasContactsSection = footerData.contactsTitle || footerData.address || footerData.phone || footerData.email;
  const hasBottomRow = footerData.bottomText || footerData.policyLink || footerData.termsLink;

  const themeStyles = {
    footerBg: theme === 'dark' ? 'bg-[#192429]' : 'bg-[#324752]',
    footerText: theme === 'dark' ? 'text-[#EFF0F1]' : 'text-white',
  };

  return (
    <footer className={`border-t pt-12 md:pt-16 pb-8 ${themeStyles.footerBg} ${themeStyles.footerText} ${theme === 'dark' ? 'border-white/5' : 'border-[#324752]'}`}>
      <div className="container mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 md:gap-12 mb-12 md:mb-16">
          <div>
            <CompanyMark className="h-10 w-auto mb-6" theme="dark" />
            {footerData.description && <p className="text-sm opacity-70">{footerData.description}</p>}
            <div className="flex gap-4 mt-6">
              {footerData.socialLinks.slice(0, 2).map((item) => (
                <React.Fragment key={`${item.url}-${item.label}`}>
                  {renderFooterLink(item, 'w-8 h-8 rounded bg-white/10 flex items-center justify-center hover:bg-[#00EAEA] transition-colors cursor-pointer text-white hover:text-[#192429]')}
                </React.Fragment>
              ))}
            </div>
          </div>

          {hasProductsSection && <div>
            {footerData.productsTitle && <h4 className="font-bold mb-6 text-white">{footerData.productsTitle}</h4>}
            <ul className="space-y-4 text-sm opacity-70">
              {footerData.productsLinks.map((item) => (
                <li key={`${item.url}-${item.label}`}>
                  {renderFooterLink(item, 'hover:text-[#00EAEA] transition-colors')}
                </li>
              ))}
            </ul>
          </div>}

          {hasCompanySection && <div>
            {footerData.companyTitle && <h4 className="font-bold mb-6 text-white">{footerData.companyTitle}</h4>}
            <ul className="space-y-4 text-sm opacity-70">
              {footerData.companyLinks.map((item) => (
                <li key={`${item.url}-${item.label}`}>
                  {renderFooterLink(item, 'hover:text-[#00EAEA] transition-colors')}
                </li>
              ))}
            </ul>
          </div>}

          {hasContactsSection && <div>
            {footerData.contactsTitle && <h4 className="font-bold mb-6 text-white">{footerData.contactsTitle}</h4>}
            <ul className="space-y-4 text-sm opacity-70">
              {footerData.address && (
                <li className="flex items-start gap-3">
                  <MapPin size={16} className="mt-1 flex-shrink-0" />
                  <span className="min-w-0">{footerData.address}</span>
                </li>
              )}
              {footerData.phone && (
                <li className="flex items-center gap-3">
                  <Phone size={16} />
                  <a href={`tel:${footerData.phone}`} className="hover:text-[#00EAEA] transition-colors">{footerData.phone}</a>
                </li>
              )}
              {footerData.email && (
                <li className="flex items-center gap-3">
                  <Mail size={16} />
                  <a href={`mailto:${footerData.email}`} className="hover:text-[#00EAEA] transition-colors">{footerData.email}</a>
                </li>
              )}
            </ul>
          </div>}
        </div>
        {!footerLoading && hasBottomRow && <div className="border-t border-white/10 pt-6 md:pt-8 text-xs opacity-50 flex flex-col md:flex-row justify-between gap-4 text-center md:text-left">
          <div>{footerData.bottomText}</div>
          <div className="flex flex-wrap justify-center md:justify-end gap-x-6 gap-y-2">
            {footerData.policyLink ? renderFooterLink(footerData.policyLink, 'hover:text-white') : null}
            {footerData.termsLink ? renderFooterLink(footerData.termsLink, 'hover:text-white') : null}
          </div>
        </div>}
      </div>
    </footer>
  );
};

export default Footer;
