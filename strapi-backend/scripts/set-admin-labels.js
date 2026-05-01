/**
 * Set intuitive Russian labels and descriptions for all Strapi admin fields.
 * Run: node scripts/set-admin-labels.js
 *
 * The PUT API requires { settings, layouts, metadatas } for content-types,
 * and { metadatas, layouts } for components.
 * We GET existing config, merge our label overrides into metadatas, PUT back.
 */

const fs = require('node:fs');
const path = require('node:path');
const { readStrapiAdminConfig } = require('../../scripts/lib/strapi-admin');

const { url: STRAPI, email: ADMIN_EMAIL, password: ADMIN_PASSWORD } = readStrapiAdminConfig();

const SRC_API_DIR = path.resolve(__dirname, '../src/api');
const SRC_COMPONENTS_DIR = path.resolve(__dirname, '../src/components');
const SNAPSHOT_PATH = path.resolve(__dirname, 'admin-view.snapshot.json');

async function getToken() {
  const res = await fetch(`${STRAPI}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  const data = await res.json();
  return data.data.token;
}

function isTruthy(value) {
  return ['1', 'true', 'yes', 'on'].includes(String(value || '').toLowerCase());
}

function cleanMetadatasForPut(metadatas = {}) {
  const result = {};
  for (const [field, fieldMeta] of Object.entries(metadatas)) {
    const cleaned = { ...fieldMeta };
    if (cleaned.list && 'mainField' in cleaned.list) {
      cleaned.list = { ...cleaned.list };
      delete cleaned.list.mainField;
    }
    result[field] = cleaned;
  }
  return result;
}

async function fetchConfiguration(token, kind, uid) {
  const isComponent = kind === 'component';
  const base = isComponent
    ? `${STRAPI}/content-manager/components/${uid}/configuration`
    : `${STRAPI}/content-manager/content-types/${uid}/configuration`;

  const getRes = await fetch(base, { headers: { Authorization: `Bearer ${token}` } });
  const getData = await getRes.json();
  return isComponent ? getData.data?.component : getData.data?.contentType;
}

async function putConfiguration(token, kind, uid, config) {
  const isComponent = kind === 'component';
  const base = isComponent
    ? `${STRAPI}/content-manager/components/${uid}/configuration`
    : `${STRAPI}/content-manager/content-types/${uid}/configuration`;

  const body = {
    metadatas: cleanMetadatasForPut(config.metadatas || {}),
    layouts: config.layouts,
  };

  if (!isComponent) {
    body.settings = config.settings || {};
  }

  const putRes = await fetch(base, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });

  const result = await putRes.json();
  if (result.error) {
    console.error(`  ❌ ${uid}: ${result.error.message}`);
    console.error(`     Details: ${JSON.stringify(result.error.details || {}).slice(0, 300)}`);
    return false;
  }

  return true;
}

/**
 * Fetch current config, merge our label overrides, PUT back.
 */
async function applyLabels(token, kind, uid, labelOverrides) {
  const existing = await fetchConfiguration(token, kind, uid);

  if (!existing) {
    console.error(`  ❌ ${uid}: could not read config`);
    return;
  }

  // 2. Deep-merge metadatas: keep ALL fields (admin needs them), but strip
  //    the "mainField" key from list metadata — Strapi PUT validation rejects it.
  const mergedMeta = {};

  for (const [field, fieldMeta] of Object.entries(existing.metadatas)) {
    const cleaned = { ...fieldMeta };
    if (cleaned.list && 'mainField' in cleaned.list) {
      cleaned.list = { ...cleaned.list };
      delete cleaned.list.mainField;
    }
    const attributeSchema = getAttributeSchema(kind, uid, field);
    const autoLabel = autoLabelFromField(field, attributeSchema);
    const autoDescription = autoDescriptionFromField(field, attributeSchema);
    mergedMeta[field] = {
      ...cleaned,
      edit: {
        ...cleaned.edit,
        label: autoLabel,
        description: autoDescription,
      },
      list: {
        ...cleaned.list,
        label: autoLabel,
      },
    };
  }

  for (const [field, label, desc] of labelOverrides) {
    if (!mergedMeta[field]) continue; // skip fields that don't exist in schema
    const attributeSchema = getAttributeSchema(kind, uid, field);
    const autoLabel = autoLabelFromField(field, attributeSchema);
    const autoDescription = autoDescriptionFromField(field, attributeSchema);
    mergedMeta[field] = {
      ...mergedMeta[field],
      edit: {
        ...mergedMeta[field].edit,
        label: localizeOverrideLabel(field, label, autoLabel),
        description: localizeOverrideDescription(field, desc, autoDescription),
      },
      list: {
        ...mergedMeta[field].list,
        label: localizeOverrideLabel(field, label, autoLabel),
      },
    };
  }

  // 3. PUT merged config
  let settings = existing.settings;
  let layouts = existing.layouts;

  if (kind === 'content-type' && mergedMeta.pageName) {
    settings = {
      ...(existing.settings || {}),
      mainField: 'pageName',
      defaultSortBy: 'pageName',
      defaultSortOrder: 'ASC',
    };

    const currentEditRows = Array.isArray(existing.layouts?.edit) ? existing.layouts.edit : [];
    const rowsWithoutPageName = currentEditRows
      .map((row) => Array.isArray(row) ? row.filter((field) => field?.name !== 'pageName') : row)
      .filter((row) => Array.isArray(row) ? row.length > 0 : true);

    layouts = {
      ...(existing.layouts || {}),
      edit: [[{ name: 'pageName', size: 6 }], ...rowsWithoutPageName],
    };
  }

  if (kind === 'content-type' && uid === 'api::library-page.library-page') {
    layouts = {
      ...(layouts || existing.layouts || {}),
      list: ['id', 'pageName', 'allCategoryLabel', 'emptyFilterMessage'],
      edit: [
        [{ name: 'pageName', size: 6 }],
        [{ name: 'hero', size: 12 }],
        [{ name: 'accessModal', size: 12 }],
        [{ name: 'newsletter', size: 12 }],
        [{ name: 'resourcesCatalog', size: 12 }],
        [
          { name: 'allCategoryLabel', size: 6 },
          { name: 'emptyFilterMessage', size: 6 },
        ],
      ],
    };
  }

  if (kind === 'content-type' && uid === 'api::library-resource.library-resource') {
    layouts = {
      ...(layouts || existing.layouts || {}),
      list: ['id', 'title', 'library_category', 'is_public', 'newsletter_delivery_status', 'notification_sent_at', 'updatedAt'],
      edit: [
        [
          { name: 'title', size: 8 },
          { name: 'library_category', size: 4 },
        ],
        [
          { name: 'file', size: 8 },
          { name: 'is_public', size: 4 },
        ],
        [
          { name: 'newsletter_delivery_status', size: 4 },
          { name: 'newsletter_subject', size: 4 },
          { name: 'notification_sent_at', size: 4 },
        ],
        [
          { name: 'description', size: 12 },
        ],
        [
          { name: 'email_html', size: 12 },
        ],
      ],
    };
  }

  if (kind === 'content-type' && uid === 'api::newsletter-subscriber.newsletter-subscriber') {
    layouts = {
      ...(layouts || existing.layouts || {}),
      list: ['id', 'email', 'subscriptionStatus', 'source', 'lastSubscribedAt'],
      edit: [
        [
          { name: 'email', size: 6 },
          { name: 'subscriptionStatus', size: 6 },
        ],
        [
          { name: 'source', size: 12 },
        ],
        [
          { name: 'subscribedAt', size: 6 },
          { name: 'lastSubscribedAt', size: 6 },
        ],
      ],
    };
  }

  if (kind === 'content-type' && uid === 'api::library-access-request.library-access-request') {
    settings = {
      ...(existing.settings || {}),
      mainField: 'requesterName',
      defaultSortBy: 'requestedAt',
      defaultSortOrder: 'DESC',
    };

    layouts = {
      ...(layouts || existing.layouts || {}),
      list: ['id', 'requesterName', 'resourceTitle', 'requestStatus', 'requestedAt', 'sentAt', 'downloadCount'],
      edit: [
        [
          { name: 'requesterName', size: 4 },
          { name: 'requesterEmail', size: 4 },
          { name: 'requestStatus', size: 4 },
        ],
        [
          { name: 'resourceTitle', size: 12 },
        ],
        [
          { name: 'about', size: 8 },
          { name: 'managerNote', size: 4 },
        ],
        [
          { name: 'source', size: 4 },
          { name: 'requestOrigin', size: 8 },
        ],
      ],
    };
  }

  if (kind === 'content-type' && uid === 'api::office.office') {
    settings = {
      ...(existing.settings || {}),
      mainField: 'city',
      defaultSortBy: 'city',
      defaultSortOrder: 'ASC',
    };

    layouts = {
      ...(existing.layouts || {}),
      list: ['id', 'city', 'address', 'addressDetails', 'phone'],
      edit: [
        [
          { name: 'city', size: 4 },
          { name: 'phone', size: 4 },
          { name: 'email', size: 4 },
        ],
        [
          { name: 'address', size: 8 },
          { name: 'addressDetails', size: 4 },
        ],
        [
          { name: 'workHours', size: 4 },
          { name: 'latitude', size: 4 },
          { name: 'longitude', size: 4 },
        ],
        [
          { name: 'mapEmbedUrl', size: 12 },
        ],
      ],
    };
  }

  if (kind === 'component' && uid === 'blocks.about-preview') {
    layouts = {
      ...(existing.layouts || {}),
      list: ['id', 'badgeText', 'heading', 'keyFactsHeading', 'partnerBadgesHeading'],
      edit: [
        [
          { name: 'badgeText', size: 6 },
          { name: 'heading', size: 6 },
        ],
        [
          { name: 'keyFactsHeading', size: 6 },
        ],
        [
          { name: 'keyFacts', size: 12 },
        ],
        [
          { name: 'stats', size: 12 },
        ],
        [
          { name: 'partnerBadgesHeading', size: 6 },
          { name: 'partnerBadgesDescription', size: 6 },
        ],
        [
          { name: 'partnerBadges', size: 12 },
        ],
        [
          { name: 'backgroundImage', size: 6 },
        ],
      ],
    };
  }

  if (kind === 'component' && uid === 'shared.hero') {
    layouts = {
      ...(existing.layouts || {}),
      list: ['id', 'badgeText', 'titlePrimary', 'titleAccent', 'subtitle'],
      edit: [
        [
          { name: 'badgeText', size: 6 },
          { name: 'titlePrimary', size: 6 },
        ],
        [
          { name: 'subtitle', size: 6 },
          { name: 'titleAccent', size: 6 },
        ],
      ],
    };
  }

  if (kind === 'component' && uid === 'blocks.news-preview') {
    layouts = {
      ...(existing.layouts || {}),
      list: ['id', 'heading', 'subheading', 'ctaButton'],
      edit: [
        [
          { name: 'heading', size: 6 },
          { name: 'subheading', size: 6 },
        ],
        [
          { name: 'ctaButton', size: 6 },
        ],
        [
          { name: 'media_posts', size: 12 },
        ],
      ],
    };
  }

  if (kind === 'component' && uid === 'blocks.contact-form') {
    layouts = {
      ...(existing.layouts || {}),
      list: ['id', 'heading', 'phone', 'email'],
      edit: [
        [
          { name: 'heading', size: 12 },
        ],
        [
          { name: 'phoneLabel', size: 6 },
          { name: 'emailLabel', size: 6 },
        ],
        [
          { name: 'phone', size: 6 },
          { name: 'email', size: 6 },
        ],
        [
          { name: 'nameLabel', size: 6 },
          { name: 'namePlaceholder', size: 6 },
        ],
        [
          { name: 'phonePlaceholder', size: 6 },
          { name: 'emailPlaceholder', size: 6 },
        ],
        [
          { name: 'directionLabel', size: 6 },
          { name: 'directionPlaceholder', size: 6 },
        ],
        [
          { name: 'messageLabel', size: 6 },
          { name: 'messagePlaceholder', size: 6 },
        ],
        [
          { name: 'submitButtonLabel', size: 6 },
        ],
        [
          { name: 'privacyText', size: 12 },
        ],
      ],
    };
  }

  if (kind === 'content-type' && uid === 'api::chat-widget.chat-widget') {
    settings = {
      ...(existing.settings || {}),
      mainField: 'pageName',
      defaultSortBy: 'pageName',
      defaultSortOrder: 'ASC',
    };

    layouts = {
      ...(existing.layouts || {}),
      list: ['id', 'pageName', 'agentName'],
      edit: [
        [
          { name: 'pageName', size: 6 },
        ],
        [
          { name: 'agentName', size: 6 },
          { name: 'agentStatus', size: 6 },
        ],
        [
          { name: 'greetingMessage', size: 12 },
        ],
        [
          { name: 'suggestion1', size: 12 },
        ],
        [
          { name: 'suggestion2', size: 12 },
        ],
        [
          { name: 'suggestion3', size: 12 },
        ],
        [
          { name: 'inputPlaceholder', size: 12 },
        ],
      ],
    };
  }

  if (kind === 'content-type' && uid === 'api::not-found-page.not-found-page') {
    settings = {
      ...(existing.settings || {}),
      mainField: 'pageName',
      defaultSortBy: 'pageName',
      defaultSortOrder: 'ASC',
    };

    layouts = {
      ...(existing.layouts || {}),
      list: ['id', 'pageName', 'title'],
      edit: [
        [
          { name: 'pageName', size: 4 },
          { name: 'statusLabel', size: 8 },
        ],
        [
          { name: 'title', size: 12 },
        ],
        [
          { name: 'description', size: 12 },
        ],
        [
          { name: 'primaryButton', size: 6 },
          { name: 'secondaryButton', size: 6 },
        ],
        [
          { name: 'contactsLink', size: 6 },
          { name: 'aboutLink', size: 6 },
        ],
        [
          { name: 'emailLabel', size: 6 },
          { name: 'supportEmail', size: 6 },
        ],
      ],
    };
  }

  if (kind === 'content-type' && uid === 'api::media-post.media-post') {
    layouts = {
      ...(existing.layouts || {}),
      list: ['id', 'title', 'category_media', 'displayDate', 'author', 'authorRole', 'is_top'],
      edit: [
        [
          { name: 'title', size: 8 },
          { name: 'slug', size: 4 },
        ],
        [
          { name: 'category_media', size: 6 },
          { name: 'displayDate', size: 3 },
          { name: 'is_top', size: 3 },
        ],
        [
          { name: 'author', size: 4 },
          { name: 'authorRole', size: 4 },
          { name: 'coverImage', size: 4 },
        ],
        [
          { name: 'tags', size: 12 },
        ],
        [
          { name: 'thesis', size: 12 },
        ],
        [
          { name: 'contentBlocks', size: 12 },
        ],
      ],
    };
  }

  if (kind === 'content-type' && uid === 'api::case.case') {
    settings = {
      ...(existing.settings || {}),
      mainField: 'title',
      defaultSortBy: 'sortOrder',
      defaultSortOrder: 'ASC',
    };

    layouts = {
      ...(existing.layouts || {}),
      list: ['id', 'title', 'sortOrder', 'industryCategories', 'solutionCategories', 'productCategories', 'updatedAt'],
      edit: [
        [
          { name: 'title', size: 8 },
          { name: 'slug', size: 4 },
        ],
        [
          { name: 'sortOrder', size: 3 },
          { name: 'clientName', size: 9 },
        ],
        [
          { name: 'backLabel', size: 6 },
          { name: 'backUrl', size: 6 },
        ],
        [
          { name: 'logo', size: 6 },
          { name: 'coverImage', size: 6 },
        ],
        [
          { name: 'excerpt', size: 12 },
        ],
        [
          { name: 'industryCategories', size: 4 },
          { name: 'solutionCategories', size: 4 },
          { name: 'productCategories', size: 4 },
        ],
        [
          { name: 'businessTaskTitle', size: 4 },
          { name: 'solutionSectionTitle', size: 4 },
          { name: 'resultTitle', size: 4 },
        ],
        [
          { name: 'businessTaskBody', size: 12 },
        ],
        [
          { name: 'betweenTaskAndSolutionBlocks', size: 12 },
        ],
        [
          { name: 'solutionSectionBody', size: 12 },
        ],
        [
          { name: 'betweenSolutionAndResultBlocks', size: 12 },
        ],
        [
          { name: 'resultBody', size: 12 },
        ],
        [
          { name: 'afterResultBlocks', size: 12 },
        ],
        [
          { name: 'awards', size: 12 },
        ],
      ],
    };
  }

  if (kind === 'content-type' && uid === 'api::case-taxonomy.case-taxonomy') {
    settings = {
      ...(existing.settings || {}),
      mainField: 'title',
      defaultSortBy: 'sortOrder',
      defaultSortOrder: 'ASC',
    };

    layouts = {
      ...(existing.layouts || {}),
      list: ['id', 'title', 'group', 'sortOrder', 'updatedAt'],
      edit: [
        [
          { name: 'title', size: 6 },
          { name: 'slug', size: 6 },
        ],
        [
          { name: 'group', size: 6 },
          { name: 'sortOrder', size: 6 },
        ],
      ],
    };
  }

  if (kind === 'content-type' && uid === 'api::cases-page.cases-page') {
    settings = {
      ...(existing.settings || {}),
      mainField: 'pageName',
      defaultSortBy: 'pageName',
      defaultSortOrder: 'ASC',
    };

    layouts = {
      ...(existing.layouts || {}),
      list: ['id', 'pageName', 'industryLabel', 'solutionLabel', 'productLabel'],
      edit: [
        [
          { name: 'pageName', size: 6 },
        ],
        [
          { name: 'hero', size: 12 },
        ],
        [
          { name: 'industryLabel', size: 4 },
          { name: 'solutionLabel', size: 4 },
          { name: 'productLabel', size: 4 },
        ],
        [
          { name: 'allItemsLabel', size: 4 },
          { name: 'shareTitle', size: 4 },
          { name: 'emptyStateTitle', size: 4 },
        ],
        [
          { name: 'shareButtons', size: 8 },
          { name: 'shareCopiedToast', size: 4 },
        ],
        [
          { name: 'emptyStateDescription', size: 12 },
        ],
        [
          { name: 'cta', size: 12 },
        ],
      ],
    };
  }

  if (kind === 'content-type' && uid === 'api::media-page.media-page') {
    settings = {
      ...(existing.settings || {}),
      mainField: 'pageName',
    };

    layouts = {
      ...(layouts || existing.layouts || {}),
      list: ['id', 'pageName'],
      edit: [
        [
          { name: 'pageName', size: 6 },
        ],
        [
          { name: 'hero', size: 12 },
        ],
        [
          { name: 'postsFeed', size: 12 },
        ],
        [
          { name: 'shareTitle', size: 4 },
          { name: 'shareCopiedToast', size: 4 },
        ],
        [
          { name: 'shareButtons', size: 12 },
        ],
        [
          { name: 'socialCta', size: 12 },
        ],
      ],
    };
  }

  if (kind === 'content-type' && uid === 'api::product.product') {
    settings = {
      ...(existing.settings || {}),
      mainField: 'title',
      defaultSortBy: 'title',
      defaultSortOrder: 'ASC',
    };

    layouts = {
      ...(layouts || existing.layouts || {}),
      list: ['id', 'title', 'category_product', 'slug'],
      edit: [
        [
          { name: 'title', size: 6 },
          { name: 'category_product', size: 6 },
        ],
        [
          { name: 'slug', size: 6 },
          { name: 'banner', size: 6 },
        ],
        [
          { name: 'heroEyebrow', size: 6 },
          { name: 'tagline', size: 6 },
        ],
        [
          { name: 'description', size: 12 },
        ],
        [
          { name: 'heroBenefitOne', size: 6 },
          { name: 'heroBenefitTwo', size: 6 },
        ],
        [
          { name: 'Button_demo', size: 6 },
          { name: 'Button_video', size: 6 },
        ],
        [
          { name: 'stats', size: 12 },
        ],
        [
          { name: 'tags', size: 12 },
        ],
        [
          { name: 'tabOverviewLabel', size: 3 },
          { name: 'tabArchitectureLabel', size: 3 },
          { name: 'tabFeaturesLabel', size: 3 },
          { name: 'tabFaqLabel', size: 3 },
        ],
        [
          { name: 'pain_points', size: 12 },
        ],
        [
          { name: 'features', size: 12 },
        ],
        [
          { name: 'architecture', size: 12 },
        ],
        [
          { name: 'companyValueHeading', size: 4 },
          { name: 'company_value', size: 8 },
        ],
        [
          { name: 'companyBadgeOne', size: 6 },
          { name: 'companyBadgeTwo', size: 6 },
        ],
        [
          { name: 'docs', size: 12 },
        ],
        [
          { name: 'common_questions', size: 12 },
        ],
        [
          { name: 'contactHeading', size: 6 },
          { name: 'contactButtonLabel', size: 6 },
        ],
        [
          { name: 'contactDescription', size: 12 },
        ],
        [
          { name: 'contactPhone', size: 6 },
          { name: 'contactEmail', size: 6 },
        ],
        [
          { name: 'contactFormLead', size: 12 },
        ],
        [
          { name: 'ai_knowledges', size: 12 },
        ],
      ],
    };
  }

  return putConfiguration(token, kind, uid, {
    settings,
    layouts,
    metadatas: mergedMeta,
  });
}

// ============================================================
// LABEL DEFINITIONS
// ============================================================

const COMPONENT_LABELS = {
  // ---- Shared ----
  'shared.seo': [
    ['metaTitle', 'Page Title', 'Appears in browser tab and Google search results'],
    ['metaDescription', 'Page Description', 'Short summary shown in Google search results (max 160 chars)'],
    ['canonical', 'Canonical URL', 'The preferred URL for this page (leave empty to use current URL)'],
    ['noIndex', 'Hide from Search Engines', 'If enabled, Google won\'t index this page'],
    ['noFollow', 'Block Link Following', 'If enabled, search engines won\'t follow links on this page'],
    ['ogImage', 'Social Share Image', 'Image shown when this page is shared on social media'],
  ],
  'shared.hero': [
    ['badgeText', 'Hero бейдж', 'Короткая надпись над главным заголовком'],
    ['titlePrimary', 'Главный заголовок', 'Первая белая строка hero-заголовка'],
    ['titleAccent', 'Акцентный заголовок', 'Вторая строка hero-заголовка с голубым акцентом'],
    ['subtitle', 'Поддерживающий текст', 'Короткий текст под главным заголовком'],
    ['title', 'Старый заголовок', 'Служебное поле старого формата. В новой форме не используется'],
  ],
  'shared.hero-home': [
    ['badgeText', 'Hero бейдж', 'Короткая надпись над главным заголовком'],
    ['titlePrimary', 'Главный заголовок (белый)', 'Первая строка главного заголовка на главной странице'],
    ['titleAccent', 'Акцентный заголовок (голубой)', 'Вторая строка заголовка с акцентным цветом'],
    ['subtitle', 'Подзаголовок', 'Короткий текст под заголовком'],
    ['primaryCta', 'Основная CTA-кнопка', 'Главная кнопка действия (текст и ссылка)'],
    ['secondaryCta', 'Вторичная CTA-кнопка', 'Дополнительная кнопка действия (текст и ссылка)'],
  ],
  'shared.link': [
    ['url', 'Link URL', 'Full URL or relative path (e.g. /products or https://...)'],
    ['label', 'Button Text', 'Text displayed on the button or link'],
    ['isExternal', 'Open in New Tab', 'If enabled, link opens in a new browser tab'],
  ],
  'shared.page-settings': [
    ['showNewsletter', 'Show Newsletter Block', 'Display a newsletter signup section on this page'],
    ['showCta', 'Show Call-to-Action', 'Display a call-to-action banner on this page'],
    ['ctaButtonLabel', 'CTA Button Text', 'Text for the call-to-action button'],
    ['ctaButtonUrl', 'CTA Button Link', 'Where the CTA button leads to'],
  ],
  'shared.card': [
    ['title', 'Card Title', ''],
    ['description', 'Card Description', ''],
    ['logo', 'Card Logo', 'Optional logo/icon image for the card'],
  ],
  'shared.stat-item': [
    ['value', 'Number', 'The statistic value (e.g. "500+", "99%", "24/7")'],
    ['label', 'Description', 'What this number represents (e.g. "Happy Clients")'],
  ],
  'shared.faq-item': [
    ['question', 'Question', ''],
    ['answer', 'Answer', 'Supports rich text formatting'],
  ],
  'shared.metric-item': [
    ['value', 'Metric Value', ''],
    ['label', 'Metric Label', ''],
  ],
  'shared.media-tag': [
    ['label', 'Хэштег', 'Текст тега публикации, например: #Company или #Новости'],
  ],
  'shared.title-item': [
    ['title', 'Текст пункта', 'Только название факта без описания и без логотипа'],
  ],
  'about.hero': [
    ['badgeText', 'Бейдж', 'Короткая подпись над основным заголовком'],
    ['titlePrimary', 'Первая строка заголовка', 'Основная строка hero-заголовка'],
    ['titleAccent', 'Акцентная строка заголовка', 'Вторая строка hero-заголовка с цветовым акцентом'],
    ['subtitle', 'Подзаголовок', 'Текст под hero-заголовком'],
  ],
  'about.hr-stat': [
    ['value', 'Значение', 'Например: 150+ или 10 лет'],
    ['label', 'Подпись', 'Что означает число'],
    ['accent', 'Цвет акцента', 'Цвет выделения карточки статистики'],
    ['fullWidth', 'На всю ширину', 'Растягивать карточку на всю строку'],
  ],
  'about.hr-brand': [
    ['badgeText', 'Бейдж', 'Короткая подпись над блоком'],
    ['heading', 'Заголовок', 'Основной заголовок блока HR-бренда'],
    ['paragraphs', 'Текст описания', 'Основной текст блока HR-бренда в обычном редакторе'],
    ['stats', 'Карточки статистики', 'Повторяемые карточки со статистикой'],
  ],
  'about.benefit-item': [
    ['iconKey', 'Иконка', 'Выберите предустановленную иконку преимущества'],
    ['title', 'Заголовок', 'Название преимущества'],
    ['description', 'Описание', 'Краткое описание преимущества'],
  ],
  'about.benefits-section': [
    ['heading', 'Заголовок', 'Заголовок секции с преимуществами'],
    ['items', 'Преимущества', 'Список карточек преимуществ'],
  ],
  'about.vacancies-block': [
    ['heading', 'Заголовок', 'Заголовок секции вакансий'],
    ['subheading', 'Подзаголовок', 'Короткий текст под заголовком секции вакансий'],
    ['requirementsLabel', 'Заголовок списка требований', 'Например: Требования'],
    ['applyLabel', 'Текст кнопки отклика', 'Например: Откликнуться'],
    ['emptyStateText', 'Текст пустого состояния', 'Показывается, если вакансий нет'],
  ],
  'about.application-form': [
    ['heading', 'Заголовок', 'Заголовок формы соискателя'],
    ['subheading', 'Подзаголовок', 'Короткий текст под заголовком формы'],
    ['nameLabel', 'Лейбл поля Имя', 'Подпись поля имени'],
    ['namePlaceholder', 'Плейсхолдер поля Имя', 'Пример заполнения поля имени'],
    ['surnameLabel', 'Лейбл поля Фамилия', 'Подпись поля фамилии'],
    ['surnamePlaceholder', 'Плейсхолдер поля Фамилия', 'Пример заполнения поля фамилии'],
    ['emailLabel', 'Лейбл поля Email', 'Подпись поля email'],
    ['emailPlaceholder', 'Плейсхолдер поля Email', 'Пример заполнения поля email'],
    ['phoneLabel', 'Лейбл поля Телефон', 'Подпись поля телефона'],
    ['phonePlaceholder', 'Плейсхолдер поля Телефон', 'Пример заполнения поля телефона'],
    ['resumeLabel', 'Лейбл поля Резюме / LinkedIn', 'Подпись поля со ссылкой на резюме'],
    ['resumePlaceholder', 'Плейсхолдер поля Резюме / LinkedIn', 'Пример заполнения поля ссылки'],
    ['uploadText', 'Текст блока загрузки', 'Основной текст в зоне загрузки файла'],
    ['uploadHint', 'Подсказка блока загрузки', 'Форматы и ограничения файла'],
    ['submitLabel', 'Текст кнопки отправки', 'Подпись кнопки отправки формы'],
    ['privacyText', 'Текст под кнопкой', 'Юридический текст под кнопкой формы'],
  ],

  // ---- Media Page Components ----
  'media.hero': [
    ['badgeText', 'Бейдж', 'Короткая подпись над заголовком'],
    ['titlePrimary', 'Первая строка заголовка', 'Основная строка hero-заголовка (белая)'],
    ['titleAccent', 'Акцентная строка заголовка', 'Вторая строка hero-заголовка (голубая)'],
    ['subtitle', 'Подзаголовок', 'Текст под hero-заголовком'],
  ],
  'media.posts-feed': [
    ['allCategoryLabel', 'Вкладка «Все»', 'Текст первой вкладки категорий, например: Все материалы'],
    ['featuredBadge', 'Бейдж главной статьи', 'Текст на бейдже самой свежей статьи, например: Главное'],
    ['readMoreLabel', 'Кнопка «Читать полностью»', 'Текст кнопки перехода в большой карточке'],
    ['loadMoreLabel', 'Кнопка «Загрузить ещё»', 'Текст кнопки подгрузки следующей порции статей'],
    ['emptyStateText', 'Текст при пустой ленте', 'Показывается, если нет статей для отображения'],
    ['initialItemsCount', 'Статей при первой загрузке', 'Сколько карточек показывать сразу (без больших карт)'],
    ['showFeaturedCard', 'Показывать большую первую карточку', 'Разворачивать самую свежую статью в большой блок'],
  ],
  'media.social-link': [
    ['network', 'Соцсеть', 'Определяет иконку: linkedin, instagram, telegram, youtube'],
    ['label', 'Подпись', 'Название соцсети, которое отображается под иконкой'],
    ['url', 'Ссылка (URL)', 'Полная ссылка на профиль или канал'],
  ],
  'media.social-cta': [
    ['heading', 'Заголовок', 'Заголовок блока соцсетей'],
    ['description', 'Подзаголовок', 'Короткий текст под заголовком'],
    ['links', 'Кнопки соцсетей', 'Список кнопок: иконка задаётся типом, подпись и ссылка — вручную'],
  ],

  // ---- Block Components ----
  'blocks.rich-text': [
    ['heading', 'Section Title', 'Optional heading above the text'],
    ['body', 'Content', 'Rich text content with formatting'],
  ],
  'blocks.article-text': [
    ['body', 'Текст блока', 'Текстовый фрагмент внутри статьи'],
  ],
  'blocks.article-image': [
    ['image', 'Изображение', 'Картинка внутри статьи'],
    ['caption', 'Подпись к изображению', 'Короткий текст под изображением'],
  ],
  'blocks.article-video': [
    ['videoFile', 'Видео-файл', 'Загрузите видеофайл (если не используется ссылка)'],
    ['videoUrl', 'Ссылка на видео', 'YouTube/Vimeo URL (если не используется файл)'],
    ['poster', 'Постер', 'Изображение-превью для видеофайла'],
    ['caption', 'Подпись к видео', 'Короткий текст под видео'],
  ],
  'case.content-markdown': [
    ['title', 'Заголовок текстового блока', 'Необязательный заголовок дополнительного текстового блока'],
    ['body', 'Текст блока', 'Форматируемый текст с редактором, списками, ссылками и вставками'],
  ],
  'case.content-image': [
    ['image', 'Изображение', 'Дополнительное изображение внутри кейса'],
    ['caption', 'Подпись', 'Короткая подпись под изображением'],
  ],
  'case.content-video': [
    ['videoFile', 'Видео-файл', 'Локальный видеофайл для вставки в кейс'],
    ['videoUrl', 'Ссылка на видео', 'Ссылка на YouTube, Vimeo или внешний видеофайл'],
    ['poster', 'Постер', 'Изображение-превью для видео'],
    ['caption', 'Подпись', 'Короткая подпись под видео'],
  ],
  'case.award': [
    ['icon', 'Иконка награды', 'Выберите иконку для карточки награды'],
    ['title', 'Заголовок награды', 'Короткий заголовок карточки награды'],
    ['text', 'Текст награды', 'Основной текст награды или достижения'],
    ['image', 'Изображение награды', 'Опциональное изображение или логотип награды'],
    ['linkUrl', 'Ссылка награды', 'Если заполнено, в карточке появится ссылка'],
  ],
  'case.share-button': [
    ['platform', 'Платформа', 'Куда делиться: facebook, linkedin, x или copy. link сохранён как старый алиас для совместимости'],
    ['url', 'Переопределённая ссылка', 'Необязательно. Если заполнено, будет открываться или копироваться именно этот адрес вместо URL текущей страницы'],
  ],
  'blocks.cta-banner': [
    ['title', 'Banner Headline', ''],
    ['text', 'Banner Text', ''],
    ['button', 'Action Button', 'Button with link'],
    ['variant', 'Banner Style', 'gradient = colorful, outlined = border only, solid = filled'],
  ],
  'blocks.cta-products': [
    ['heading', 'Заголовок CTA', 'Главный текст блока «Не знаете, что выбрать?»'],
    ['description', 'Описание CTA', 'Короткий серый текст под заголовком'],
    ['primaryButton', 'Основная кнопка', 'Например: «Получить консультацию»'],
  ],
  'blocks.cards-grid': [
    ['heading', 'Section Title', ''],
    ['subheading', 'Section Subtitle', ''],
    ['columns', 'Columns Per Row', 'Number of cards per row (2, 3, or 4)'],
    ['cards', 'Cards', 'Add individual cards to the grid'],
  ],
  'blocks.stats-section': [
    ['heading', 'Section Title', ''],
    ['items', 'Statistics', 'Add number + description pairs'],
  ],
  'blocks.faq-section': [
    ['heading', 'Section Title', ''],
    ['items', 'Questions & Answers', 'Expandable FAQ items'],
  ],
  'blocks.logos-section': [
    ['heading', 'Section Title', 'e.g. "Trusted by Leading Companies"'],
    ['logos', 'Logo Images', 'Upload client/partner logo images'],
  ],
  'blocks.gallery': [
    ['heading', 'Gallery Title', ''],
    ['images', 'Photos', 'Upload multiple images for the gallery'],
  ],
  'blocks.testimonials-section': [
    ['heading', 'Section Title', ''],
    ['buttonText', 'Button Text', 'Text for the CTA button under testimonials'],
    ['testimonials', 'Client Reviews', 'Individual testimonial entries'],
  ],
  'blocks.solutions-tabs': [
    ['heading', 'Section Title', ''],
    ['remoteTabLabel', 'First Tab Name', 'Label for the first category tab'],
    ['dataTabLabel', 'Second Tab Name', 'Label for the second category tab'],
    ['remoteProducts', 'First Tab Products', 'Products shown under the first tab'],
    ['dataProducts', 'Second Tab Products', 'Products shown under the second tab'],
    ['ctaButton', 'View All Button', ''],
  ],
  'blocks.products-catalog': [
    ['detailsButtonLabel', 'Текст кнопки на карточке', 'Например: «Узнать подробнее»'],
    ['products', 'Продукты каталога', 'Добавляйте продукты сразу списком, как в отзывах'],
  ],
  'blocks.library-catalog': [
    ['detailsButtonLabel', 'Текст кнопки (публичный)', 'Например: «Скачать»'],
    ['gatedButtonLabel', 'Текст кнопки (по запросу)', 'Например: «Получить доступ»'],
    ['resources', 'Материалы каталога', 'Добавляйте материалы сразу списком из коллекции библиотеки'],
  ],
  'blocks.library-access-modal': [
    ['badgeLabel', 'Бейдж закрытого материала', 'Короткая метка над заголовком модального окна'],
    ['title', 'Заголовок модалки', 'Главный заголовок окна запроса доступа'],
    ['description', 'Описание модалки', 'Краткое объяснение, какие данные нужно заполнить'],
    ['nameLabel', 'Лейбл поля имени', 'Подпись над полем имени'],
    ['namePlaceholder', 'Плейсхолдер имени', 'Подсказка внутри поля имени'],
    ['emailLabel', 'Лейбл поля email', 'Подпись над полем рабочего email'],
    ['emailPlaceholder', 'Плейсхолдер email', 'Подсказка внутри поля рабочего email'],
    ['aboutLabel', 'Лейбл поля о себе', 'Подпись над большим текстовым полем'],
    ['aboutPlaceholder', 'Плейсхолдер поля о себе', 'Подсказка, что именно пользователь должен рассказать'],
    ['consentLabel', 'Текст согласия', 'Текст рядом с чекбоксом согласия на обработку данных'],
    ['submitLabel', 'Текст кнопки отправки', 'Текст основной кнопки в обычном состоянии'],
    ['submittingLabel', 'Текст при отправке', 'Показывается во время отправки формы'],
    ['successMessage', 'Сообщение об успехе', 'Показывается после успешной отправки'],
    ['errorMessage', 'Сообщение об ошибке', 'Общая ошибка, если отправка не удалась'],
    ['missingResourceMessage', 'Ошибка без материала', 'Если система не смогла определить выбранный материал'],
  ],
  'blocks.home-products-section': [
    ['title', 'Название раздела', 'Например: «Организация работы»'],
    ['detailsButtonLabel', 'Текст кнопки «Подробнее»', 'Текст кнопки перехода в карточках этого раздела'],
    ['featuredProduct', 'Первый продукт (крупный)', 'Продукт, который показывается первым большим блоком'],
    ['products', 'Продукты раздела', 'Список продуктов для раздела; первый будет показан крупно, если не задан вручную'],
  ],
  'blocks.gartner-awards': [
    ['heading', 'Section Title', ''],
    ['description', 'Section Description', ''],
    ['awards', 'Award Badges', 'Upload award/certification images'],
  ],
  'blocks.map-section': [
    ['heading', 'Section Title', ''],
    ['subheading', 'Section Subtitle', ''],
  ],
  'blocks.about-preview': [
    ['badgeText', 'Badge Label', 'Small label above the heading'],
    ['heading', 'Section Title', ''],
    ['keyFactsHeading', 'Заголовок блока ключевых фактов', 'Например: «Ключевые факты»'],
    ['keyFacts', 'Key Facts', 'Short bullet points about the company'],
    ['stats', 'Statistics', 'Key numbers (e.g. years, clients, projects)'],
    ['partnerBadgesHeading', 'Заголовок блока партнёрских бейджей', 'Например: «Признание вендоров»'],
    ['partnerBadgesDescription', 'Описание блока партнёрских бейджей', 'Короткое пояснение под заголовком блока бейджей'],
    ['partnerBadges', 'Partner Badges', 'Partner/certification badge images'],
    ['backgroundImage', 'Background Image', ''],
  ],
  'blocks.news-preview': [
    ['heading', 'Section Title', 'e.g. "Latest News"'],
    ['subheading', 'Section Subtitle', ''],
    ['ctaButton', 'Кнопка раздела новостей', 'Текст и ссылка кнопки под списком новостей'],
    ['media_posts', 'Новости в блоке', 'Добавляйте/сортируйте новости вручную — порядок сохраняется'],
  ],
  'blocks.contact-form': [
    ['heading', 'Заголовок формы', 'Крупный заголовок блока обратной связи'],
    ['phoneLabel', 'Лейбл телефона', 'Подпись над телефоном слева и в форме'],
    ['phone', 'Телефон', 'Контактный номер компании'],
    ['emailLabel', 'Лейбл email', 'Подпись над email слева и в форме'],
    ['email', 'Email', 'Контактный email компании'],
    ['nameLabel', 'Лейбл поля имени', 'Подпись для поля имени в форме'],
    ['namePlaceholder', 'Плейсхолдер имени', 'Текст-заполнитель поля имени'],
    ['phonePlaceholder', 'Плейсхолдер телефона', 'Текст-заполнитель поля телефона'],
    ['emailPlaceholder', 'Плейсхолдер email', 'Текст-заполнитель поля email'],
    ['directionLabel', 'Лейбл направления', 'Подпись поля выбора направления в форме'],
    ['directionPlaceholder', 'Плейсхолдер направления', 'Текст до выбора направления в выпадающем списке'],
    ['topicLabel', 'Лейбл темы обращения', 'Подпись для выбора темы'],
    ['topicPlaceholder', 'Плейсхолдер темы', 'Текст-заполнитель до выбора темы'],
    ['topicOptions', 'Опции темы обращения', 'Список вариантов темы в выпадающем списке'],
    ['messageLabel', 'Лейбл сообщения', 'Подпись поля сообщения'],
    ['messagePlaceholder', 'Плейсхолдер сообщения', 'Текст-заполнитель поля сообщения'],
    ['submitButtonLabel', 'Текст кнопки отправки', 'Текст главной кнопки формы'],
    ['privacyText', 'Текст под кнопкой', 'Примечание о персональных данных'],
  ],
  'blocks.newsletter': [
    ['heading', 'Section Title', ''],
    ['text', 'Description Text', ''],
    ['buttonLabel', 'Subscribe Button Text', ''],
    ['placeholder', 'Email Field Placeholder', ''],
  ],
  'blocks.vacancies-section': [
    ['heading', 'Section Title', ''],
    ['vacancies', 'Job Listings', 'Select vacancy entries to display'],
  ],
  'blocks.benefits-grid': [
    ['heading', 'Section Title', ''],
    ['items', 'Benefit Items', 'Cards with icon, title, and description'],
  ],
  'blocks.offices-section': [
    ['heading', 'Section Title', ''],
    ['offices', 'Office Locations', 'Select offices from the Office collection (order is preserved)'],
  ],
  'blocks.hr-manifesto': [
    ['heading', 'Section Title', ''],
    ['body', 'Manifesto Text', 'Rich text content for the HR manifesto'],
    ['stats', 'Key Numbers', 'Statistics related to the manifesto'],
  ],

  // ---- Product Components ----
  'product.features': [
    ['heading', 'Заголовок секции', ''],
    ['items', 'Список возможностей', 'Отдельные возможности с заголовком и описанием'],
  ],
  'product.feature-item': [
    ['title', 'Заголовок карточки', 'Название возможности'],
    ['description', 'Описание карточки', 'Краткое описание возможности без логотипа'],
  ],
  'product.architecture': [
    ['heading', 'Заголовок секции', ''],
    ['steps', 'Шаги архитектуры', 'Пошаговая схема архитектуры'],
  ],
  'product.pain-points': [
    ['heading', 'Заголовок секции', 'Например: «Какие проблемы решаем»'],
    ['items', 'Болевые точки', 'Список проблем с заголовком и описанием'],
  ],
  'product.pain-point-item': [
    ['title', 'Заголовок карточки', 'Название проблемы'],
    ['description', 'Описание карточки', 'Описание болевой точки без логотипа'],
  ],
  'product.docs-links': [
    ['heading', 'Заголовок секции', ''],
    ['items', 'Ссылки на документацию', 'Ссылки на документы, whitepaper и руководства'],
  ],
  'product.trust-block': [
    ['heading', 'Заголовок секции', ''],
    ['body', 'Описание доверия', 'Текст, объясняющий, почему можно доверять этому продукту'],
    ['badges', 'Бейджи доверия', 'Изображения сертификаций и бейджей доверия'],
  ],
  'product.doc-item': [
    ['tag', 'Тэг документа', 'Короткий текст-тэг над названием (например: WHITE PAPER, CASE STUDY, SPEC)'],
    ['title', 'Название документа', ''],
    ['url', 'Ссылка на материал', 'Необязательно. Если заполнено, карточка будет вести на внешний адрес'],
    ['file', 'Прикреплённый файл', 'Необязательно. Загрузите файл, если материал хранится в CMS'],
  ],
};

const PAGE_LABELS = {
  'api::header.header': [
    ['navLinks', '🧭 Пункты меню', 'Main navigation links used in site header'],
    ['contactsButton', '📞 Кнопка контактов', 'Primary CTA button shown in header'],
  ],
  'api::footer.footer': [
    ['description', '📝 Описание под логотипом', 'Короткое описание компании под логотипом'],
    ['socialLinks', '🔗 Соц. кнопки', 'Две маленькие квадратные кнопки (например: In, Fb)'],
    ['productsTitle', '📦 Заголовок колонки «Продукты»', 'Название колонки с продуктовыми ссылками'],
    ['productsLinks', '📦 Ссылки колонки «Продукты»', 'Ссылки с названиями и URL (как в хедере)'],
    ['companyTitle', '🏢 Заголовок колонки «Компания»', 'Название колонки с корпоративными ссылками'],
    ['companyLinks', '🏢 Ссылки колонки «Компания»', 'Ссылки с названиями и URL (как в хедере)'],
    ['contactsTitle', '📞 Заголовок «Контакты»', 'Заголовок контактной колонки'],
    ['address', '📍 Адрес', 'Текст адреса (иконка фиксированная на фронте)'],
    ['phone', '☎️ Телефон', 'Номер телефона (иконка фиксированная на фронте)'],
    ['email', '✉️ Почта', 'Email-адрес (иконка фиксированная на фронте)'],
    ['bottomText', '© Нижний текст', 'Текст копирайта в нижней строке футера'],
    ['policyLink', '🛡️ Политика конфиденциальности', 'Текст и ссылка в нижней правой части футера'],
    ['termsLink', '📄 Пользовательское соглашение', 'Текст и ссылка в нижней правой части футера'],
  ],
  'api::home-page.home-page': [
    ['pageName', 'Page Name', 'Short page name used in breadcrumb navigation'],
    ['seo', '🔍 SEO Settings', 'Search engine optimization — title, description, social image'],
    ['hero', '🎯 Page Header', 'The large header section with title, subtitle, and buttons'],
    ['client_logos', '🏢 Client Logos', 'Scrolling logo carousel of your clients/partners'],
    ['productsSections', '🗂️ Секции продуктов (главная)', 'Два раздела продуктов на главной с выбором первого (крупного) продукта'],
    ['solutions', '💡 Solutions & Products', 'Tabbed section showcasing product categories'],
    ['awards', '🏆 Awards & Recognition', 'Industry awards, certifications, badges'],
    ['stats', '📊 Key Statistics', 'Number counters (clients, projects, years, etc.)'],
    ['testimonials', '💬 Client Testimonials', 'Client quotes and reviews'],
    ['geography', '🌍 Geography & Coverage', 'Map section showing your coverage area'],
    ['about_preview', '🏢 About Company Preview', 'Short company overview section'],
    ['news', '📰 Latest News', 'Auto-loaded latest news posts from Media Posts'],
    ['contact_form', '📧 Contact Form', 'Inquiry form with company contact info'],
    ['extra_blocks', '➕ Additional Blocks', 'Optional extra content sections — drag & drop any block'],
    ['settings', '⚙️ Page Settings', 'Newsletter visibility, CTA banner settings'],
  ],
  'api::products-page.products-page': [
    ['pageName', 'Page Name', 'Short page name used in breadcrumb navigation'],
    ['seo', '🔍 SEO Settings', 'Search engine optimization — title, description, social image'],
    ['hero', '🎯 Page Header', 'The large header section with title, subtitle, and buttons'],
    ['productsCatalog', '📦 Каталог карточек продуктов', 'Выбор продуктов из коллекции + описание/теги для страницы'],
    ['productsCta', '📢 Блок призыва к действию', 'CTA-блок страницы продуктов с двумя кнопками'],
  ],
  'api::cases-page.cases-page': [
    ['pageName', 'Название страницы', 'Короткое имя страницы для хлебных крошек и админки'],
    ['hero', 'Шапка страницы', 'Hero-секция списка кейсов'],
    ['industryLabel', 'Главная группа: Индустрия', 'Подпись первой главной категории фильтра'],
    ['solutionLabel', 'Главная группа: Решение', 'Подпись второй главной категории фильтра'],
    ['productLabel', 'Главная группа: Продукт', 'Подпись третьей главной категории фильтра'],
    ['allItemsLabel', 'Кнопка «Все»', 'Подпись кнопки сброса подкатегорий'],
    ['emptyStateTitle', 'Заголовок пустого состояния', 'Показывается, если кейсов или фильтра нет'],
    ['emptyStateDescription', 'Описание пустого состояния', 'Дополнительный текст под заголовком пустого состояния'],
    ['openCaseLabel', 'Текст ссылки карточки', 'Текст ссылки или кнопки открытия кейса в карточке списка'],
    ['shareTitle', 'Заголовок блока поделиться', 'Текст в боковом блоке шаринга на странице кейса'],
    ['shareButtons', 'Кнопки шаринга', 'Список кнопок блока поделиться. Платформа задаёт иконку и поведение, ссылка необязательна'],
    ['caseNotFoundTitle', 'Текст «кейс не найден»', 'Показывается, если страница кейса не загрузилась или slug не найден'],
    ['metaEmptyLabel', 'Текст пустого значения', 'Показывается, если у кейса не заполнены мета-данные'],
    ['videoLinkLabel', 'Текст ссылки видео', 'Подпись ссылки для внешнего видео в кейсе'],
    ['awardLinkLabel', 'Текст ссылки награды', 'Подпись ссылки в карточке награды'],
    ['shareCopiedToast', 'Текст уведомления о копировании', 'Показывается после копирования ссылки на кейс'],
    ['cta', 'Нижний CTA-блок', 'Блок призыва к действию внизу страницы кейсов'],
  ],
  'api::library-page.library-page': [
    ['pageName', 'Page Name', 'Short page name used in breadcrumb navigation'],
    ['seo', '🔍 SEO Settings', 'Search engine optimization'],
    ['hero', '🎯 Page Header', 'Header with title and subtitle'],
    ['allCategoryLabel', 'Текст вкладки «Все»', 'Например: «Все материалы»'],
    ['emptyFilterMessage', 'Пустая категория', 'Сообщение, если в категории нет карточек'],
    ['resourcesCatalog', '📚 Каталог материалов', 'Выбор карточек материалов из коллекции библиотеки + тексты кнопок'],
    ['accessModal', '🔐 Модалка запроса доступа', 'Тексты формы, которую пользователь заполняет для закрытого материала'],
    ['newsletter', '📬 Newsletter Signup', 'Email subscription form'],
  ],
  'api::media-page.media-page': [
    ['pageName', 'Название страницы', 'Короткое имя страницы для хлебных крошек и админки'],
    ['hero', 'Шапка страницы', 'Hero-секция: бейдж, двухстрочный заголовок, подзаголовок'],
    ['postsFeed', 'Лента статей', 'Тексты и параметры отображения ленты: бейджи, кнопки, количество'],
    ['shareTitle', 'Заголовок блока поделиться', 'Текст над кнопками шаринга в статье медиа'],
    ['shareButtons', 'Кнопки шаринга', 'Список платформ для шаринга статьи. Порядок и набор управляются из CMS'],
    ['shareCopiedToast', 'Текст уведомления о копировании', 'Показывается после копирования ссылки на статью'],
    ['socialCta', 'Блок соцсетей', 'Заголовок и кнопки соцсетей с настраиваемыми ссылками'],
  ],
  'api::about-page.about-page': [
    ['pageName', 'Название страницы', 'Короткое имя страницы для хлебных крошек и админки'],
    ['hero', 'Шапка страницы', 'Главный экран страницы О компании / Карьера'],
    ['hrBrand', 'HR бренд', 'Блок с позиционированием компании для соискателей'],
    ['benefits', 'Почему выбирают нас', 'Секция с преимуществами компании'],
    ['vacanciesBlock', 'Блок вакансий', 'Тексты секции открытых вакансий'],
    ['applicationForm', 'Форма заявки', 'Тексты и подписи формы соискателя'],
  ],
  'api::chat-widget.chat-widget': [
    ['pageName', 'Название записи', 'Стабильное имя single type в админке'],
    ['greetingMessage', '💬 Приветственное сообщение', 'Первое сообщение от AI-ассистента при открытии чата'],
    ['suggestion1', 'Подсказка 1', 'Первая кнопка-подсказка — нажимается, чтобы начать диалог'],
    ['suggestion2', 'Подсказка 2', 'Вторая кнопка-подсказка'],
    ['suggestion3', 'Подсказка 3', 'Третья кнопка-подсказка'],
    ['inputPlaceholder', 'Плейсхолдер поля ввода', 'Текст в поле ввода до начала набора сообщения'],
    ['agentName', 'Имя агента', 'Заголовок шапки чата (например: Company AI Assistant)'],
    ['agentStatus', 'Статус агента', 'Подзаголовок под именем агента (например: Online Support)'],
  ],
  'api::not-found-page.not-found-page': [
    ['pageName', 'Название записи', 'Служебное имя 404-страницы в админке'],
    ['statusLabel', 'Бейдж статуса', 'Короткая подпись над основным заголовком'],
    ['title', 'Заголовок страницы', 'Главный текст 404-страницы'],
    ['description', 'Описание страницы', 'Поясняющий текст под заголовком'],
    ['primaryButton', 'Основная кнопка', 'Главная CTA-кнопка на 404-странице'],
    ['secondaryButton', 'Вторичная кнопка', 'Дополнительная CTA-кнопка на 404-странице'],
    ['contactsLink', 'Ссылка на контакты', 'Быстрая ссылка в нижней части страницы'],
    ['aboutLink', 'Ссылка «О компании»', 'Вторая нижняя ссылка 404-страницы'],
    ['emailLabel', 'Подпись email-ссылки', 'Текст нижней email-ссылки'],
    ['supportEmail', 'Email поддержки', 'Адрес, на который ведёт нижняя email-ссылка'],
  ],
  'api::contacts-page.contacts-page': [
    ['pageName', 'Page Name', 'Short page name used in breadcrumb navigation'],
    ['seo', '🔍 SEO Settings', 'Search engine optimization'],
    ['hero', '🎯 Page Header', 'Header with title and subtitle'],
    ['offices', '🏢 Office Locations', 'List of office addresses and contact info'],
    ['contact_form', '📧 Contact Form', 'Inquiry form with contact details'],
    ['map', '🌍 Map', 'Interactive map section'],
    ['faq', '❓ FAQ', 'Frequently asked questions'],
    ['extra_blocks', '➕ Additional Blocks', 'Optional extra content sections'],
    ['settings', '⚙️ Page Settings', 'Newsletter visibility, CTA settings'],
  ],
};

// Collection types
const COLLECTION_LABELS = {
  'api::media-post.media-post': [
    ['title', 'Заголовок новости', 'Основной заголовок публикации'],
    ['thesis', 'Тезис карточки', 'Короткий тезис/подводка для карточки на главной странице'],
    ['displayDate', 'Дата отображения', 'Необязательная дата для показа на сайте. Если поле пустое, дата в карточке и в посте не отображается'],
    ['slug', 'URL-слаг', 'Автоматически формируется из заголовка и используется в URL'],
    ['contentBlocks', 'Блоки статьи', 'Конструктор статьи: текст, изображения и видео с произвольным порядком'],
    ['coverImage', 'Обложка', 'Главное изображение публикации'],
    ['category_media', 'Категория', 'Категория медиа-поста'],
    ['author', 'Автор', 'Имя автора публикации'],
    ['authorRole', 'Должность автора', 'Роль или должность автора под именем на фронте'],
    ['tags', 'Хэштеги', 'Повторяемый список тегов публикации для вывода на детальной странице и в карточках'],
    ['is_top', 'Закрепить наверху', 'Показывать публикацию вверху списка'],
  ],
  'api::product.product': [
    ['title', 'Название продукта', 'Основное название продукта в каталоге и на странице продукта'],
    ['category_product', 'Категория продукта', 'Связь с категорией для фильтрации/группировки'],
    ['slug', 'URL-слаг', 'Используется в URL: /products/{slug}'],
    ['banner', 'Hero изображение', 'Основное изображение продукта в верхней части страницы'],
    ['heroEyebrow', 'Hero надпись', 'Небольшая подпись над заголовком продукта'],
    ['tagline', 'Hero заголовок', 'Основной заголовок в hero-секции страницы продукта'],
    ['description', 'Hero описание', 'Текст под hero-заголовком страницы продукта'],
    ['heroBenefitOne', 'Hero преимущество №1', 'Первое короткое преимущество рядом с CTA-кнопками'],
    ['heroBenefitTwo', 'Hero преимущество №2', 'Второе короткое преимущество рядом с CTA-кнопками'],
    ['Button_demo', 'Основная CTA-кнопка', 'Главная кнопка в hero (текст + ссылка)'],
    ['Button_video', 'Вторичная CTA-кнопка', 'Вторичная кнопка в hero (текст + ссылка)'],
    ['stats', 'Hero статистика', 'Карточки статистики в правой колонке hero'],
    ['tags', 'Теги продукта', 'Ключевые слова для карточки и фильтрации'],
    ['tabOverviewLabel', 'Название вкладки: Обзор', 'Название первой вкладки'],
    ['tabArchitectureLabel', 'Название вкладки: Архитектура', 'Название вкладки архитектуры'],
    ['tabFeaturesLabel', 'Название вкладки: Возможности', 'Название вкладки возможностей'],
    ['tabFaqLabel', 'Название вкладки: FAQ', 'Название вкладки FAQ'],
    ['pain_points', 'Блок болевых точек', 'Проблемы, которые решает продукт'],
    ['features', 'Блок возможностей', 'Основные возможности продукта'],
    ['architecture', 'Блок архитектуры', 'Заголовок архитектуры и карточки шагов'],
    ['companyValueHeading', 'Заголовок ценности компании', 'Заголовок над описанием ценности'],
    ['company_value', 'Описание ценности компании', 'Основной текст в блоке ценности/доверия'],
    ['companyBadgeOne', 'Бейдж ценности компании №1', 'Первый компактный бейдж в блоке ценности/доверия'],
    ['companyBadgeTwo', 'Бейдж ценности компании №2', 'Второй компактный бейдж в блоке ценности/доверия'],
    ['docs', 'Блок документов', 'Файлы и внешние ссылки для материалов продукта'],
    ['common_questions', 'Блок FAQ', 'Блок вопросов и ответов'],
    ['contactHeading', 'Заголовок блока контактов', 'Заголовок в нижнем контактном блоке'],
    ['contactDescription', 'Описание блока контактов', 'Описание в нижнем контактном блоке'],
    ['contactPhone', 'Телефон контакта', 'Телефон в нижнем контактном блоке'],
    ['contactEmail', 'Email контакта', 'Email в нижнем контактном блоке'],
    ['contactFormLead', 'Подпись формы контакта', 'Короткий поясняющий текст над кнопкой контакта'],
    ['contactButtonLabel', 'Текст кнопки контакта', 'Текст нижней CTA-кнопки'],
    ['ai_knowledges', 'Связанные AI-материалы', 'Связанные записи AI Knowledge для этого продукта'],
  ],
  'api::case-taxonomy.case-taxonomy': [
    ['title', 'Название подкатегории', 'Название подкатегории в выбранной главной группе'],
    ['slug', 'URL-слаг', 'Стабильный технический идентификатор подкатегории'],
    ['group', 'Главная группа', 'К какой группе относится подкатегория: индустрия, решение или продукт'],
    ['sortOrder', 'Порядок сортировки', 'Чем меньше число, тем выше подкатегория в списке'],
  ],
  'api::case.case': [
    ['title', 'Заголовок кейса', 'Название кейса на карточке и детальной странице'],
    ['slug', 'URL-слаг', 'Используется в URL: /cases/{slug}'],
    ['sortOrder', 'Порядок сортировки', 'Чем меньше число, тем выше кейс в списке'],
    ['clientName', 'Название клиента', 'Название компании или бренда для этого кейса'],
    ['backLabel', 'Текст кнопки назад', 'Надпись кнопки под хлебными крошками (например: Все кейсы)'],
    ['backUrl', 'Ссылка кнопки назад', 'Куда ведёт кнопка назад (например: /cases)'],
    ['logo', 'Лого клиента', 'Логотип над заголовком кейса'],
    ['coverImage', 'Обложка кейса', 'Главное изображение кейса'],
    ['excerpt', 'Краткое описание', 'Короткое описание для вступления'],
    ['industryCategories', 'Подкатегории индустрии', 'Можно выбрать несколько подкатегорий из группы «Индустрия»'],
    ['solutionCategories', 'Подкатегории решений', 'Можно выбрать несколько подкатегорий из группы «Решение»'],
    ['productCategories', 'Подкатегории продуктов', 'Можно выбрать несколько подкатегорий из группы «Продукт»'],
    ['businessTaskTitle', 'Заголовок секции «Бизнес-задача»', 'Локализуемый заголовок первой обязательной секции'],
    ['businessTaskBody', 'Текст секции «Бизнес-задача»', 'Форматируемый текст первой обязательной секции'],
    ['betweenTaskAndSolutionBlocks', 'Блоки между задачей и решением', 'Дополнительные markdown, фото или видео между первой и второй секцией'],
    ['solutionSectionTitle', 'Заголовок секции «Решение»', 'Локализуемый заголовок второй обязательной секции'],
    ['solutionSectionBody', 'Текст секции «Решение»', 'Форматируемый текст второй обязательной секции'],
    ['betweenSolutionAndResultBlocks', 'Блоки между решением и результатом', 'Дополнительные markdown, фото или видео между второй и третьей секцией'],
    ['resultTitle', 'Заголовок секции «Результат»', 'Локализуемый заголовок третьей обязательной секции'],
    ['resultBody', 'Текст секции «Результат»', 'Форматируемый текст третьей обязательной секции'],
    ['afterResultBlocks', 'Блоки после результата', 'Дополнительные markdown, фото или видео после секции результата'],
    ['awards', 'Награды', 'Одна или несколько наград, достижений или акцентных итогов кейса'],
  ],
  'api::testimonial.testimonial': [
    ['quote', 'Testimonial Quote', 'The actual quote from the client'],
    ['name', 'Person Name', ''],
    ['role', 'Job Title', ''],
    ['company', 'Company Name', ''],
    ['avatar', 'Photo', 'Profile photo of the person'],
  ],
  'api::client-logo.client-logo': [
    ['name', 'Company Name', ''],
    ['logo', 'Logo Image', 'Upload the company logo (SVG or PNG preferred)'],
    ['url', 'Website URL', 'Link to the company website'],
    ['order', 'Sort Order', 'Lower = shown first'],
  ],
  'api::library-resource.library-resource': [
    ['title', 'Название материала', 'Заголовок карточки и письма с материалом'],
    ['library_category', 'Категория', 'Категория материала в библиотеке'],
    ['file', 'Файл материала', 'Сам файл, который будет доступен по прямой ссылке или отправлен после одобрения'],
    ['is_public', 'Публичный доступ', 'Если выключено, материал доступен только после заявки и ручного одобрения'],
    ['description', 'Описание', 'Описание карточки материала в каталоге'],
    ['email_html', 'HTML письма с материалом', 'Шаблон письма, которое уйдет пользователю после ручного одобрения заявки'],
    ['newsletter_delivery_status', 'Статус рассылки', 'Черновик — не отправлять. Готово к отправке — отправить подписчикам при сохранении. Отправлено — рассылка уже выполнена'],
    ['newsletter_subject', 'Тема письма рассылки', 'Если пусто, в теме будет использовано название материала'],
    ['notification_sent_at', 'Когда отправлена рассылка', 'Дата и время последней отправки этого материала подписчикам'],
  ],
  'api::newsletter-subscriber.newsletter-subscriber': [
    ['email', 'Email подписчика', 'Адрес, на который может уйти рассылка'],
    ['subscriptionStatus', 'Статус подписки', 'Активна подписка или нет'],
    ['source', 'Источник подписки', 'С какой формы или страницы пришел подписчик'],
    ['locale', 'Локаль', 'Язык, с которым подписался пользователь'],
    ['subscribedAt', 'Дата первой подписки', 'Когда пользователь впервые подписался'],
    ['lastSubscribedAt', 'Дата последней подписки', 'Когда статус подписки обновлялся в последний раз'],
  ],
  'api::library-access-request.library-access-request': [
    ['requesterName', 'Имя заявителя', 'Как представился пользователь в форме доступа'],
    ['requesterEmail', 'Email заявителя', 'На этот адрес будет отправлена персональная ссылка после отправки доступа'],
    ['about', 'Информация о заявителе', 'Подробности о компании, роли и причине запроса'],
    ['requestStatus', 'Статус заявки', 'Новая, в работе, отправлена или отклонена. При выборе sent письмо со ссылкой уходит сразу.'],
    ['libraryResource', 'Связанный материал', 'Какой закрытый материал запросил пользователь'],
    ['resourceTitle', 'Название материала', 'Снимок названия на момент запроса'],
    ['consent', 'Согласие на обработку данных', 'Подтвердил ли пользователь согласие в форме'],
    ['locale', 'Локаль заявки', 'Язык, с которым пользователь отправил заявку'],
    ['source', 'Источник заявки', 'Обычно website, можно использовать для интеграций'],
    ['requestOrigin', 'Адрес сайта для ссылки', 'Именно отсюда берется базовый адрес, если PUBLIC_URL не задан'],
    ['managerNote', 'Комментарий менеджера', 'Внутреннее решение или пояснение по заявке'],
    ['requestedAt', 'Когда заявка создана', 'Дата и время поступления заявки'],
    ['rejectedAt', 'Когда отклонена', 'Дата и время отклонения заявки'],
    ['sentAt', 'Когда письмо отправлено', 'Дата и время отправки письма с персональной ссылкой'],
    ['accessTokenHash', 'Хеш ссылки доступа', 'Техническое поле. Менеджеру обычно не нужно'],
    ['accessTokenExpiresAt', 'Ссылка действует до', 'Дата и время истечения персональной ссылки'],
    ['accessLinkSentAt', 'Когда ссылка отправлена', 'Дата и время отправки персональной ссылки'],
    ['downloadCount', 'Количество скачиваний', 'Сколько раз материал скачали по этой ссылке'],
    ['lastDownloadedAt', 'Последнее скачивание', 'Когда материал последний раз скачивали по ссылке'],
  ],
  'api::office.office': [
    ['city', 'Город', ''],
    ['address', 'Адрес', 'Основная строка адреса офиса'],
    ['addressDetails', 'Детали адреса', 'Дополнительная строка под адресом: этаж, офис, ориентир'],
    ['phone', 'Телефон', ''],
    ['email', 'Email', ''],
    ['workHours', 'График работы', 'Текст графика под телефоном'],
    ['latitude', 'Широта', 'Координата для карты'],
    ['longitude', 'Долгота', 'Координата для карты'],
    ['mapEmbedUrl', 'Ссылка на карту (embed)', 'Ссылка в формате встраивания карты'],
  ],
  'api::vacancy.vacancy': [
    ['title', 'Position Title', ''],
    ['slug', 'URL Slug', ''],
    ['department', 'Department', ''],
    ['location', 'Work Location', 'Office city or "Remote"'],
    ['experience', 'Experience Level', 'e.g. "3-5 years", "Junior", "Senior"'],
    ['description', 'Job Description', 'Full position description'],
    ['requirements', 'Requirements', 'Skills and qualifications needed'],
    ['tags', 'Tags', 'Keywords for filtering'],
    ['order', 'Sort Order', 'Lower = shown first'],
  ],
  'api::universal-page.universal-page': [
    ['title', 'Page Title', ''],
    ['slug', 'URL Slug', 'Used in the page URL'],
    ['seo', '🔍 SEO Settings', ''],
    ['hero', '🎯 Page Header', ''],
    ['blocks', '📝 Page Content Blocks', 'Drag & drop content sections'],
  ],
};

// ============================================================
// RU TRANSLATION LAYER
// ============================================================

const RU_EXACT = new Map([
  ['Page Name', 'Название страницы'],
  ['Page Title', 'Заголовок страницы'],
  ['Page Description', 'Описание страницы'],
  ['Canonical URL', 'Канонический URL'],
  ['Hide from Search Engines', 'Скрыть от поисковых систем'],
  ['Block Link Following', 'Запретить переход по ссылкам'],
  ['Social Share Image', 'Изображение для соцсетей'],
  ['Badge Text', 'Текст бейджа'],
  ['Main Headline', 'Главный заголовок'],
  ['Supporting Text', 'Поддерживающий текст'],
  ['Primary Button', 'Основная кнопка'],
  ['Secondary Button', 'Вторичная кнопка'],
  ['Background Style', 'Стиль фона'],
  ['Hero Image', 'Изображение Hero'],
  ['Link URL', 'URL ссылки'],
  ['Button Text', 'Текст кнопки'],
  ['Open in New Tab', 'Открывать в новой вкладке'],
  ['Show Newsletter Block', 'Показывать блок рассылки'],
  ['Show Call-to-Action', 'Показывать блок призыва к действию'],
  ['CTA Button Text', 'Текст CTA кнопки'],
  ['CTA Button Link', 'Ссылка CTA кнопки'],
  ['Card Title', 'Заголовок карточки'],
  ['Card Description', 'Описание карточки'],
  ['Card Image', 'Изображение карточки'],
  ['Icon Key', 'Ключ иконки'],
  ['Card Link URL', 'URL карточки'],
  ['Number', 'Значение'],
  ['Description', 'Описание'],
  ['Question', 'Вопрос'],
  ['Answer', 'Ответ'],
  ['Metric Value', 'Значение метрики'],
  ['Metric Label', 'Подпись метрики'],
  ['Section Title', 'Заголовок секции'],
  ['Content', 'Контент'],
  ['Banner Headline', 'Заголовок баннера'],
  ['Banner Text', 'Текст баннера'],
  ['Action Button', 'Кнопка действия'],
  ['Banner Style', 'Стиль баннера'],
  ['Section Subtitle', 'Подзаголовок секции'],
  ['Columns Per Row', 'Колонок в строке'],
  ['Cards', 'Карточки'],
  ['Statistics', 'Статистика'],
  ['Questions & Answers', 'Вопросы и ответы'],
  ['Logo Images', 'Логотипы'],
  ['Gallery Title', 'Заголовок галереи'],
  ['Photos', 'Фото'],
  ['Client Reviews', 'Отзывы клиентов'],
  ['First Tab Name', 'Название первой вкладки'],
  ['Second Tab Name', 'Название второй вкладки'],
  ['First Tab Products', 'Продукты первой вкладки'],
  ['Second Tab Products', 'Продукты второй вкладки'],
  ['View All Button', 'Кнопка «Смотреть все»'],
  ['Award Badges', 'Награды'],
  ['Badge Label', 'Текст бейджа'],
  ['Key Facts', 'Ключевые факты'],
  ['Partner Badges', 'Бейджи партнёров'],
  ['Background Image', 'Фоновое изображение'],
  ['Number of Posts', 'Количество постов'],
  ['Form Title', 'Заголовок формы'],
  ['Office Address', 'Адрес офиса'],
  ['Phone Number', 'Телефон'],
  ['Email Address', 'Email'],
  ['Topic Dropdown Options', 'Опции списка тем'],
  ['Submit Button Text', 'Текст кнопки отправки'],
  ['Privacy Notice', 'Текст о конфиденциальности'],
  ['Description Text', 'Текст описания'],
  ['Subscribe Button Text', 'Текст кнопки подписки'],
  ['Email Field Placeholder', 'Плейсхолдер поля email'],
  ['Job Listings', 'Список вакансий'],
  ['Benefit Items', 'Преимущества'],
  ['Office Locations', 'Офисы'],
  ['Manifesto Text', 'Текст манифеста'],
  ['Key Numbers', 'Ключевые числа'],
  ['Feature List', 'Список функций'],
  ['Architecture Steps', 'Шаги архитектуры'],
  ['Pain Points', 'Болевые точки'],
  ['Documentation Links', 'Ссылки на документацию'],
  ['Trust Description', 'Описание доверия'],
  ['Trust Badges', 'Бейджи доверия'],
  ['Document Title', 'Название документа'],
  ['Download / View Link', 'Ссылка на просмотр/скачивание'],
  ['Document Type', 'Тип документа'],
  ['File Size', 'Размер файла'],
  ['Attached File', 'Файл'],
  ['🔍 SEO Settings', '🔍 SEO настройки'],
  ['🎯 Page Header', '🎯 Шапка страницы'],
  ['🏢 Client Logos', '🏢 Логотипы клиентов'],
  ['💡 Solutions & Products', '💡 Решения и продукты'],
  ['🏆 Awards & Recognition', '🏆 Награды и признание'],
  ['📊 Key Statistics', '📊 Ключевая статистика'],
  ['💬 Client Testimonials', '💬 Отзывы клиентов'],
  ['🌍 Geography & Coverage', '🌍 География и покрытие'],
  ['🏢 About Company Preview', '🏢 Превью о компании'],
  ['📰 Latest News', '📰 Последние новости'],
  ['📧 Contact Form', '📧 Форма обратной связи'],
  ['➕ Additional Blocks', '➕ Дополнительные блоки'],
  ['⚙️ Page Settings', '⚙️ Настройки страницы'],
]);

const RU_REPLACEMENTS = [
  ['Search engine optimization', 'Поисковая оптимизация'],
  ['Appears in browser tab and Google search results', 'Отображается во вкладке браузера и в результатах поиска Google'],
  ['Short summary shown in Google search results (max 160 chars)', 'Краткое описание для выдачи Google (до 160 символов)'],
  ['The preferred URL for this page (leave empty to use current URL)', 'Предпочтительный URL этой страницы (оставьте пустым, чтобы использовать текущий)'],
  ['If enabled, Google won\'t index this page', 'Если включено, Google не будет индексировать страницу'],
  ['If enabled, search engines won\'t follow links on this page', 'Если включено, поисковики не будут переходить по ссылкам на странице'],
  ['Image shown when this page is shared on social media', 'Изображение при публикации страницы в соцсетях'],
  ['The large header section with title, subtitle, and buttons', 'Большой верхний блок с заголовком, подзаголовком и кнопками'],
  ['Optional extra content sections', 'Необязательные дополнительные секции'],
  ['Header with title and subtitle', 'Шапка с заголовком и подзаголовком'],
  ['Drag & drop content sections', 'Контентные секции с drag & drop'],
  ['Used in the page URL', 'Используется в URL страницы'],
  ['Lower = shown first', 'Чем меньше значение, тем выше в списке'],
  ['Lower number = shown first', 'Чем меньше значение, тем выше в списке'],
  ['Main image shown at the top and in listings', 'Основное изображение вверху и в списках'],
  ['The headline of the article', 'Заголовок статьи'],
  ['Supports rich text formatting', 'Поддерживает форматирование rich text'],
  ['Button with link', 'Кнопка со ссылкой'],
  ['Address', 'Адрес'],
  ['Phone', 'Телефон'],
  ['Name', 'Имя'],
  ['Surname', 'Фамилия'],
  ['Topic', 'Тема'],
  ['Message', 'Сообщение'],
  ['Consent', 'Согласие'],
  ['Placeholder', 'Плейсхолдер'],
  ['Label', 'Подпись'],
  ['Career', 'Карьера'],
  ['Resume', 'Резюме'],
  ['Upload', 'Загрузка'],
  ['Hint', 'Подсказка'],
  ['Requirements', 'Требования'],
  ['Apply', 'Отклик'],
  ['Text', 'Текст'],
  ['Form', 'Форма'],
  ['Eyebrow', 'Надпись'],
  ['Benefit', 'Преимущество'],
  ['Faq', 'FAQ'],
  ['Upload', 'Загрузите'],
  ['Add', 'Добавьте'],
  ['Optional', 'Необязательный'],
  ['Primary', 'Основной'],
  ['Secondary', 'Вторичный'],
  ['Title', 'Заголовок'],
  ['Subtitle', 'Подзаголовок'],
  ['Description', 'Описание'],
  ['Image', 'Изображение'],
  ['Button', 'Кнопка'],
  ['Section', 'Секция'],
  ['Header', 'Шапка'],
  ['Settings', 'Настройки'],
  ['Page', 'Страница'],
  ['Client', 'Клиент'],
  ['Product', 'Продукт'],
  ['Case Study', 'Кейс'],
  ['Featured Post', 'Рекомендуемый пост'],
  ['Company Name', 'Название компании'],
  ['Sort Order', 'Порядок сортировки'],
  ['Short Description', 'Краткое описание'],
  ['Short Summary', 'Краткое описание'],
  ['Full Article', 'Полная статья'],
  ['Full Story', 'Полный кейс'],
  ['Website URL', 'URL сайта'],
  ['City', 'Город'],
  ['Email', 'Email'],
];

const FIELD_LABEL_OVERRIDES = new Map([
  ['title', 'Заголовок'],
  ['slug', 'Слаг'],
  ['description', 'Описание'],
  ['excerpt', 'Краткое описание'],
  ['file', 'Файл'],
  ['logo', 'Логотип'],
  ['image', 'Изображение'],
  ['coverImage', 'Обложка'],
  ['heroImage', 'Hero-изображение'],
  ['library_category', 'Категория библиотеки'],
  ['category_media', 'Категория медиа'],
  ['category_product', 'Категория продукта'],
  ['category_home', 'Категория на главной'],
  ['is_public', 'Публичный материал'],
  ['email_html', 'HTML шаблон письма'],
  ['newsletter_delivery_status', 'Статус рассылки'],
  ['newsletter_subject', 'Тема письма'],
  ['notification_sent_at', 'Дата отправки уведомления'],
  ['subscriptionStatus', 'Статус подписки'],
  ['subscribedAt', 'Дата подписки'],
  ['lastSubscribedAt', 'Последняя подписка'],
  ['requesterName', 'Имя заявителя'],
  ['requesterEmail', 'Email заявителя'],
  ['requestStatus', 'Статус заявки'],
  ['libraryResource', 'Материал библиотеки'],
  ['resourceTitle', 'Название материала'],
  ['managerNote', 'Комментарий менеджера'],
  ['requestOrigin', 'Источник запроса'],
  ['requestedAt', 'Дата запроса'],
  ['rejectedAt', 'Дата отклонения'],
  ['sentAt', 'Дата отправки'],
  ['accessTokenHash', 'Хэш токена доступа'],
  ['accessTokenExpiresAt', 'Срок действия ссылки'],
  ['accessLinkSentAt', 'Дата отправки ссылки'],
  ['downloadCount', 'Количество скачиваний'],
  ['lastDownloadedAt', 'Последнее скачивание'],
  ['displayDate', 'Дата публикации'],
  ['author', 'Автор'],
  ['source', 'Источник'],
  ['locale', 'Локаль'],
  ['publishedAt', 'Опубликовано'],
  ['createdAt', 'Создано'],
  ['updatedAt', 'Обновлено'],
  ['documentId', 'Идентификатор документа'],
  ['pageName', 'Название страницы'],
]);

const FIELD_DESCRIPTION_OVERRIDES = new Map([
  ['title', 'Основной заголовок записи или карточки.'],
  ['slug', 'Часть URL, которая используется в адресе страницы.'],
  ['description', 'Подробное описание для этой записи.'],
  ['excerpt', 'Короткий анонс или краткое описание для списков.'],
  ['file', 'Загрузите основной файл материала.'],
  ['library_category', 'Выберите категорию, к которой относится материал.'],
  ['is_public', 'Если включено, материал доступен без формы запроса.'],
  ['email_html', 'HTML-шаблон письма, которое отправляется при выдаче доступа.'],
  ['newsletter_delivery_status', 'Текущий статус ручной отправки материала по рассылке.'],
  ['newsletter_subject', 'Тема письма для рассылки по этому материалу.'],
  ['notification_sent_at', 'Дата и время последней отправки уведомления или рассылки.'],
  ['subscriptionStatus', 'Показывает, активна ли подписка пользователя.'],
  ['subscribedAt', 'Когда пользователь впервые подписался.'],
  ['lastSubscribedAt', 'Когда пользователь в последний раз подтвердил подписку.'],
  ['requesterName', 'Имя человека, который запросил доступ к материалу.'],
  ['requesterEmail', 'Email человека, который запросил доступ к материалу.'],
  ['requestStatus', 'Рабочий статус заявки: новая, в работе, отправлено или отклонено.'],
  ['libraryResource', 'Связанный материал библиотеки, к которому запрашивали доступ.'],
  ['resourceTitle', 'Техническое поле с названием материала на момент отправки заявки.'],
  ['managerNote', 'Внутренний комментарий менеджера по заявке.'],
  ['requestOrigin', 'Адрес сайта, с которого был отправлен запрос.'],
  ['requestedAt', 'Дата и время создания заявки.'],
  ['rejectedAt', 'Дата и время отклонения заявки.'],
  ['sentAt', 'Дата и время отправки письма со ссылкой на материал.'],
  ['accessTokenHash', 'Служебный хэш персонального токена доступа.'],
  ['accessTokenExpiresAt', 'До какого момента действует персональная ссылка.'],
  ['accessLinkSentAt', 'Когда пользователю была отправлена персональная ссылка.'],
  ['downloadCount', 'Сколько раз материал уже скачивали по этой ссылке.'],
  ['lastDownloadedAt', 'Дата и время последнего скачивания материала.'],
  ['source', 'Канал, из которого пришли данные или заявка.'],
  ['locale', 'Язык или локаль, с которой создана запись.'],
  ['pageName', 'Короткое имя страницы для хлебных крошек и админки.'],
]);

const SCHEMA_CACHE = new Map();

function componentSchemaPath(uid) {
  const [category, name] = String(uid).split('.');
  return path.join(SRC_COMPONENTS_DIR, category, `${name}.json`);
}

function contentTypeSchemaPath(uid) {
  const match = String(uid).match(/^api::([^.]+)\.(.+)$/);
  if (!match) return null;

  const [, apiName, typeName] = match;
  return path.join(SRC_API_DIR, apiName, 'content-types', typeName, 'schema.json');
}

function readSchemaJson(schemaPath) {
  if (!schemaPath || !fs.existsSync(schemaPath)) return null;

  if (!SCHEMA_CACHE.has(schemaPath)) {
    try {
      SCHEMA_CACHE.set(schemaPath, JSON.parse(fs.readFileSync(schemaPath, 'utf8')));
    } catch {
      SCHEMA_CACHE.set(schemaPath, null);
    }
  }

  return SCHEMA_CACHE.get(schemaPath);
}

function getSchemaForUid(kind, uid) {
  return kind === 'component'
    ? readSchemaJson(componentSchemaPath(uid))
    : readSchemaJson(contentTypeSchemaPath(uid));
}

function getAttributeSchema(kind, uid, field) {
  const schema = getSchemaForUid(kind, uid);
  return schema?.attributes?.[field] || null;
}

function containsUnexpectedLatin(text = '') {
  return /[A-Za-z]/.test(String(text || '').replace(/\b(URL|SEO|FAQ|CTA|HR|AI|HTML|Email|ID|PDF|LinkedIn|WhatsApp)\b/g, ''));
}

function localizeOverrideLabel(field, label, fallback) {
  const localized = translateToRu(label || '');
  return localized && !containsUnexpectedLatin(localized) ? localized : fallback || autoLabelFromField(field);
}

function localizeOverrideDescription(field, description, fallback) {
  const localized = translateToRu(description || '');
  if (!localized) return fallback;
  return !containsUnexpectedLatin(localized) ? localized : fallback || autoDescriptionFromField(field);
}

function formatTargetName(value = '') {
  return String(value)
    .replace(/^api::/, '')
    .replace(/^plugin::/, '')
    .replace(/[._:-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function autoDescriptionFromField(field, attributeSchema) {
  if (FIELD_DESCRIPTION_OVERRIDES.has(field)) {
    return FIELD_DESCRIPTION_OVERRIDES.get(field);
  }

  const label = autoLabelFromField(field, attributeSchema).toLowerCase();
  const type = attributeSchema?.type;

  if (/плейсхолдер/.test(label)) {
    return 'Текст-подсказка внутри поля до ввода значения.';
  }

  if (/подпись/.test(label) || /лейбл/.test(label)) {
    return 'Текст подписи, который видит пользователь рядом с полем или элементом.';
  }

  if (type === 'relation') {
    const target = translateToRu(formatTargetName(attributeSchema?.target));
    return target ? `Связь с сущностью «${target}».` : 'Связь с другой сущностью в Strapi.';
  }

  if (type === 'component') {
    const target = translateToRu(formatTargetName(attributeSchema?.component));
    return target ? `Вложенный компонент «${target}».` : 'Вложенный переиспользуемый блок.';
  }

  if (type === 'dynamiczone') {
    return 'Гибкая зона с несколькими типами блоков, которые можно переставлять местами.';
  }

  if (type === 'media') {
    return attributeSchema?.multiple
      ? 'Загрузите один или несколько файлов или изображений.'
      : 'Загрузите файл или изображение.';
  }

  if (type === 'boolean') {
    return 'Переключатель да/нет для этого параметра.';
  }

  if (type === 'enumeration') {
    return 'Выберите одно из доступных значений списка.';
  }

  if (type === 'datetime') {
    return 'Дата и время в формате Strapi.';
  }

  if (type === 'date') {
    return 'Дата без времени.';
  }

  if (type === 'richtext' || type === 'blocks') {
    return 'Расширенный текст с форматированием и структурой контента.';
  }

  if (type === 'text') {
    return 'Развернутый текст для этого поля.';
  }

  if (type === 'email') {
    return 'Email-адрес в корректном формате.';
  }

  if (type === 'uid') {
    return 'Уникальный идентификатор записи для URL и внутренних связей.';
  }

  if (type === 'integer' || type === 'biginteger' || type === 'float' || type === 'decimal') {
    return 'Числовое значение для этого поля.';
  }

  return `Поле «${autoLabelFromField(field, attributeSchema).toLowerCase()}» в этой записи.`;
}

function humanizeFieldKey(field) {
  return String(field)
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\burl\b/gi, 'URL')
    .replace(/\bcta\b/gi, 'CTA')
    .replace(/\bfaq\b/gi, 'FAQ');
}

function autoLabelFromField(field) {
  if (FIELD_LABEL_OVERRIDES.has(field)) {
    return FIELD_LABEL_OVERRIDES.get(field);
  }

  const readable = humanizeFieldKey(field);

  if (/ Label$/i.test(readable)) {
    const base = readable.replace(/ Label$/i, '');
    return `${translateToRu(base)}: подпись`;
  }

  if (/ Placeholder$/i.test(readable)) {
    const base = readable.replace(/ Placeholder$/i, '');
    return `${translateToRu(base)}: плейсхолдер`;
  }

  return translateToRu(readable);
}

function discoverComponentUids() {
  if (!fs.existsSync(SRC_COMPONENTS_DIR)) return [];

  const uids = [];
  const categories = fs.readdirSync(SRC_COMPONENTS_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name);

  for (const category of categories) {
    const categoryDir = path.join(SRC_COMPONENTS_DIR, category);
    const files = fs.readdirSync(categoryDir, { withFileTypes: true })
      .filter(d => d.isFile() && d.name.endsWith('.json'))
      .map(d => d.name.replace(/\.json$/, ''));

    for (const name of files) {
      uids.push(`${category}.${name}`);
    }
  }

  return Array.from(new Set(uids)).sort();
}

function discoverContentTypes() {
  if (!fs.existsSync(SRC_API_DIR)) return [];

  const entries = [];
  const apiDirs = fs.readdirSync(SRC_API_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name);

  for (const apiName of apiDirs) {
    const contentTypesDir = path.join(SRC_API_DIR, apiName, 'content-types');
    if (!fs.existsSync(contentTypesDir)) continue;

    const typeDirs = fs.readdirSync(contentTypesDir, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => d.name);

    for (const typeName of typeDirs) {
      const schemaPath = path.join(contentTypesDir, typeName, 'schema.json');
      if (!fs.existsSync(schemaPath)) continue;

      let kind = 'collectionType';
      try {
        const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
        kind = schema.kind || kind;
      } catch {
        kind = 'collectionType';
      }

      entries.push({ uid: `api::${typeName}.${typeName}`, kind });
    }
  }

  const unique = new Map();
  for (const entry of entries) unique.set(entry.uid, entry);
  return Array.from(unique.values()).sort((a, b) => a.uid.localeCompare(b.uid));
}

function translateToRu(text) {
  if (!text) return text;
  if (RU_EXACT.has(text)) return RU_EXACT.get(text);

  let result = text;
  for (const [from, to] of RU_REPLACEMENTS) {
    result = result.split(from).join(to);
  }
  return result;
}

function ruFields(fields) {
  return fields.map(([field, label, desc]) => [field, translateToRu(label), translateToRu(desc)]);
}

async function syncSnapshotFromAdmin(token, snapshotPath) {
  const discoveredComponents = discoverComponentUids();
  const discoveredContentTypes = discoverContentTypes();

  const snapshot = {
    version: 1,
    strapi: STRAPI,
    generatedAt: new Date().toISOString(),
    components: {},
    contentTypes: {},
  };

  let ok = 0;
  let fail = 0;

  console.log('── Sync components from admin ──');
  for (const uid of discoveredComponents) {
    const existing = await fetchConfiguration(token, 'component', uid);
    if (!existing) {
      fail++;
      console.error(`  ❌ ${uid}: could not read config`);
      continue;
    }

    snapshot.components[uid] = {
      layouts: existing.layouts,
      metadatas: cleanMetadatasForPut(existing.metadatas || {}),
    };
    ok++;
    console.log(`  ✅ ${uid}`);
  }

  console.log('\n── Sync content-types from admin ──');
  for (const { uid } of discoveredContentTypes) {
    const existing = await fetchConfiguration(token, 'content-type', uid);
    if (!existing) {
      fail++;
      console.error(`  ❌ ${uid}: could not read config`);
      continue;
    }

    snapshot.contentTypes[uid] = {
      settings: existing.settings || {},
      layouts: existing.layouts,
      metadatas: cleanMetadatasForPut(existing.metadatas || {}),
    };
    ok++;
    console.log(`  ✅ ${uid}`);
  }

  fs.writeFileSync(snapshotPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
  console.log(`\n📦 Snapshot saved: ${snapshotPath}`);
  console.log(`✅ Done! ${ok} synced, ${fail} failed.`);
}

async function applySnapshotToAdmin(token, snapshotPath) {
  if (!fs.existsSync(snapshotPath)) {
    throw new Error(`Snapshot file not found: ${snapshotPath}`);
  }

  const snapshot = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'));
  const force = isTruthy(process.env.FORCE_LABELS);

  if (!force) {
    console.log('⚠️ Skip apply-snapshot: set FORCE_LABELS=true to apply snapshot to admin.');
    return;
  }

  const componentEntries = Object.entries(snapshot.components || {});
  const contentTypeEntries = Object.entries(snapshot.contentTypes || {});

  let ok = 0;
  let fail = 0;

  console.log('── Apply snapshot to components ──');
  for (const [uid, config] of componentEntries) {
    const result = await putConfiguration(token, 'component', uid, config);
    if (result) { ok++; console.log(`  ✅ ${uid}`); }
    else { fail++; }
  }

  console.log('\n── Apply snapshot to content-types ──');
  for (const [uid, config] of contentTypeEntries) {
    const result = await putConfiguration(token, 'content-type', uid, config);
    if (result) { ok++; console.log(`  ✅ ${uid}`); }
    else { fail++; }
  }

  console.log(`\n✅ Done! ${ok} applied, ${fail} failed.`);
}

// ============================================================
// MAIN
// ============================================================

async function main() {
  const mode = String(process.env.LABELS_MODE || 'sync').toLowerCase();
  const token = await getToken();

  if (mode === 'sync') {
    console.log('Logged in. Syncing admin configuration into snapshot...\n');
    await syncSnapshotFromAdmin(token, SNAPSHOT_PATH);
    return;
  }

  if (mode === 'apply-snapshot') {
    console.log('Logged in. Applying snapshot to admin...\n');
    await applySnapshotToAdmin(token, SNAPSHOT_PATH);
    return;
  }

  if (mode === 'apply' && !isTruthy(process.env.FORCE_LABELS)) {
    console.log('⚠️ Skip apply: set FORCE_LABELS=true for LABELS_MODE=apply to overwrite admin labels.');
    return;
  }

  console.log('Logged in. Updating labels...\n');

  let ok = 0, fail = 0;
  const contentTypeOverrides = { ...PAGE_LABELS, ...COLLECTION_LABELS };
  const discoveredComponents = discoverComponentUids();
  const discoveredContentTypes = discoverContentTypes();

  // 1. Components
  console.log('── Components ──');
  for (const uid of discoveredComponents) {
    const fields = COMPONENT_LABELS[uid] || [];
    const result = await applyLabels(token, 'component', uid, ruFields(fields));
    if (result) { ok++; console.log(`  ✅ ${uid}`); }
    else { fail++; }
  }

  // 2. Single-type pages
  console.log('\n── Page Types ──');
  for (const { uid } of discoveredContentTypes.filter(x => x.kind === 'singleType')) {
    const fields = contentTypeOverrides[uid] || [];
    const result = await applyLabels(token, 'content-type', uid, ruFields(fields));
    if (result) { ok++; console.log(`  ✅ ${uid}`); }
    else { fail++; }
  }

  // 3. Collection types
  console.log('\n── Collection Types ──');
  for (const { uid } of discoveredContentTypes.filter(x => x.kind !== 'singleType')) {
    const fields = contentTypeOverrides[uid] || [];
    const result = await applyLabels(token, 'content-type', uid, ruFields(fields));
    if (result) { ok++; console.log(`  ✅ ${uid}`); }
    else { fail++; }
  }

  console.log(`\n✅ Done! ${ok} succeeded, ${fail} failed.`);
}

main().catch(console.error);
