import React, { useState, useContext, createContext } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import RichTextContent from '../components/RichTextContent';
import { getStrapiMedia } from '../lib/media';
import { subscribeToNewsletter } from '../lib/api';
import { useLocale } from '../hooks/useLocale';
import { useTheme } from '../contexts/ThemeContext.jsx';

const BlockThemeContext = createContext('dark');
const useBlockTheme = () => useContext(BlockThemeContext);

const makeThemeStyles = (theme) => ({
  bg: theme === 'dark' ? 'bg-[#192429]' : 'bg-[#EFF0F1]',
  text: theme === 'dark' ? 'text-white' : 'text-[#324752]',
  textMuted: theme === 'dark' ? 'text-gray-400' : 'text-gray-600',
  cardBg: theme === 'dark' ? 'bg-[#192429]/80' : 'bg-white',
  cardBorder: theme === 'dark' ? 'border-white/10' : 'border-gray-200',
});

const getErrorCode = (error) => {
  if (!(error instanceof Error)) return 500;
  const match = error.message.match(/\b(\d{3})\b/);
  return match ? Number(match[1]) : 500;
};

/**
 * Maps Strapi dynamic zone __component names to React renderers.
 * Used by UniversalPage for the dynamic `blocks` zone.
 * Each block receives its data + theme as props.
 */


const normalizeDocumentHref = (url, file) => {
  const rawUrl = typeof url === 'string' ? url.trim() : '';
  if (rawUrl) {
    const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(rawUrl);
    const isRootRelative = rawUrl.startsWith('/');
    return hasScheme || isRootRelative ? rawUrl : `https://${rawUrl}`;
  }

  return getStrapiMedia(file);
};

// ─── Reusable sub-components ────────────────────────────────

const CardGrid = ({ cards = [], columns = 3 }) => {
  const theme = useBlockTheme();
  const themeStyles = makeThemeStyles(theme);
  return (
    <div className={`grid md:grid-cols-${columns} gap-8`}>
      {cards.map((card, i) => (
        <div key={i} className={`p-8 rounded-2xl border ${themeStyles.cardBg} ${themeStyles.cardBorder}`}>
          {card.logo && (
            <img src={getStrapiMedia(card.logo)} alt={card.title} className="h-12 mb-4 object-contain" />
          )}
          <h3 className={`text-xl font-bold mb-3 ${themeStyles.text}`}>{card.title}</h3>
          {card.description && <p className={`text-sm ${themeStyles.textMuted}`}>{card.description}</p>}
        </div>
      ))}
    </div>
  );
};

const StatItems = ({ items = [] }) => (
  <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
    {items.map((item, i) => (
      <div key={i} className="text-center">
        <div className="text-3xl font-bold text-[#00EAEA] mb-2">{item.value}</div>
        <div className="text-sm text-gray-400">{item.label}</div>
      </div>
    ))}
  </div>
);

// ─── Block Renderers ────────────────────────────────────────

const RichTextBlock = ({ data }) => (
  <section className="py-16">
    <div className="container mx-auto px-6 max-w-4xl">
      {data.heading && <h2 className="text-3xl font-bold mb-8 text-white">{data.heading}</h2>}
      {data.body && (
        <RichTextContent
          className="prose prose-invert prose-lg max-w-none"
          content={data.body}
        />
      )}
    </div>
  </section>
);

const CtaBannerBlock = ({ data }) => (
  <section className="py-16">
    <div className="container mx-auto px-6 text-center">
      <a
        href={data.url}
        className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] text-[#192429] font-bold rounded-lg shadow-lg hover:shadow-xl transition-all"
      >
        {data.title}
      </a>
    </div>
  </section>
);

const CardsGridBlock = ({ data }) => (
  <section className="py-16">
    <div className="container mx-auto px-6">
      {data.heading && <h2 className="text-3xl font-bold mb-4 text-white">{data.heading}</h2>}
      {data.subheading && <p className="text-gray-400 mb-10">{data.subheading}</p>}
      <CardGrid cards={data.cards || []} columns={data.columns || 3} />
    </div>
  </section>
);

const StatsSectionBlock = ({ data }) => (
  <section className="py-16">
    <div className="container mx-auto px-6">
      {data.heading && <h2 className="text-3xl font-bold mb-10 text-center text-white">{data.heading}</h2>}
      <StatItems items={data.items || []} />
    </div>
  </section>
);

const FaqSectionBlock = ({ data }) => {
  const [open, setOpen] = React.useState(null);
  const theme = useBlockTheme();
  const themeStyles = makeThemeStyles(theme);
  return (
    <section className="py-16">
      <div className="container mx-auto px-6 max-w-3xl">
        {data.heading && <h2 className={`text-3xl font-bold mb-10 text-center ${themeStyles.text}`}>{data.heading}</h2>}
        <div className="space-y-4">
          {(data.items || []).map((item, i) => (
            <div key={i} className={`rounded-2xl border overflow-hidden ${themeStyles.cardBg} ${themeStyles.cardBorder}`}>
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className={`w-full p-6 text-left font-bold ${themeStyles.text} flex justify-between items-center`}
              >
                {item.question}
                <span className={`transition-transform ${open === i ? 'rotate-45' : ''}`}>+</span>
              </button>
              {open === i && (
                <RichTextContent className={`px-6 pb-6 text-sm max-w-none prose-sm ${theme === 'dark' ? 'text-gray-400 prose prose-invert' : 'text-gray-600 prose'}`} content={item.answer} />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const LogosSectionBlock = ({ data }) => (
  <section className="py-16">
    <div className="container mx-auto px-6">
      {data.heading && <h2 className="text-3xl font-bold mb-10 text-center text-white">{data.heading}</h2>}
      <div className="flex flex-wrap gap-8 justify-center items-center">
        {(data.logos || []).map((logo, i) => (
          <div key={i} className="flex items-center gap-3">
            {logo.logo && (
              <img
                src={getStrapiMedia(logo.logo)}
                alt={logo.title}
                className="h-12 w-auto object-contain"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  </section>
);

const GalleryBlock = ({ data }) => (
  <section className="py-16">
    <div className="container mx-auto px-6">
      {data.heading && <h2 className="text-3xl font-bold mb-10 text-white">{data.heading}</h2>}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {(data.images || []).map((img, i) => (
          <img
            key={i}
            src={getStrapiMedia(img)}
            alt=""
            className="rounded-xl w-full h-64 object-cover"
          />
        ))}
      </div>
    </div>
  </section>
);

const TestimonialsSectionBlock = ({ data }) => {
  const theme = useBlockTheme();
  const themeStyles = makeThemeStyles(theme);
  return (
    <section className="py-16">
      <div className="container mx-auto px-6">
        {data.heading && <h2 className={`text-3xl font-bold mb-10 text-center ${themeStyles.text}`}>{data.heading}</h2>}
        <div className="grid md:grid-cols-3 gap-8">
          {(data.testimonials || []).map((t, i) => (
            <div key={i} className={`p-8 rounded-2xl border ${themeStyles.cardBg} ${themeStyles.cardBorder}`}>
              <p className={`text-sm mb-6 italic ${themeStyles.textMuted}`}>"{t.quote}"</p>
              <div className="flex items-center gap-3">
                {t.avatar && (
                  <img src={getStrapiMedia(t.avatar)} alt={t.name} className="w-10 h-10 rounded-full object-cover" />
                )}
                <div>
                  <div className={`font-bold text-sm ${themeStyles.text}`}>{t.name}</div>
                  {t.role && <div className="text-xs text-gray-500">{t.role}{t.company ? `, ${t.company}` : ''}</div>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const GartnerAwardsBlock = ({ data }) => (
  <section className="py-16">
    <div className="container mx-auto px-6 text-center">
      {data.heading && <h2 className="text-3xl font-bold mb-4 text-white">{data.heading}</h2>}
      {data.description && <p className="text-gray-400 mb-10">{data.description}</p>}
      <CardGrid cards={data.awards || []} columns={3} />
    </div>
  </section>
);

const AboutPreviewBlock = ({ data }) => (
  <section className="py-16">
    <div className="container mx-auto px-6">
      {data.heading && <h2 className="text-3xl font-bold mb-10 text-white">{data.heading}</h2>}
      {data.badgeText && (
        <span className="inline-block px-3 py-1 rounded-full bg-[#00EAEA]/10 text-[#00EAEA] text-xs font-bold mb-6">
          {data.badgeText}
        </span>
      )}
      {data.keyFacts && <CardGrid cards={data.keyFacts} columns={3} />}
      {data.stats && <div className="mt-10"><StatItems items={data.stats} /></div>}
    </div>
  </section>
);

const NewsPreviewBlock = ({ data }) => (
  <section className="py-16">
    <div className="container mx-auto px-6">
      {data.heading && <h2 className="text-3xl font-bold mb-4 text-white">{data.heading}</h2>}
      {data.subheading && <p className="text-gray-400 mb-10">{data.subheading}</p>}
      <p className="text-gray-500 text-sm">Новости загружаются из Strapi (limit: {data.limit || 3}).</p>
    </div>
  </section>
);

const ContactFormBlock = ({ data }) => (
  <section className="py-16">
    <div className="container mx-auto px-6 max-w-3xl">
      {data.heading && <h2 className="text-3xl font-bold mb-8 text-center text-white">{data.heading}</h2>}
      <form className="space-y-4" onSubmit={e => e.preventDefault()}>
        <input type="text" placeholder="Имя" className="w-full rounded-lg px-4 py-3 bg-black/20 border border-white/10 text-white outline-none focus:border-[#00EAEA]" />
        <input type="email" placeholder="Email" className="w-full rounded-lg px-4 py-3 bg-black/20 border border-white/10 text-white outline-none focus:border-[#00EAEA]" />
        <textarea placeholder="Сообщение" rows={4} className="w-full rounded-lg px-4 py-3 bg-black/20 border border-white/10 text-white outline-none focus:border-[#00EAEA]" />
        <button className="w-full bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] text-[#192429] font-bold py-3 rounded-lg">
          {data.submitButtonLabel || 'Отправить'}
        </button>
        {data.privacyText && <p className="text-xs text-center text-gray-500">{data.privacyText}</p>}
      </form>
    </div>
  </section>
);

const NewsletterBlock = ({ data }) => {
  const { locale } = useLocale();
  const [email, setEmail] = useState('');
  const [state, setState] = useState('idle');
  const [errorCode, setErrorCode] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setState('error');
      setErrorCode(400);
      return;
    }

    setState('loading');
    setErrorCode(null);

    try {
      await subscribeToNewsletter({ email: normalizedEmail, locale, source: 'cms-newsletter-block' });
      setState('success');
      setErrorCode(null);
      setEmail('');
    } catch (error) {
      setState('error');
      setErrorCode(getErrorCode(error));
    }
  };

  return (
    <section className="py-16">
      <div className="container mx-auto px-6 text-center max-w-2xl">
        {data.heading && <h2 className="text-3xl font-bold mb-4 text-white">{data.heading}</h2>}
        {data.text && <p className="text-gray-400 mb-8">{data.text}</p>}
        <form className="flex gap-2" onSubmit={handleSubmit}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={data.placeholder || 'Ваш email'}
            disabled={state === 'loading'}
            className="flex-1 rounded-lg px-4 py-3 bg-black/20 border border-white/10 text-white outline-none focus:border-[#00EAEA]"
          />
          <button
            type="submit"
            disabled={state === 'loading'}
            className="px-6 py-3 bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] text-[#192429] font-bold rounded-lg disabled:opacity-70"
          >
            {state === 'loading' ? 'Отправка...' : (data.buttonLabel || 'Подписаться')}
          </button>
        </form>
        {(state === 'success' || errorCode !== null) && (
          <div className="flex items-center justify-center min-h-5 mt-3" aria-live="polite">
            {state === 'success' ? (
              <CheckCircle2 size={18} className="text-emerald-400" />
            ) : (
              <div className="flex items-center gap-2 text-red-300">
                <X size={18} />
                <span className="text-xs font-semibold tracking-[0.2em]">{errorCode}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

const HrManifestoBlock = ({ data }) => (
  <section className="py-16">
    <div className="container mx-auto px-6">
      {data.heading && <h2 className="text-3xl font-bold mb-8 text-white">{data.heading}</h2>}
      {data.body && (
        <RichTextContent className="prose prose-invert max-w-none mb-8" content={data.body} />
      )}
      {data.stats && <StatItems items={data.stats} />}
    </div>
  </section>
);

const BenefitsGridBlock = ({ data }) => (
  <section className="py-16">
    <div className="container mx-auto px-6">
      {data.heading && <h2 className="text-3xl font-bold mb-10 text-center text-white">{data.heading}</h2>}
      <CardGrid cards={data.items || []} columns={3} />
    </div>
  </section>
);

const VacanciesSectionBlock = ({ data }) => (
  <section className="py-16">
    <div className="container mx-auto px-6">
      {data.heading && <h2 className="text-3xl font-bold mb-10 text-center text-white">{data.heading}</h2>}
      <CardGrid cards={data.vacancies || []} columns={2} />
    </div>
  </section>
);

const OfficesSectionBlock = ({ data }) => (
  <section className="py-16">
    <div className="container mx-auto px-6">
      {data.heading && <h2 className="text-3xl font-bold mb-10 text-center text-white">{data.heading}</h2>}
      <CardGrid cards={data.offices || []} columns={3} />
    </div>
  </section>
);

const MapSectionBlock = ({ data }) => (
  <section className="py-16">
    <div className="container mx-auto px-6 text-center">
      {data.heading && <h2 className="text-3xl font-bold mb-4 text-white">{data.heading}</h2>}
      {data.subheading && <p className="text-gray-400 mb-8">{data.subheading}</p>}
    </div>
  </section>
);

const SolutionsTabsBlock = ({ data }) => {
  const [activeTab, setActiveTab] = React.useState('remote');
  return (
    <section className="py-16">
      <div className="container mx-auto px-6">
        {data.heading && <h2 className="text-3xl font-bold mb-10 text-center text-white">{data.heading}</h2>}
        <div className="flex justify-center gap-4 mb-10">
          <button
            onClick={() => setActiveTab('remote')}
            className={`px-6 py-2 rounded-full font-bold text-sm ${activeTab === 'remote' ? 'bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] text-[#192429]' : 'text-gray-400 hover:text-white'}`}
          >
            {data.remoteTabLabel || 'Remote'}
          </button>
          <button
            onClick={() => setActiveTab('data')}
            className={`px-6 py-2 rounded-full font-bold text-sm ${activeTab === 'data' ? 'bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] text-[#192429]' : 'text-gray-400 hover:text-white'}`}
          >
            {data.dataTabLabel || 'Data'}
          </button>
        </div>
        <CardGrid cards={activeTab === 'remote' ? (data.remoteProducts || []) : (data.dataProducts || [])} columns={3} />
        {data.ctaButton && (
          <div className="text-center mt-10">
            <a href={data.ctaButton.url} className="inline-flex items-center px-8 py-3 bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] text-[#192429] font-bold rounded-lg">
              {data.ctaButton.label}
            </a>
          </div>
        )}
      </div>
    </section>
  );
};

// Product-specific blocks
const FeaturesBlock = ({ data }) => (
  <section className="py-16">
    <div className="container mx-auto px-6">
      {data.heading && <h2 className="text-3xl font-bold mb-10 text-white">{data.heading}</h2>}
      <CardGrid cards={data.items || []} columns={3} />
    </div>
  </section>
);

const ArchitectureBlock = ({ data }) => (
  <section className="py-16">
    <div className="container mx-auto px-6">
      {data.heading && <h2 className="text-3xl font-bold mb-10 text-white">{data.heading}</h2>}
      <div className="grid md:grid-cols-4 gap-6">
        {(data.steps || []).map((step, i) => (
          <div key={i} className="text-center">
            <div className="w-12 h-12 rounded-full bg-[#00EAEA]/20 text-[#00EAEA] font-bold flex items-center justify-center mx-auto mb-4">{i + 1}</div>
            <h3 className="font-bold text-white mb-2">{step.title}</h3>
            {step.description && <p className="text-sm text-gray-400">{step.description}</p>}
          </div>
        ))}
      </div>
    </div>
  </section>
);

const PainPointsBlock = ({ data }) => (
  <section className="py-16">
    <div className="container mx-auto px-6">
      {data.heading && <h2 className="text-3xl font-bold mb-10 text-white">{data.heading}</h2>}
      <CardGrid cards={data.items || []} columns={3} />
    </div>
  </section>
);

const DocsLinksBlock = ({ data }) => {
  const theme = useBlockTheme();
  const themeStyles = makeThemeStyles(theme);
  return (
    <section className="py-16">
      <div className="container mx-auto px-6">
        {data.heading && <h2 className={`text-3xl font-bold mb-10 ${themeStyles.text}`}>{data.heading}</h2>}
        <div className="space-y-4">
          {(data.items || []).map((doc, i) => {
            const href = normalizeDocumentHref(doc.url, doc.file);
            const Wrapper = href ? 'a' : 'div';

            return (
              <Wrapper
                key={i}
                href={href || undefined}
                target={typeof doc.url === 'string' && doc.url.trim() ? '_blank' : undefined}
                rel={typeof doc.url === 'string' && doc.url.trim() ? 'noopener noreferrer' : undefined}
                className={`flex items-center justify-between p-4 rounded-xl border ${themeStyles.cardBg} ${themeStyles.cardBorder} hover:border-[#00EAEA] transition-colors`}
              >
                <div className="flex items-center gap-4">
                  <span className="text-xs font-bold px-2 py-1 rounded bg-[#00EAEA]/10 text-[#00EAEA]">{doc.tag || 'DOC'}</span>
                  <span className={`font-bold ${themeStyles.text}`}>{doc.title}</span>
                </div>
                <span className="text-[#00EAEA]">↓</span>
              </Wrapper>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const TrustBlock = ({ data }) => (
  <section className="py-16">
    <div className="container mx-auto px-6">
      {data.heading && <h2 className="text-3xl font-bold mb-8 text-white">{data.heading}</h2>}
      {data.body && (
        <RichTextContent className="prose prose-invert max-w-none mb-8" content={data.body} />
      )}
      {data.badges && <CardGrid cards={data.badges} columns={4} />}
    </div>
  </section>
);

// ─── Component Map ──────────────────────────────────────────

const BLOCK_MAP = {
  'blocks.rich-text': RichTextBlock,
  'blocks.cta-banner': CtaBannerBlock,
  'blocks.cards-grid': CardsGridBlock,
  'blocks.stats-section': StatsSectionBlock,
  'blocks.faq-section': FaqSectionBlock,
  'blocks.logos-section': LogosSectionBlock,
  'blocks.gallery': GalleryBlock,
  'blocks.testimonials-section': TestimonialsSectionBlock,
  'blocks.gartner-awards': GartnerAwardsBlock,
  'blocks.about-preview': AboutPreviewBlock,
  'blocks.news-preview': NewsPreviewBlock,
  'blocks.contact-form': ContactFormBlock,
  'blocks.newsletter': NewsletterBlock,
  'blocks.hr-manifesto': HrManifestoBlock,
  'blocks.benefits-grid': BenefitsGridBlock,
  'blocks.vacancies-section': VacanciesSectionBlock,
  'blocks.offices-section': OfficesSectionBlock,
  'blocks.map-section': MapSectionBlock,
  'blocks.solutions-tabs': SolutionsTabsBlock,
  'product.features': FeaturesBlock,
  'product.architecture': ArchitectureBlock,
  'product.pain-points': PainPointsBlock,
  'product.docs-links': DocsLinksBlock,
  'product.trust-block': TrustBlock,
};

/**
 * Renders a single Strapi dynamic zone block.
 */
export function BlockRenderer({ block }) {
  if (!block || !block.__component) return null;
  const Component = BLOCK_MAP[block.__component];
  if (!Component) {
    console.warn(`No renderer for block: ${block.__component}`);
    return null;
  }
  return <Component data={block} />;
}

/**
 * Renders an array of Strapi dynamic zone blocks.
 */
export function BlocksRenderer({ blocks = [] }) {
  const { theme } = useTheme();
  return (
    <BlockThemeContext.Provider value={theme}>
      {blocks.map((block, i) => (
        <BlockRenderer key={`${block.__component}-${i}`} block={block} />
      ))}
    </BlockThemeContext.Provider>
  );
}

export default BlockRenderer;
