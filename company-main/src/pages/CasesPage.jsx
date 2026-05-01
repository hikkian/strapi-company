import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navigation from '../components/Navigation';
import { useTheme } from '../contexts/ThemeContext.jsx';
import Footer from '../components/Footer';
import LoadingSpinner from '../components/LoadingSpinner';
import { PageHero } from '../components/ParticleBackground';
import { useStrapiData } from '../hooks/useStrapiData';
import { useIncrementalList } from '../hooks/useIncrementalList';
import { useLocale } from '../hooks/useLocale';
import { getCases, getCaseTaxonomies, getCasesPage } from '../lib/api';
import { getStrapiMedia } from '../lib/media';
import { ArrowRight, Building2, Layers, Server } from 'lucide-react';

const CasesPage = () => {
  const { theme } = useTheme();
  const [activeGroup, setActiveGroup] = useState('industry');
  const [activeCategoryKey, setActiveCategoryKey] = useState('all');

  const { locale } = useLocale();
  const { data: cmsCases, loading: casesLoading } = useStrapiData(() => getCases(locale), [locale]);
  const { data: cmsTaxonomies, loading: taxonomiesLoading } = useStrapiData(() => getCaseTaxonomies(locale), [locale]);
  const { data: cmsPage, loading: pageLoading } = useStrapiData(() => getCasesPage(locale), [locale]);

  const themeStyles = {
    bg: theme === 'dark' ? 'bg-[#192429]' : 'bg-[#EFF0F1]',
    text: theme === 'dark' ? 'text-white' : 'text-[#1e3040]',
    textMuted: theme === 'dark' ? 'text-gray-400' : 'text-[#5a7080]',
    cardBg: theme === 'dark' ? 'bg-[#192429]/80' : 'bg-white',
    cardBorder: theme === 'dark' ? 'border-white/10' : 'border-gray-200',
    tabActive: theme === 'dark' ? 'bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] text-[#192429]' : 'bg-[#1e3040] text-white',
    tabInactive: theme === 'dark' ? 'text-gray-400 hover:text-white hover:bg-white/5' : 'text-[#5a7080] hover:text-[#1e3040] hover:bg-gray-100',
  };

  const groupLabels = {
    industry: cmsPage?.industryLabel || '',
    solution: cmsPage?.solutionLabel || '',
    product: cmsPage?.productLabel || '',
  };
  const availableGroups = Object.entries(groupLabels).filter(([, label]) => label);
  const resolvedActiveGroup = availableGroups.some(([groupKey]) => groupKey === activeGroup)
    ? activeGroup
    : (availableGroups[0]?.[0] || 'industry');

  const taxonomiesByGroup = useMemo(() => {
    const groups = {
      industry: [],
      solution: [],
      product: [],
    };

    (Array.isArray(cmsTaxonomies) ? cmsTaxonomies : []).forEach((taxonomy) => {
      const group = taxonomy?.group;
      if (!groups[group]) return;
      groups[group].push({
        id: taxonomy.id,
        key: taxonomy.documentId || taxonomy.slug || String(taxonomy.id),
        title: taxonomy.title || '',
        slug: taxonomy.slug || '',
      });
    });

    return groups;
  }, [cmsTaxonomies]);

  const casesList = useMemo(() => {
    return (Array.isArray(cmsCases) ? cmsCases : []).map((item) => ({
      id: item.slug || item.documentId || item.id,
      title: item.title || '',
      excerpt: item.excerpt || '',
      coverImage: item.coverImage ? getStrapiMedia(item.coverImage) : '',
      clientName: item.clientName || '',
      industryCategories: Array.isArray(item.industryCategories) ? item.industryCategories : [],
      solutionCategories: Array.isArray(item.solutionCategories) ? item.solutionCategories : [],
      productCategories: Array.isArray(item.productCategories) ? item.productCategories : [],
    }));
  }, [cmsCases]);

  const activeSubcategories = taxonomiesByGroup[resolvedActiveGroup] || [];
  const filteredCases = useMemo(() => {
    if (activeCategoryKey === 'all') return casesList;

    const fieldName = `${resolvedActiveGroup}Categories`;
    return casesList.filter((item) => {
      const relations = Array.isArray(item[fieldName]) ? item[fieldName] : [];
      return relations.some((relation) => (relation.documentId || relation.slug || String(relation.id)) === activeCategoryKey);
    });
  }, [activeCategoryKey, resolvedActiveGroup, casesList]);
  const initialItemsCount = cmsPage?.initialItemsCount || 6;
  const loadMoreLabel = cmsPage?.loadMoreLabel || 'Показать ещё';
  const {
    visibleItems: visibleCases,
    hasMore,
    showMore,
  } = useIncrementalList(filteredCases, initialItemsCount, [resolvedActiveGroup, activeCategoryKey, locale]);

  const heroTitle = cmsPage?.hero?.title || cmsPage?.pageName || '';
  const allItemsLabel = cmsPage?.allItemsLabel || '';
  const emptyStateTitle = cmsPage?.emptyStateTitle || '';
  const emptyStateDescription = cmsPage?.emptyStateDescription || '';
  const openCaseLabel = cmsPage?.openCaseLabel || '';

  if (casesLoading || taxonomiesLoading || pageLoading) {
    return <LoadingSpinner />;
  }

  const renderMetaChips = (caseItem) => {
    const blocks = [
      { label: groupLabels.industry, values: caseItem.industryCategories },
      { label: groupLabels.solution, values: caseItem.solutionCategories },
      { label: groupLabels.product, values: caseItem.productCategories },
    ].filter((block) => block.label && Array.isArray(block.values) && block.values.length > 0);

    return blocks.map((block) => (
      <div key={block.label} className="flex flex-wrap items-center gap-2">
        <span className="text-[10px] uppercase tracking-[0.2em] text-[#00EAEA]">{block.label}</span>
        {block.values.slice(0, 3).map((value) => (
          <span
            key={value.documentId || value.slug || value.id}
            className={`rounded-full border px-2.5 py-1 text-xs ${theme === 'dark' ? 'border-white/10 text-gray-300' : 'border-gray-200 text-gray-600'}`}
          >
            {value.title}
          </span>
        ))}
      </div>
    ));
  };

  return (
    <div className={`min-h-screen font-sans selection:bg-[#00EAEA]/20 selection:text-[#192429] overflow-x-hidden transition-colors duration-500 ${themeStyles.bg} ${themeStyles.text}`}>
      <Navigation theme={theme} />

      {/* --- HERO SECTION --- */}
      <PageHero
        locale={locale}
        breadcrumbItems={[{ label: cmsPage?.pageName || '' }]}
        eyebrow={cmsPage?.hero?.badgeText || ''}
        title={heroTitle}
        titlePrimary={cmsPage?.hero?.titlePrimary}
        titleAccent={cmsPage?.hero?.titleAccent}
        description={cmsPage?.hero?.subtitle || ''}
      />

      <section className={`pb-12 sticky top-20 z-40 backdrop-blur-md transition-colors duration-300 ${theme === 'dark' ? 'bg-[#192429]/85' : 'bg-[#EFF0F1]/85'}`}>
        <div className="container mx-auto px-6 overflow-x-auto no-scrollbar">
          <div className="flex w-fit min-w-max items-center justify-center gap-2 px-2 pb-4 mx-auto">
            {availableGroups.map(([groupKey, label]) => (
              <button
                key={groupKey}
                onClick={() => {
                  setActiveGroup(groupKey);
                  setActiveCategoryKey('all');
                }}
                className={`px-5 py-2.5 rounded-full text-sm font-bold transition-all border border-transparent ${resolvedActiveGroup === groupKey ? themeStyles.tabActive : themeStyles.tabInactive}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex w-fit min-w-max items-center justify-center gap-2 px-2 mx-auto">
            {allItemsLabel && <button
              onClick={() => setActiveCategoryKey('all')}
              className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-[0.15em] transition-all border ${activeCategoryKey === 'all' ? 'border-[#00EAEA] bg-[#00EAEA]/10 text-[#00EAEA]' : theme === 'dark' ? 'border-white/10 text-gray-400 hover:text-white hover:border-white/20' : 'border-gray-300 text-gray-500 hover:text-[#324752] hover:border-gray-400'}`}
            >
              {allItemsLabel}
            </button>}
            {activeSubcategories.map((category) => (
              <button
                key={category.key}
                onClick={() => setActiveCategoryKey(category.key)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all border ${activeCategoryKey === category.key ? 'border-[#00EAEA] bg-[#00EAEA]/10 text-[#00EAEA]' : theme === 'dark' ? 'border-white/10 text-gray-300 hover:text-white hover:border-white/20' : 'border-gray-300 text-gray-500 hover:text-[#324752] hover:border-gray-400'}`}
              >
                {category.title}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-32">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-fade-in">
            {visibleCases.map((item) => (
              <Link
                key={item.id}
                to={`/case/${item.id}`}
                className={`rounded-3xl border overflow-hidden flex flex-col group hover:shadow-2xl transition-all duration-300 cursor-pointer ${themeStyles.cardBg} ${themeStyles.cardBorder}`}
              >
                <div className="h-64 overflow-hidden relative">
                  {item.coverImage ? (
                    <img src={item.coverImage} alt={item.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#23343a] to-[#192429]" />
                  )}
                  <div className={`absolute inset-0 bg-gradient-to-t ${theme === 'dark' ? 'from-[#192429] via-[#192429]/40' : 'from-[#1a2a30]/70 via-[#1a2a30]/20'} to-transparent`} />
                  <div className="absolute bottom-6 left-6 right-6 z-10">
                    {item.clientName && <div className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#00EAEA]">{item.clientName}</div>}
                    <h3 className="text-2xl md:text-3xl font-bold leading-tight text-white">{item.title}</h3>
                  </div>
                </div>

                <div className="p-8 flex flex-col flex-grow gap-6">
                  <p className={`text-sm leading-relaxed ${themeStyles.textMuted}`}>{item.excerpt}</p>

                  <div className="space-y-3">
                    {renderMetaChips(item)}
                  </div>

                  <div className={`mt-auto flex items-center justify-between border-t pt-6 ${theme === 'dark' ? 'border-white/10' : 'border-gray-200'}`}>
                    <div className="flex items-center gap-4 text-[#00EAEA]">
                      <Building2 size={16} />
                      <Layers size={16} />
                      <Server size={16} />
                    </div>
                    {openCaseLabel && <span className={`inline-flex items-center gap-2 text-sm font-semibold group-hover:text-[#00EAEA] transition-colors ${themeStyles.text}`}>
                      {openCaseLabel} <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                    </span>}
                  </div>
                </div>
              </Link>
            ))}

            {filteredCases.length === 0 && (emptyStateTitle || emptyStateDescription) && (
              <div className={`col-span-full text-center py-16 rounded-2xl border ${themeStyles.cardBg} ${themeStyles.cardBorder}`}>
                {emptyStateTitle && <h3 className={`mb-3 text-2xl font-bold ${themeStyles.text}`}>{emptyStateTitle}</h3>}
                {emptyStateDescription && <p className={themeStyles.textMuted}>{emptyStateDescription}</p>}
              </div>
            )}
          </div>

          {filteredCases.length > 0 && hasMore && loadMoreLabel && (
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

      {(cmsPage?.cta?.heading || cmsPage?.cta?.description || (cmsPage?.cta?.button?.label && cmsPage?.cta?.button?.url)) && <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-[#00EAEA]/5"></div>
        <div className="container mx-auto px-6 text-center relative z-10">
           <div className={`max-w-3xl mx-auto rounded-3xl p-12 border shadow-2xl ${theme === 'dark' ? 'bg-[#192429]/80 border-white/10' : 'bg-white border-gray-200'}`}>
              <h2 className={`text-3xl font-bold mb-4 ${themeStyles.text}`}>{cmsPage?.cta?.heading || ''}</h2>
              <p className={`text-lg mb-8 ${themeStyles.textMuted}`}>
               {cmsPage?.cta?.description || ''}
              </p>
              {cmsPage?.cta?.button?.label && cmsPage?.cta?.button?.url && <div className="flex flex-col sm:flex-row justify-center gap-4">
                <Link to={cmsPage.cta.button.url} className="px-8 py-3 bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] hover:from-[#00D4D4] hover:to-[#009AA6] text-[#192429] font-bold rounded-lg shadow-lg transition-all inline-block text-center">{cmsPage.cta.button.label}</Link>
              </div>}
           </div>
        </div>
      </section>}

      {/* --- FOOTER COMPONENT --- */}
      <Footer theme={theme} />
    </div>
  );
};

export default CasesPage;
