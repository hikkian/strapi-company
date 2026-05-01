import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navigation from '../components/Navigation';
import { useTheme } from '../contexts/ThemeContext.jsx';
import Footer from '../components/Footer';
import CmsHero from '../cms/CmsHero';
import LoadingSpinner from '../components/LoadingSpinner';
import { useStrapiData } from '../hooks/useStrapiData';
import { useIncrementalList } from '../hooks/useIncrementalList';
import { useLocale } from '../hooks/useLocale';
import { getLibraryResources, getLibraryCategories, getLibraryPage, subscribeToNewsletter, requestLibraryAccess } from '../lib/api';
import { getStrapiMedia } from '../lib/media';
import { 
  Menu, X, ArrowRight, ChevronRight, Globe, ChevronLeft,
  MessageSquare, Shield, Database, Cloud, 
  Zap, Award, CheckCircle2, Download, FileText, 
  Sun, Moon, MapPin, Phone, Mail, PlayCircle, Layers, Server,
  Lock, BarChart3, Search, FileSpreadsheet, FileBox, Presentation, Calculator,
  Send
} from 'lucide-react';

// --- SHARED COMPONENTS ---
const CompanyMark = ({ className = "h-10 w-auto", theme }) => (
  <span
    className={[className, "inline-flex items-center whitespace-nowrap font-black uppercase tracking-[0.26em]", theme === "dark" ? "text-white" : "text-[#324752]"].join(" ")}
    aria-label="Company"
  >
    Company
  </span>
);

const LibraryPage = () => {
  const { theme } = useTheme();
  const [activeCategory, setActiveCategory] = useState('all');
  const [scrolled, setScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [accessForm, setAccessForm] = useState({ name: '', email: '', about: '', consent: false });
  const [accessState, setAccessState] = useState({ loading: false, success: '', error: '' });
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterState, setNewsletterState] = useState('idle');
  const [newsletterErrorCode, setNewsletterErrorCode] = useState(null);

  // CMS data
  const { locale } = useLocale();
  const { data: cmsResources, loading: resourcesLoading } = useStrapiData(() => getLibraryResources(locale), [locale]);
  const { data: cmsCategories, loading: categoriesLoading } = useStrapiData(() => getLibraryCategories(locale), [locale]);
  const { data: cmsPage, loading: pageLoading } = useStrapiData(() => getLibraryPage(locale), [locale]);

  const iconMap = { FileText, Calculator, Presentation, FileBox, FileSpreadsheet, CheckCircle2 };

  const selectedResources = cmsPage?.resourcesCatalog?.resources || [];
  const resourcesSource = selectedResources.length > 0 ? selectedResources : (cmsResources || []);
  const detailsButtonLabel = cmsPage?.resourcesCatalog?.detailsButtonLabel || cmsPage?.downloadLabel || 'Скачать';
  const gatedButtonLabel = cmsPage?.resourcesCatalog?.gatedButtonLabel || cmsPage?.gatedLabel || 'Получить доступ';
  const accessModal = cmsPage?.accessModal || {};
  const accessModalBadgeLabel = accessModal.badgeLabel || 'Закрытый материал';
  const accessModalTitle = accessModal.title || 'Получить доступ';
  const accessModalDescription = accessModal.description || 'Оставьте имя, рабочий email и коротко расскажите о себе. Мы рассмотрим запрос и после одобрения отправим персональную ссылку на скачивание.';
  const accessModalNameLabel = accessModal.nameLabel || 'Как к вам обращаться';
  const accessModalNamePlaceholder = accessModal.namePlaceholder || 'Имя';
  const accessModalEmailLabel = accessModal.emailLabel || 'Рабочий email';
  const accessModalEmailPlaceholder = accessModal.emailPlaceholder || 'Корпоративный Email';
  const accessModalAboutLabel = accessModal.aboutLabel || 'Расскажите о себе';
  const accessModalAboutPlaceholder = accessModal.aboutPlaceholder || 'Опишите вашу роль, компанию, задачу и зачем вам нужен этот материал.';
  const accessModalConsentLabel = accessModal.consentLabel || 'Я согласен с политикой обработки персональных данных';
  const accessModalSubmitLabel = accessModal.submitLabel || 'Отправить';
  const accessModalSubmittingLabel = accessModal.submittingLabel || 'Отправка...';
  const accessModalSuccessMessage = accessModal.successMessage || 'Запрос отправлен. После одобрения мы пришлем персональную ссылку на скачивание по email.';
  const accessModalErrorMessage = accessModal.errorMessage || 'Не удалось отправить заявку';
  const accessModalUnavailableResourceMessage = accessModal.missingResourceMessage || 'Не удалось определить материал';

  const allResources = (resourcesSource && resourcesSource.length > 0)
    ? resourcesSource.map(r => ({
        id: r.slug || r.documentId || r.id,
        resourceId: r.id,
        title: r.title || '',
        category: r.library_category?.name || r.category || '',
        description: r.description || '',
        gated: typeof r.is_public === 'boolean' ? !r.is_public : (r.gated ?? false),
        icon: iconMap[r.icon] || FileText,
        file: r.file ? getStrapiMedia(r.file) : null,
      }))
    : [];

  const categories = [
    { id: 'all', label: cmsPage?.allCategoryLabel || 'Все материалы' },
    ...(cmsCategories || []).map(c => ({
      id: c.name || c.slug,
      label: c.name || '',
    })),
  ];

  const handleNewsletterSubmit = async (event) => {
    event.preventDefault();

    const normalizedEmail = newsletterEmail.trim().toLowerCase();
    if (!normalizedEmail) {
      setNewsletterState('error');
      setNewsletterErrorCode(400);
      return;
    }

    setNewsletterState('loading');
    setNewsletterErrorCode(null);

    try {
      await subscribeToNewsletter({
        email: normalizedEmail,
        locale,
        source: 'library-page',
      });

      setNewsletterState('success');
      setNewsletterErrorCode(null);
      setNewsletterEmail('');
    } catch (error) {
      setNewsletterState('error');
      const match = error?.message?.match(/\b(\d{3})\b/);
      setNewsletterErrorCode(match ? Number(match[1]) : 500);
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleResourceClick = (resource) => {
    if (resource.gated) {
      setSelectedDoc(resource);
      setAccessForm({ name: '', email: '', about: '', consent: false });
      setAccessState({ loading: false, success: '', error: '' });
      setIsModalOpen(true);
      return;
    }

    if (resource.file) {
      window.open(resource.file, '_blank', 'noopener,noreferrer');
    }
  };

  const handleModalSubmit = async (event) => {
    event.preventDefault();

    if (!selectedDoc?.resourceId) {
      setAccessState({ loading: false, success: '', error: accessModalUnavailableResourceMessage });
      return;
    }

    if (!accessForm.about.trim()) {
      setAccessState({
        loading: false,
        success: '',
        error: 'Расскажите о себе, чтобы мы понимали, кому открываем доступ',
      });
      return;
    }

    setAccessState({ loading: true, success: '', error: '' });

    try {
      await requestLibraryAccess({
        resourceId: selectedDoc.resourceId,
        name: accessForm.name,
        email: accessForm.email,
        about: accessForm.about,
        consent: accessForm.consent,
        locale,
      });

      setAccessState({ loading: false, success: accessModalSuccessMessage, error: '' });
      setAccessForm({ name: '', email: '', about: '', consent: false });
      setTimeout(() => {
        setIsModalOpen(false);
        setSelectedDoc(null);
      }, 1200);
    } catch (error) {
      setAccessState({
        loading: false,
        success: '',
        error: error?.message || accessModalErrorMessage,
      });
    }
  };

  const themeStyles = {
    bg: theme === 'dark' ? 'bg-[#192429]' : 'bg-[#EFF0F1]',
    text: theme === 'dark' ? 'text-white' : 'text-[#1e3040]',
    textMuted: theme === 'dark' ? 'text-gray-400' : 'text-[#5a7080]',
    navBg: theme === 'dark' ? 'bg-[#192429]/90 border-white/5' : 'bg-[#EFF0F1]/90 border-gray-200',
    cardBg: theme === 'dark' ? 'bg-[#192429]/80' : 'bg-white',
    cardBorder: theme === 'dark' ? 'border-white/10' : 'border-gray-200',
    footerBg: theme === 'dark' ? 'bg-[#192429]' : 'bg-[#324752]',
    footerText: theme === 'dark' ? 'text-gray-400' : 'text-white',
    inputBg: theme === 'dark' ? 'bg-black/20 border-white/10 text-white' : 'bg-white border-gray-300 text-[#1e3040]',
    blobColor: theme === 'dark' ? 'bg-[#00EAEA]/10' : 'bg-[#00EAEA]/8',
    tabActive: theme === 'dark' ? 'bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] text-[#192429]' : 'bg-[#1e3040] text-white',
    tabInactive: theme === 'dark' ? 'text-gray-400 hover:text-white hover:bg-white/5' : 'text-[#5a7080] hover:text-[#1e3040] hover:bg-gray-100',
  };

  const filteredResources = activeCategory === 'all' 
    ? allResources 
    : allResources.filter(res => res.category === activeCategory);
  const initialItemsCount = cmsPage?.resourcesCatalog?.initialItemsCount || 6;
  const loadMoreLabel = cmsPage?.resourcesCatalog?.loadMoreLabel || 'Показать ещё';
  const {
    visibleItems: visibleResources,
    hasMore,
    showMore,
  } = useIncrementalList(filteredResources, initialItemsCount, [activeCategory, locale]);

  if (resourcesLoading || categoriesLoading || pageLoading) {
    return <LoadingSpinner />;
  }

  return (
    <div className={`min-h-screen font-sans selection:bg-[#00EAEA]/20 selection:text-[#192429] overflow-x-hidden transition-colors duration-500 ${themeStyles.bg} ${themeStyles.text}`}>
      <Navigation theme={theme} />

      {/* --- HERO SECTION --- */}
      <CmsHero
        locale={locale}
        breadcrumbItems={[{ label: cmsPage?.pageName || cmsPage?.hero?.breadcrumb || '' }]}
        data={{
          badgeText: cmsPage?.hero?.badgeText || '',
          title: cmsPage?.hero?.title || '',
          titlePrimary: cmsPage?.hero?.titlePrimary,
          titleAccent: cmsPage?.hero?.titleAccent,
          subtitle: cmsPage?.hero?.subtitle || '',
        }}
      />

      {/* --- FILTER BAR --- */}
      <section className="pb-12 sticky top-20 z-40 bg-opacity-90 backdrop-blur-md transition-colors duration-300" style={{ backgroundColor: theme === 'dark' ? 'rgba(25, 36, 41, 0.8)' : 'rgba(239, 240, 241, 0.8)' }}>
         <div className="container mx-auto px-6 overflow-x-auto no-scrollbar">
            <div className="flex items-center justify-start md:justify-center gap-2 min-w-max px-2">
               {categories.map(cat => (
                 <button 
                   key={cat.id}
                   onClick={() => setActiveCategory(cat.id)}
                   className={`px-5 py-2.5 rounded-full text-sm font-bold transition-all border border-transparent ${activeCategory === cat.id ? themeStyles.tabActive : themeStyles.tabInactive}`}
                 >
                   {cat.label}
                 </button>
               ))}
            </div>
         </div>
      </section>

      {/* --- RESOURCES GRID --- */}
      <section className="pb-32">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
            {visibleResources.map((item) => {
               const Icon = item.icon;
               return (
                  <div key={item.id} className={`p-8 rounded-3xl border flex flex-col justify-between group hover:-translate-y-1 transition-all duration-300 ${themeStyles.cardBg} ${themeStyles.cardBorder} hover:shadow-xl relative overflow-hidden`}>
                     {/* Gated Content Blur Effect (Optional visual cue) */}
                    {item.gated && (
                      <div className="absolute top-4 right-4 p-2 rounded-full bg-yellow-500/10 text-yellow-600" title="Доступ по запросу">
                           <Lock size={16} />
                        </div>
                     )}

                     <div>
                        <div className="flex justify-between items-start mb-6">
                           <div className={`p-3 rounded-xl ${theme === 'dark' ? 'bg-white/5' : 'bg-[#EFF0F1]'}`}>
                              <Icon size={24} className={theme === 'dark' ? 'text-[#00EAEA]' : 'text-[#00EAEA]'} />
                           </div>
                        </div>
                        
                        <div className={`text-xs font-bold uppercase tracking-wider mb-2 ${theme === 'dark' ? 'text-[#00EAEA]' : 'text-[#00EAEA]'}`}>
                           {item.category}
                        </div>
                        
                        <h3 className={`text-xl font-bold mb-3 leading-snug group-hover:text-[#00EAEA] transition-colors ${themeStyles.text}`}>
                           {item.title}
                        </h3>
                        <p className={`text-sm leading-relaxed mb-6 ${themeStyles.textMuted}`}>
                           {item.description}
                        </p>
                     </div>

                     <div className={`pt-6 border-t border-dashed ${theme === 'dark' ? 'border-white/10' : 'border-gray-200'}`}>
                        <button 
                           onClick={() => handleResourceClick(item)}
                           className={`w-full py-3 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-colors ${item.gated ? (theme === 'dark' ? 'bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20' : 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100') : (theme === 'dark' ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-[#EFF0F1] text-[#324752] hover:bg-[#EFF0F1]')}`}
                        >
                           {item.gated ? <Lock size={14} /> : <Download size={14} />}
                          {item.gated ? gatedButtonLabel : detailsButtonLabel}
                        </button>
                     </div>
                  </div>
               );
            })}
          </div>

          {filteredResources.length > 0 && hasMore && (
            <div className="mt-12 text-center">
              <button
                type="button"
                onClick={showMore}
                className={`inline-flex items-center rounded-lg border px-8 py-3 text-sm font-bold transition-colors ${theme === 'dark' ? 'border-white/10 text-white hover:bg-white/5' : 'border-gray-300 text-[#324752] hover:bg-white'}`}
              >
                {loadMoreLabel}
              </button>
            </div>
          )}
        </div>
      </section>

      {isModalOpen && selectedDoc && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className={`relative w-full max-w-xl p-8 rounded-2xl border shadow-2xl transform transition-all animate-scale-up ${theme === 'dark' ? 'bg-[#192429]/80 border-white/10' : 'bg-white border-gray-200'}`}>
            <button
              onClick={() => {
                setIsModalOpen(false);
                setSelectedDoc(null);
                setAccessForm({ name: '', email: '', about: '', consent: false });
                setAccessState({ loading: false, success: '', error: '' });
              }}
              className={`absolute top-4 right-4 p-2 rounded-full transition-colors ${theme === 'dark' ? 'text-gray-400 hover:text-white hover:bg-white/10' : 'text-gray-500 hover:text-black hover:bg-[#EFF0F1]'}`}
            >
              <X size={20} />
            </button>

            <div className="mb-6">
              <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold mb-4 ${theme === 'dark' ? 'bg-yellow-500/10 text-yellow-500' : 'bg-yellow-100 text-yellow-700'}`}>
                <Lock size={12} /> {accessModalBadgeLabel}
              </div>
              <h3 className={`text-2xl font-bold mb-2 ${themeStyles.text}`}>{accessModalTitle}</h3>
              <p className={`text-sm ${themeStyles.textMuted}`}>
                {accessModalDescription}
                <br />
                <span className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-black'}`}>
                  "{selectedDoc.title}"
                </span>
              </p>
            </div>

            <form onSubmit={handleModalSubmit} className="space-y-5">
              <div>
                <label className={`mb-2 block text-sm font-semibold ${themeStyles.text}`}>{accessModalNameLabel}</label>
                <input
                  type="text"
                  placeholder={accessModalNamePlaceholder}
                  required
                  value={accessForm.name}
                  onChange={(event) => setAccessForm((prev) => ({ ...prev, name: event.target.value }))}
                  className={`w-full rounded-lg px-4 py-3 shadow-sm outline-none border-2 border-transparent focus:border-[#00EAEA] transition-all ${themeStyles.inputBg}`}
                />
              </div>
              <div>
                <label className={`mb-2 block text-sm font-semibold ${themeStyles.text}`}>{accessModalEmailLabel}</label>
                <input
                  type="email"
                  placeholder={accessModalEmailPlaceholder}
                  required
                  value={accessForm.email}
                  onChange={(event) => setAccessForm((prev) => ({ ...prev, email: event.target.value }))}
                  className={`w-full rounded-lg px-4 py-3 shadow-sm outline-none border-2 border-transparent focus:border-[#00EAEA] transition-all ${themeStyles.inputBg}`}
                />
              </div>
              <div>
                <label className={`mb-2 block text-sm font-semibold ${themeStyles.text}`}>{accessModalAboutLabel}</label>
                <textarea
                  rows={4}
                  placeholder={accessModalAboutPlaceholder}
                  required
                  value={accessForm.about}
                  onChange={(event) => setAccessForm((prev) => ({ ...prev, about: event.target.value }))}
                  className={`w-full resize-none rounded-lg px-4 py-3 shadow-sm outline-none border-2 border-transparent focus:border-[#00EAEA] transition-all ${themeStyles.inputBg}`}
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="library-policy"
                  checked={accessForm.consent}
                  onChange={(event) => setAccessForm((prev) => ({ ...prev, consent: event.target.checked }))}
                  required
                  className="rounded border-gray-300 text-[#00EAEA] focus:ring-[#00EAEA]"
                />
                <label htmlFor="library-policy" className={`text-xs ${themeStyles.textMuted}`}>
                  {accessModalConsentLabel}
                </label>
              </div>
              <button
                type="submit"
                disabled={accessState.loading}
                className="w-full bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] hover:from-[#00D4D4] hover:to-[#009AA6] disabled:opacity-70 text-[#192429] font-bold py-3.5 rounded-lg shadow-lg flex items-center justify-center gap-2 transition-all"
              >
                {accessState.loading ? accessModalSubmittingLabel : accessModalSubmitLabel} <Send size={16} />
              </button>
              {accessState.error && <p className="text-xs text-center text-red-400">{accessState.error}</p>}
              {accessState.success && <p className="text-xs text-center text-emerald-400">{accessState.success}</p>}
            </form>
          </div>
        </div>
      )}

      {/* --- NEWSLETTER CTA --- */}
      <section id="newsletter" className="py-24 relative overflow-hidden">
        <div className={`absolute inset-0 ${theme === 'dark' ? 'bg-[#00EAEA]/10' : 'bg-[#00EAEA]/5'}`}></div>
        <div className="container mx-auto px-6 text-center relative z-10">
           <div className={`max-w-3xl mx-auto rounded-3xl p-12 border ${theme === 'dark' ? 'bg-[#192429]/80 border-white/10' : 'bg-white border-gray-200'} shadow-2xl`}>
              <div className="w-16 h-16 bg-gradient-to-br from-[#00EAEA] to-[#6202EE] rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg rotate-3">
                 <Mail className="text-white" size={32} />
              </div>
              <h2 className={`text-3xl font-bold mb-4 ${themeStyles.text}`}>{cmsPage?.newsletter?.heading || ''}</h2>
              <p className={`text-lg mb-8 ${themeStyles.textMuted}`}>
                 {cmsPage?.newsletter?.text || 'Подпишитесь на рассылку, чтобы первыми получать новые материалы.'}
              </p>
              <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row justify-center gap-4 max-w-md mx-auto">
                  <input
                    type="email"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder={cmsPage?.newsletter?.placeholder || 'Ваш email'}
                    className={`flex-1 rounded-lg px-4 py-3 shadow-sm outline-none border-2 border-transparent focus:border-[#00EAEA] ${themeStyles.inputBg}`}
                    disabled={newsletterState === 'loading'}
                  />
                  <button
                    type="submit"
                    disabled={newsletterState === 'loading'}
                    className="px-8 py-3 bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] hover:from-[#00D4D4] hover:to-[#009AA6] text-[#192429] font-bold rounded-lg shadow-lg transition-all disabled:opacity-70"
                  >
                    {newsletterState === 'loading' ? 'Отправка...' : (cmsPage?.newsletter?.buttonLabel || 'Подписаться')}
                  </button>
              </form>
              {(newsletterState === 'success' || newsletterErrorCode !== null) && (
                <div className="flex items-center justify-center min-h-5 mt-4" aria-live="polite">
                  {newsletterState === 'success' ? (
                    <CheckCircle2 size={18} className="text-emerald-400" />
                  ) : (
                    <div className="flex items-center gap-2 text-red-300">
                      <X size={18} />
                      <span className="text-xs font-semibold tracking-[0.2em]">{newsletterErrorCode}</span>
                    </div>
                  )}
                </div>
              )}
           </div>
        </div>
      </section>

      {/* --- FOOTER COMPONENT --- */}
      <Footer theme={theme} />
    </div>
  );
};

export default LibraryPage;
