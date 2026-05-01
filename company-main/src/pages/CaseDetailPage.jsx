import React, { useEffect } from 'react';
import {
  ChevronLeft, ChevronRight, Building2, Layers, Server,
  Target, Zap, Award, CheckCircle2,
} from 'lucide-react';

import { Link, useParams } from 'react-router-dom';
import Navigation from '../components/Navigation';
import { useTheme } from '../contexts/ThemeContext.jsx';
import Footer from '../components/Footer';
import LoadingSpinner from '../components/LoadingSpinner';
import RichTextContent from '../components/RichTextContent';
import { useStrapiData } from '../hooks/useStrapiData';
import { useLocale } from '../hooks/useLocale';
import { useHomeBreadcrumbLabel } from '../hooks/useHomeBreadcrumbLabel';
import { getCaseBySlug, getCasesPage } from '../lib/api';
import { getStrapiMedia } from '../lib/media';
import ShareActions from '../components/ShareActions';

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

export default function CaseDetailPage() {
  const { theme } = useTheme();
  const { id } = useParams();

  const sectionIconMap = { business: Target, solution: Zap, result: CheckCircle2 };
  const awardIconMap = { Award, CheckCircle2, Target };

  const { locale } = useLocale();
  const homeBreadcrumbLabel = useHomeBreadcrumbLabel(locale);
  const { data: cmsCasesPage, loading: casesPageLoading } = useStrapiData(() => getCasesPage(locale), [locale]);
  const { data: cmsCase, loading: caseLoading } = useStrapiData(() => getCaseBySlug(id, locale), [id, locale]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  if (casesPageLoading || caseLoading) {
    return <LoadingSpinner />;
  }

  const groupLabels = {
    industry: cmsCasesPage?.industryLabel || '',
    solution: cmsCasesPage?.solutionLabel || '',
    product: cmsCasesPage?.productLabel || '',
  };

  const shareTitle = cmsCasesPage?.shareTitle || '';
  const caseNotFoundTitle = cmsCasesPage?.caseNotFoundTitle || '';
  const metaEmptyLabel = cmsCasesPage?.metaEmptyLabel || '';
  const videoLinkLabel = cmsCasesPage?.videoLinkLabel || '';
  const awardLinkLabel = cmsCasesPage?.awardLinkLabel || '';
  const shareCopiedToast = cmsCasesPage?.shareCopiedToast || '';
  const shareButtons = Array.isArray(cmsCasesPage?.shareButtons) && cmsCasesPage.shareButtons.length > 0
    ? cmsCasesPage.shareButtons
        .map((button) => ({
          platform: button.platform,
          url: button.url || '',
          id: button.id || button.documentId || button.platform,
        }))
    : ['facebook', 'linkedin', 'x', 'copy'].map((platform) => ({
        platform,
        url: '',
        id: platform,
      }));

  const caseData = cmsCase
    ? {
        id: cmsCase.slug || cmsCase.documentId || cmsCase.id,
        backLabel: cmsCase.backLabel || 'Все кейсы',
        backUrl: cmsCase.backUrl || '/cases',
        clientName: cmsCase.clientName || cmsCase.title || '',
        logo: cmsCase.logo ? getStrapiMedia(cmsCase.logo) : '',
        title: cmsCase.title || '',
        excerpt: cmsCase.excerpt || '',
        image: cmsCase.coverImage ? getStrapiMedia(cmsCase.coverImage) : '',
        meta: {
          industryTitle: groupLabels.industry,
          industry: Array.isArray(cmsCase.industryCategories) ? cmsCase.industryCategories : [],
          solutionTitle: groupLabels.solution,
          solutions: Array.isArray(cmsCase.solutionCategories) ? cmsCase.solutionCategories : [],
          productTitle: groupLabels.product,
          products: Array.isArray(cmsCase.productCategories) ? cmsCase.productCategories : [],
        },
        sections: [
          {
            id: 'business-task',
            icon: 'business',
            title: cmsCase.businessTaskTitle || '',
            body: cmsCase.businessTaskBody || '',
            blocks: Array.isArray(cmsCase.betweenTaskAndSolutionBlocks) ? cmsCase.betweenTaskAndSolutionBlocks : [],
          },
          {
            id: 'solution',
            icon: 'solution',
            title: cmsCase.solutionSectionTitle || '',
            body: cmsCase.solutionSectionBody || '',
            blocks: Array.isArray(cmsCase.betweenSolutionAndResultBlocks) ? cmsCase.betweenSolutionAndResultBlocks : [],
          },
          {
            id: 'result',
            icon: 'result',
            title: cmsCase.resultTitle || '',
            body: cmsCase.resultBody || '',
            blocks: Array.isArray(cmsCase.afterResultBlocks) ? cmsCase.afterResultBlocks : [],
          },
        ],
        awards: Array.isArray(cmsCase.awards) ? cmsCase.awards : [],
      }
    : null;

  const localeCode = String(locale || 'ru').toLowerCase().split('-')[0];
  const casesLabelByLocale = {
    ru: 'Кейсы',
    en: 'Cases',
    kk: 'Кейстер',
    kz: 'Кейстер',
  };
  const casesBreadcrumbLabel = cmsCasesPage?.pageName || (casesLabelByLocale[localeCode] || '');



  const renderCaseBlock = (block, index) => {
    if (!block?.__component) return null;

    if (block.__component === 'case.content-markdown') {
      return (
        <div
          key={`markdown-${index}`}
          className={`relative overflow-hidden rounded-3xl border px-6 py-6 backdrop-blur-sm md:px-8 md:py-7 ${theme === 'dark' ? 'border-white/10 bg-white/5' : 'border-gray-200 bg-white'}`}
        >
          {block.title && <h3 className={`mb-4 text-2xl font-bold leading-tight ${theme === 'dark' ? 'text-white' : 'text-[#1e3040]'}`}>{block.title}</h3>}
          <RichTextContent
            className={`prose max-w-none prose-p:my-3 prose-li:marker:text-[#00EAEA]/80 ${theme === 'dark' ? 'prose-invert prose-headings:text-white prose-strong:text-white' : 'prose-headings:text-[#1e3040] prose-strong:text-[#1e3040] prose-p:text-[#3d5a6b]'}`}
            content={block.body || ''}
          />
        </div>
      );
    }

    if (block.__component === 'case.content-image') {
      const imageUrl = block.image ? getStrapiMedia(block.image) : '';
      if (!imageUrl) return null;

      return (
        <figure key={`image-${index}`} className={`overflow-hidden rounded-[28px] border shadow-[0_20px_60px_rgba(0,0,0,0.16)] ${theme === 'dark' ? 'border-white/10 bg-black/20' : 'border-gray-200 bg-gray-50'}`}>
          <img src={imageUrl} alt={block.caption || caseData.title} className="w-full h-auto object-cover" />
          {block.caption && <figcaption className={`border-t px-6 py-4 text-sm leading-relaxed ${theme === 'dark' ? 'border-white/10 text-gray-400' : 'border-gray-200 text-[#5a7080]'}`}>{block.caption}</figcaption>}
        </figure>
      );
    }

    if (block.__component === 'case.content-video') {
      const fileUrl = block.videoFile ? getStrapiMedia(block.videoFile) : '';
      const embedUrl = getEmbedUrl(block.videoUrl);
      const posterUrl = block.poster ? getStrapiMedia(block.poster) : undefined;

      if (!fileUrl && !embedUrl && !block.videoUrl) return null;

      return (
        <figure key={`video-${index}`} className={`overflow-hidden rounded-[28px] border shadow-[0_20px_60px_rgba(0,0,0,0.16)] ${theme === 'dark' ? 'border-white/10 bg-black/20' : 'border-gray-200 bg-gray-50'}`}>
          {fileUrl ? (
            <video controls preload="metadata" className="w-full h-auto" poster={posterUrl}>
              <source src={fileUrl} />
            </video>
          ) : embedUrl ? (
            <div className="relative w-full" style={{ paddingTop: '56.25%' }}>
              <iframe
                src={embedUrl}
                title={block.caption || caseData.title}
                className="absolute inset-0 w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="px-6 py-5">
              <a href={block.videoUrl} target="_blank" rel="noopener noreferrer" className="text-[#00EAEA] hover:underline">
                {videoLinkLabel}
              </a>
            </div>
          )}
          {block.caption && <figcaption className={`border-t px-6 py-4 text-sm leading-relaxed ${theme === 'dark' ? 'border-white/10 text-gray-400' : 'border-gray-200 text-[#5a7080]'}`}>{block.caption}</figcaption>}
        </figure>
      );
    }

    return null;
  };

  if (!caseData) return <div className={`p-20 text-center min-h-screen ${theme === 'dark' ? 'bg-[#192429] text-white' : 'bg-[#EFF0F1] text-[#324752]'}`}>{caseNotFoundTitle}</div>;

  return (
    <div className={`min-h-screen flex flex-col font-sans selection:bg-[#00EAEA]/20 ${theme === 'dark' ? 'bg-[#192429] text-white' : 'bg-[#EFF0F1] text-[#324752]'}`}>
      <Navigation theme={theme} />
      <div className="h-[72px]" />

      <main className="flex-grow pb-24 md:pb-32">
        <div className="container mx-auto px-6 pt-12 pb-12 max-w-5xl animate-fade-in">
          <nav className={`flex items-center gap-2 text-sm mb-10 ${theme === 'dark' ? 'text-slate-500' : 'text-[#5a7080]'}`}>
            <Link to="/" className="hover:text-[#00EAEA] transition-colors">{homeBreadcrumbLabel}</Link>
            <ChevronRight className="w-4 h-4" />
            <Link to="/cases" className="hover:text-[#00EAEA] transition-colors">{casesBreadcrumbLabel}</Link>
            <ChevronRight className="w-4 h-4" />
            <span className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-[#1e3040]'}`}>{caseData.title}</span>
          </nav>

          <Link to={caseData.backUrl || '/cases'} className={`inline-flex items-center gap-2 hover:text-[#00EAEA] transition-colors font-medium text-sm mb-10 group ${theme === 'dark' ? 'text-gray-400' : 'text-[#5a7080]'}`}>
            <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
            {caseData.backLabel || 'Все кейсы'}
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12">
            <div className="max-w-3xl">
              {caseData.logo && (
                <div className="h-16 mb-8 flex items-center">
                  <img src={caseData.logo} alt={caseData.clientName || caseData.title} className="h-full object-contain" />
                </div>
              )}
              <h1 className={`text-3xl md:text-5xl lg:text-6xl font-extrabold leading-tight ${theme === 'dark' ? 'text-white' : 'text-[#1e3040]'}`}>
                {caseData.title}
              </h1>
              {caseData.excerpt && <p className={`mt-6 max-w-3xl text-lg leading-relaxed ${theme === 'dark' ? 'text-slate-300' : 'text-[#5a7080]'}`}>{caseData.excerpt}</p>}
            </div>
          </div>

          <div className={`grid grid-cols-1 md:grid-cols-3 gap-6 p-8 rounded-3xl border backdrop-blur-sm ${theme === 'dark' ? 'bg-white/5 border-white/10' : 'bg-white border-gray-200 shadow-sm'}`}>
            <div>
              <div className="flex items-center gap-2 text-[#00EAEA] mb-3">
                <Building2 size={18} />
                <span className="text-sm font-bold uppercase tracking-wider">{caseData.meta.industryTitle || 'Индустрия'}</span>
              </div>
              <div className="flex flex-col items-start gap-2">
                {caseData.meta.industry.length > 0 ? caseData.meta.industry.map((item) => (
                  <span
                    key={item.documentId || item.slug || item.id}
                    className={`inline-flex w-fit rounded-md px-3 py-2 text-sm font-medium leading-snug ${theme === 'dark' ? 'bg-white/10 text-gray-200' : 'bg-gray-100 text-[#3d5a6b]'}`}
                  >
                    {item.title}
                  </span>
                )) : <p className={`text-lg font-medium ${theme === 'dark' ? 'text-gray-500' : 'text-[#5a7080]'}`}>{metaEmptyLabel}</p>}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2 text-[#00EAEA] mb-3">
                <Layers size={18} />
                <span className="text-sm font-bold uppercase tracking-wider">{caseData.meta.solutionTitle || 'Решение'}</span>
              </div>
              <div className="flex flex-col items-start gap-2">
                {caseData.meta.solutions.length > 0 ? caseData.meta.solutions.map((item) => (
                  <span
                    key={item.documentId || item.slug || item.id}
                    className={`inline-flex w-fit rounded-md px-3 py-2 text-sm font-medium leading-snug ${theme === 'dark' ? 'bg-white/10 text-gray-200' : 'bg-gray-100 text-[#3d5a6b]'}`}
                  >
                    {item.title}
                  </span>
                )) : <span className={`text-sm ${theme === 'dark' ? 'text-gray-500' : 'text-[#5a7080]'}`}>{metaEmptyLabel}</span>}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2 text-[#00EAEA] mb-3">
                <Server size={18} />
                <span className="text-sm font-bold uppercase tracking-wider">{caseData.meta.productTitle || 'Продукт'}</span>
              </div>
              <div className="flex flex-col items-start gap-2">
                {caseData.meta.products.length > 0 ? caseData.meta.products.map((item) => (
                  <span
                    key={item.documentId || item.slug || item.id}
                    className={`inline-flex w-fit rounded-md px-3 py-2 text-sm font-medium leading-snug ${theme === 'dark' ? 'bg-white/10 text-gray-200' : 'bg-gray-100 text-[#3d5a6b]'}`}
                  >
                    {item.title}
                  </span>
                )) : <span className={`text-sm ${theme === 'dark' ? 'text-gray-500' : 'text-[#5a7080]'}`}>{metaEmptyLabel}</span>}
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-6 max-w-5xl mb-16 animate-fade-in" style={{ animationDelay: '0.1s' }}>
          <div className={`w-full h-[40vh] md:h-[60vh] rounded-3xl overflow-hidden shadow-2xl relative border ${theme === 'dark' ? 'border-white/5' : 'border-gray-200'}`}>
            {caseData.image ? (
              <img
                src={caseData.image}
                alt={caseData.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className={`w-full h-full ${theme === 'dark' ? 'bg-gradient-to-br from-[#22343a] via-[#192429] to-[#0f171a]' : 'bg-gradient-to-br from-gray-200 via-gray-100 to-white'}`} />
            )}
            <div className={`absolute inset-0 bg-gradient-to-t ${theme === 'dark' ? 'from-[#192429] via-[#192429]/40' : 'from-[#EFF0F1] via-[#EFF0F1]/20'} to-transparent opacity-90`}></div>
          </div>
        </div>

        <div className="container mx-auto px-6 max-w-5xl flex flex-col lg:flex-row gap-16 animate-fade-in" style={{ animationDelay: '0.2s' }}>
          <div className={`flex-1 space-y-16 text-lg leading-relaxed ${theme === 'dark' ? 'text-gray-300' : 'text-[#3d5a6b]'}`}>
            {caseData.sections?.length > 0 ? caseData.sections.map((section) => {
              const SectionIcon = sectionIconMap[section.icon] || Target;
              return (
                <section key={section.id} className="relative">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-[#00EAEA]/10 border border-[#00EAEA]/20 flex items-center justify-center text-[#00EAEA]">
                      <SectionIcon size={24} />
                    </div>
                    <h2 className={`text-3xl font-bold ${theme === 'dark' ? 'text-white' : 'text-[#1e3040]'}`}>{section.title}</h2>
                  </div>

                  <div className="space-y-8">
                    <RichTextContent
                      className={`prose max-w-none prose-p:my-4 ${theme === 'dark' ? 'prose-invert prose-headings:text-white prose-strong:text-white' : 'prose-headings:text-[#1e3040] prose-strong:text-[#1e3040] prose-p:text-[#3d5a6b]'}`}
                      content={section.body || ''}
                    />

                    {Array.isArray(section.blocks) ? section.blocks.map((block, index) => renderCaseBlock(block, index)) : null}
                  </div>
                </section>
              );
            }) : null}

            {caseData.awards?.length > 0 && (
              <div className="flex flex-col gap-6">
                {caseData.awards.map((award, index) => {
                  const AwardIcon = awardIconMap[award.icon] || Award;
                  const awardImage = award.image ? getStrapiMedia(award.image) : '';

                  return (
                    <div key={`${award.title || 'award'}-${index}`} className="relative overflow-hidden rounded-3xl border border-[#00EAEA]/30 bg-gradient-to-br from-[#00EAEA]/10 to-transparent p-8 md:p-10">
                      <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-start">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#00EAEA] to-[#00A8B5] shadow-[0_0_30px_rgba(0,234,234,0.25)]">
                          {awardImage ? (
                            <img src={awardImage} alt={award.title || 'Награда'} className="h-10 w-10 rounded-full object-cover" />
                          ) : (
                            <AwardIcon size={28} className="text-[#192429]" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          {award.title && <h3 className={`mb-3 max-w-3xl text-2xl font-bold leading-tight ${theme === 'dark' ? 'text-white' : 'text-[#1e3040]'}`}>{award.title}</h3>}
                          <p className="max-w-3xl text-base leading-relaxed text-[#00EAEA]">{award.text}</p>
                          {award.linkUrl && (
                            <a href={award.linkUrl} target="_blank" rel="noopener noreferrer" className={`mt-4 inline-flex text-sm font-semibold hover:text-[#00EAEA] ${theme === 'dark' ? 'text-white' : 'text-[#1e3040]'}`}>
                              {awardLinkLabel}
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:w-72 shrink-0">
            <div className="sticky top-32 flex flex-col gap-6">
              <div className={`p-6 rounded-2xl border text-center ${theme === 'dark' ? 'bg-white/5 border-white/10' : 'bg-white border-gray-200 shadow-sm'}`}>
                <ShareActions
                  title={shareTitle}
                  buttons={shareButtons}
                  copiedToast={shareCopiedToast}
                  shareData={{
                    url: typeof window !== 'undefined' ? window.location.href : '',
                    title: caseData.title,
                    text: caseData.excerpt || '',
                  }}
                  containerClassName="relative"
                  titleClassName={`mb-4 text-sm font-bold uppercase tracking-wider ${theme === 'dark' ? 'text-white' : 'text-[#1e3040]'}`}
                  buttonsClassName="relative flex items-center justify-center gap-3"
                  buttonClassName={`flex h-10 w-10 items-center justify-center rounded-full transition-all hover:bg-[#00EAEA] hover:text-[#192429] ${theme === 'dark' ? 'bg-white/5 text-gray-400' : 'bg-gray-100 text-[#5a7080] border border-gray-200'}`}
                  toastClassName="pointer-events-none absolute -top-10 left-1/2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded bg-[#00EAEA] px-3 py-1.5 text-xs font-bold text-[#192429] shadow-lg animate-fade-in"
                />
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer theme={theme} />
    </div>
  );
}
