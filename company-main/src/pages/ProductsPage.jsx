import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Menu, X, ArrowRight, ChevronRight, Globe, 
  MessageSquare, Shield, Database, Cloud, 
  Zap, Award, ChevronLeft, Send, Sparkles, MapPin, Phone, Mail, 
  Layout, Server, Lock, Cpu, BarChart3, Search, Filter, SlidersHorizontal,
  Sun, Moon, BookOpen
} from 'lucide-react';
import Navigation from '../components/Navigation';
import { useTheme } from '../contexts/ThemeContext.jsx';
import Footer from '../components/Footer';
import LoadingSpinner from '../components/LoadingSpinner';
import { PageHero } from '../components/ParticleBackground';
import { useStrapiData } from '../hooks/useStrapiData';
import { useIncrementalList } from '../hooks/useIncrementalList';
import { useLocale } from '../hooks/useLocale';
import { getProductsPage, getProductCategories, getProducts } from '../lib/api';
import { getStrapiMedia } from '../lib/media';

// --- SHARED COMPONENTS ---
const CompanyMark = ({ className = "h-10 w-auto", theme }) => (
  <span
    className={[className, "inline-flex items-center whitespace-nowrap font-black uppercase tracking-[0.26em]", theme === "dark" ? "text-white" : "text-[#324752]"].join(" ")}
    aria-label="Company"
  >
    Company
  </span>
);

const ProductsPage = () => {
  const { theme } = useTheme();
  const ALL_CATEGORIES_TAB = '__all__';
  const [activeCategory, setActiveCategory] = useState(ALL_CATEGORIES_TAB);
  const [scrolled, setScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // CMS data
  const { locale } = useLocale();
  const { data: cmsPage, loading: pageLoading } = useStrapiData(() => getProductsPage(locale), [locale]);
  const { data: cmsCategories, loading: categoriesLoading } = useStrapiData(() => getProductCategories(locale), [locale]);
  const { data: cmsProducts, loading: productsLoading } = useStrapiData(() => getProducts(locale), [locale]);

  const unwrapProduct = (entry) => {
    const product = entry?.data || entry;
    if (!product) return null;

    const attrs = product.attributes || {};
    const getField = (key) => product[key] ?? attrs[key];

    const category = getField('category_product');
    const categoryData = category?.data || category;
    const categoryAttrs = categoryData?.attributes || {};

    const tagsValue = getField('tags') || [];
    const tagsArray = Array.isArray(tagsValue)
      ? tagsValue
      : Array.isArray(tagsValue?.data)
        ? tagsValue.data
        : [];

    return {
      id: getField('id') || product.id,
      documentId: getField('documentId') || product.documentId,
      slug: getField('slug'),
      title: getField('title'),
      description: getField('description'),
      shortDescription: getField('shortDescription'),
      category_product: {
        name: categoryData?.name || categoryAttrs.name,
        slug: categoryData?.slug || categoryAttrs.slug,
        documentId: categoryData?.documentId || categoryAttrs.documentId,
        id: categoryData?.id || categoryAttrs.id,
      },
      logo: getField('logo'),
      banner: getField('banner'),
      tags: tagsArray.map((tag) => tag?.attributes || tag).filter(Boolean),
    };
  };

  const catalogProductsRaw = cmsPage?.productsCatalog?.products || [];
  const legacyCatalogCards = cmsPage?.productsCatalog?.cards || [];

  const catalogProducts = (catalogProductsRaw.length > 0 ? catalogProductsRaw : legacyCatalogCards)
    .map((entry) => unwrapProduct(entry?.product || entry))
    .filter(Boolean);
  const allProducts = (cmsProducts || []).map(unwrapProduct).filter(Boolean);
  const productMap = new Map();

  [...catalogProducts, ...allProducts].forEach((product) => {
    const productKey = product.slug || product.documentId || product.id;
    if (!productKey || productMap.has(productKey)) return;
    productMap.set(productKey, product);
  });

  const productsSource = Array.from(productMap.values());
  const detailsButtonLabel = cmsPage?.productsCatalog?.detailsButtonLabel || 'Подробнее';
  const hasProductsCta = Boolean(
    cmsPage?.productsCta?.heading ||
    cmsPage?.productsCta?.description ||
    cmsPage?.productsCta?.primaryButton?.label
  );

  // Build products list from CMS only
  const productsList = productsSource.map(p => ({
    id: p.slug || p.id,
    name: p.title || '',
    category: p.category_product?.name || '',
    categorySlug: p.category_product?.slug || '',
    categoryId: p.category_product?.documentId || p.category_product?.id || '',
    logo: p.logo ? getStrapiMedia(p.logo) : '',
    banner: p.banner ? getStrapiMedia(p.banner) : '',
    desc: p.description || p.shortDescription || '',
    tags: (p.tags || [])
      .map(tag => (typeof tag === 'string' ? tag : tag?.label))
      .filter(Boolean),
  }));

  // Build categories dynamically from CMS
  const categories = [
    { id: ALL_CATEGORIES_TAB, label: cmsPage?.allCategoryLabel || 'Все' },
    ...(cmsCategories || []).map(c => ({
      id: c.slug || c.documentId || String(c.id),
      label: c.name || '',
    })),
  ].filter((category) => category.label);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const filteredProducts = activeCategory === ALL_CATEGORIES_TAB
    ? productsList
    : productsList.filter(
        (product) =>
          product.categorySlug === activeCategory ||
          String(product.categoryId) === String(activeCategory)
      );
  const initialItemsCount = cmsPage?.productsCatalog?.initialItemsCount || 6;
  const loadMoreLabel = cmsPage?.productsCatalog?.loadMoreLabel || '';
  const {
    visibleItems: visibleProducts,
    hasMore,
    showMore,
  } = useIncrementalList(filteredProducts, initialItemsCount, [activeCategory, locale]);

  if (pageLoading || categoriesLoading || productsLoading) {
    return <LoadingSpinner />;
  }

  const themeStyles = {
    bg: theme === 'dark' ? 'bg-[#192429]' : 'bg-[#EFF0F1]',
    text: theme === 'dark' ? 'text-white' : 'text-[#1e3040]',
    textMuted: theme === 'dark' ? 'text-gray-400' : 'text-[#5a7080]',
    cardBg: theme === 'dark' ? 'bg-[#192429]/80' : 'bg-white',
    cardBorder: theme === 'dark' ? 'border-white/10' : 'border-gray-200',
    navBg: theme === 'dark' ? 'bg-[#192429]/90 border-white/5' : 'bg-[#EFF0F1]/90 border-gray-200',
    footerBg: theme === 'dark' ? 'bg-[#192429]' : 'bg-[#324752]',
    inputBg: theme === 'dark' ? 'bg-black/20 border-white/10 text-white' : 'bg-white border-gray-300 text-[#1e3040]',
    filterActive: theme === 'dark' ? 'bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] text-[#192429]' : 'bg-[#1e3040] text-white',
    filterInactive: theme === 'dark' ? 'text-gray-400 hover:text-white hover:bg-white/5' : 'text-[#5a7080] hover:text-[#1e3040] hover:bg-gray-100',
  };

  return (
    <div className={`min-h-screen font-sans selection:bg-[#00EAEA]/20 selection:text-[#192429] overflow-x-hidden transition-colors duration-500 ${themeStyles.bg} ${themeStyles.text}`}>
      
      {/* --- NAVIGATION --- */}
      <Navigation theme={theme} />

      {/* --- HERO SECTION --- */}
      <PageHero
        locale={locale}
        breadcrumb={cmsPage?.hero?.breadcrumb || cmsPage?.pageName || ''}
        eyebrow={cmsPage?.hero?.badgeText || ''}
        title={cmsPage?.hero?.title || cmsPage?.pageName || ''}
        titlePrimary={cmsPage?.hero?.titlePrimary}
        titleAccent={cmsPage?.hero?.titleAccent}
        description={cmsPage?.hero?.subtitle || ''}
      />

      {/* --- FILTERS --- */}
      <section className="pb-12 sticky top-20 z-40 bg-opacity-90 backdrop-blur-md transition-colors duration-300" style={{ backgroundColor: theme === 'dark' ? 'rgba(25, 36, 41, 0.8)' : 'rgba(239, 240, 241, 0.8)' }}>
         <div className="container mx-auto px-6 overflow-x-auto">
            <div className="flex items-center justify-start md:justify-center gap-2 min-w-max px-2">
               {categories.map(cat => (
                   <button 
                     key={cat.id}
                     onClick={() => setActiveCategory(cat.id)}
                     className={`px-5 py-2.5 rounded-full text-sm font-bold transition-all flex items-center gap-2 border border-transparent ${activeCategory === cat.id ? themeStyles.filterActive : themeStyles.filterInactive}`}
                   >
                     {cat.label}
                   </button>
               ))}
            </div>
         </div>
      </section>

      {/* --- PRODUCTS GRID --- */}
      <section className="pb-32">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {visibleProducts.map((product) => (
               <Link key={product.id} to={`/products/${product.id}`} className={`group relative p-8 rounded-3xl border ${themeStyles.cardBorder} ${themeStyles.cardBg} hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 overflow-hidden flex flex-col justify-between h-full`}>
                  {/* Hover Gradient */}
                  <div className={`absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-500 bg-gradient-to-br from-[#00EAEA] to-[#6202EE] pointer-events-none`}></div>

                  <div>
                    {product.banner ? (
                      <div className="h-16 mb-7 flex items-center">
                        <img src={product.banner} alt={product.name} className="h-full w-auto object-contain max-w-[220px]" />
                      </div>
                    ) : (
                      <div className="h-12 mb-6 flex items-center">
                        <img src={product.logo} alt={product.name} className="h-full w-auto object-contain max-w-[180px]" />
                      </div>
                    )}
                    {product.category && <div className={`text-xs font-bold uppercase tracking-wider mb-3 ${theme === 'dark' ? 'text-[#00EAEA]' : 'text-[#00EAEA]'}`}>
                      {product.category}
                    </div>}
                    <h3 className={`text-2xl font-bold mb-3 ${themeStyles.text}`}>
                      {product.name}
                    </h3>
                    <p className={`text-sm leading-relaxed mb-8 ${themeStyles.textMuted}`}>
                      {product.desc}
                    </p>
                    {/* Tags from CMS */}
                    {product.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-8">
                        {product.tags.map((tag, idx) => (
                          <span key={idx} className={`px-2 py-1 rounded text-[10px] font-bold border ${theme === 'dark' ? 'border-white/10 text-gray-400' : 'border-gray-200 text-gray-500'}`}>{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>

                  {detailsButtonLabel && <div>
                    <span className={`inline-flex items-center text-sm font-bold transition-colors ${theme === 'dark' ? 'text-[#00EAEA]' : 'text-[#00EAEA]'}`}>
                      {detailsButtonLabel} <ArrowRight size={16} className="ml-2 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>}
               </Link>
            ))}
          </div>

          {filteredProducts.length === 0 && cmsPage?.emptyFilterMessage && (
             <div className="text-center py-20">
               <p className={themeStyles.textMuted}>{cmsPage.emptyFilterMessage}</p>
             </div>
          )}

          {filteredProducts.length > 0 && hasMore && loadMoreLabel && (
            <div className="mt-12 text-center">
              <button
                type="button"
                onClick={showMore}
                className={`inline-flex items-center px-8 py-3 rounded-lg font-bold border transition-colors ${theme === 'dark' ? 'border-white/10 text-white hover:bg-white/5' : 'border-gray-200 text-[#324752] hover:bg-[#EFF0F1]'}`}
              >
                {loadMoreLabel}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* --- CTA SECTION --- */}
        {hasProductsCta && <section className="py-24 relative overflow-hidden">
        <div className={`absolute inset-0 ${theme === 'dark' ? 'bg-[#00EAEA]/10' : 'bg-[#00EAEA]/5'}`}></div>
        <div className="container mx-auto px-6 text-center relative z-10">
           <div className={`max-w-3xl mx-auto rounded-3xl p-12 border ${theme === 'dark' ? 'bg-[#192429/80] border-white/10' : 'bg-white border-gray-200'} shadow-2xl`}>
              <div className="w-16 h-16 bg-gradient-to-br from-[#00EAEA] to-[#6202EE] rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg rotate-3">
                 <MessageSquare className="text-white" size={32} />
              </div>
              <h2 className={`text-3xl font-bold mb-4 ${themeStyles.text}`}>{cmsPage?.productsCta?.heading || ''}</h2>
              <p className={`text-lg mb-8 ${themeStyles.textMuted}`}>
               {cmsPage?.productsCta?.description || ''}
              </p>
              {cmsPage?.productsCta?.primaryButton?.label && cmsPage?.productsCta?.primaryButton?.url && <div className="flex justify-center">
                <Link
                  to={cmsPage.productsCta.primaryButton.url}
                  className="w-full sm:w-auto sm:min-w-[320px] px-10 py-4 bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] text-[#192429] font-bold rounded-xl shadow-lg hover:shadow-[0_12px_40px_rgba(0,234,234,0.25)] transition-all inline-flex items-center justify-center text-center"
                >
                  {cmsPage.productsCta.primaryButton.label}
                </Link>
              </div>}
           </div>
        </div>
        </section>}

      {/* --- FOOTER COMPONENT --- */}
      <Footer theme={theme} />
    </div>
  );
};

export default ProductsPage;
