import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Navigation from '../components/Navigation';
import { useTheme } from '../contexts/ThemeContext.jsx';
import Footer from '../components/Footer';
import LoadingSpinner from '../components/LoadingSpinner';
import NotFoundPage from './NotFoundPage.jsx';
import { useStrapiData } from '../hooks/useStrapiData';
import { useLocale } from '../hooks/useLocale';
import { useHomeBreadcrumbLabel } from '../hooks/useHomeBreadcrumbLabel';
import { getProductBySlug, getProductsPage } from '../lib/api';
import { getStrapiMedia } from '../lib/media';
import { 
  ArrowRight, ChevronRight, Shield, Database,
  Award, CheckCircle2, Download, FileText,
  Phone, Mail, PlayCircle, Layers, Server,
  AlertCircle, HelpCircle, User
} from 'lucide-react';

const normalizeDocumentHref = (url, file) => {
  const rawUrl = typeof url === 'string' ? url.trim() : '';
  if (rawUrl) {
    const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(rawUrl);
    const isRootRelative = rawUrl.startsWith('/');
    return hasScheme || isRootRelative ? rawUrl : `https://${rawUrl}`;
  }

  return getStrapiMedia(file);
};

const CompanyMark = ({ className = "h-10 w-auto", theme }) => (
  <span
    className={[className, "inline-flex items-center whitespace-nowrap font-black uppercase tracking-[0.26em]", theme === "dark" ? "text-white" : "text-[#324752]"].join(" ")}
    aria-label="Company"
  >
    Company
  </span>
);

const ProductDetailPage = () => {
  const { slug } = useParams();
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState('overview');

  const { locale } = useLocale();
  const homeBreadcrumbLabel = useHomeBreadcrumbLabel(locale);
  const { data: cmsProductsPage } = useStrapiData(() => getProductsPage(locale), [locale]);
  const { data: cmsProduct, loading, error } = useStrapiData(
    () => getProductBySlug(slug, locale),
    [slug, locale]
  );

  if (loading) return <LoadingSpinner />;

  if (error || !cmsProduct) {
    return <NotFoundPage />;
  }

  const localeCode = String(locale || 'ru').toLowerCase().split('-')[0];
  const productsLabelByLocale = {
    ru: 'Продукты',
    en: 'Products',
    kk: 'Өнімдер',
    kz: 'Өнімдер',
  };
  const productsBreadcrumbLabel = cmsProductsPage?.pageName || (productsLabelByLocale[localeCode] || productsLabelByLocale.en);

  const docsSource = cmsProduct?.docs;

  const product = {
    name: cmsProduct.title || '',
    tagline: cmsProduct.tagline || cmsProduct.title || '',
    desc: cmsProduct.description || '',
    color: cmsProduct.color || 'blue',
    logo: cmsProduct.logo ? getStrapiMedia(cmsProduct.logo) : null,
    banner: cmsProduct.banner ? getStrapiMedia(cmsProduct.banner) : null,
    heroLogo: cmsProduct.banner ? getStrapiMedia(cmsProduct.banner) : (cmsProduct.logo ? getStrapiMedia(cmsProduct.logo) : null),
    demoButton: {
      label: cmsProduct.Button_demo?.title || '',
      url: cmsProduct.Button_demo?.url || '',
    },
    videoButton: {
      label: cmsProduct.Button_video?.title || '',
      url: cmsProduct?.Button_video?.url || '',
    },
    stats: (cmsProduct.stats || []).map((item) => ({ val: item.value || '', label: item.label || '' })),
    painsHeading: cmsProduct.pain_points?.[0]?.heading || '',
    pains: (cmsProduct.pain_points || []).flatMap((painBlock) =>
      (painBlock.items || []).map((item) => ({ title: item.title || '', text: item.description || '' }))
    ),
    featuresHeading: cmsProduct.features?.heading || '',
    features: [
      ...(cmsProduct.features?.items || []),
      ...(cmsProduct.functionals?.items || []),
    ].map((item) => ({ title: item.title || '', desc: item.description || '', icon: Layers })),
    architectureTitle: cmsProduct.architecture?.heading || '',
    architectureSteps: (cmsProduct.architecture?.steps || []).map((item) => item.title || ''),
    companyValueHeading: cmsProduct.companyValueHeading || '',
    companyValue: cmsProduct.company_value || '',
    companyBadgeOne: cmsProduct.companyBadgeOne || '',
    companyBadgeTwo: cmsProduct.companyBadgeTwo || '',
    docsHeading: docsSource?.heading || '',
    docs: (docsSource?.items || []).map((item) => ({
      tag: item.tag || '',
      title: item.title || '',
      href: normalizeDocumentHref(item.url, item.file),
      fileUrl: getStrapiMedia(item.file),
      isExternal: Boolean(typeof item.url === 'string' && item.url.trim()),
    })),
    faqHeading: cmsProduct.common_questions?.heading || '',
    faq: (cmsProduct.common_questions?.question_answer || []).map((item) => ({
      q: item.question || '',
      a: item.answer || '',
    })),
    heroEyebrow: cmsProduct.heroEyebrow || '',
    heroBenefitOne: cmsProduct.heroBenefitOne || '',
    heroBenefitTwo: cmsProduct.heroBenefitTwo || '',
    contactHeading: cmsProduct.contactHeading || '',
    contactDescription: cmsProduct.contactDescription || '',
    contactPhone: cmsProduct.contactPhone || '',
    contactEmail: cmsProduct.contactEmail || '',
    contactFormLead: cmsProduct.contactFormLead || '',
    contactButtonLabel: cmsProduct.contactButtonLabel || '',
  };

  const themeStyles = {
    bg: theme === 'dark' ? 'bg-[#192429]' : 'bg-[#EFF0F1]',
    text: theme === 'dark' ? 'text-white' : 'text-[#1e3040]',
    textMuted: theme === 'dark' ? 'text-gray-400' : 'text-[#5a7080]',
    navBg: theme === 'dark' ? 'bg-[#192429]/90 border-white/5' : 'bg-[#EFF0F1]/90 border-gray-200',
    cardBg: theme === 'dark' ? 'bg-[#192429]/80' : 'bg-white',
    cardBorder: theme === 'dark' ? 'border-white/10' : 'border-gray-200',
    sectionBg: theme === 'dark' ? 'bg-[#192429]' : 'bg-[#EFF0F1]',
    inputBg: theme === 'dark' ? 'bg-black/20 border-white/10 text-white' : 'bg-white border-gray-300 text-[#1e3040]',
    footerBg: theme === 'dark' ? 'bg-[#192429]' : 'bg-[#324752]',
    footerText: theme === 'dark' ? 'text-gray-400' : 'text-white',
    blobColor: theme === 'dark' ? 'bg-[#00EAEA]/10' : 'bg-[#00EAEA]/10',
    tabActive: theme === 'dark' ? 'border-[#00EAEA] text-[#00EAEA]' : 'border-[#00EAEA] text-[#00EAEA]',
    tabInactive: theme === 'dark' ? 'border-transparent text-gray-400 hover:text-gray-200' : 'border-transparent text-gray-500 hover:text-[#324752]',
    accentColor: product.color === 'blue' ? 'text-[#00EAEA]' : 
                 product.color === 'orange' ? 'text-orange-500' :
                 product.color === 'purple' ? 'text-[#6202EE]' :
                 product.color === 'green' ? 'text-green-500' : 'text-slate-500',
    accentBg: product.color === 'blue' ? 'bg-[#00EAEA] hover:bg-[#00A8B5]' : 
              product.color === 'orange' ? 'bg-orange-600 hover:bg-orange-700' :
              product.color === 'purple' ? 'bg-[#6202EE] hover:bg-[#6202EE]' :
              product.color === 'green' ? 'bg-green-600 hover:bg-green-700' : 'bg-slate-600 hover:bg-slate-700',
    gradientBg: product.color === 'blue' ? (theme === 'dark' ? 'bg-gradient-to-b from-[#00EAEA]/10 to-[#192429]' : 'bg-gradient-to-b from-[#00EAEA]/10 to-white') : 
                product.color === 'orange' ? (theme === 'dark' ? 'bg-gradient-to-b from-orange-900/20 to-[#192429]' : 'bg-gradient-to-b from-orange-50 to-white') :
                product.color === 'purple' ? (theme === 'dark' ? 'bg-gradient-to-b from-purple-900/20 to-[#192429]' : 'bg-gradient-to-b from-purple-50 to-white') :
                product.color === 'green' ? (theme === 'dark' ? 'bg-gradient-to-b from-green-900/20 to-[#192429]' : 'bg-gradient-to-b from-green-50 to-white') :
                (theme === 'dark' ? 'bg-gradient-to-b from-slate-900/20 to-[#192429]' : 'bg-gradient-to-b from-slate-50 to-white')
  };

  const tabLabels = {
    overview: cmsProduct.tabOverviewLabel || '',
    architecture: cmsProduct.tabArchitectureLabel || '',
    features: cmsProduct.tabFeaturesLabel || '',
    faq: cmsProduct.tabFaqLabel || '',
  };

  return (
    <div className={`min-h-screen font-sans selection:bg-[#00EAEA]/20 selection:text-[#192429] overflow-x-hidden transition-colors duration-500 ${themeStyles.bg} ${themeStyles.text}`}>
      
      {/* --- NAVIGATION --- */}
      <Navigation theme={theme} />

      {/* --- HERO SECTION --- */}
      <header className={`relative pt-28 pb-12 lg:pt-36 lg:pb-16 overflow-hidden ${theme === 'dark' ? 'bg-[#192429]' : 'bg-[#EFF0F1]'}`}>
         <div className="container mx-auto px-6 relative z-10">
            {/* Breadcrumbs */}
            <nav className={`flex items-center gap-2 text-sm mb-10 ${theme === 'dark' ? 'text-slate-500' : 'text-[#5a7080]'}`}>
              <Link to="/" className="hover:text-[#00EAEA] transition-colors">{homeBreadcrumbLabel}</Link>
               <ChevronRight className="w-4 h-4" />
              <Link to="/products" className="hover:text-[#00EAEA] transition-colors">{productsBreadcrumbLabel}</Link>
               <ChevronRight className="w-4 h-4" />
               <span className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-[#1e3040]'}`}>{product.name}</span>
            </nav>

            <div className="flex flex-col lg:flex-row items-start gap-16">
               <div className="lg:w-1/2">
                  {/* Eyebrow */}
                  <div className="flex items-center gap-3 text-xs font-mono uppercase tracking-[0.3em] text-[#00EAEA] mb-6">
                     <div className="w-6 h-[1px] bg-[#00EAEA]" />
                    {product.heroEyebrow}
                  </div>
                  {product.heroLogo && (
                    <div className="mb-6 inline-block">
                       <img src={product.heroLogo} alt={product.name} className="h-14 w-auto object-contain" />
                    </div>
                  )}
                  <h1 className={`text-4xl md:text-6xl font-bold tracking-tight mb-6 leading-[1.1] ${theme === 'dark' ? 'text-white' : 'text-[#1e3040]'}`}>{product.tagline}</h1>
                  <p className={`text-xl leading-relaxed font-light mb-10 max-w-xl ${theme === 'dark' ? 'text-slate-300' : 'text-[#5a7080]'}`}>{product.desc}</p>

                  <div className="flex flex-wrap gap-4">
                    {product.demoButton.label && product.demoButton.url && (
                      <a href={product.demoButton.url} className={`px-8 py-4 text-white font-bold rounded-lg shadow-lg transition-all flex items-center gap-2 ${themeStyles.accentBg}`}>
                          {product.demoButton.label} <ArrowRight size={18} />
                      </a>
                    )}
                    {product.videoButton.label && product.videoButton.url && (
                      <a href={product.videoButton.url} className={`px-8 py-4 font-bold rounded-lg transition-all flex items-center gap-2 ${theme === 'dark' ? 'border border-white/10 hover:bg-white/5 text-white' : 'border border-gray-300 hover:bg-gray-100 text-[#1e3040]'}`}>
                          <PlayCircle size={18} /> {product.videoButton.label}
                      </a>
                    )}
                  </div>
                  <div className={`mt-8 flex gap-4 text-sm ${theme === 'dark' ? 'text-slate-500' : 'text-[#5a7080]'}`}>
                    {product.heroBenefitOne && <div className="flex items-center gap-1"><CheckCircle2 size={16} className="text-[#00EAEA]" /> {product.heroBenefitOne}</div>}
                    {product.heroBenefitTwo && <div className="flex items-center gap-1"><CheckCircle2 size={16} className="text-[#00EAEA]" /> {product.heroBenefitTwo}</div>}
                  </div>
               </div>

               {/* Stats Grid */}
               <div className="lg:w-1/2 w-full">
                  <div className="grid grid-cols-2 gap-4">
                     {product.stats.map((stat, i) => (
                        <div key={i} className={`p-8 rounded-2xl border backdrop-blur-sm transition-transform hover:-translate-y-1 ${i === 2 ? 'col-span-2' : ''} ${theme === 'dark' ? 'border-white/10 bg-white/5' : 'border-gray-200 bg-white shadow-sm'}`}>
                           <div className={`text-4xl font-black mb-1 ${themeStyles.accentColor}`}>{stat.val}</div>
                           <div className={`text-sm font-medium ${theme === 'dark' ? 'text-slate-400' : 'text-[#5a7080]'}`}>{stat.label}</div>
                        </div>
                     ))}
                  </div>
               </div>
            </div>
         </div>
      </header>

      {/* --- STICKY NAV --- */}
      <div className={`sticky top-20 z-40 border-b backdrop-blur-md ${theme === 'dark' ? 'bg-[#192429]/90 border-white/5' : 'bg-white/90 border-gray-200'}`}>
         <div className="container mx-auto px-6 overflow-x-auto no-scrollbar">
            <div className="flex gap-8 min-w-max">
               {['overview', 'architecture', 'features', 'faq'].map(tab => (
                  <button 
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`py-4 text-sm font-bold border-b-2 transition-colors uppercase tracking-wide ${activeTab === tab ? themeStyles.tabActive : themeStyles.tabInactive}`}
                  >
                     {tabLabels[tab]}
                  </button>
               ))}
            </div>
         </div>
      </div>

      {/* --- CONTENT SECTIONS --- */}
      <div className="py-20">
         <div className="container mx-auto px-6">

            {/* 1. OVERVIEW & PAIN POINTS */}
            {activeTab === 'overview' && (
              <div className="animate-fade-in">
                <h2 className={`text-3xl font-bold mb-12 ${themeStyles.text}`}>{product.painsHeading}</h2>
                <div className="grid md:grid-cols-3 gap-8 mb-32">
                  {product.pains.map((pain, i) => (
                    <div key={i} className={`p-8 rounded-2xl border ${theme === 'dark' ? 'bg-red-500/5 border-red-500/20' : 'bg-red-50 border-red-100'}`}>
                      <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center text-red-500 mb-6">
                        <AlertCircle size={24} />
                      </div>
                      <h3 className={`text-xl font-bold mb-3 ${theme === 'dark' ? 'text-red-200' : 'text-[#324752]'}`}>{pain.title}</h3>
                      <p className={`${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>{pain.text}</p>
                    </div>
                  ))}
                </div>
                <div className={`p-10 rounded-3xl border ${theme === 'dark' ? 'bg-gradient-to-br from-[#00EAEA]/10 to-purple-900/20 border-white/10' : 'bg-gradient-to-br from-[#00EAEA]/10 to-purple-50 border-[#00EAEA]/20'}`}>
                  <div className="flex items-start gap-6">
                    <div className={`hidden h-16 w-16 shrink-0 items-center justify-center rounded-full text-white shadow-lg md:flex ${themeStyles.accentBg}`}>
                      <Award size={32} />
                    </div>
                    <div>
                      {product.companyValueHeading && <h3 className={`text-2xl font-bold mb-4 ${themeStyles.text}`}>{product.companyValueHeading}</h3>}
                      <p className={`text-lg leading-relaxed ${themeStyles.textMuted}`}>{product.companyValue}</p>
                      <div className="mt-6 flex gap-4">
                        {product.companyBadgeOne && <div className={`px-4 py-2 rounded-lg text-sm font-bold border ${theme === 'dark' ? 'bg-black/20 border-white/10' : 'bg-white border-gray-200'}`}>{product.companyBadgeOne}</div>}
                        {product.companyBadgeTwo && <div className={`px-4 py-2 rounded-lg text-sm font-bold border ${theme === 'dark' ? 'bg-black/20 border-white/10' : 'bg-white border-gray-200'}`}>{product.companyBadgeTwo}</div>}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. ARCHITECTURE / HOW IT WORKS */}
            {activeTab === 'architecture' && (
              <div className="animate-fade-in">
                {product.architectureTitle && <h2 className={`text-3xl font-bold mb-12 ${themeStyles.text}`}>{product.architectureTitle}</h2>}
                <div className={`p-12 rounded-3xl border ${themeStyles.cardBg} ${themeStyles.cardBorder} relative overflow-hidden`}>
                  <div className="relative z-10 flex flex-col md:flex-row items-center md:justify-center gap-8 md:gap-0">
                    {product.architectureSteps.map((step, i) => (
                      <div key={i} className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto md:flex-none">
                        <div className={`flex flex-col items-center justify-center w-32 h-32 rounded-2xl border-2 ${theme === 'dark' ? 'border-white/20 bg-black/40' : 'border-gray-200 bg-white'} shadow-xl`}>
                          {i === 0 && <User size={32} className={themeStyles.textMuted}/>}
                          {i === 1 && <Shield size={32} className={themeStyles.accentColor}/>}
                          {i === 2 && <Server size={32} className="text-gray-400" />}
                          {i === 3 && <Database size={32} className={themeStyles.textMuted}/>}
                          <span className={`text-xs font-bold mt-2 text-center px-2 ${themeStyles.text}`}>{step}</span>
                        </div>
                        {i !== product.architectureSteps.length - 1 && (
                          <div className="hidden md:flex items-center justify-center w-20 lg:w-24 opacity-30">
                            <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-gray-400 to-transparent"></div>
                          </div>
                        )}
                        {i !== product.architectureSteps.length - 1 && (
                          <div className="md:hidden w-0.5 h-16 bg-gradient-to-b from-transparent via-gray-400 to-transparent opacity-30"></div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 3. KEY FEATURES */}
            {activeTab === 'features' && (
              <div className="animate-fade-in">
                {product.featuresHeading && <h2 className={`text-3xl font-bold mb-12 ${themeStyles.text}`}>{product.featuresHeading}</h2>}
                <div className="grid md:grid-cols-2 gap-6">
                  {product.features.map((feat, i) => {
                    const Icon = feat.icon;
                    return (
                      <div key={i} className={`flex gap-6 p-8 rounded-2xl border hover:border-opacity-50 transition-colors ${themeStyles.cardBg} ${themeStyles.cardBorder}`}>
                        <div className={`w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0 ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-50'}`}>
                          <Icon size={28} className={themeStyles.accentColor} />
                        </div>
                        <div>
                          <h4 className={`text-xl font-bold mb-2 ${themeStyles.text}`}>{feat.title}</h4>
                          <p className={`leading-relaxed ${themeStyles.textMuted}`}>{feat.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4. FAQ & RESOURCES */}
            {activeTab === 'faq' && (
              <div className="animate-fade-in grid md:grid-cols-2 gap-16">
                <div>
                  {product.docsHeading && <h3 className={`text-2xl font-bold mb-6 ${themeStyles.text}`}>{product.docsHeading}</h3>}
                  <div className="space-y-4">
                    {product.docs.map((doc, i) => {
                      const Wrapper = doc.href ? 'a' : 'div';

                      return (
                        <Wrapper
                          href={doc.href || undefined}
                          target={doc.isExternal ? '_blank' : undefined}
                          rel={doc.isExternal ? 'noopener noreferrer' : undefined}
                          key={i}
                          className={`p-4 rounded-xl border flex items-center justify-between group hover:border-opacity-50 transition-colors ${themeStyles.cardBg} ${themeStyles.cardBorder}`}
                        >
                          <div className="flex items-center gap-4">
                            <div className={`p-2 rounded-lg ${theme === 'dark' ? 'bg-white/5' : 'bg-[#EFF0F1]'}`}>
                              <FileText size={20} className={themeStyles.textMuted} />
                            </div>
                            <div>
                              <div className={`text-xs font-bold uppercase mb-1 ${themeStyles.accentColor}`}>{doc.tag}</div>
                              <div className={`font-medium ${themeStyles.text} group-hover:text-opacity-80 transition-colors`}>{doc.title}</div>
                            </div>
                          </div>
                          <Download size={18} className={themeStyles.textMuted} />
                        </Wrapper>
                      );
                    })}
                  </div>
                </div>
                <div>
                  {product.faqHeading && <h3 className={`text-2xl font-bold mb-6 ${themeStyles.text}`}>{product.faqHeading}</h3>}
                  <div className="space-y-4">
                    {product.faq.map((item, i) => (
                      <div key={i} className={`p-6 rounded-xl border ${themeStyles.cardBg} ${themeStyles.cardBorder}`}>
                        <div className={`font-bold mb-2 flex items-center gap-2 ${themeStyles.text}`}>
                          <HelpCircle size={16} className="text-gray-400"/> {item.q}
                        </div>
                        <p className={`text-sm ${themeStyles.textMuted}`}>{item.a}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

         </div>
      </div>

      {/* --- CONTACT FORM --- */}
      <section id="contact" className={`py-24 relative ${themeStyles.sectionBg}`}>
        <div className="container mx-auto px-6">
          <div className={`rounded-3xl p-8 md:p-16 border shadow-2xl relative overflow-hidden ${theme === 'dark' ? 'bg-[#192429]/80 border-white/10 shadow-black/50' : 'bg-white border-gray-200 shadow-[#00EAEA]/10'}`}>
            <div className="grid lg:grid-cols-2 gap-16 relative z-10">
              <div>
                {product.contactHeading && <h2 className={`text-3xl md:text-4xl font-bold mb-6 ${themeStyles.text}`}>{product.contactHeading}</h2>}
                <p className={`text-lg mb-8 ${themeStyles.textMuted}`}>
                  {product.contactDescription}
                </p>
                <div className="space-y-6">
                  {product.contactPhone && <div className={`flex items-center gap-4 ${themeStyles.textMuted}`}><Phone className="text-[#00EAEA]" /><div className={`font-bold ${themeStyles.text}`}>{product.contactPhone}</div></div>}
                  {product.contactEmail && <div className={`flex items-center gap-4 ${themeStyles.textMuted}`}><Mail className="text-[#00EAEA]" /><div className={`font-bold ${themeStyles.text}`}>{product.contactEmail}</div></div>}
                </div>
              </div>

              <div className={`flex h-full min-h-[280px] flex-col items-center justify-center gap-6 p-8 rounded-2xl border ${theme === 'dark' ? 'bg-black/20 border-white/5' : 'bg-gray-50 border-gray-200'}`}>
                <p className={`max-w-md text-center ${themeStyles.textMuted}`}>{product.contactFormLead}</p>
                {product.contactButtonLabel && <Link to="/contacts" className={`block w-full text-center text-white font-bold py-4 rounded-lg shadow-lg transition-all ${themeStyles.accentBg}`}>{product.contactButtonLabel}</Link>}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- FOOTER COMPONENT --- */}
      <Footer theme={theme} />
    </div>
  );
};

export default ProductDetailPage;
