import React from 'react';
import { useParams } from 'react-router-dom';
import Navigation from '../components/Navigation';
import { useTheme } from '../contexts/ThemeContext.jsx';
import Footer from '../components/Footer';
import LoadingSpinner from '../components/LoadingSpinner';
import CmsHero from '../cms/CmsHero';
import { BlocksRenderer } from '../cms/BlockRenderer';
import { useStrapiData } from '../hooks/useStrapiData';
import { useLocale } from '../hooks/useLocale';
import { getUniversalPageBySlug } from '../lib/api';
import NotFoundPage from './NotFoundPage.jsx';

const UniversalPage = () => {
  const { slug } = useParams();
  const { theme } = useTheme();

  const { locale } = useLocale();
  const { data: page, loading, error } = useStrapiData(
    () => getUniversalPageBySlug(slug, locale),
    [slug, locale]
  );

  if (loading) return <LoadingSpinner />;

  if (error || !page) {
    return <NotFoundPage />;
  }

  return (
    <div className="min-h-screen font-sans bg-[#192429] text-white overflow-x-hidden">
      <Navigation theme={theme} />

      {page.hero && (
        <CmsHero locale={locale} data={page.hero} breadcrumbItems={[{ label: page.title }]} />
      )}

      {page.blocks && page.blocks.length > 0 && (
        <BlocksRenderer blocks={page.blocks} />
      )}

      <Footer theme={theme} />
    </div>
  );
};

export default UniversalPage;
