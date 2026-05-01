import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Home, ArrowRight, AlertTriangle } from 'lucide-react';
import { useLocale } from '../hooks/useLocale';
import { useStrapiData } from '../hooks/useStrapiData';
import { getNotFoundPage } from '../lib/api';
import LoadingSpinner from '../components/LoadingSpinner';

const NotFoundPage = () => {
  const [theme, setTheme] = useState('dark');
  const { locale } = useLocale();
  const { data: cmsPage, loading } = useStrapiData(() => getNotFoundPage(locale), [locale]);
  
  // Auto-detect theme preference or default to dark for 404 because it looks cooler
  useEffect(() => {
    // Optional: Sync with system preference
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
    }
  }, []);

   if (loading) {
      return <LoadingSpinner />;
   }

   const pageData = cmsPage || {};
   const footerLinks = [pageData.contactsLink, pageData.aboutLink].filter((item) => item?.label && item?.url);

  const themeStyles = {
    bg: theme === 'dark' ? 'bg-[#192429]' : 'bg-[#EFF0F1]',
    text: theme === 'dark' ? 'text-white' : 'text-[#324752]',
    textMuted: theme === 'dark' ? 'text-gray-400' : 'text-gray-600',
    cardBg: theme === 'dark' ? 'bg-[#192429]/80' : 'bg-white',
    cardBorder: theme === 'dark' ? 'border-white/10' : 'border-gray-200',
    glitchColor1: theme === 'dark' ? 'text-[#00EAEA]' : 'text-[#00EAEA]',
    glitchColor2: theme === 'dark' ? 'text-red-500' : 'text-[#6202EE]',
  };

  return (
    <div className={`min-h-screen flex items-center justify-center p-6 relative overflow-hidden transition-colors duration-500 ${themeStyles.bg} ${themeStyles.text}`}>
       
       {/* Background Noise/Grid */}
       <div className="absolute inset-0 -z-10 pointer-events-none">
          <div className={`absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px] opacity-20`}></div>
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-transparent via-transparent to-current opacity-5"></div>
       </div>

       {/* Floating Elements (Abstract Debris) */}
       <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-[#00EAEA] rounded-full animate-ping opacity-75"></div>
       <div className="absolute bottom-1/3 right-1/4 w-3 h-3 bg-[#6202EE] rounded-full animate-pulse opacity-50"></div>
       <div className="absolute top-1/2 right-10 w-64 h-64 bg-[#00EAEA]/10 rounded-full blur-[100px]"></div>

       <div className="max-w-2xl w-full text-center relative z-10">
          
          {/* 404 Glitch Effect */}
          <div className="relative inline-block mb-4">
             <h1 className={`text-[150px] md:text-[200px] font-black leading-none tracking-tighter select-none relative z-10 ${themeStyles.text}`}>
                404
             </h1>
             {/* Glitch Layers */}
             <h1 className={`text-[150px] md:text-[200px] font-black leading-none tracking-tighter absolute top-0 left-1 z-0 opacity-50 animate-glitch-1 ${themeStyles.glitchColor1}`} aria-hidden="true">
                404
             </h1>
             <h1 className={`text-[150px] md:text-[200px] font-black leading-none tracking-tighter absolute top-0 -left-1 z-0 opacity-50 animate-glitch-2 ${themeStyles.glitchColor2}`} aria-hidden="true">
                404
             </h1>
          </div>

          <div className="space-y-6">
             {pageData.statusLabel && <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border bg-opacity-50 backdrop-blur-md border-red-500/30 bg-red-500/10 text-red-500 font-bold text-xs uppercase tracking-wider">
                <AlertTriangle size={14} />
                <span>{pageData.statusLabel}</span>
             </div>}

             {pageData.title && <h2 className={`text-3xl md:text-4xl font-bold ${themeStyles.text}`}>
                {pageData.title}
             </h2>}
             
             {pageData.description && <p className={`text-lg md:text-xl max-w-lg mx-auto ${themeStyles.textMuted}`}>
                {pageData.description}
             </p>}

             {/* Action Buttons */}
             {(pageData.primaryButton?.label && pageData.primaryButton?.url) || (pageData.secondaryButton?.label && pageData.secondaryButton?.url) ? <div className="flex flex-col sm:flex-row gap-4 justify-center mt-10">
                {pageData.primaryButton?.label && pageData.primaryButton?.url ? <Link to={pageData.primaryButton.url} className="group px-8 py-4 bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] hover:from-[#00D4D4] hover:to-[#009AA6] text-[#192429] font-bold rounded-xl shadow-lg shadow-[#00EAEA]/20 transition-all flex items-center justify-center gap-2">
                   <Home size={20} />
                   {pageData.primaryButton.label}
                </Link> : null}
                
                {pageData.secondaryButton?.label && pageData.secondaryButton?.url ? <Link to={pageData.secondaryButton.url} className={`group px-8 py-4 border font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${themeStyles.cardBorder} ${theme === 'dark' ? 'hover:bg-white/5 text-white' : 'hover:bg-gray-50 text-[#324752]'}`}>
                   <span>{pageData.secondaryButton.label}</span>
                   <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                </Link> : null}
             </div> : null}
          </div>

          {/* Footer Hints */}
          {(footerLinks.length > 0 || (pageData.emailLabel && pageData.supportEmail)) && <div className={`mt-16 pt-8 border-t flex flex-wrap justify-center gap-8 text-sm font-medium ${themeStyles.cardBorder} ${themeStyles.textMuted}`}>
             {footerLinks.map((item) => (
               <Link key={`${item.url}-${item.label}`} to={item.url} className="hover:text-[#00EAEA] transition-colors">{item.label}</Link>
             ))}
             {pageData.emailLabel && pageData.supportEmail ? <a href={`mailto:${pageData.supportEmail}`} className="hover:text-[#00EAEA] transition-colors">{pageData.emailLabel}</a> : null}
          </div>}

       </div>
       
       <style>{`
         @keyframes glitch-1 {
           0% { clip-path: inset(20% 0 80% 0); transform: translate(-2px, 1px); }
           20% { clip-path: inset(60% 0 10% 0); transform: translate(2px, -1px); }
           40% { clip-path: inset(40% 0 50% 0); transform: translate(-2px, 2px); }
           60% { clip-path: inset(80% 0 5% 0); transform: translate(2px, -2px); }
           80% { clip-path: inset(10% 0 60% 0); transform: translate(-1px, 1px); }
           100% { clip-path: inset(30% 0 40% 0); transform: translate(1px, -1px); }
         }
         @keyframes glitch-2 {
           0% { clip-path: inset(10% 0 60% 0); transform: translate(2px, -1px); }
           20% { clip-path: inset(80% 0 5% 0); transform: translate(-2px, 2px); }
           40% { clip-path: inset(30% 0 20% 0); transform: translate(2px, 1px); }
           60% { clip-path: inset(10% 0 80% 0); transform: translate(-1px, -2px); }
           80% { clip-path: inset(50% 0 30% 0); transform: translate(1px, 2px); }
           100% { clip-path: inset(70% 0 10% 0); transform: translate(-2px, -1px); }
         }
         .animate-glitch-1 {
           animation: glitch-1 3s infinite linear alternate-reverse;
         }
         .animate-glitch-2 {
           animation: glitch-2 2.5s infinite linear alternate-reverse;
         }
       `}</style>
    </div>
  );
};

export default NotFoundPage;