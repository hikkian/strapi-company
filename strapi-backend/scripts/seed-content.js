#!/usr/bin/env node
/**
 * Company CMS — Content Seed Script
 * Fills all pages and collections with realistic Company content
 * 
 * Usage: node scripts/seed-content.js
 */

const { readStrapiAdminConfig } = require('../../scripts/lib/strapi-admin');

const { url: STRAPI, email: ADMIN_EMAIL, password: ADMIN_PASSWORD } = readStrapiAdminConfig({
  defaultUrl: 'http://localhost:1337',
});

let JWT = '';

// ── helpers ──────────────────────────────────────────────
async function login() {
  const res = await fetch(`${STRAPI}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  const json = await res.json();
  if (!json.data?.token) throw new Error('Login failed: ' + JSON.stringify(json));
  JWT = json.data.token;
  console.log('✅ Logged in');
}

async function api(method, path, body) {
  const opts = {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${JWT}`,
    },
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${STRAPI}${path}`, opts);
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = text; }
  if (!res.ok) {
    console.error(`  ❌ ${method} ${path} → ${res.status}`);
    console.error('  ', JSON.stringify(json).slice(0, 500));
  }
  return { ok: res.ok, status: res.status, data: json };
}

// Map of plural API names to Strapi UIDs
const SINGLE_TYPE_UIDS = {
  'header': 'api::header.header',
  'footer': 'api::footer.footer',
  'home-page': 'api::home-page.home-page',
  'products-page': 'api::products-page.products-page',
  'cases-page': 'api::cases-page.cases-page',
  'library-page': 'api::library-page.library-page',
  'media-page': 'api::media-page.media-page',
  'about-page': 'api::about-page.about-page',
  'contacts-page': 'api::contacts-page.contacts-page',
  'not-found-page': 'api::not-found-page.not-found-page',
};

const COLLECTION_UIDS = {
  'products': 'api::product.product',
  'media-posts': 'api::media-post.media-post',
  'testimonials': 'api::testimonial.testimonial',
  'client-logos': 'api::client-logo.client-logo',
  'offices': 'api::office.office',
  'vacancies': 'api::vacancy.vacancy',
  'case-taxonomies': 'api::case-taxonomy.case-taxonomy',
  'cases': 'api::case.case',
  'library-resources': 'api::library-resource.library-resource',
};

// Strapi v5 Content Manager API for single types
async function putSingle(name, data) {
  const uid = SINGLE_TYPE_UIDS[name];
  // First get the document
  const existing = await api('GET', `/content-manager/single-types/${uid}`);
  const docId = existing.data?.data?.documentId;
  
  // Use PUT on the content-manager endpoint
  const r = await api('PUT', `/content-manager/single-types/${uid}`, data);
  if (r.ok) {
    // Now publish it
    const publishDocId = r.data?.data?.documentId || docId;
    if (publishDocId) {
      const pub = await api('POST', `/content-manager/single-types/${uid}/actions/publish`, {
        documentId: publishDocId,
      });
      if (pub.ok) console.log(`  ✅ Updated & published ${name}`);
      else console.log(`  ⚠️  Updated ${name} but publish failed`);
    }
  }
  return r;
}

// For collection types
async function createEntry(pluralName, data) {
  const uid = COLLECTION_UIDS[pluralName];
  const r = await api('POST', `/content-manager/collection-types/${uid}`, data);
  if (r.ok) {
    const label = data.title || data.name || data.clientName || '(unnamed)';
    // Auto-publish
    const docId = r.data?.data?.documentId;
    if (docId) {
      await api('POST', `/content-manager/collection-types/${uid}/${docId}/actions/publish`);
    }
    console.log(`  ✅ Created & published: ${label}`);
  }
  return r;
}

async function deleteAllEntries(pluralName) {
  const uid = COLLECTION_UIDS[pluralName];
  // Use content-manager to list entries
  const r = await api('GET', `/content-manager/collection-types/${uid}?page=1&pageSize=100`);
  const results = r.data?.results || r.data?.data || [];
  if (results.length) {
    for (const entry of results) {
      await api('DELETE', `/content-manager/collection-types/${uid}/${entry.documentId}`);
    }
    console.log(`  🗑️  Deleted ${results.length} existing ${pluralName}`);
  }
}

// ── CONTENT DATA ─────────────────────────────────────────

// ── HOME PAGE ────────────────────────────────────────────
const header = {
  navLinks: [
    { label: 'Главная', url: '/' },
    { label: 'Продукты', url: '/products' },
    { label: 'Кейсы', url: '/cases' },
    { label: 'Библиотека', url: '/library' },
    { label: 'О компании', url: '/about' },
    { label: 'Медиа', url: '/media' },
  ],
  contactsButton: { label: 'Связаться', url: '/contacts' },
};

const footer = {
  description: 'Мастер-дистрибьютор Citrix & Informatica в Казахстане и Центральной Азии.',
  socialLinks: [
    { label: 'In', url: 'https://www.linkedin.com', isExternal: true },
    { label: 'Fb', url: 'https://www.facebook.com', isExternal: true },
  ],
  productsTitle: 'Продукты',
  productsLinks: [
    { label: 'Citrix Workspace', url: '/products/citrix-workspace' },
    { label: 'Informatica IDMC', url: '/products/informatica-idmc' },
    { label: 'Selena AI', url: '/products/selena-ai' },
    { label: 'KMS Lighthouse', url: '/products/kms-lighthouse' },
    { label: 'Nice Actimize', url: '/products/nice-actimize' },
  ],
  companyTitle: 'Компания',
  companyLinks: [
    { label: 'О нас', url: '/about' },
    { label: 'Кейсы', url: '/cases' },
    { label: 'Библиотека', url: '/library' },
    { label: 'Карьера', url: '/about' },
    { label: 'Медиа и Новости', url: '/media' },
  ],
  contactsTitle: 'Контакты',
  address: 'г. Алматы, пр. Аль–Фараби 15 к4в, БЦ «Нурлы-Тау», 17 этаж',
  phone: '+7 (771) 333 30 09',
  email: 'support@company.local',
  bottomText: '© 2026 ТОО "DeoniX". Все права защищены.',
  policyLink: { label: 'Политика конфиденциальности', url: '/page/privacy-policy' },
  termsLink: { label: 'Пользовательское соглашение', url: '/page/terms-of-use' },
};

const homePage = {
  seo: {
    metaTitle: 'Company — IT-дистрибьютор Citrix и Informatica в Центральной Азии',
    metaDescription: 'Company — авторизованный IT-дистрибьютор мирового класса. Решения Citrix для удалённой работы и Informatica для управления данными в Казахстане, Узбекистане и Азербайджане.',
    noIndex: false,
    noFollow: false,
  },
  hero: {
    badgeText: 'IT-ДИСТРИБЬЮТОР №1 В ЦЕНТРАЛЬНОЙ АЗИИ',
    titlePrimary: 'Технологии мирового уровня,',
    titleAccent: 'для вашего бизнеса',
    title: 'Технологии мирового уровня, для вашего бизнеса',
    subtitle: 'Company — авторизованный дистрибьютор Citrix и Informatica. Мы обеспечиваем предприятия Центральной Азии передовыми решениями для безопасной удалённой работы и интеллектуального управления данными.',
    primaryCta: { label: 'Смотреть решения', url: '/products' },
    secondaryCta: { label: 'Связаться с нами', url: '/contacts' },
  },
  client_logos: {
    heading: 'Нам доверяют лидеры рынка',
    logos: [
      { title: 'Kaspi Bank' },
      { title: 'Halyk Bank' },
      { title: 'КазМунайГаз' },
      { title: 'Air Astana' },
      { title: 'Казахтелеком' },
      { title: 'КЕГОК' },
      { title: 'Тенгизшевройл' },
      { title: 'БТА Банк' },
    ],
  },
  solutionsButton: { label: 'Все решения', url: '/products' },
  awards: {
    heading: 'Мировое признание',
    description: 'Наши вендоры — лидеры по оценкам ведущих аналитических агентств мира',
    awards: [
      { title: 'Gartner Magic Quadrant — Leader в DaaS 2024' },
      { title: 'Gartner Magic Quadrant — Leader в Data Integration 2024' },
      { title: 'Forrester Wave — Leader в VDI & DaaS 2024' },
      { title: 'IDC MarketScape — Leader в Cloud Management 2024' },
    ],
  },
  stats: {
    heading: 'Company в цифрах',
    items: [
      { value: '15+', label: 'Лет на рынке Центральной Азии' },
      { value: '500+', label: 'Успешных внедрений' },
      { value: '99.9%', label: 'Uptime инфраструктуры клиентов' },
      { value: '24/7', label: 'Техническая поддержка' },
    ],
  },
  testimonials: {
    heading: 'Что говорят наши клиенты',
    testimonials: [
      {
        title: 'Аскар Жумагалиев',
        text: 'Благодаря Company и Citrix мы перевели 3000+ сотрудников на удалённую работу за 2 недели. Производительность не только сохранилась, но и выросла на 15%.',
      },
      {
        title: 'Мария Козлова',
        text: 'Informatica IDMC помогла нам консолидировать данные из 12 источников в единое хранилище. Время подготовки отчётности сократилось с 5 дней до 4 часов.',
      },
      {
        title: 'Бахытжан Саурамбаев',
        text: 'Команда Company — настоящие эксперты. Они не просто поставляют ПО, а глубоко погружаются в наши бизнес-процессы и предлагают оптимальные решения.',
      },
    ],
  },
  geography: {
    heading: 'География присутствия',
    subheading: 'Company обеспечивает покрытие в ключевых регионах Центральной Азии и Кавказа',
  },
  about_preview: {
    badgeText: 'О КОМПАНИИ',
    heading: 'Company — мост между мировыми технологиями и бизнесом Центральной Азии',
    keyFactsHeading: 'Ключевые факты',
    keyFacts: [
      { title: 'Авторизованный дистрибьютор Citrix и Informatica' },
      { title: 'Присутствие в Казахстане, Узбекистане, Азербайджане' },
      { title: 'Полный цикл: консалтинг → внедрение → поддержка' },
      { title: 'Сертифицированная команда инженеров' },
    ],
    stats: [
      { value: '15+', label: 'Лет опыта' },
      { value: '200+', label: 'Клиентов' },
      { value: '50+', label: 'Инженеров' },
    ],
    partnerBadgesHeading: 'Признание вендоров',
    partnerBadgesDescription: 'Мы регулярно подтверждаем высшие партнерские статусы.',
    partnerBadges: [
      { title: 'Citrix Platinum Partner' },
      { title: 'Informatica Gold Partner' },
      { title: 'Microsoft Gold Partner' },
    ],
  },
  news: {
    heading: 'Новости и события',
    subheading: 'Следите за обновлениями из мира IT-дистрибуции',
    ctaButton: { label: 'Все новости', url: '/media' },
  },
  contact_form: {
    heading: 'Свяжитесь с нами',
    phone: '+7 (727) 356-78-90',
    email: 'support@company.local',
    submitButtonLabel: 'Отправить заявку',
    privacyText: 'Нажимая кнопку, вы соглашаетесь с политикой конфиденциальности и обработкой персональных данных',
    phoneLabel: 'Телефон',
    emailLabel: 'Email',
    nameLabel: 'Имя',
    namePlaceholder: 'Ваше имя',
    phonePlaceholder: '+7 (___) ___-__-__',
    emailPlaceholder: 'your@email.com',
    directionLabel: 'Направление',
    directionPlaceholder: 'Выберите направление',
    topicLabel: 'Тема обращения',
    topicPlaceholder: 'Выберите тему',
    messageLabel: 'Сообщение',
    messagePlaceholder: 'Расскажите о вашей задаче...',
    topicOptions: [
      { label: 'Консультация по Citrix' },
      { label: 'Консультация по Informatica' },
      { label: 'Запрос демо' },
      { label: 'Техническая поддержка' },
      { label: 'Партнёрство' },
      { label: 'Другое' },
    ],
  },
};

// ── PRODUCTS PAGE ────────────────────────────────────────
const productsPage = {
  seo: {
    metaTitle: 'Продукты и решения — Company',
    metaDescription: 'Решения Citrix для удалённой работы и Informatica для управления данными. Виртуальные рабочие столы, Zero Trust, интеграция данных, MDM и Data Quality.',
    noIndex: false, noFollow: false,
  },
  hero: {
    badgeText: 'КАТАЛОГ РЕШЕНИЙ',
    breadcrumb: 'Главная / Продукты',
    title: 'Продукты и решения, мирового класса',
    subtitle: 'Мы предлагаем проверенные технологии от лидеров рынка — Citrix и Informatica. Каждое решение адаптировано под потребности бизнеса Центральной Азии.',
    primaryCta: { label: 'Запросить демо', url: '/contacts' },
    secondaryCta: { label: 'Скачать каталог', url: '/library' },
  },
  solutions: {
    heading: 'Направления',
    remoteTabLabel: 'Удалённая работа',
    dataTabLabel: 'Data & AI Аналитика',
    remoteProducts: [
      { title: 'Citrix DaaS', text: 'Виртуальные рабочие столы из облака', linkUrl: '/products/citrix-daas' },
      { title: 'Citrix Secure Private Access', text: 'Zero Trust доступ без VPN', linkUrl: '/products/citrix-secure-private-access' },
      { title: 'Citrix Workspace', text: 'Единое рабочее пространство', linkUrl: '/products/citrix-workspace' },
    ],
    dataProducts: [
      { title: 'Informatica IDMC', text: 'Платформа управления данными', linkUrl: '/products/informatica-idmc' },
      { title: 'Informatica MDM', text: 'Master Data Management', linkUrl: '/products/informatica-mdm' },
      { title: 'Informatica Data Quality', text: 'Качество данных с AI', linkUrl: '/products/informatica-data-quality' },
    ],
    ctaButton: { label: 'Запросить демо', url: '/contacts' },
  },
  products_grid: {
    heading: 'Все продукты',
    subheading: 'Полный каталог решений для цифровой трансформации',
    columns: 3,
    cards: [
      { title: 'Citrix DaaS', text: 'Виртуальные рабочие столы и приложения как сервис. Работайте из любой точки мира.' },
      { title: 'Citrix Secure Private Access', text: 'Zero Trust Network Access — защита приложений без VPN-инфраструктуры.' },
      { title: 'Citrix Workspace', text: 'Единое цифровое рабочее пространство с SSO и микроприложениями.' },
      { title: 'Informatica IDMC', text: 'Облачная платформа для интеграции, каталогизации и governance данных.' },
      { title: 'Informatica MDM', text: 'Управление мастер-данными — единый источник правды для бизнеса.' },
      { title: 'Informatica Data Quality', text: 'AI-powered профилирование, стандартизация и дедупликация данных.' },
    ],
  },
  awards: {
    heading: 'Признание индустрии',
    description: 'Citrix и Informatica — лидеры по оценкам Gartner, Forrester и IDC',
    awards: [
      { title: 'Gartner Leader — DaaS 2024' },
      { title: 'Gartner Leader — Data Integration 2024' },
      { title: 'Forrester Leader — VDI 2024' },
    ],
  },
  stats: {
    heading: 'Почему выбирают нас',
    items: [
      { value: '6', label: 'Продуктовых линеек' },
      { value: '500+', label: 'Внедрений' },
      { value: '99.9%', label: 'Uptime SLA' },
      { value: '<4ч', label: 'Время реакции поддержки' },
    ],
  },
  cta: {
    heading: 'Готовы к цифровой трансформации?',
    description: 'Наши эксперты помогут подобрать оптимальное решение для вашего бизнеса. Запросите бесплатную консультацию.',
    button: { label: 'Запросить консультацию', url: '/contacts' },
    variant: 'gradient',
  },
  logos: {
    heading: 'Наши клиенты',
    logos: [
      { title: 'Kaspi Bank' },
      { title: 'Halyk Bank' },
      { title: 'Air Astana' },
      { title: 'КазМунайГаз' },
      { title: 'Казахтелеком' },
    ],
  },
  settings: {
    showNewsletter: false,
    showCta: false,
    ctaButtonLabel: 'Получить консультацию',
    ctaButtonUrl: '/contacts',
  },
};

// ── CASES PAGE ───────────────────────────────────────────
const casesPage = {
  pageName: 'Кейсы',
  hero: {
    badgeText: 'ПОРТФОЛИО',
    title: 'Кейсы и проекты, которыми мы гордимся',
    subtitle: 'Каждый проект — это глубокое погружение в бизнес-процессы клиента и выверенное внедрение технологий. Вот некоторые из наших историй успеха.',
    primaryCta: { label: 'Обсудить проект', url: '/contacts' },
  },
  industryLabel: 'Индустрия',
  solutionLabel: 'Решение',
  productLabel: 'Продукт',
  allItemsLabel: 'Все',
  emptyStateTitle: 'Кейсы скоро появятся',
  emptyStateDescription: 'Добавьте первый кейс и назначьте ему подкатегории, чтобы он появился в каталоге.',
  openCaseLabel: 'Открыть кейс',
  shareTitle: 'Поделиться кейсом',
  shareButtons: [
    { platform: 'facebook', url: '' },
    { platform: 'linkedin', url: '' },
    { platform: 'x', url: '' },
    { platform: 'copy', url: '' },
  ],
  caseNotFoundTitle: 'Кейс не найден',
  metaEmptyLabel: 'Не указано',
  videoLinkLabel: 'Смотреть видео',
  awardLinkLabel: 'Перейти по ссылке',
  shareCopiedToast: 'Ссылка скопирована!',
  cta: {
    heading: 'У вас похожая задача?',
    description: 'Расскажите нам о вашем проекте — мы предложим оптимальное решение на базе Citrix или Informatica.',
    button: { label: 'Обсудить проект', url: '/contacts' },
    variant: 'gradient',
  },
};

const mediaShareButtons = [
  { platform: 'facebook', url: '' },
    { platform: 'linkedin', url: '' },
  { platform: 'x', url: '' },
  { platform: 'copy', url: '' },
];

// ── LIBRARY PAGE ─────────────────────────────────────────
const libraryPage = {
  seo: {
    metaTitle: 'Библиотека ресурсов — Company',
    metaDescription: 'Технические документы, гайды, white papers и вебинары по продуктам Citrix и Informatica.',
    noIndex: false, noFollow: false,
  },
  hero: {
    badgeText: 'БАЗА ЗНАНИЙ',
    breadcrumb: 'Главная / Библиотека',
    title: 'Библиотека ресурсов, для вашего роста',
    subtitle: 'White papers, технические руководства, записи вебинаров и презентации. Всё, что нужно для принятия обоснованных технологических решений.',
    primaryCta: { label: 'Смотреть ресурсы', url: '#resources' },
  },
  resources_grid: {
    heading: 'Полезные материалы',
    subheading: 'Скачивайте документы и изучайте лучшие практики',
    columns: 3,
    cards: [
      { title: 'Citrix DaaS: Руководство по внедрению', text: 'Пошаговый гайд по развёртыванию виртуальных рабочих столов в облаке. PDF, 24 стр.' },
      { title: 'Informatica IDMC: Обзор платформы', text: 'Подробный обзор возможностей облачной платформы управления данными. PDF, 18 стр.' },
      { title: 'Zero Trust: Белая книга', text: 'Как построить архитектуру Zero Trust с Citrix Secure Private Access. PDF, 32 стр.' },
      { title: 'Data Governance: Лучшие практики', text: 'Фреймворк управления данными для предприятий Центральной Азии. PDF, 20 стр.' },
      { title: 'ROI калькулятор: Citrix DaaS', text: 'Рассчитайте экономический эффект от перехода на виртуальные рабочие столы. XLS.' },
      { title: 'Вебинар: Citrix + Informatica', text: 'Запись вебинара о синергии решений для цифровой трансформации. Видео, 45 мин.' },
    ],
  },
  cta: {
    heading: 'Нужна консультация эксперта?',
    description: 'Наши специалисты помогут подобрать материалы и решения под ваши задачи.',
    button: { label: 'Связаться', url: '/contacts' },
    variant: 'gradient',
  },
  newsletter: {
    heading: 'Подпишитесь на рассылку',
    text: 'Получайте свежие материалы, обзоры продуктов и приглашения на вебинары прямо в почту.',
    buttonLabel: 'Подписаться',
    placeholder: 'Ваш email',
  },
  settings: {
    showNewsletter: false,
    showCta: false,
  },
};

// ── MEDIA PAGE ───────────────────────────────────────────
const mediaPage = {
  pageName: 'Медиа',
  hero: {
    badgeText: 'МЕДИА',
    titlePrimary: 'Новости и события,',
    titleAccent: 'Company',
    subtitle: 'Следите за новостями IT-индустрии, обновлениями продуктов и мероприятиями Company в Центральной Азии.',
  },
  postsFeed: {
    allCategoryLabel: 'Все материалы',
    featuredBadge: 'Главное',
    readMoreLabel: 'Читать полностью',
    loadMoreLabel: 'Загрузить ещё',
    emptyStateText: 'Статьи скоро появятся',
    initialItemsCount: 6,
    showFeaturedCard: true,
  },
  shareTitle: 'Поделиться',
  shareButtons: mediaShareButtons,
  shareCopiedToast: 'Ссылка скопирована!',
  socialCta: {
    heading: 'Будьте в курсе IT-трендов',
    description: 'Подписывайтесь на наши аккаунты в соцсетях',
    links: [
      { network: 'linkedin', label: 'LinkedIn', url: 'https://linkedin.com/company/company' },
      { network: 'instagram', label: 'Instagram', url: 'https://instagram.com/company' },
      { network: 'telegram', label: 'Telegram', url: 'https://t.me/company' },
      { network: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/@company' },
    ],
  },
};

// ── ABOUT PAGE ───────────────────────────────────────────
const aboutPage = {
  seo: {
    metaTitle: 'О компании Company — IT-дистрибьютор',
    metaDescription: 'Company — ведущий IT-дистрибьютор Citrix и Informatica в Центральной Азии. 15+ лет опыта, 500+ проектов, 50+ инженеров.',
    noIndex: false, noFollow: false,
  },
  hero: {
    badgeText: 'О КОМПАНИИ',
    breadcrumb: 'Главная / О компании',
    title: 'Company, ваш технологический партнёр',
    subtitle: 'Мы строим мост между мировыми IT-технологиями и бизнесом Центральной Азии. С 2009 года помогаем предприятиям внедрять передовые решения для удалённой работы и управления данными.',
    primaryCta: { label: 'Наши решения', url: '/products' },
    secondaryCta: { label: 'Связаться', url: '/contacts' },
  },
  about_info: {
    badgeText: 'НАША МИССИЯ',
    heading: 'Делаем мировые технологии доступными для бизнеса Центральной Азии',
    keyFacts: [
      { title: 'Авторизованный дистрибьютор Citrix и Informatica' },
      { title: 'Полный цикл: консалтинг → проектирование → внедрение → поддержка' },
      { title: 'Локальная экспертиза с международными стандартами' },
      { title: 'Собственный учебный центр и лаборатория тестирования' },
      { title: 'Присутствие в 3 странах: Казахстан, Узбекистан, Азербайджан' },
    ],
    stats: [
      { value: '15+', label: 'Лет на рынке' },
      { value: '500+', label: 'Проектов' },
      { value: '200+', label: 'Клиентов' },
      { value: '50+', label: 'Инженеров' },
    ],
    partnerBadges: [
      { title: 'Citrix Platinum Partner' },
      { title: 'Informatica Gold Partner' },
      { title: 'Microsoft Gold Partner' },
      { title: 'VMware Advanced Partner' },
    ],
  },
  stats: {
    heading: 'Компания в цифрах',
    items: [
      { value: '15+', label: 'Лет опыта' },
      { value: '500+', label: 'Внедрений' },
      { value: '200+', label: 'Клиентов' },
      { value: '50+', label: 'Инженеров' },
      { value: '3', label: 'Страны присутствия' },
      { value: '24/7', label: 'Поддержка' },
    ],
  },
  benefits: {
    heading: 'Почему выбирают Company',
    items: [
      { title: 'Глубокая экспертиза', text: 'Наша команда сертифицирована Citrix и Informatica на высшем уровне. Мы не просто продаём — мы внедряем и поддерживаем.' },
      { title: 'Локальное присутствие', text: 'Офисы в Алматы, Ташкенте и Баку. Мы рядом с клиентом и понимаем специфику региона.' },
      { title: 'Полный цикл услуг', text: 'От аудита текущей инфраструктуры до внедрения, обучения персонала и круглосуточной поддержки.' },
      { title: 'Проверенные решения', text: 'Работаем только с мировыми лидерами — Citrix и Informatica, признанными Gartner и Forrester.' },
      { title: 'Быстрый старт', text: 'Типовой проект внедрения Citrix DaaS — от 2 недель. Informatica IDMC — от 4 недель.' },
      { title: 'Гибкое лицензирование', text: 'Помогаем оптимизировать затраты на лицензии: подписка, бессрочная, гибридные модели.' },
    ],
  },
  hr_manifesto: {
    heading: 'Наша команда — наше главное преимущество',
    body: '<p>В Company мы верим, что технологии создаются людьми для людей. Наша команда — это 50+ инженеров, архитекторов и консультантов с глубокой экспертизой в Citrix и Informatica.</p><p>Мы инвестируем в развитие каждого сотрудника: регулярные сертификации, участие в международных конференциях, внутренние хакатоны и менторинг. Создаём среду, где каждый может расти и приносить реальную пользу клиентам.</p>',
    stats: [
      { value: '50+', label: 'Инженеров' },
      { value: '100+', label: 'Сертификаций' },
      { value: '95%', label: 'Retention rate' },
    ],
  },
  vacancies: {
    heading: 'Присоединяйтесь к команде',
    vacancies: [
      { title: 'Senior Citrix Engineer', text: 'Проектирование и внедрение Citrix DaaS/CVAD для enterprise-клиентов. Опыт от 5 лет. Алматы / удалённо.' },
      { title: 'Informatica Data Engineer', text: 'Работа с Informatica IDMC, ETL-процессы, интеграция данных. Опыт от 3 лет. Алматы.' },
      { title: 'Pre-Sales Consultant', text: 'Техническое пресейл: демонстрации, POC, подготовка предложений. Citrix/Informatica. Алматы / Ташкент.' },
    ],
  },
  gallery: {
    heading: 'Жизнь в Company',
  },
  cta: {
    heading: 'Хотите стать частью команды?',
    description: 'Мы всегда ищем талантливых специалистов. Отправьте своё резюме или свяжитесь с нами для обсуждения возможностей.',
    button: { label: 'Отправить резюме', url: '/contacts' },
    variant: 'gradient',
  },
  settings: {
    showNewsletter: false,
    showCta: false,
  },
};

// ── CONTACTS PAGE ────────────────────────────────────────
const contactsPage = {
  seo: {
    metaTitle: 'Контакты — Company',
    metaDescription: 'Свяжитесь с Company: офисы в Алматы, Ташкенте и Баку. Телефон, email, форма обратной связи.',
    noIndex: false, noFollow: false,
  },
  hero: {
    badgeText: 'КОНТАКТЫ',
    breadcrumb: 'Главная / Контакты',
    title: 'Свяжитесь с нами, мы на связи',
    subtitle: 'Готовы ответить на ваши вопросы и помочь с выбором оптимального решения. Один из наших офисов наверняка рядом с вами.',
    primaryCta: { label: 'Написать нам', url: '#contact-form' },
  },
  offices: {
    heading: 'Наши офисы',
    offices: [
      { title: 'Алматы (Главный офис)', text: 'ул. Желтоксан 115, БЦ «Алатау», 7 этаж\nТел: +7 (727) 356-78-90\nEmail: almaty@company.local' },
      { title: 'Нур-Султан', text: 'пр. Мәңгілік Ел 55/20, БЦ «Talan Towers», 12 этаж\nТел: +7 (717) 269-45-12\nEmail: support@company.local' },
      { title: 'Ташкент', text: 'ул. Амира Темура 65, БЦ «IT Park», 5 этаж\nТел: +998 71 200-34-56\nEmail: tashkent@company.local' },
      { title: 'Баку', text: 'пр. Гейдара Алиева 120, Azure Business Center, 8 этаж\nТел: +994 12 565-78-90\nEmail: baku@company.local' },
    ],
  },
  contact_form: {
    heading: 'Отправьте заявку',
    address: 'Казахстан, г. Алматы, ул. Желтоксан 115, БЦ «Алатау», 7 этаж',
    phone: '+7 (727) 356-78-90',
    email: 'support@company.local',
    submitButtonLabel: 'Отправить заявку',
    privacyText: 'Нажимая кнопку, вы соглашаетесь с политикой конфиденциальности и обработкой персональных данных',
    directionLabel: 'Направление',
    directionPlaceholder: 'Выберите направление',
    topicOptions: [
      { label: 'Консультация по Citrix' },
      { label: 'Консультация по Informatica' },
      { label: 'Запрос демо' },
      { label: 'Техническая поддержка' },
      { label: 'Партнёрство' },
      { label: 'Другое' },
    ],
  },
  map: {
    heading: 'Найдите нас на карте',
    subheading: 'Офисы Company в Центральной Азии и на Кавказе',
  },
  faq: {
    heading: 'Часто задаваемые вопросы',
    items: [
      { question: 'Как быстро вы отвечаете на запросы?', answer: '<p>Мы стремимся ответить на все запросы в течение 2 рабочих часов. Для срочных вопросов доступна горячая линия: +7 (727) 356-78-90.</p>' },
      { question: 'Работаете ли вы с компаниями за пределами Казахстана?', answer: '<p>Да, у нас есть офисы в Узбекистане и Азербайджане. Мы также работаем с клиентами в Кыргызстане, Таджикистане и Туркменистане удалённо.</p>' },
      { question: 'Можно ли получить демо продуктов?', answer: '<p>Конечно! Мы проводим персонализированные демонстрации Citrix и Informatica. Заполните форму выше или позвоните нам, и мы организуем демо в течение недели.</p>' },
      { question: 'Есть ли у вас техническая поддержка?', answer: '<p>Да, мы предоставляем поддержку 24/7 для критичных инцидентов и в рабочее время (9:00–18:00) для стандартных запросов. SLA — от 4 часов в зависимости от тарифа.</p>' },
      { question: 'Какие модели лицензирования вы предлагаете?', answer: '<p>Мы предлагаем подписочные (annual/monthly), бессрочные (perpetual) и гибридные модели лицензирования. Наши специалисты помогут подобрать оптимальный вариант под ваш бюджет.</p>' },
    ],
  },
  settings: {
    showNewsletter: false,
    showCta: false,
  },
};

const notFoundPage = {
  pageName: '404',
  statusLabel: 'Страница не найдена',
  title: 'Похоже, вы свернули не туда',
  description: 'Запрошенная страница не существует, была перемещена или временно недоступна. Перейдите на главную или откройте каталог решений.',
  primaryButton: {
    label: 'На главную',
    url: '/',
  },
  secondaryButton: {
    label: 'Смотреть продукты',
    url: '/products',
  },
  contactsLink: {
    label: 'Связаться с нами',
    url: '/contacts',
  },
  aboutLink: {
    label: 'О компании',
    url: '/about',
  },
  emailLabel: 'Написать на email',
  supportEmail: 'support@company.local',
};

// ── PRODUCTS (Collection) ────────────────────────────────
const products = [
  {
    title: 'Citrix DaaS',
    slug: 'citrix-daas',
    tagline: 'Desktop as a Service',
    excerpt: 'Виртуальные рабочие столы и приложения как сервис. Безопасный доступ к корпоративным ресурсам с любого устройства, в любой точке мира. Полностью управляемая облачная служба Citrix.',
    category: 'remote-work',
    themeColor: 'teal',
    order: 1,
    stats: [
      { value: '99.99%', label: 'SLA uptime' },
      { value: '40%', label: 'Снижение затрат' },
      { value: '<2мин', label: 'Время подключения' },
    ],
    sections: [
      {
        __component: 'product.pain-points',
        heading: 'Какие проблемы решает Citrix DaaS?',
        items: [
          { title: 'Сложность управления VDI on-premise', text: 'Своя инфраструктура VDI требует значительных капитальных затрат, команды администраторов и постоянного обновления оборудования.' },
          { title: 'Безопасность удалённого доступа', text: 'VPN-подключения создают узкие места в безопасности. Данные передаются на устройства пользователей, увеличивая риск утечек.' },
          { title: 'Масштабирование', text: 'Быстрое увеличение количества удалённых пользователей требует закупки нового оборудования и долгого развёртывания.' },
        ],
      },
      {
        __component: 'product.features',
        heading: 'Ключевые возможности',
        items: [
          { title: 'Multi-Cloud Ready', text: 'Развёртывание на Azure, AWS, GCP или on-premise. Единая панель управления для всех сред.' },
          { title: 'HDX Protocol', text: 'Запатентованный протокол Citrix HDX обеспечивает отличный UX даже на медленных каналах (от 256 Kbps).' },
          { title: 'App Protection', text: 'Защита от кейлоггеров и скриншотов. Данные никогда не покидают дата-центр.' },
          { title: 'Autoscale', text: 'Автоматическое масштабирование ресурсов в зависимости от нагрузки. Экономия до 40% на ресурсах.' },
        ],
      },
      {
        __component: 'product.architecture',
        heading: 'Как это работает',
        steps: [
          { title: 'Подключение', text: 'Пользователь входит через Citrix Workspace с любого устройства — ноутбук, планшет, тонкий клиент.' },
          { title: 'Аутентификация', text: 'Многофакторная аутентификация, SSO и адаптивный доступ на основе контекста (геолокация, устройство, время).' },
          { title: 'Доставка', text: 'HDX протокол передаёт только пиксели экрана. Данные остаются в дата-центре или облаке.' },
          { title: 'Работа', text: 'Пользователь работает с привычными приложениями Windows в полноэкранном режиме с нативной производительностью.' },
        ],
      },
      {
        __component: 'product.trust-block',
        heading: 'Почему выбирают Citrix DaaS',
        body: '<p>Citrix DaaS — единственное решение, получившее статус <strong>Leader</strong> в Gartner Magic Quadrant для DaaS 7 лет подряд. Более 400 000 организаций по всему миру доверяют Citrix доставку виртуальных рабочих столов.</p>',
        badges: [
          { title: 'Gartner Leader 2024' },
          { title: 'Forrester Leader 2024' },
          { title: 'CSA STAR Level 2' },
        ],
      },
    ],
  },
  {
    title: 'Citrix Secure Private Access',
    slug: 'citrix-secure-private-access',
    tagline: 'Zero Trust Network Access',
    excerpt: 'Безопасный доступ к веб-приложениям, SaaS и внутренним ресурсам без VPN. Адаптивная политика безопасности на основе контекста пользователя.',
    category: 'security',
    themeColor: 'purple',
    order: 2,
    stats: [
      { value: 'Zero Trust', label: 'Архитектура' },
      { value: '0', label: 'VPN-зависимостей' },
      { value: '< 50мс', label: 'Latency добавка' },
    ],
    sections: [
      {
        __component: 'product.pain-points',
        heading: 'Проблемы традиционного VPN',
        items: [
          { title: 'VPN — слабое звено', text: 'VPN даёт полный сетевой доступ. Если учётные данные скомпрометированы — злоумышленник получает доступ ко всей сети.' },
          { title: 'Плохой UX', text: 'VPN-клиенты медленные, разрывают соединение, конфликтуют с приложениями. Пользователи обходят защиту.' },
          { title: 'Нет granular контроля', text: 'Невозможно настроить различные политики доступа для разных приложений и пользователей.' },
        ],
      },
      {
        __component: 'product.features',
        heading: 'Возможности Secure Private Access',
        items: [
          { title: 'Zero Trust Access', text: 'Доступ только к конкретным приложениям, а не ко всей сети. Верификация при каждом запросе.' },
          { title: 'Adaptive Authentication', text: 'Политики доступа на основе контекста: устройство, геолокация, время, поведение пользователя.' },
          { title: 'Browser Isolation', text: 'Веб-приложения рендерятся на сервере — на устройство передаются только пиксели.' },
          { title: 'DLP Controls', text: 'Запрет копирования, печати, скачивания. Watermarking на экране для защиты от утечек.' },
        ],
      },
    ],
  },
  {
    title: 'Citrix Workspace',
    slug: 'citrix-workspace',
    tagline: 'Unified Digital Workspace',
    excerpt: 'Единое цифровое рабочее пространство: все приложения, данные и сервисы — в одном интерфейсе. SSO, микроприложения, AI-powered workflow.',
    category: 'remote-work',
    themeColor: 'green',
    order: 3,
    stats: [
      { value: 'SSO', label: 'Единый вход' },
      { value: '1', label: 'Интерфейс для всего' },
      { value: '30+', label: 'Интеграций' },
    ],
    sections: [
      {
        __component: 'product.features',
        heading: 'Возможности Citrix Workspace',
        items: [
          { title: 'Single Sign-On', text: 'Один пароль для всех приложений — SaaS, web, виртуальных десктопов и мобильных.' },
          { title: 'Microapps', text: 'Автоматизация рутинных задач через микроприложения. Согласование отпуска, заявки в IT — без переключения контекста.' },
          { title: 'Intelligent Feed', text: 'AI-powered лента активности: задачи, уведомления, одобрения — всё в одном месте.' },
          { title: 'Universal Search', text: 'Единый поиск по всем подключённым системам — файлы, письма, задачи, приложения.' },
        ],
      },
    ],
  },
  {
    title: 'Informatica IDMC',
    slug: 'informatica-idmc',
    tagline: 'Intelligent Data Management Cloud',
    excerpt: 'Облачная платформа для интеграции, каталогизации, качества и governance данных. AI-powered автоматизация работы с данными.',
    category: 'data-ai',
    themeColor: 'orange',
    order: 4,
    stats: [
      { value: '#1', label: 'В Data Integration' },
      { value: '200+', label: 'Коннекторов' },
      { value: 'AI/ML', label: 'Автоматизация' },
    ],
    sections: [
      {
        __component: 'product.pain-points',
        heading: 'Проблемы управления данными',
        items: [
          { title: 'Разрозненные данные', text: 'Данные разбросаны по десяткам систем: ERP, CRM, Excel, лог-файлы. Нет единой картины.' },
          { title: 'Ручная интеграция', text: 'Скрипты и ручные ETL-процессы ломаются, не масштабируются и не документированы.' },
          { title: 'Низкое качество', text: 'Дубликаты, пропуски, несогласованные форматы. Бизнес не доверяет отчётам.' },
        ],
      },
      {
        __component: 'product.features',
        heading: 'Возможности платформы IDMC',
        items: [
          { title: 'Cloud Data Integration', text: '200+ коннекторов к облачным и on-premise системам. Drag-and-drop ETL/ELT.' },
          { title: 'Data Catalog & Governance', text: 'AI-driven каталог данных. Автоматическое обнаружение, классификация и lineage.' },
          { title: 'Data Quality', text: 'Профилирование, стандартизация, дедупликация. ML-модели для обнаружения аномалий.' },
          { title: 'Master Data Management', text: 'Единый золотой источник мастер-данных: клиенты, продукты, поставщики.' },
        ],
      },
      {
        __component: 'product.architecture',
        heading: 'Архитектура IDMC',
        steps: [
          { title: 'Подключение', text: 'Secure Agent подключается к source-системам через 200+ нативных коннекторов.' },
          { title: 'Обработка', text: 'Бессерверные маппинги трансформируют, очищают и обогащают данные в облаке.' },
          { title: 'Каталогизация', text: 'AI-engine автоматически классифицирует данные, строит lineage и выявляет PII.' },
          { title: 'Доставка', text: 'Подготовленные данные доставляются в DWH, Data Lake, BI-системы или приложения.' },
        ],
      },
    ],
  },
  {
    title: 'Informatica MDM',
    slug: 'informatica-mdm',
    tagline: 'Master Data Management',
    excerpt: 'Управление мастер-данными — единый источник правды для бизнеса. Консолидация, очистка и синхронизация данных о клиентах, продуктах и поставщиках.',
    category: 'data-ai',
    themeColor: 'purple',
    order: 5,
    stats: [
      { value: '360°', label: 'Вид на клиента' },
      { value: '1', label: 'Источник правды' },
      { value: '10x', label: 'Быстрее поиска' },
    ],
    sections: [
      {
        __component: 'product.features',
        heading: 'Возможности Informatica MDM',
        items: [
          { title: 'Customer 360', text: 'Полный обзор клиента: история взаимодействий, заказы, обращения — из всех систем в одном профиле.' },
          { title: 'Match & Merge', text: 'AI-powered алгоритмы находят и объединяют дубликаты записей с точностью 99%+.' },
          { title: 'Data Stewardship', text: 'Визуальные инструменты для data stewards — рассмотрение и утверждение изменений.' },
          { title: 'Multi-Domain', text: 'Мастер-данные по всем доменам: клиенты, продукты, поставщики, активы, сотрудники.' },
        ],
      },
    ],
  },
  {
    title: 'Informatica Data Quality',
    slug: 'informatica-data-quality',
    tagline: 'AI-Powered Data Quality',
    excerpt: 'Профилирование, стандартизация и дедупликация данных. Обеспечение доверия к данным с AI-powered очисткой и непрерывным мониторингом качества.',
    category: 'analytics',
    themeColor: 'slate',
    order: 6,
    stats: [
      { value: '99%+', label: 'Точность' },
      { value: 'AI', label: 'Автоматизация' },
      { value: '10x', label: 'Быстрее ручной' },
    ],
    sections: [
      {
        __component: 'product.features',
        heading: 'Возможности Data Quality',
        items: [
          { title: 'Data Profiling', text: 'Автоматический анализ структуры, полноты и качества данных. Визуальные отчёты и scorecard.' },
          { title: 'Standardization', text: 'Приведение данных к единым стандартам: адреса, имена, телефоны, даты.' },
          { title: 'Deduplication', text: 'ML-алгоритмы находят дубликаты даже с опечатками и неполными данными.' },
          { title: 'Continuous Monitoring', text: 'Непрерывный мониторинг качества данных с алертами и автоматической коррекцией.' },
        ],
      },
    ],
  },
];

// ── MEDIA POSTS (Collection) ─────────────────────────────
const mediaPosts = [
  {
    title: 'Company стал Platinum партнёром Citrix в Центральной Азии',
    slug: 'company-platinum-partner-citrix',
    excerpt: 'Компания Company повысила свой партнёрский статус до Citrix Platinum Partner, подтвердив высочайший уровень компетенций в технологиях виртуализации.',
    content: '<h2>Новый уровень партнёрства</h2><p>Company с гордостью объявляет о получении статуса Citrix Platinum Partner — наивысшего уровня партнёрства в экосистеме Citrix. Это достижение стало результатом многолетней работы нашей команды и подтверждает глубокую экспертизу в технологиях Citrix DaaS, Secure Private Access и Workspace.</p><p>Статус Platinum Partner открывает нашим клиентам доступ к приоритетной технической поддержке, ранним программам тестирования и эксклюзивным ценовым условиям.</p>',
    category: 'news',
    author: 'Пресс-служба Company',
    authorRole: 'Команда корпоративных коммуникаций',
    tags: [{ label: '#IT' }, { label: '#Company' }, { label: '#Новости' }],
    featured: true,
  },
  {
    title: 'Вебинар: Citrix DaaS — безопасная удалённая работа за 2 недели',
    slug: 'webinar-citrix-daas-remote-work',
    excerpt: 'Приглашаем на онлайн-вебинар, где наши инженеры покажут, как развернуть виртуальные рабочие столы для 1000+ пользователей за 2 недели.',
    content: '<h2>О вебинаре</h2><p>В рамках вебинара мы рассмотрим:</p><ul><li>Архитектуру Citrix DaaS и варианты развёртывания</li><li>Интеграцию с Azure AD и MFA</li><li>Оптимизацию HDX-протокола для офисов с низкой пропускной способностью</li><li>Реальный кейс: внедрение в банковском секторе</li></ul><p>После вебинара — сессия Q&A с нашими сертифицированными инженерами.</p>',
    category: 'webinar',
    author: 'Команда Company',
    authorRole: 'Эксперты Company',
    tags: [{ label: '#Citrix' }, { label: '#Вебинар' }, { label: '#Безопасность' }],
    featured: false,
  },
  {
    title: 'Informatica признана лидером Gartner Magic Quadrant 2024',
    slug: 'informatica-gartner-leader-2024',
    excerpt: 'Informatica в 14-й раз подряд получила статус Leader в Gartner Magic Quadrant for Data Integration Tools, подтвердив лидерство на рынке.',
    content: '<h2>14 лет подряд — Leader</h2><p>Аналитическое агентство Gartner опубликовало новый отчёт Magic Quadrant for Data Integration Tools 2024, в котором Informatica вновь заняла позицию лидера.</p><p>Ключевые преимущества Informatica по оценке Gartner:</p><ul><li>Самый полный набор возможностей Data Management</li><li>AI-powered автоматизация (CLAIRE Engine)</li><li>Лучшая поддержка мультиоблачных сред</li><li>Высшие оценки за Vision и Execution</li></ul>',
    category: 'news',
    author: 'Аналитический отдел',
    authorRole: 'Экспертный обзор рынка',
    tags: [{ label: '#Informatica' }, { label: '#Gartner' }, { label: '#Новости' }],
    featured: true,
  },
  {
    title: 'Как KazMunayGas консолидировал данные из 12 систем с Informatica',
    slug: 'kazmunaygas-informatica-case',
    excerpt: 'Кейс внедрения Informatica IDMC в крупнейшей нефтегазовой компании Казахстана: от хаоса данных к единому источнику правды.',
    content: '<h2>Вызов</h2><p>КазМунайГаз оперировал данными из 12 различных ERP, CRM и специализированных систем. Подготовка консолидированной отчётности занимала до 5 рабочих дней, а данные содержали до 15% дубликатов.</p><h2>Решение</h2><p>Company развернул Informatica IDMC с Cloud Data Integration и Data Quality модулями. За 8 недель были подключены все 12 источников и настроены автоматические ETL-потоки.</p><h2>Результат</h2><p>Время подготовки отчётности сократилось с 5 дней до 4 часов. Дубликаты устранены. Бизнес получил единый source of truth для принятия решений.</p>',
    category: 'press-release',
    author: 'Company PR',
    authorRole: 'Редакция кейсов',
    tags: [{ label: '#Кейс' }, { label: '#Informatica' }, { label: '#DataManagement' }],
    featured: false,
  },
  {
    title: 'Блог CEO: Цифровая трансформация в Центральной Азии — реальность или хайп?',
    slug: 'ceo-blog-digital-transformation-ca',
    excerpt: 'CEO Company делится видением цифровой трансформации в регионе: что работает, что нет, и куда двигаются предприятия Казахстана.',
    content: '<h2>Цифровая трансформация — не просто модное слово</h2><p>За 15 лет работы на рынке Центральной Азии я наблюдал разные волны технологических трендов. Но цифровая трансформация — это не мода, а необходимость для выживания бизнеса.</p><p>Предприятия Казахстана, которые инвестировали в VDI и облачные рабочие места в 2019 году, оказались готовы к пандемии. Те, кто откладывал — потеряли месяцы и клиентов.</p><p>Сегодня ключевые направления — это управление данными (Data Governance) и безопасный удалённый доступ. Именно поэтому Company фокусируется на Citrix и Informatica — двух лидерах в этих областях.</p>',
    category: 'ceo-blog',
    author: 'Генеральный директор Company',
    authorRole: 'CEO Company',
    tags: [{ label: '#Мнение' }, { label: '#Технологии' }, { label: '#Company' }],
    featured: false,
  },
  {
    title: 'Company принял участие в Digital Almaty 2024',
    slug: 'digital-almaty-2024',
    excerpt: 'Команда Company представила решения Citrix и Informatica на крупнейшем IT-форуме Центральной Азии — Digital Almaty 2024.',
    content: '<h2>Digital Almaty 2024</h2><p>Company стал участником международного IT-форума Digital Almaty 2024 с собственным стендом. На мероприятии мы продемонстрировали:</p><ul><li>Citrix DaaS — виртуальные рабочие столы в облаке</li><li>Informatica IDMC — облачную платформу управления данными</li><li>Интеграционные кейсы для банковского и нефтегазового секторов</li></ul><p>Форум посетили более 10 000 участников из 50 стран.</p>',
    category: 'event',
    author: 'Маркетинг Company',
    authorRole: 'Команда событий и маркетинга',
    tags: [{ label: '#DigitalAlmaty' }, { label: '#События' }, { label: '#Company' }],
    featured: false,
  },
];

// ── TESTIMONIALS (Collection) ────────────────────────────
const testimonials = [
  {
    quote: 'Благодаря Company и Citrix DaaS мы перевели более 3000 сотрудников на удалённую работу за 2 недели. Производительность не только сохранилась, но и выросла на 15%. Это стало возможным благодаря глубокой экспертизе команды Company.',
    name: 'Аскар Жумагалиев',
    role: 'CIO',
    company: 'Kaspi Bank',
    order: 1,
  },
  {
    quote: 'Informatica IDMC помогла нам консолидировать данные из 12 разрозненных источников в единое хранилище. Время подготовки консолидированной отчётности сократилось с 5 рабочих дней до 4 часов. Качество данных выросло с 78% до 98%.',
    name: 'Мария Козлова',
    role: 'CDO',
    company: 'КазМунайГаз',
    order: 2,
  },
  {
    quote: 'Команда Company — настоящие эксперты своего дела. Они не просто поставляют программное обеспечение, а глубоко погружаются в наши бизнес-процессы и предлагают оптимальные решения. Партнёрство с ними — это инвестиция в успех.',
    name: 'Бахытжан Саурамбаев',
    role: 'Директор по IT',
    company: 'Air Astana',
    order: 3,
  },
  {
    quote: 'Citrix Workspace полностью изменил подход наших сотрудников к работе. Единый интерфейс, SSO для 30+ приложений, микроприложения — всё это повысило продуктивность команды на 25% и значительно сократило обращения в IT support.',
    name: 'Ержан Нурмаганбетов',
    role: 'VP of Technology',
    company: 'Halyk Bank',
    order: 4,
  },
  {
    quote: 'Company помог нам построить полноценную систему Data Governance с Informatica. Теперь мы знаем, какие данные у нас есть, кто за них отвечает с ними работает. Это fundamentальная перемена для нашей аналитики.',
    name: 'Айгуль Токсанбаева',
    role: 'Head of Data Analytics',
    company: 'Казахтелеком',
    order: 5,
  },
];

// ── CLIENT LOGOS (Collection) ────────────────────────────
const clientLogos = [
  { name: 'Kaspi Bank', url: 'https://kaspi.kz', order: 1 },
  { name: 'Halyk Bank', url: 'https://halykbank.kz', order: 2 },
  { name: 'КазМунайГаз', url: 'https://kmg.kz', order: 3 },
  { name: 'Air Astana', url: 'https://airastana.com', order: 4 },
  { name: 'Казахтелеком', url: 'https://telecom.kz', order: 5 },
  { name: 'КЕГОК', url: 'https://kegoc.kz', order: 6 },
  { name: 'Тенгизшевройл', url: 'https://tengizchevroil.com', order: 7 },
  { name: 'КазТрансОйл', url: 'https://kaztransoil.kz', order: 8 },
  { name: 'Казатомпром', url: 'https://kazatomprom.kz', order: 9 },
  { name: 'ENRC', url: '#', order: 10 },
];

// ── OFFICES (Collection) ─────────────────────────────────
const offices = [
  {
    city: 'Алматы',
    address: 'пр. Аль-Фараби 15 к4в, БЦ «Нурлы-Тау»',
    addressDetails: '17 этаж, офис 1704',
    phone: '+7 (727) 356-78-90',
    email: 'almaty@company.local',
    workHours: 'Пн-Пт: 09:00 - 18:00',
    latitude: 43.238949,
    longitude: 76.945465,
  },
  {
    city: 'Нур-Султан',
    address: 'пр. Мәңгілік Ел 55/20, БЦ «Talan Towers»',
    addressDetails: '12 этаж',
    phone: '+7 (717) 269-45-12',
    email: 'support@company.local',
    workHours: 'Пн-Пт: 09:00 - 18:00',
    latitude: 51.128207,
    longitude: 71.430411,
  },
  {
    city: 'Ташкент',
    address: 'ул. Амира Темура 65, БЦ «IT Park»',
    addressDetails: '5 этаж',
    phone: '+998 71 200-34-56',
    email: 'tashkent@company.local',
    workHours: 'Пн-Пт: 09:00 - 18:00',
    latitude: 41.311081,
    longitude: 69.279737,
  },
  {
    city: 'Баку',
    address: 'пр. Гейдара Алиева 120, Azure Business Center',
    addressDetails: '8 этаж',
    phone: '+994 12 565-78-90',
    email: 'baku@company.local',
    workHours: 'Пн-Пт: 09:00 - 18:00',
    latitude: 40.409264,
    longitude: 49.867092,
  },
];

// ── VACANCIES (Collection) ───────────────────────────────
const vacancies = [
  {
    title: 'Senior Citrix Engineer',
    slug: 'senior-citrix-engineer',
    department: 'Engineering',
    location: 'Алматы / Удалённо',
    experience: '5+ лет',
    description: '<p>Мы ищем опытного инженера Citrix для проектирования и внедрения решений Citrix DaaS/CVAD для enterprise-клиентов.</p><h3>Обязанности:</h3><ul><li>Проектирование архитектуры Citrix DaaS для крупных клиентов</li><li>Внедрение, миграция и оптимизация Citrix-сред</li><li>Troubleshooting уровня L3</li><li>Менторинг junior-инженеров</li></ul>',
    requirements: ["Citrix CCP-V сертификация", "Опыт Citrix CVAD/DaaS от 5 лет", "Знание Azure/AWS", "Scripting: PowerShell"],
    tags: ["Citrix", "Cloud", "VDI"],
    order: 1,
  },
  {
    title: 'Informatica Data Engineer',
    slug: 'informatica-data-engineer',
    department: 'Data Services',
    location: 'Алматы',
    experience: '3+ лет',
    description: '<p>Присоединяйтесь к команде Data Services для работы с Informatica IDMC — ведущей платформой управления данными в мире.</p><h3>Обязанности:</h3><ul><li>Разработка ETL/ELT маппингов в Informatica IDMC</li><li>Интеграция данных из различных источников</li><li>Настройка Data Quality правил</li><li>Работа с клиентами на проектах внедрения</li></ul>',
    requirements: ["Опыт Informatica PowerCenter/IDMC от 3 лет", "SQL на уровне Senior", "Знание ETL/ELT паттернов", "Опыт работы с DWH"],
    tags: ["Informatica", "ETL", "Data"],
    order: 2,
  },
  {
    title: 'Pre-Sales Consultant',
    slug: 'pre-sales-consultant',
    department: 'Sales',
    location: 'Алматы / Ташкент',
    experience: '3+ лет',
    description: '<p>Техническое пресейл: проведение демонстраций, подготовка POC и технических предложений для клиентов.</p><h3>Обязанности:</h3><ul><li>Проведение технических презентаций и демо</li><li>Подготовка и проведение Proof of Concept</li><li>Формирование технических предложений</li><li>Участие в тендерах и конкурсных процедурах</li></ul>',
    requirements: ["Технический бэкграунд в IT", "Опыт пресейл от 3 лет", "Знание Citrix или Informatica", "Отличные коммуникативные навыки"],
    tags: ["Sales", "Pre-Sales", "Consulting"],
    order: 3,
  },
];

// ── CASES (Collection) ───────────────────────────────────
const caseTaxonomies = [
  { title: 'Банковский сектор', slug: 'banking', group: 'industry', sortOrder: 1 },
  { title: 'Нефтегаз и энергетика', slug: 'oil-gas-energy', group: 'industry', sortOrder: 2 },
  { title: 'Авиация', slug: 'aviation', group: 'industry', sortOrder: 3 },
  { title: 'Удалённая работа', slug: 'remote-work', group: 'solution', sortOrder: 1 },
  { title: 'Интеграция данных', slug: 'data-integration', group: 'solution', sortOrder: 2 },
  { title: 'Цифровое рабочее место', slug: 'digital-workspace', group: 'solution', sortOrder: 3 },
  { title: 'Citrix DaaS', slug: 'citrix-daas', group: 'product', sortOrder: 1 },
  { title: 'Informatica IDMC', slug: 'informatica-idmc', group: 'product', sortOrder: 2 },
  { title: 'Citrix Workspace', slug: 'citrix-workspace', group: 'product', sortOrder: 3 },
];

const cases = [
  {
    title: 'Kaspi Bank — Citrix DaaS для 3000+ сотрудников',
    slug: 'kaspi-bank-citrix-daas',
    sortOrder: 1,
    clientName: 'Kaspi Bank',
    backLabel: 'Все кейсы',
    backUrl: '/cases',
    excerpt: 'Перевод 3000+ сотрудников Kaspi Bank на виртуальные рабочие столы Citrix DaaS. Снижение затрат на IT-инфраструктуру на 40%.',
    businessTaskTitle: 'Бизнес-задача',
    businessTaskBody: '<p>Kaspi Bank требовалось быстро и безопасно перевести более 3000 сотрудников колл-центра и офисных команд на удалённый формат работы без ухудшения клиентского сервиса.</p>',
    betweenTaskAndSolutionBlocks: [
      {
        __component: 'case.content-markdown',
        title: 'Контекст проекта',
        body: '- Более 10 000 сотрудников в компании\n- Высокие требования к безопасности и SLA\n- Нужен быстрый запуск без сложной миграции рабочих мест',
      },
    ],
    solutionSectionTitle: 'Решение',
    solutionSectionBody: '<p>Company внедрил Citrix DaaS в Azure, настроил HDX-оптимизацию, интеграцию с Azure AD, MFA и политики App Protection. Пользователи получили единый безопасный доступ к рабочим инструментам из любой точки.</p>',
    resultTitle: 'Результат',
    resultBody: '<ul><li>3000+ сотрудников переведены на новый формат за 2 недели</li><li>Снижение затрат на IT-инфраструктуру на 40%</li><li>SLA 99.99%</li><li>Рост производительности операторов на 15%</li></ul>',
    awards: [
      {
        icon: 'Award',
        title: 'Эффективный запуск в сжатые сроки',
        text: 'Проект стал внутренним эталоном по скорости развертывания защищенных удаленных рабочих мест.',
      },
    ],
  },
  {
    title: 'КазМунайГаз — Informatica IDMC',
    slug: 'kazmunaygas-informatica-idmc',
    sortOrder: 2,
    clientName: 'КазМунайГаз',
    backLabel: 'Все кейсы',
    backUrl: '/cases',
    excerpt: 'Консолидация данных из 12 источников в единое хранилище с помощью Informatica IDMC. Время отчётности сокращено с 5 дней до 4 часов.',
    businessTaskTitle: 'Бизнес-задача',
    businessTaskBody: '<p>У компании были данные в 12 разрозненных системах, отчётность собиралась вручную до 5 дней, а доля дублей достигала 15%.</p>',
    betweenTaskAndSolutionBlocks: [
      {
        __component: 'case.content-markdown',
        title: 'Ключевые вызовы',
        body: '- Разрозненные источники данных\n- Ручная подготовка управленческой отчётности\n- Низкое качество мастер-данных',
      },
    ],
    solutionSectionTitle: 'Решение',
    solutionSectionBody: '<p>Company построил целевую архитектуру на базе Informatica IDMC, Data Quality и Cloud Data Integration: подключил 12 источников, настроил более 50 интеграционных потоков и автоматический контроль качества.</p>',
    betweenSolutionAndResultBlocks: [
      {
        __component: 'case.content-markdown',
        title: 'Что вошло в поставку',
        body: '- Интеграционные коннекторы и пайплайны\n- Контроль качества и дедупликация\n- Автоматизация регулярной отчётности',
      },
    ],
    resultTitle: 'Результат',
    resultBody: '<ul><li>12 источников объединены в едином контуре</li><li>Подготовка отчётности ускорена с 5 дней до 4 часов</li><li>Доля дублей снижена с 15% до 0.1%</li><li>Окупаемость решения достигнута за 8 месяцев</li></ul>',
    awards: [
      {
        icon: 'CheckCircle2',
        title: 'Надёжная база для data-driven управления',
        text: 'Новая платформа стала единым source of truth для ключевых управленческих решений.',
      },
    ],
  },
  {
    title: 'Air Astana — Citrix Workspace',
    slug: 'air-astana-citrix-workspace',
    sortOrder: 3,
    clientName: 'Air Astana',
    backLabel: 'Все кейсы',
    backUrl: '/cases',
    excerpt: 'Единое цифровое рабочее пространство для 5000+ сотрудников Air Astana с SSO для 30 корпоративных приложений.',
    businessTaskTitle: 'Бизнес-задача',
    businessTaskBody: '<p>Сотрудники Air Astana работали более чем в 30 приложениях с разными учётными записями и разрозненным пользовательским опытом, что снижало скорость и качество ежедневных операций.</p>',
    solutionSectionTitle: 'Решение',
    solutionSectionBody: '<p>Внедрён Citrix Workspace с SSO, микроприложениями и интеллектуальной лентой задач. Платформа была интегрирована с ServiceNow, SAP и Microsoft 365, чтобы собрать ключевые действия в одном интерфейсе.</p>',
    afterResultBlocks: [
      {
        __component: 'case.content-markdown',
        title: 'Эффект для сотрудников',
        body: '- Один вход для 30+ приложений\n- Быстрый доступ к приоритетным бизнес-процессам\n- Снижение нагрузки на IT Help Desk',
      },
    ],
    resultTitle: 'Результат',
    resultBody: '<ul><li>SSO для 30+ корпоративных систем</li><li>Микроприложения для топ-10 бизнес-процессов</li><li>Рост продуктивности сотрудников на 25%</li><li>Снижение обращений в IT Help Desk на 60%</li></ul>',
    awards: [
      {
        icon: 'Target',
        title: 'Единое рабочее пространство',
        text: 'Проект создал цельную цифровую среду для офисных и мобильных сотрудников авиакомпании.',
      },
    ],
  },
];

// ── LIBRARY RESOURCES (Collection) ───────────────────────
const libraryResources = [
  {
    title: 'Citrix DaaS: Полное руководство по внедрению',
    slug: 'citrix-daas-implementation-guide',
    category: 'White Paper',
    excerpt: 'Пошаговый гайд по развёртыванию Citrix DaaS — от планирования архитектуры до пользовательского тестирования. 24 страницы.',
    format: 'PDF',
    fileSize: '3.2 MB',
    gated: false,
  },
  {
    title: 'Informatica IDMC: Обзор платформы',
    slug: 'informatica-idmc-platform-overview',
    category: 'Datasheet',
    excerpt: 'Обзор возможностей облачной платформы Informatica IDMC: интеграция, каталог данных, quality и governance.',
    format: 'PDF',
    fileSize: '1.8 MB',
    gated: false,
  },
  {
    title: 'Zero Trust Architecture с Citrix',
    slug: 'zero-trust-citrix-whitepaper',
    category: 'White Paper',
    excerpt: 'Как построить архитектуру Zero Trust с Citrix Secure Private Access — без VPN, с адаптивной безопасностью.',
    format: 'PDF',
    fileSize: '4.5 MB',
    gated: true,
    gatedFormTitle: 'Скачать White Paper',
    gatedFormText: 'Заполните форму, чтобы получить доступ к документу.',
    thankYouText: 'Спасибо! Ссылка на документ отправлена на вашу почту.',
  },
  {
    title: 'ROI калькулятор: Citrix DaaS vs Traditional VDI',
    slug: 'roi-calculator-citrix-daas',
    category: 'Tool',
    excerpt: 'Интерактивный калькулятор для расчёта экономического эффекта от перехода с традиционного VDI на Citrix DaaS.',
    format: 'XLS',
    fileSize: '0.5 MB',
    gated: false,
  },
  {
    title: 'Data Governance Framework для Центральной Азии',
    slug: 'data-governance-framework-ca',
    category: 'White Paper',
    excerpt: 'Практический фреймворк управления данными с учётом регуляторных требований Казахстана и стран ЦА.',
    format: 'PDF',
    fileSize: '2.8 MB',
    gated: false,
  },
];

// ── MAIN EXECUTION ───────────────────────────────────────
async function main() {
  console.log('🚀 Company CMS — Content Seeding\n');
  
  await login();
  console.log('');

  // ── Fill Single Types ──────────────────────────────────
  console.log('📄 Filling Single Types...\n');

  console.log('  🧭 Header');
  await putSingle('header', header);

  console.log('  🦶 Footer');
  await putSingle('footer', footer);
  
  console.log('  🏠 Home Page');
  await putSingle('home-page', homePage);
  
  console.log('  📦 Products Page');
  await putSingle('products-page', productsPage);
  
  console.log('  📋 Cases Page');
  await putSingle('cases-page', casesPage);
  
  console.log('  📚 Library Page');
  await putSingle('library-page', libraryPage);
  
  console.log('  📰 Media Page');
  await putSingle('media-page', mediaPage);
  
  console.log('  ℹ️  About Page');
  await putSingle('about-page', aboutPage);
  
  console.log('  📞 Contacts Page');
  await putSingle('contacts-page', contactsPage);

  console.log('  4️⃣ 0️⃣ 4️⃣ Not Found Page');
  await putSingle('not-found-page', notFoundPage);

  // ── Fill Collection Types ──────────────────────────────
  console.log('\n📚 Filling Collections...\n');

  // Products
  console.log('  📦 Products');
  await deleteAllEntries('products');
  for (const p of products) {
    await createEntry('products', p);
  }

  // Media Posts
  console.log('\n  📰 Media Posts');
  await deleteAllEntries('media-posts');
  for (const mp of mediaPosts) {
    await createEntry('media-posts', mp);
  }

  // Testimonials
  console.log('\n  💬 Testimonials');
  await deleteAllEntries('testimonials');
  for (const t of testimonials) {
    await createEntry('testimonials', t);
  }

  // Client Logos
  console.log('\n  🏷️  Client Logos');
  await deleteAllEntries('client-logos');
  for (const cl of clientLogos) {
    await createEntry('client-logos', cl);
  }

  // Offices
  console.log('\n  🏬 Offices');
  await deleteAllEntries('offices');
  for (const o of offices) {
    await createEntry('offices', o);
  }

  // Vacancies
  console.log('\n  👥 Vacancies');
  await deleteAllEntries('vacancies');
  for (const v of vacancies) {
    await createEntry('vacancies', v);
  }

  // Case Taxonomies
  console.log('\n  🗂️  Case Taxonomies');
  await deleteAllEntries('case-taxonomies');
  for (const taxonomy of caseTaxonomies) {
    await createEntry('case-taxonomies', taxonomy);
  }

  // Cases
  console.log('\n  📋 Cases');
  await deleteAllEntries('cases');
  for (const c of cases) {
    await createEntry('cases', c);
  }

  // Library Resources
  console.log('\n  📚 Library Resources');
  await deleteAllEntries('library-resources');
  for (const lr of libraryResources) {
    await createEntry('library-resources', lr);
  }

  console.log('\n✅ Content seeding complete!');
  console.log('\n📌 Note: Images were not uploaded (no files available).');
  console.log('   Upload images manually in Strapi admin at http://localhost:1337/admin');
  console.log('\n📌 Don\'t forget to PUBLISH all draft entries in the admin panel!');
}

main().catch(err => {
  console.error('❌ Fatal error:', err);
  process.exit(1);
});
