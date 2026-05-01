import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navigation from '../components/Navigation';
import { useTheme } from '../contexts/ThemeContext.jsx';
import Footer from '../components/Footer';
import LoadingSpinner from '../components/LoadingSpinner';
import { PageHero } from '../components/ParticleBackground';
import RichTextContent from '../components/RichTextContent';
import { useStrapiData } from '../hooks/useStrapiData';
import { useIncrementalList } from '../hooks/useIncrementalList';
import { useLocale } from '../hooks/useLocale';
import { getMediaPosts, getMediaPage, getMediaCategories } from '../lib/api';
import { formatLocalizedDate } from '../lib/dateLocale';
import { getStrapiMedia } from '../lib/media';
import { ArrowRight, Calendar, Layers, Newspaper } from 'lucide-react';

const SOCIAL_ICONS = {
  linkedin: (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  ),
  instagram: (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
    </svg>
  ),
  telegram: (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7">
      <path d="M11.944 0A12 12 0 000 12a12 12 0 0012 12 12 12 0 0012-12A12 12 0 0012 0a12 12 0 00-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 01.171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
    </svg>
  ),
  youtube: (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7">
      <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  ),
};

function toTimestamp(value) {
  if (!value) return 0;
  const timestamp = new Date(value).getTime();
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function normalizeExternalUrl(url, network) {
  const value = String(url || '').trim();
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  const normalizedNetwork = String(network || '').toLowerCase().trim();
  const handle = value.replace(/^@+/, '').replace(/^\/+/, '').trim();

  if (handle && !/[./]/.test(handle)) {
    if (normalizedNetwork === 'instagram') return `https://www.instagram.com/${handle}`;
    if (normalizedNetwork === 'telegram') return `https://t.me/${handle}`;
    if (normalizedNetwork === 'youtube') return `https://www.youtube.com/@${handle}`;
  }

  if (/^(www\.|[\w-]+(?:\.[\w-]+)+)/i.test(value)) return `https://${value}`;
  return '';
}

function normalizeTags(tags) {
  if (!Array.isArray(tags)) return [];

  return tags
    .map((tag) => {
      if (typeof tag === 'string') return tag.trim();
      return String(tag?.label || '').trim();
    })
    .filter(Boolean);
}

const MediaPage = () => {
  const { theme } = useTheme();
  const [activeCategory, setActiveCategory] = useState('all');

  // CMS data
  const { locale } = useLocale();
  const { data: cmsPosts, loading: postsLoading } = useStrapiData(() => getMediaPosts(locale), [locale]);
  const { data: cmsPage, loading: pageLoading } = useStrapiData(() => getMediaPage(locale), [locale]);
  const { data: cmsMediaCategories, loading: categoriesLoading } = useStrapiData(() => getMediaCategories(locale), [locale]);

  const formatMediaDate = (manualDate) => {
    return formatLocalizedDate(manualDate, locale);
  };

  // Map CMS posts to display format
  const allNews = useMemo(() => {
    if (!Array.isArray(cmsPosts)) return [];

    return cmsPosts
      .map((post) => ({
        id: post.slug || post.documentId || post.id,
        title: post.title || '',
        excerpt: post.thesis || post.excerpt || '',
        category: post.category_media?.name || '',
        date: formatMediaDate(post.displayDate),
        image: post.coverImage ? getStrapiMedia(post.coverImage) : '',
        author: post.author || '',
        authorRole: post.authorRole || '',
        tags: normalizeTags(post.tags),
        isTop: Boolean(post.is_top),
        sortDate: toTimestamp(post.displayDate || post.publishedAt || post.createdAt),
      }))
      .filter((post) => post.id && post.title)
      .sort((left, right) => {
        if (left.isTop !== right.isTop) {
          return Number(right.isTop) - Number(left.isTop);
        }
        return right.sortDate - left.sortDate;
      });
  }, [cmsPosts, locale]);

  // Build categories dynamically from CMS
  const categories = useMemo(() => {
    const categoryItems = Array.isArray(cmsMediaCategories)
      ? cmsMediaCategories
          .map((category) => {
            const name = String(category?.name || '').trim();
            if (!name) return null;
            return {
              id: name,
              label: name,
              icon: Newspaper,
            };
          })
          .filter(Boolean)
      : [];

    return [
      { id: 'all', label: cmsPage?.postsFeed?.allCategoryLabel || 'Все материалы', icon: Layers },
      ...categoryItems,
    ];
  }, [cmsMediaCategories, cmsPage?.postsFeed?.allCategoryLabel]);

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

  const initialVisibleCount = cmsPage?.postsFeed?.initialItemsCount || 6;
  const showFeatured = cmsPage?.postsFeed?.showFeaturedCard !== false;
  const featuredArticle = activeCategory === 'all' && showFeatured && allNews.length > 0
    ? allNews.find((post) => post.isTop) || allNews[0]
    : null;

  const filteredNews = activeCategory === 'all'
    ? allNews
    : allNews.filter(item => item.category === activeCategory);

  const otherNews = activeCategory === 'all' && featuredArticle
    ? allNews.filter((item) => item.id !== featuredArticle.id)
    : filteredNews;
  const {
    visibleItems: visibleNews,
    hasMore,
    showMore,
  } = useIncrementalList(otherNews, initialVisibleCount, [activeCategory, locale]);
  const socialLinks = Array.isArray(cmsPage?.socialCta?.links)
    ? cmsPage.socialCta.links
        .map((link, index) => ({
          id: link.id || `${link.network || 'social'}-${index}`,
          network: link.network,
          label: link.label || '',
          url: normalizeExternalUrl(link.url, link.network),
        }))
        .filter((link) => link.network && SOCIAL_ICONS[link.network] && link.url)
    : [];

  if (postsLoading || pageLoading || categoriesLoading) {
    return <LoadingSpinner />;
  }

  return (
    <div className={`min-h-screen font-sans selection:bg-[#00EAEA]/20 selection:text-[#192429] overflow-x-hidden transition-colors duration-500 ${themeStyles.bg} ${themeStyles.text}`}>
      
      <Navigation theme={theme} />

      {/* --- HERO SECTION --- */}
      <PageHero
        locale={locale}
        breadcrumbItems={[{ label: cmsPage?.pageName || 'Медиа' }]}
        eyebrow={cmsPage?.hero?.badgeText}
        title={
          cmsPage?.hero?.titlePrimary ? (
            <>
              {cmsPage.hero.titlePrimary}
              {cmsPage.hero.titleAccent && (
                <>
                  <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00EAEA] to-[#00A8B5]">
                    {cmsPage.hero.titleAccent}
                  </span>
                </>
              )}
            </>
          ) : undefined
        }
        description={cmsPage?.hero?.subtitle}
      />

      {/* --- FILTER BAR --- */}
      <section className="pb-12 sticky top-20 z-40 bg-opacity-90 backdrop-blur-md transition-colors duration-300" style={{ backgroundColor: theme === 'dark' ? 'rgba(25, 36, 41, 0.8)' : 'rgba(239, 240, 241, 0.8)' }}>
         <div className="container mx-auto px-6 overflow-x-auto no-scrollbar">
            <div className="flex items-center justify-start md:justify-center gap-2 min-w-max px-2">
               {categories.map(cat => (
                 <button 
                   key={cat.id}
                   onClick={() => setActiveCategory(cat.id)}
                   className={`px-5 py-2.5 rounded-full text-sm font-bold transition-all flex items-center gap-2 border border-transparent ${activeCategory === cat.id ? themeStyles.tabActive : themeStyles.tabInactive}`}
                 >
                   <cat.icon size={16} />
                   {cat.label}
                 </button>
               ))}
            </div>
         </div>
      </section>

      {/* --- CONTENT GRID --- */}
      <section className="pb-32">
        <div className="container mx-auto px-6">
          
          {/* Featured Article */}
          {activeCategory === 'all' && featuredArticle && (
             <div className="mb-12 animate-fade-in">
                <div className={`rounded-3xl border overflow-hidden grid lg:grid-cols-2 group hover:shadow-2xl transition-all duration-300 ${themeStyles.cardBg} ${themeStyles.cardBorder}`}>
                 <Link to={`/media/${featuredArticle.id}`} className="block h-64 lg:h-auto overflow-hidden relative">
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent z-10 lg:hidden"></div>
                       {featuredArticle.image ? (
                        <img src={featuredArticle.image} alt={featuredArticle.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                       ) : (
                        <div className={`h-full w-full ${theme === 'dark' ? 'bg-gradient-to-br from-[#22343a] via-[#192429] to-[#0f171a]' : 'bg-gradient-to-br from-gray-200 to-gray-100'}`} />
                       )}
                      <div className="absolute top-6 left-6 z-20">
                         <span className="px-3 py-1 bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] text-[#192429] text-xs font-bold rounded-full uppercase tracking-wider shadow-lg">{cmsPage?.postsFeed?.featuredBadge || 'Главное'}</span>
                      </div>
                     </Link>
                   <div className="p-8 lg:p-12 flex flex-col justify-center">
                      <div className="flex items-center gap-4 mb-4 text-sm text-[#00EAEA] font-bold uppercase tracking-wider">
                         {featuredArticle.category ? <span>{featuredArticle.category}</span> : null}
                         {featuredArticle.category && featuredArticle.date ? <span className="w-1 h-1 bg-[#00EAEA] rounded-full"></span> : null}
                         {featuredArticle.date ? <span>{featuredArticle.date}</span> : null}
                      </div>
                       <h2 className={`text-2xl lg:text-4xl font-bold mb-6 leading-tight group-hover:text-[#00EAEA] transition-colors ${themeStyles.text}`}>
                         <Link to={`/media/${featuredArticle.id}`}>{featuredArticle.title}</Link>
                       </h2>
                       <div className={`mb-8 overflow-hidden ${themeStyles.textMuted}`}>
                        <RichTextContent
                          className={`prose prose-lg max-w-none leading-relaxed prose-p:my-0 prose-p:font-normal prose-headings:my-0 prose-strong:font-extrabold prose-p:text-inherit [&_ul]:my-2 [&_ol]:my-2 max-h-[5.5rem] ${theme === 'dark' ? 'prose-invert prose-headings:text-white prose-strong:text-white' : 'prose-headings:text-[#1e3040] prose-strong:text-[#1e3040]'}`}
                          content={featuredArticle.excerpt}
                        />
                       </div>
                       <Link to={`/media/${featuredArticle.id}`} className={`w-fit flex items-center gap-2 font-bold transition-colors ${theme === 'dark' ? 'text-white hover:text-[#00EAEA]' : 'text-[#324752] hover:text-[#00EAEA]'}`}>
                         {cmsPage?.postsFeed?.readMoreLabel || 'Читать полностью'} <ArrowRight size={18} />
                       </Link>
                   </div>
                </div>
             </div>
          )}

          {/* Articles Grid */}
          {visibleNews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 animate-fade-in">
              {visibleNews.map(renderCard)}
            </div>
          ) : (
            <p className={`text-center py-16 ${themeStyles.textMuted}`}>
              {cmsPage?.postsFeed?.emptyStateText || 'Статьи скоро появятся'}
            </p>
          )}

          {/* Load More */}
          {hasMore && (
            <div className="mt-16 text-center">
              <button
                type="button"
                onClick={showMore}
                className={`px-8 py-3 rounded-lg text-sm font-bold border transition-colors ${theme === 'dark' ? 'border-white/10 text-gray-400 hover:bg-white/5 hover:text-white' : 'border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-[#324752]'}`}
              >
                {cmsPage?.postsFeed?.loadMoreLabel || 'Загрузить ещё'}
              </button>
            </div>
          )}

        </div>
      </section>

      {/* --- SOCIAL CTA --- */}
      <section id="social" className="py-24 relative overflow-hidden">
        <div className={`absolute inset-0 ${theme === 'dark' ? 'bg-[#00EAEA]/10' : 'bg-[#00EAEA]/5'}`}></div>
        <div className="container mx-auto px-6 text-center relative z-10">
          <div className={`max-w-2xl mx-auto rounded-3xl p-12 border shadow-2xl ${theme === 'dark' ? 'bg-[#192429]/80 border-white/10' : 'bg-white border-gray-200'}`}>
            <h2 className={`text-3xl font-bold mb-3 ${themeStyles.text}`}>
              {cmsPage?.socialCta?.heading || 'Будьте в курсе IT-трендов'}
            </h2>
            <p className={`text-lg mb-10 ${themeStyles.textMuted}`}>
              {cmsPage?.socialCta?.description || 'Подписывайтесь на наши аккаунты в соцсетях'}
            </p>
            <div className="flex justify-center gap-6 flex-wrap">
              {socialLinks.map(({ id, network, label, url }) => (
                <a
                  key={id}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="group flex flex-col items-center gap-2"
                >
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-300 border-2 border-[#00EAEA]/40 group-hover:border-[#00EAEA] group-hover:shadow-[0_0_20px_rgba(0,234,234,0.3)] ${theme === 'dark' ? 'bg-white/5 text-white/70 group-hover:text-[#00EAEA]' : 'bg-[#00EAEA]/8 text-[#324752] group-hover:text-[#00A8B5]'}`}>
                    {SOCIAL_ICONS[network]}
                  </div>
                  <span className={`text-xs font-medium transition-colors ${theme === 'dark' ? 'text-white/50 group-hover:text-[#00EAEA]' : 'text-[#324752]/60 group-hover:text-[#00A8B5]'}`}>
                    {label}
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* --- FOOTER COMPONENT --- */}
      <Footer theme={theme} />
    </div>
  );

  function renderCard(item) {
     return (
        <article key={item.id} className={`flex flex-col rounded-2xl border overflow-hidden group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 h-full ${themeStyles.cardBg} ${themeStyles.cardBorder}`}>
          <Link to={`/media/${item.id}`} className="block h-48 overflow-hidden relative">
            {item.category ? (
             <div className={`absolute top-4 left-4 z-10 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${theme === 'dark' ? 'bg-black/60 text-white backdrop-blur-sm' : 'bg-white/90 text-[#324752] shadow-sm'}`}>
               {item.category}
             </div>
            ) : null}
            {item.image ? (
             <img src={item.image} alt={item.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
            ) : (
             <div className={`h-full w-full ${theme === 'dark' ? 'bg-gradient-to-br from-[#22343a] via-[#192429] to-[#0f171a]' : 'bg-gradient-to-br from-gray-200 to-gray-100'}`} />
            )}
           </Link>
           <div className="p-6 flex flex-col flex-grow">
              <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 mb-3">
                {item.date ? <div className="flex items-center gap-1"><Calendar size={12} /> {item.date}</div> : null}
              </div>
              <h3 className={`text-lg font-bold mb-3 line-clamp-2 group-hover:text-[#00EAEA] transition-colors ${themeStyles.text}`}>
                  <Link to={`/media/${item.id}`}>{item.title}</Link>
              </h3>
                <div className={`mb-4 flex-grow overflow-hidden ${themeStyles.textMuted}`}>
                 <RichTextContent
                  className={`prose prose-sm max-w-none prose-p:my-0 prose-p:font-normal prose-headings:my-0 prose-strong:font-extrabold prose-p:text-inherit [&_ul]:my-1 [&_ol]:my-1 max-h-[4.5rem] ${theme === 'dark' ? 'prose-invert prose-headings:text-white prose-strong:text-white' : 'prose-headings:text-[#1e3040] prose-strong:text-[#1e3040]'}`}
                  content={item.excerpt}
                 />
                </div>

              {item.tags.length > 0 ? (
                <div className="mb-4 flex flex-wrap gap-2">
                  {item.tags.slice(0, 3).map((tag) => (
                    <span
                      key={`${item.id}-${tag}`}
                      className={`inline-flex items-center rounded-lg px-2.5 py-1 text-[11px] font-medium ${theme === 'dark' ? 'bg-white/5 text-gray-400' : 'bg-gray-100 text-[#5a7080]'}`}
                    >
                      {tag.startsWith('#') ? tag : `#${tag}`}
                    </span>
                  ))}
                </div>
              ) : null}
              
              {item.author && (
                 <div className={`flex items-center gap-2 mt-auto pt-4 border-t border-dashed ${theme === 'dark' ? 'border-gray-200/20' : 'border-gray-200'}`}>
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${theme === 'dark' ? 'bg-[#00EAEA]/20 text-[#00EAEA]' : 'bg-[#00EAEA]/10 text-[#00EAEA]'}`}>
                       {item.author.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <div className={`truncate text-xs font-medium ${themeStyles.text}`}>{item.author}</div>
                      {item.authorRole ? <div className={`truncate text-[11px] ${themeStyles.textMuted}`}>{item.authorRole}</div> : null}
                    </div>
                 </div>
              )}
           </div>
        </article>
     );
  }
};

export default MediaPage;
