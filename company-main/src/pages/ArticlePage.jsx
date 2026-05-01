import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import Navigation from '../components/Navigation';
import { useTheme } from '../contexts/ThemeContext.jsx';
import Footer from '../components/Footer';
import LoadingSpinner from '../components/LoadingSpinner';
import RichTextContent from '../components/RichTextContent';
import { useStrapiData } from '../hooks/useStrapiData';
import { useLocale } from '../hooks/useLocale';
import { useHomeBreadcrumbLabel } from '../hooks/useHomeBreadcrumbLabel';
import { getMediaPage, getMediaPostBySlug } from '../lib/api';
import { formatLocalizedDate } from '../lib/dateLocale';
import { getStrapiMedia } from '../lib/media';
import ShareActions from '../components/ShareActions';
import NotFoundPage from './NotFoundPage.jsx';

function getEmbedUrl(videoUrl) {
  if (!videoUrl) return null;

  const youtubeWatchMatch = videoUrl.match(/(?:youtube\.com\/watch\?v=)([^&]+)/i);
  if (youtubeWatchMatch?.[1]) {
    return `https://www.youtube.com/embed/${youtubeWatchMatch[1]}`;
  }

  const youtubeShortMatch = videoUrl.match(/(?:youtu\.be\/)([^?&]+)/i);
  if (youtubeShortMatch?.[1]) {
    return `https://www.youtube.com/embed/${youtubeShortMatch[1]}`;
  }

  const vimeoMatch = videoUrl.match(/(?:vimeo\.com\/)(\d+)/i);
  if (vimeoMatch?.[1]) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  }

  return null;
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

export default function ArticlePage() {
  const { theme } = useTheme();
  const { id } = useParams();

  const formatMediaDate = (manualDate) => {
    return formatLocalizedDate(manualDate, locale);
  };

  // CMS data
  const { locale } = useLocale();
  const homeBreadcrumbLabel = useHomeBreadcrumbLabel(locale);
  const { data: cmsMediaPage, loading: mediaPageLoading } = useStrapiData(() => getMediaPage(locale), [locale]);
  const { data: cmsArticle, loading: articleLoading } = useStrapiData(() => getMediaPostBySlug(id, locale), [id, locale]);

  // Прокрутка наверх при загрузке страницы
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  if (mediaPageLoading || articleLoading) {
    return <LoadingSpinner />;
  }

  // Map CMS article
  const article = cmsArticle
    ? {
        id: cmsArticle.slug || cmsArticle.id,
        title: cmsArticle.title || '',
        excerpt: cmsArticle.thesis || cmsArticle.excerpt || cmsArticle.description || '',
        contentBlocks: Array.isArray(cmsArticle.contentBlocks) ? cmsArticle.contentBlocks : [],
        category: cmsArticle.category_media?.name || cmsArticle.category || '',
        date: formatMediaDate(cmsArticle.displayDate),
        image: cmsArticle.coverImage ? getStrapiMedia(cmsArticle.coverImage) : '',
        author: cmsArticle.author || '',
        authorRole: cmsArticle.authorRole || '',
        tags: normalizeTags(cmsArticle.tags),
      }
    : null;

  const renderArticleBlock = (block, index) => {
    if (!block?.__component) return null;

    if (block.__component === 'blocks.article-text') {
      return (
        <div key={`block-text-${index}`} className="mb-6">
          <RichTextContent
            className={`prose max-w-none prose-p:my-3 ${theme === 'dark' ? 'prose-invert prose-headings:text-white prose-strong:text-white' : 'prose-headings:text-[#1e3040] prose-strong:text-[#1e3040] prose-p:text-[#3d5a6b]'}`}
            content={block.body || ''}
          />
        </div>
      );
    }

    if (block.__component === 'blocks.article-image') {
      const imageUrl = block.image ? getStrapiMedia(block.image) : '';
      if (!imageUrl) return null;

      return (
        <figure key={`block-image-${index}`} className={`mb-8 rounded-2xl overflow-hidden border ${theme === 'dark' ? 'border-white/10 bg-black/20' : 'border-gray-200 bg-gray-50'}`}>
          <img src={imageUrl} alt={block.caption || article.title} className="w-full h-auto object-cover" />
          {block.caption && (
            <figcaption className={`px-4 py-3 text-sm border-t ${theme === 'dark' ? 'text-gray-400 border-white/10' : 'text-[#5a7080] border-gray-200'}`}>
              {block.caption}
            </figcaption>
          )}
        </figure>
      );
    }

    if (block.__component === 'blocks.article-video') {
      const fileUrl = block.videoFile ? getStrapiMedia(block.videoFile) : '';
      const embedUrl = getEmbedUrl(block.videoUrl);
      const posterUrl = block.poster ? getStrapiMedia(block.poster) : undefined;

      if (!fileUrl && !embedUrl && !block.videoUrl) return null;

      return (
        <figure key={`block-video-${index}`} className={`mb-8 rounded-2xl overflow-hidden border ${theme === 'dark' ? 'border-white/10 bg-black/20' : 'border-gray-200 bg-gray-50'}`}>
          {fileUrl ? (
            <video
              controls
              preload="metadata"
              className="w-full h-auto"
              poster={posterUrl}
            >
              <source src={fileUrl} />
            </video>
          ) : embedUrl ? (
            <div className="relative w-full" style={{ paddingTop: '56.25%' }}>
              <iframe
                src={embedUrl}
                title={block.caption || article.title}
                className="absolute inset-0 w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="px-4 py-3">
              <a
                href={block.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#00EAEA] hover:underline"
              >
                Смотреть видео
              </a>
            </div>
          )}
          {block.caption && (
            <figcaption className={`px-4 py-3 text-sm border-t ${theme === 'dark' ? 'text-gray-400 border-white/10' : 'text-[#5a7080] border-gray-200'}`}>
              {block.caption}
            </figcaption>
          )}
        </figure>
      );
    }

    return null;
  };

  const localeCode = String(locale || 'ru').toLowerCase().split('-')[0];
  const mediaLabelByLocale = {
    ru: 'Медиа',
    en: 'Media',
    kk: 'Медиа',
    kz: 'Медиа',
  };
  const mediaBreadcrumbLabel = cmsMediaPage?.pageName || (mediaLabelByLocale[localeCode] || mediaLabelByLocale.en);
  const shareTitle = cmsMediaPage?.shareTitle || 'Поделиться';
  const shareCopiedToast = cmsMediaPage?.shareCopiedToast || 'Ссылка скопирована!';
  const shareButtons = Array.isArray(cmsMediaPage?.shareButtons) && cmsMediaPage.shareButtons.length > 0
    ? cmsMediaPage.shareButtons.map((button) => ({
        id: button.id || button.documentId || button.platform,
        platform: button.platform,
        url: button.url || '',
      }))
    : ['facebook', 'linkedin', 'x', 'copy'].map((platform) => ({
        id: platform,
        platform,
        url: '',
      }));

  if (!article) return <NotFoundPage />;

  return (
    <div className={`min-h-screen font-sans selection:bg-[#00EAEA]/20 ${theme === 'dark' ? 'bg-[#192429] text-white' : 'bg-[#EFF0F1] text-[#324752]'}`}>
      <Navigation theme={theme} />
      <div className="h-[72px]" />

      {/* --- ЗАГОЛОВОК СТАТЬИ --- */}
      <div className="container mx-auto px-6 pt-12 pb-8 max-w-4xl animate-fade-in">
        <nav className={`mb-10 flex min-w-0 items-center gap-2 text-sm ${theme === 'dark' ? 'text-slate-500' : 'text-[#5a7080]'}`}>
          <Link to="/" className="shrink-0 whitespace-nowrap hover:text-[#00EAEA] transition-colors">{homeBreadcrumbLabel}</Link>
          <ChevronRight className="h-4 w-4 shrink-0" />
          <Link to="/media" className="shrink-0 whitespace-nowrap hover:text-[#00EAEA] transition-colors">{mediaBreadcrumbLabel}</Link>
          <ChevronRight className="h-4 w-4 shrink-0" />
          <span className={`min-w-0 truncate font-medium ${theme === 'dark' ? 'text-white' : 'text-[#1e3040]'}`} title={article.title}>{article.title}</span>
        </nav>

        <Link
          to="/media"
          className="inline-flex items-center gap-2 text-gray-400 hover:text-[#00EAEA] transition-colors font-medium text-sm mb-8 group"
        >
          <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          Назад к списку
        </Link>
        <div className="flex items-center gap-3 mb-6">
          {article.category ? (
            <span className="px-3 py-1 bg-[#00EAEA]/10 text-[#00EAEA] text-xs font-bold rounded-md uppercase tracking-wider border border-[#00EAEA]/20">
              {article.category}
            </span>
          ) : null}
          {article.date ? (
            <span className="text-gray-500 text-sm flex items-center gap-1.5 font-medium">
               <Calendar size={14} /> {article.date}
            </span>
          ) : null}
        </div>
        
        <h1 className={`text-3xl md:text-5xl font-extrabold mb-8 leading-tight ${theme === 'dark' ? 'text-white' : 'text-[#1e3040]'}`}>
          {article.title}
        </h1>

        {article.author && (
          <div className="flex items-center gap-4 mb-8">
             <div className="w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold bg-gradient-to-br from-[#00EAEA] to-[#00A8B5] text-[#192429] shadow-lg">
                {article.author.charAt(0)}
             </div>
             <div>
               <div className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-[#1e3040]'}`}>{article.author}</div>
               {article.authorRole ? <div className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-[#5a7080]'}`}>{article.authorRole}</div> : null}
             </div>
          </div>
        )}
      </div>

      {/* --- ГЛАВНОЕ ФОТО --- */}
      <div className="container mx-auto px-6 max-w-5xl mb-16 animate-fade-in" style={{ animationDelay: '0.1s' }}>
        <div className={`w-full h-[40vh] md:h-[60vh] rounded-3xl overflow-hidden shadow-2xl relative group border ${theme === 'dark' ? 'border-white/5' : 'border-gray-200'}`}>
           {article.image ? (
             <img
               src={article.image}
               alt={article.title}
               className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
             />
           ) : (
             <div className={`w-full h-full ${theme === 'dark' ? 'bg-gradient-to-br from-[#22343a] via-[#192429] to-[#0f171a]' : 'bg-gradient-to-br from-gray-200 via-gray-100 to-white'}`} />
           )}
           {/* Градиент снизу для плавного перехода */}
           <div className={`absolute inset-0 bg-gradient-to-t ${theme === 'dark' ? 'from-[#192429]' : 'from-[#EFF0F1]'} via-transparent to-transparent opacity-80`}></div>
        </div>
      </div>

      {/* --- КОНТЕНТ И САЙДБАР --- */}
      <div className="container mx-auto px-6 max-w-4xl flex flex-col lg:flex-row gap-12 animate-fade-in" style={{ animationDelay: '0.2s' }}>
        
        {/* Текст статьи */}
        <div className={`flex-1 space-y-6 text-lg leading-relaxed ${theme === 'dark' ? 'text-gray-300' : 'text-[#3d5a6b]'}`}>
          {article.excerpt ? (
            <div className="mb-8 border-l-4 border-[#00EAEA] pl-6">
              <RichTextContent
                className={`prose max-w-none text-xl md:text-2xl leading-snug prose-p:my-0 prose-p:font-normal prose-headings:my-0 prose-strong:font-extrabold ${theme === 'dark' ? 'prose-invert prose-headings:text-white prose-p:text-white prose-strong:text-white' : 'prose-headings:text-[#1e3040] prose-p:text-[#3d5a6b] prose-strong:text-[#1e3040]'}`}
                content={article.excerpt}
              />
            </div>
          ) : null}

          {article.contentBlocks.length > 0
            ? article.contentBlocks.map((block, index) => renderArticleBlock(block, index))
            : <p className={`mb-6 ${theme === 'dark' ? 'text-gray-400' : 'text-[#5a7080]'}`}>Контент статьи пока не заполнен в CMS.</p>}

          {article.tags.length > 0 ? (
            <div className={`pt-6 border-t ${theme === 'dark' ? 'border-white/10' : 'border-gray-200'}`}>
              <div className="flex flex-wrap gap-3">
                {article.tags.map((tag) => (
                  <span
                    key={tag}
                    className={`inline-flex items-center rounded-xl border px-4 py-2 text-sm font-medium ${theme === 'dark' ? 'border-white/10 bg-white/5 text-gray-300' : 'border-gray-200 bg-white text-[#5a7080]'}`}
                  >
                    {tag.startsWith('#') ? tag : `#${tag}`}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Сайдбар "Поделиться" */}
        <div className="lg:w-16 flex flex-col gap-4 items-center">
           <div className="sticky top-32 flex flex-col gap-4">
              <ShareActions
               title={shareTitle}
               buttons={shareButtons}
               copiedToast={shareCopiedToast}
               shareData={{
                url: typeof window !== 'undefined' ? window.location.href : '',
                title: article.title,
                  text: article.excerpt || '',
               }}
               containerClassName="relative flex flex-col items-center"
               titleClassName="mb-2 whitespace-nowrap text-xs font-bold uppercase tracking-wider text-gray-500"
               buttonsClassName="relative flex flex-col gap-4"
               buttonClassName={`flex h-10 w-10 items-center justify-center rounded-full border shadow-lg transition-all hover:border-[#00EAEA] hover:bg-[#00EAEA] hover:text-[#192429] ${theme === 'dark' ? 'border-white/10 bg-white/5 text-gray-400' : 'border-gray-200 bg-white text-[#5a7080]'}`}
               toastClassName="pointer-events-none absolute -top-10 left-1/2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded bg-[#00EAEA] px-3 py-1.5 text-xs font-bold text-[#192429] shadow-lg animate-fade-in"
              />
           </div>
        </div>
      </div>

      <div className="mt-24" />
      <Footer theme={theme} />
    </div>
  );
}