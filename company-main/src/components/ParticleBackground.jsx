import React, { useRef, useState, useEffect, useMemo } from 'react';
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

// Particle background based on the MainPage phyllotaxis implementation
const ParticleBackground = ({ theme }) => {
  const containerRef = useRef(null);
  const [width, setWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);

  useEffect(() => {
    const handleResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const config = useMemo(() => {
    if (width < 640) return { count: 55, sizeBase: 50, centerSpread: 2.5, edgeSpread: 4.5 };
    if (width < 1024) return { count: 70, sizeBase: 55, centerSpread: 1.4, edgeSpread: 2.2 };
    if (width < 1440) return { count: 100, sizeBase: 65, centerSpread: 1.3, edgeSpread: 2.1 };
    if (width < 1921) return { count: 120, sizeBase: 75, centerSpread: 1.25, edgeSpread: 2.0 };
    return { count: 160, sizeBase: 90, centerSpread: 0.8, edgeSpread: 1.4 };
  }, [width]);

  const elements = useMemo(() => {
    const items = [];
    const { count, sizeBase, centerSpread, edgeSpread } = config;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const centerX = 50;
    const centerY = 50;

    for (let i = 0; i < count; i++) {
      const ratio = i / count;
      const currentSpread = centerSpread + ratio * (edgeSpread - centerSpread);
      const theta = i * goldenAngle;
      const radius = currentSpread * Math.sqrt(i);
      const x = centerX + radius * Math.cos(theta);
      const y = centerY + radius * Math.sin(theta);
      const sizeMultiplier = 0.6 + ratio * 2.4;
      const size = sizeBase * sizeMultiplier;
      const rotation = 45 + (i * 2);

      items.push({ id: i, x, y, size, rotation, opacity: 0.7 + ratio * 0.3, delay: -(Math.random() * 20), duration: 15 + Math.random() * 10 });
    }

    return items.sort((a, b) => a.id - b.id);
  }, [config]);

  const petalPath = "M19.3595 10.4545L20.3868 10.73C21.6455 11.0678 22.7173 11.7567 23.5178 12.6722C24.0871 13.3077 24.5185 14.0588 24.7853 14.8676C25.1767 16.0186 25.2389 17.2897 24.9009 18.5474L24.6252 19.574C23.8647 22.4094 25.5547 25.3248 28.3877 26.0892C29.8109 26.4714 31.2474 26.2403 32.4215 25.5604C33.6 24.8804 34.5207 23.7516 34.8987 22.3339C35.2767 20.9162 35.0454 19.4762 34.365 18.2985C33.689 17.1208 32.5594 16.2009 31.1362 15.8187L30.1088 15.5431C28.8502 15.2054 27.7784 14.5165 26.9779 13.601C26.4175 12.9655 25.9817 12.2144 25.7104 11.4056C25.3235 10.2545 25.2567 8.98347 25.5947 7.72576L25.8705 6.69915C26.2485 5.28145 26.0172 3.84153 25.3368 2.66382C24.6608 1.4861 23.5312 0.566154 22.108 0.183953C20.6893 -0.198249 19.2528 0.03285 18.0742 0.712813C16.8956 1.39278 15.975 2.5216 15.597 3.9393C14.8365 6.77471 16.5265 9.6901 19.3595 10.4545Z";
  const gradientId = id => `pg_${id}`;

  return (
    <div ref={containerRef} className="absolute inset-0 w-full h-full -z-0 pointer-events-none overflow-hidden">
      <style>{`
        @keyframes galaxySpin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        @keyframes flowFloat { 0% { transform: translate(-50%, -50%) rotate(var(--r)) translate(0, 0); } 50% { transform: translate(-50%, -50%) rotate(var(--r)) translate(5px, -5px); } 100% { transform: translate(-50%, -50%) rotate(var(--r)) translate(0, 0); } }
      `}</style>

      <div className="absolute top-1/2 left-[85%] w-[150vmax] h-[150vmax]" style={{ transform: 'translate(-50%, -50%)' }}>
        <div className="w-full h-full animate-[galaxySpin_120s_linear_infinite]">
          {elements.map(el => (
            <div key={`ph-petal-${el.id}`} className="absolute" style={{ left: `${el.x}%`, top: `${el.y}%`, width: `${el.size}px`, height: `${el.size}px`, opacity: el.opacity, willChange: 'transform' }}>
              <svg className="w-full h-full" style={{ '--r': `${el.rotation}deg`, animation: `flowFloat ${el.duration}s ease-in-out ${el.delay}s infinite`, transform: `translate(-50%, -50%) rotate(${el.rotation}deg)` }} viewBox="-1 -1 66 66" fill="none">
                <defs>
                  <linearGradient id={gradientId(el.id)} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#00EAEA" />
                    <stop offset="100%" stopColor="#00A8B5" />
                  </linearGradient>
                </defs>
                <path d={petalPath} stroke={`url(#${gradientId(el.id)})`} strokeWidth={1} strokeLinejoin="round" />
              </svg>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const PageHero = ({ breadcrumb, breadcrumbItems, locale = 'ru', eyebrow, title, titlePrimary, titleAccent, description, children }) => {
  const { theme } = useTheme();
  const homeLabel = useHomeBreadcrumbLabel(locale);
  const rawItems = (Array.isArray(breadcrumbItems) && breadcrumbItems.length > 0)
    ? breadcrumbItems
    : buildDefaultBreadcrumbItems({ locale, currentLabel: breadcrumb, homeLabel });
  const items = ensureHomeBreadcrumb(rawItems, locale, homeLabel);
  const resolvedTitle = splitHeroTitle({ title, titlePrimary, titleAccent });

  return (
    <>
      <header className={`relative pt-28 pb-12 lg:pt-36 lg:pb-16 overflow-hidden ${theme === 'dark' ? 'bg-[#192429]' : 'bg-[#EFF0F1]'}`}>
        <div className="container mx-auto px-4 sm:px-6 relative z-10">
          {items.length > 0 && (
            <nav className="flex flex-wrap items-center gap-2 text-sm text-slate-500 mb-8 md:mb-10">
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
            {/* Eyebrow */}
            {eyebrow && (
              <div className="flex items-center gap-3 text-xs font-mono uppercase tracking-[0.3em] text-[#00EAEA] mb-5">
                <div className="w-6 h-[1px] bg-[#00EAEA]" />
                {eyebrow}
              </div>
            )}

            {/* Title */}
            <h1 className={`text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-5 md:mb-6 leading-[1.1] ${theme === 'dark' ? 'text-white' : 'text-[#324752]'}`}>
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

            {/* Description */}
            {description && (
              <p className="text-base sm:text-lg text-slate-400 leading-relaxed font-light max-w-2xl">
                {description}
              </p>
            )}

            {/* Tabs / CTAs */}
            {children && <div className="mt-8">{children}</div>}
          </div>
        </div>
      </header>
      <div className={`w-full h-px bg-gradient-to-r from-transparent ${theme === 'dark' ? 'via-white/10' : 'via-[#324752]/10'} to-transparent mb-12`} />
    </>
  );
};

export default ParticleBackground;
