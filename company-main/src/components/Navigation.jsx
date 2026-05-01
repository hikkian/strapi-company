import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, ChevronDown, Globe, Sun, Moon } from 'lucide-react';
import { useLocale } from '../hooks/useLocale';
import useStrapiData from '../hooks/useStrapiData';
import { getHeader } from '../lib/api';
import { useTheme } from '../contexts/ThemeContext.jsx';

const CompanyMark = ({ className = "h-10 w-auto", theme }) => (
  <span
    className={[className, "inline-flex items-center whitespace-nowrap font-black uppercase tracking-[0.26em]", theme === "dark" ? "text-white" : "text-[#324752]"].join(" ")}
    aria-label="Company"
  >
    Company
  </span>
);

const Navigation = ({ theme: themeProp }) => {
  const { theme: themeCtx, toggleTheme } = useTheme();
  const theme = themeProp ?? themeCtx;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLocaleMenuOpen, setIsLocaleMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { locale, setLocale, supportedLocales } = useLocale();
  const localeMenuRef = useRef(null);
  const { data: cmsHeader, loading: headerLoading } = useStrapiData(() => getHeader(locale), [locale]);

  const navLinks = Array.isArray(cmsHeader?.navLinks)
    ? cmsHeader.navLinks.filter((item) => item?.label && item?.url)
    : [];

  const contactsButton = !headerLoading && cmsHeader?.contactsButton?.label && cmsHeader?.contactsButton?.url
    ? cmsHeader.contactsButton
    : null;

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (localeMenuRef.current && !localeMenuRef.current.contains(event.target)) {
        setIsLocaleMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isMenuOpen) {
      document.body.style.overflow = '';
      return undefined;
    }

    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMenuOpen]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsMenuOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const themeStyles = {
    navBg: theme === 'dark' ? 'bg-[#192429]' : 'bg-white',
    textMuted: theme === 'dark' ? 'text-[#EFF0F1]' : 'text-[#1e3040]',
  };

  return (
    <nav className={`fixed w-full z-50 transition-all duration-300 ${scrolled ? `${themeStyles.navBg} backdrop-blur-md border-b py-3 shadow-sm ${theme === 'dark' ? 'border-white/5' : 'border-gray-200'}` : 'bg-transparent py-4'}`}>
      <div className="container mx-auto flex items-center justify-between gap-3 px-5 sm:px-6 xl:gap-6">
        <Link to="/" onClick={() => { setIsMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="block min-w-[140px] flex-shrink-0">
          <CompanyMark className="h-8 w-auto flex-shrink-0 sm:h-9 xl:h-12" theme={theme} />
        </Link>
        
        <div className={`hidden xl:flex items-center gap-8 text-sm font-medium ${themeStyles.textMuted}`}>
          {navLinks.map((item) => (
            <Link key={`${item.url}-${item.label}`} to={item.url} className="hover:text-[#00EAEA] transition-colors">
              {item.label}
            </Link>
          ))}
        </div>

        <div className="hidden xl:flex items-center gap-3">
          {/* Language selector */}
          <div className="relative" ref={localeMenuRef}>
            <button
              type="button"
              onClick={() => setIsLocaleMenuOpen((prev) => !prev)}
              className={`flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors ${theme === 'dark' ? 'border-white/10 bg-white/[0.03] text-[#EFF0F1] hover:text-[#00EAEA]' : 'border-gray-200 bg-white/80 text-[#1e3040] hover:text-[#00A8B5]'}`}
            >
              <Globe size={14} />
              <span>{locale.toUpperCase()}</span>
              <ChevronDown size={13} className={`transition-transform ${isLocaleMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {isLocaleMenuOpen && (
              <div className={`absolute right-0 mt-2 min-w-20 rounded-lg border py-1 shadow-md ${theme === 'dark' ? 'bg-[#192429] border-white/10' : 'bg-white border-gray-200'}`}>
                {supportedLocales.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      setLocale(lang);
                      setIsLocaleMenuOpen(false);
                    }}
                    className={`block w-full px-3 py-1.5 text-left text-sm transition-colors ${locale === lang ? 'text-[#00EAEA]' : `${theme === 'dark' ? 'text-[#EFF0F1]' : 'text-[#1e3040]'} hover:text-[#00EAEA]`}`}
                  >
                    {lang.toUpperCase()}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Theme toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${theme === 'dark' ? 'border-white/10 bg-white/[0.03] text-[#EFF0F1] hover:text-[#00EAEA]' : 'border-gray-200 bg-white/80 text-[#324752] hover:text-[#00A8B5]'}`}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {contactsButton && (
            <Link to={contactsButton.url} className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] hover:from-[#00D4D4] hover:to-[#009AA6] rounded-lg transition-all shadow-md hover:shadow-lg">
              {contactsButton.label}
            </Link>
          )}
        </div>
        
        <div className="flex items-center gap-2 xl:hidden shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${theme === 'dark' ? 'border-white/10 bg-white/[0.03] text-[#EFF0F1]' : 'border-gray-200 bg-white/80 text-[#324752]'}`}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button className={`${themeStyles.textMuted} flex h-10 w-10 items-center justify-center rounded-lg border ${theme === 'dark' ? 'border-white/10 bg-white/[0.03]' : 'border-gray-200 bg-white/80'}`} onClick={() => setIsLocaleMenuOpen(false) || setIsMenuOpen(!isMenuOpen)}>
            {isMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className={`xl:hidden absolute top-full left-0 right-0 ${theme === 'dark' ? 'bg-[#192429]/95' : 'bg-white/95'} backdrop-blur-md border-b ${theme === 'dark' ? 'border-white/10' : 'border-gray-200'}`}>
          <div className="container mx-auto px-6 py-4 flex flex-col gap-4">
            {navLinks.map((item) => (
              <Link
                key={`${item.url}-${item.label}`}
                to={item.url}
                className={`${theme === 'dark' ? 'text-[#EFF0F1]' : 'text-[#1e3040]'} hover:text-[#00EAEA] transition-colors py-2.5 text-base`}
                onClick={() => setIsMenuOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <div className="flex flex-wrap items-center gap-3 py-2">
              {supportedLocales.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => {
                    setLocale(lang);
                    setIsMenuOpen(false);
                  }}
                  className={`min-w-12 rounded-full border px-3 py-1.5 text-sm ${theme === 'dark' ? 'border-white/10 text-[#EFF0F1]' : 'border-gray-300 text-[#1e3040]'} transition-colors ${locale === lang ? 'text-[#00EAEA] border-[#00EAEA]/40' : 'hover:text-[#00EAEA]'}`}
                >
                  {lang.toUpperCase()}
                </button>
              ))}
            </div>
            {contactsButton && (
              <Link to={contactsButton.url} className="mt-1 px-5 py-3 text-sm font-semibold text-white bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] hover:from-[#00D4D4] hover:to-[#009AA6] rounded-lg transition-all text-center" onClick={() => setIsMenuOpen(false)}>
                {contactsButton.label}
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navigation;
