import type { Schema, Struct } from '@strapi/strapi';

export interface AboutApplicationForm extends Struct.ComponentSchema {
  collectionName: 'components_about_application_forms';
  info: {
    description: '\u0422\u0435\u043A\u0441\u0442\u044B \u0444\u043E\u0440\u043C\u044B \u0437\u0430\u044F\u0432\u043A\u0438 \u0441\u043E\u0438\u0441\u043A\u0430\u0442\u0435\u043B\u044F';
    displayName: '\uD83D\uDCDD \u0417\u0430\u044F\u0432\u043A\u0430 \u0441\u043E\u0438\u0441\u043A\u0430\u0442\u0435\u043B\u044F';
    icon: 'write';
  };
  attributes: {
    emailLabel: Schema.Attribute.String & Schema.Attribute.DefaultTo<'Email'>;
    emailPlaceholder: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'aidos@example.com'>;
    heading: Schema.Attribute.String & Schema.Attribute.Required;
    nameLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0418\u043C\u044F'>;
    namePlaceholder: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0410\u0439\u0434\u043E\u0441'>;
    phoneLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0422\u0435\u043B\u0435\u0444\u043E\u043D'>;
    phonePlaceholder: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'+7 (777) 123-45-67'>;
    privacyText: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u041D\u0430\u0436\u0438\u043C\u0430\u044F \u043A\u043D\u043E\u043F\u043A\u0443, \u0432\u044B \u0434\u0430\u0435\u0442\u0435 \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u0435 \u043D\u0430 \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0443 \u043F\u0435\u0440\u0441\u043E\u043D\u0430\u043B\u044C\u043D\u044B\u0445 \u0434\u0430\u043D\u043D\u044B\u0445.'>;
    resumeLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0421\u0441\u044B\u043B\u043A\u0430 \u043D\u0430 \u0440\u0435\u0437\u044E\u043C\u0435 / LinkedIn'>;
    resumePlaceholder: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'https://...'>;
    subheading: Schema.Attribute.String;
    submitLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0437\u0430\u044F\u0432\u043A\u0443'>;
    surnameLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0424\u0430\u043C\u0438\u043B\u0438\u044F'>;
    surnamePlaceholder: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0421\u0435\u0440\u0438\u043A\u043E\u0432'>;
    uploadHint: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'PDF, DOCX \u0434\u043E 5MB'>;
    uploadText: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0418\u043B\u0438 \u043F\u0435\u0440\u0435\u0442\u0430\u0449\u0438\u0442\u0435 \u0444\u0430\u0439\u043B \u0440\u0435\u0437\u044E\u043C\u0435 \u0441\u044E\u0434\u0430'>;
  };
}

export interface AboutBenefitItem extends Struct.ComponentSchema {
  collectionName: 'components_about_benefit_items';
  info: {
    description: '\u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u043F\u0440\u0435\u0438\u043C\u0443\u0449\u0435\u0441\u0442\u0432\u0430 \u0432 \u0431\u043B\u043E\u043A\u0435 \u041F\u043E\u0447\u0435\u043C\u0443 \u0432\u044B\u0431\u0438\u0440\u0430\u044E\u0442 \u043D\u0430\u0441';
    displayName: '\u2B50 \u041F\u0440\u0435\u0438\u043C\u0443\u0449\u0435\u0441\u0442\u0432\u043E';
    icon: 'grid';
  };
  attributes: {
    description: Schema.Attribute.Text;
    iconKey: Schema.Attribute.Enumeration<
      ['academy', 'globe', 'innovation', 'career', 'award', 'comfort']
    > &
      Schema.Attribute.DefaultTo<'academy'>;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface AboutBenefitsSection extends Struct.ComponentSchema {
  collectionName: 'components_about_benefits_sections';
  info: {
    description: '\u0421\u0435\u043A\u0446\u0438\u044F \u0441 \u043F\u0440\u0435\u0438\u043C\u0443\u0449\u0435\u0441\u0442\u0432\u0430\u043C\u0438 \u043A\u043E\u043C\u043F\u0430\u043D\u0438\u0438';
    displayName: '\u2705 \u041F\u043E\u0447\u0435\u043C\u0443 \u0432\u044B\u0431\u0438\u0440\u0430\u044E\u0442 \u043D\u0430\u0441';
    icon: 'check';
  };
  attributes: {
    heading: Schema.Attribute.String & Schema.Attribute.Required;
    items: Schema.Attribute.Component<'about.benefit-item', true>;
  };
}

export interface AboutHero extends Struct.ComponentSchema {
  collectionName: 'components_about_heroes';
  info: {
    description: '\u0428\u0430\u043F\u043A\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \u041E \u043A\u043E\u043C\u043F\u0430\u043D\u0438\u0438 / \u041A\u0430\u0440\u044C\u0435\u0440\u0430';
    displayName: '\uD83C\uDFAF Hero About';
    icon: 'star';
  };
  attributes: {
    badgeText: Schema.Attribute.String;
    subtitle: Schema.Attribute.Text;
    titleAccent: Schema.Attribute.String;
    titlePrimary: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface AboutHrBrand extends Struct.ComponentSchema {
  collectionName: 'components_about_hr_brands';
  info: {
    description: '\u0411\u043B\u043E\u043A \u041A\u0442\u043E \u043C\u044B \u0434\u043B\u044F \u0441\u043E\u0438\u0441\u043A\u0430\u0442\u0435\u043B\u0435\u0439';
    displayName: '\uD83D\uDCBC HR \u0431\u0440\u0435\u043D\u0434';
    icon: 'information';
  };
  attributes: {
    badgeText: Schema.Attribute.String;
    heading: Schema.Attribute.String & Schema.Attribute.Required;
    paragraphs: Schema.Attribute.RichText;
    stats: Schema.Attribute.Component<'about.hr-stat', true>;
  };
}

export interface AboutHrStat extends Struct.ComponentSchema {
  collectionName: 'components_about_hr_stats';
  info: {
    description: '\u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0441\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0438 HR \u0431\u043B\u043E\u043A\u0430';
    displayName: '\uD83D\uDCC8 HR \u0441\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0430';
    icon: 'chartBubble';
  };
  attributes: {
    accent: Schema.Attribute.Enumeration<['teal', 'purple', 'green']> &
      Schema.Attribute.DefaultTo<'teal'>;
    fullWidth: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    label: Schema.Attribute.String & Schema.Attribute.Required;
    value: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface AboutVacanciesBlock extends Struct.ComponentSchema {
  collectionName: 'components_about_vacancies_blocks';
  info: {
    description: '\u0422\u0435\u043A\u0441\u0442\u044B \u0441\u0435\u043A\u0446\u0438\u0438 \u0432\u0430\u043A\u0430\u043D\u0441\u0438\u0439, \u0441\u0430\u043C\u0438 \u0432\u0430\u043A\u0430\u043D\u0441\u0438\u0438 \u0431\u0435\u0440\u0443\u0442\u0441\u044F \u0438\u0437 \u043A\u043E\u043B\u043B\u0435\u043A\u0446\u0438\u0438';
    displayName: '\uD83E\uDDD1\u200D\uD83D\uDCBC \u0411\u043B\u043E\u043A \u0432\u0430\u043A\u0430\u043D\u0441\u0438\u0439';
    icon: 'briefcase';
  };
  attributes: {
    applyLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u041E\u0442\u043A\u043B\u0438\u043A\u043D\u0443\u0442\u044C\u0441\u044F'>;
    emptyStateText: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0421\u0435\u0439\u0447\u0430\u0441 \u043E\u0442\u043A\u0440\u044B\u0442\u044B\u0445 \u0432\u0430\u043A\u0430\u043D\u0441\u0438\u0439 \u043D\u0435\u0442'>;
    heading: Schema.Attribute.String & Schema.Attribute.Required;
    requirementsLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0422\u0440\u0435\u0431\u043E\u0432\u0430\u043D\u0438\u044F'>;
    subheading: Schema.Attribute.String;
  };
}

export interface BlocksAboutPreview extends Struct.ComponentSchema {
  collectionName: 'components_blocks_about_previews';
  info: {
    description: 'Company snapshot \u2014 key facts, stats, partner badges, background image.';
    displayName: '\uD83C\uDFE2 \u041F\u0440\u0435\u0432\u044C\u044E \u043E \u043A\u043E\u043C\u043F\u0430\u043D\u0438\u0438';
    icon: 'information';
  };
  attributes: {
    backgroundImage: Schema.Attribute.Media<'images'>;
    badgeText: Schema.Attribute.String;
    heading: Schema.Attribute.String;
    keyFacts: Schema.Attribute.Component<'shared.title-item', true>;
    keyFactsHeading: Schema.Attribute.String;
    partnerBadges: Schema.Attribute.Component<'shared.title-item', true>;
    partnerBadgesDescription: Schema.Attribute.Text;
    partnerBadgesHeading: Schema.Attribute.String;
    stats: Schema.Attribute.Component<'shared.stat-item', true>;
  };
}

export interface BlocksArticleImage extends Struct.ComponentSchema {
  collectionName: 'components_blocks_article_images';
  info: {
    description: '\u0411\u043B\u043E\u043A \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F \u0432\u043D\u0443\u0442\u0440\u0438 \u0441\u0442\u0430\u0442\u044C\u0438';
    displayName: '\uD83D\uDDBC\uFE0F \u0418\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \u0441\u0442\u0430\u0442\u044C\u0438';
    icon: 'picture';
  };
  attributes: {
    caption: Schema.Attribute.String;
    image: Schema.Attribute.Media<'images'>;
  };
}

export interface BlocksArticleText extends Struct.ComponentSchema {
  collectionName: 'components_blocks_article_texts';
  info: {
    description: '\u0422\u0435\u043A\u0441\u0442\u043E\u0432\u044B\u0439 \u0431\u043B\u043E\u043A \u0434\u043B\u044F \u0442\u0435\u043B\u0430 \u0441\u0442\u0430\u0442\u044C\u0438';
    displayName: '\uD83E\uDDFE \u0422\u0435\u043A\u0441\u0442 \u0441\u0442\u0430\u0442\u044C\u0438';
    icon: 'pencil';
  };
  attributes: {
    body: Schema.Attribute.RichText;
  };
}

export interface BlocksArticleVideo extends Struct.ComponentSchema {
  collectionName: 'components_blocks_article_videos';
  info: {
    description: '\u0411\u043B\u043E\u043A \u0432\u0438\u0434\u0435\u043E: \u0444\u0430\u0439\u043B \u0438\u043B\u0438 \u0432\u043D\u0435\u0448\u043D\u044F\u044F \u0441\u0441\u044B\u043B\u043A\u0430';
    displayName: '\uD83C\uDFAC \u0412\u0438\u0434\u0435\u043E \u0441\u0442\u0430\u0442\u044C\u0438';
    icon: 'play';
  };
  attributes: {
    caption: Schema.Attribute.String;
    poster: Schema.Attribute.Media<'images'>;
    videoFile: Schema.Attribute.Media<'videos'>;
    videoUrl: Schema.Attribute.String;
  };
}

export interface BlocksBenefitsGrid extends Struct.ComponentSchema {
  collectionName: 'components_blocks_benefits_grids';
  info: {
    description: 'Grid of benefit cards \u2014 highlights advantages of a product or company.';
    displayName: '\u2705 \u0421\u0435\u0442\u043A\u0430 \u043F\u0440\u0435\u0438\u043C\u0443\u0449\u0435\u0441\u0442\u0432';
    icon: 'grid';
  };
  attributes: {
    heading: Schema.Attribute.String;
    items: Schema.Attribute.Component<'shared.card', true>;
  };
}

export interface BlocksCardsGrid extends Struct.ComponentSchema {
  collectionName: 'components_blocks_cards_grids';
  info: {
    description: 'Universal card grid \u2014 1 to 4 columns. Use for products, services, team members, etc.';
    displayName: '\uD83C\uDCCF \u0421\u0435\u0442\u043A\u0430 \u043A\u0430\u0440\u0442\u043E\u0447\u0435\u043A';
    icon: 'grid';
  };
  attributes: {
    cards: Schema.Attribute.Component<'shared.card', true>;
    columns: Schema.Attribute.Integer &
      Schema.Attribute.SetMinMax<
        {
          max: 4;
          min: 1;
        },
        number
      > &
      Schema.Attribute.DefaultTo<3>;
    heading: Schema.Attribute.String;
    subheading: Schema.Attribute.Text;
  };
}

export interface BlocksCareerForm extends Struct.ComponentSchema {
  collectionName: 'components_blocks_career_forms';
  info: {
    description: 'Career application form \u2014 labels, placeholders, submit button text.';
    displayName: '\uD83D\uDCDD \u0424\u043E\u0440\u043C\u0430 \u043A\u0430\u0440\u044C\u0435\u0440\u044B';
    icon: 'briefcase';
  };
  attributes: {
    applyLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u041E\u0442\u043A\u043B\u0438\u043A\u043D\u0443\u0442\u044C\u0441\u044F'>;
    emailLabel: Schema.Attribute.String & Schema.Attribute.DefaultTo<'Email'>;
    emailPlaceholder: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'your@email.com'>;
    heading: Schema.Attribute.String;
    nameLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0418\u043C\u044F'>;
    namePlaceholder: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0412\u0430\u0448\u0435 \u0438\u043C\u044F'>;
    phoneLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0422\u0435\u043B\u0435\u0444\u043E\u043D'>;
    phonePlaceholder: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'+7 (___) ___-__-__'>;
    privacyText: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u041D\u0430\u0436\u0438\u043C\u0430\u044F \u043A\u043D\u043E\u043F\u043A\u0443, \u0432\u044B \u0441\u043E\u0433\u043B\u0430\u0448\u0430\u0435\u0442\u0435\u0441\u044C \u0441 \u043F\u043E\u043B\u0438\u0442\u0438\u043A\u043E\u0439 \u043A\u043E\u043D\u0444\u0438\u0434\u0435\u043D\u0446\u0438\u0430\u043B\u044C\u043D\u043E\u0441\u0442\u0438'>;
    requirementsLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0422\u0440\u0435\u0431\u043E\u0432\u0430\u043D\u0438\u044F'>;
    resumeLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0421\u0441\u044B\u043B\u043A\u0430 \u043D\u0430 \u0440\u0435\u0437\u044E\u043C\u0435'>;
    resumePlaceholder: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'https://hh.kz/resume/...'>;
    subheading: Schema.Attribute.String;
    submitLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0437\u0430\u044F\u0432\u043A\u0443'>;
    surnameLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0424\u0430\u043C\u0438\u043B\u0438\u044F'>;
    surnamePlaceholder: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0412\u0430\u0448\u0430 \u0444\u0430\u043C\u0438\u043B\u0438\u044F'>;
    uploadHint: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'PDF, DOC, DOCX \u2014 \u0434\u043E 10 \u041C\u0411'>;
    uploadText: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u041F\u0435\u0440\u0435\u0442\u0430\u0449\u0438\u0442\u0435 \u0444\u0430\u0439\u043B \u0440\u0435\u0437\u044E\u043C\u0435 \u0438\u043B\u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \u0434\u043B\u044F \u0432\u044B\u0431\u043E\u0440\u0430'>;
  };
}

export interface BlocksCasesContent extends Struct.ComponentSchema {
  collectionName: 'components_blocks_cases_contents';
  info: {
    description: '\u041F\u043E\u0434\u043F\u0438\u0441\u0438 \u0432\u043A\u043B\u0430\u0434\u043E\u043A \u0438 \u0442\u0435\u043A\u0441\u0442\u044B \u043F\u0443\u0441\u0442\u043E\u0433\u043E \u0441\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u044F \u0441\u0435\u043A\u0446\u0438\u0438 \u043A\u0435\u0439\u0441\u043E\u0432';
    displayName: '\uD83E\uDDE9 \u041A\u043E\u043D\u0442\u0435\u043D\u0442 \u043A\u0435\u0439\u0441\u043E\u0432';
    icon: 'apps';
  };
  attributes: {
    casesTabLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0426\u0438\u0444\u0440\u044B \u0438 \u0424\u0430\u043A\u0442\u044B'>;
    emptyCasesText: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u041A\u0435\u0439\u0441\u044B \u0441\u043A\u043E\u0440\u043E \u043F\u043E\u044F\u0432\u044F\u0442\u0441\u044F'>;
    emptyStoriesText: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0418\u0441\u0442\u043E\u0440\u0438\u0438 \u0443\u0441\u043F\u0435\u0445\u0430 \u0441\u043A\u043E\u0440\u043E \u043F\u043E\u044F\u0432\u044F\u0442\u0441\u044F'>;
    storiesTabLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0418\u0441\u0442\u043E\u0440\u0438\u0438 \u0443\u0441\u043F\u0435\u0445\u0430'>;
  };
}

export interface BlocksContactForm extends Struct.ComponentSchema {
  collectionName: 'components_blocks_contact_forms';
  info: {
    description: 'Contact form with company info \u2014 phone, email, topic dropdown, submit button, field labels and placeholders.';
    displayName: '\uD83D\uDCDD \u0424\u043E\u0440\u043C\u0430 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u043E\u0432';
    icon: 'envelop';
  };
  attributes: {
    email: Schema.Attribute.String;
    emailLabel: Schema.Attribute.String;
    emailPlaceholder: Schema.Attribute.String;
    heading: Schema.Attribute.String;
    messageLabel: Schema.Attribute.String;
    messagePlaceholder: Schema.Attribute.String;
    nameLabel: Schema.Attribute.String;
    namePlaceholder: Schema.Attribute.String;
    phone: Schema.Attribute.String;
    phoneLabel: Schema.Attribute.String;
    phonePlaceholder: Schema.Attribute.String;
    privacyText: Schema.Attribute.Text;
    submitButtonLabel: Schema.Attribute.String;
    topicLabel: Schema.Attribute.String;
    topicOptions: Schema.Attribute.Component<'shared.product-tag', true>;
    topicPlaceholder: Schema.Attribute.String;
  };
}

export interface BlocksCtaBanner extends Struct.ComponentSchema {
  collectionName: 'components_blocks_cta_banners';
  info: {
    description: 'Call-to-action banner \u2014 title, text, button. Variants: gradient, outline, dark, light.';
    displayName: '\uD83D\uDE80 CTA \u0431\u0430\u043D\u043D\u0435\u0440';
    icon: 'cursor';
  };
  attributes: {
    title: Schema.Attribute.String & Schema.Attribute.Required;
    url: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface BlocksCtaProducts extends Struct.ComponentSchema {
  collectionName: 'components_blocks_cta_products';
  info: {
    description: 'CTA \u0431\u043B\u043E\u043A \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \u043F\u0440\u043E\u0434\u0443\u043A\u0442\u043E\u0432 \u0441 \u0434\u0432\u0443\u043C\u044F \u043A\u043D\u043E\u043F\u043A\u0430\u043C\u0438';
    displayName: '\uD83D\uDCE3 CTA \u0441\u0435\u043A\u0446\u0438\u044F (\u041F\u0440\u043E\u0434\u0443\u043A\u0442\u044B)';
    icon: 'bullhorn';
  };
  attributes: {
    description: Schema.Attribute.Text;
    heading: Schema.Attribute.String;
    primaryButton: Schema.Attribute.Component<'shared.link', false>;
  };
}

export interface BlocksCtaSection extends Struct.ComponentSchema {
  collectionName: 'components_blocks_cta_sections';
  info: {
    description: '\u0411\u043B\u043E\u043A \u043F\u0440\u0438\u0437\u044B\u0432\u0430 \u043A \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044E: \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A, \u043E\u043F\u0438\u0441\u0430\u043D\u0438\u0435 \u0438 \u043A\u043D\u043E\u043F\u043A\u0430';
    displayName: '\uD83D\uDCE3 CTA \u0441\u0435\u043A\u0446\u0438\u044F';
    icon: 'bullhorn';
  };
  attributes: {
    button: Schema.Attribute.Component<'shared.link', false>;
    description: Schema.Attribute.Text;
    heading: Schema.Attribute.String;
  };
}

export interface BlocksDocs extends Struct.ComponentSchema {
  collectionName: 'components_blocks_docs';
  info: {
    displayName: '\uD83D\uDCDA \u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u044B';
    icon: 'book';
  };
  attributes: {
    doc: Schema.Attribute.Media<'files'> & Schema.Attribute.Required;
    label: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 255;
      }>;
    typing: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 255;
      }>;
  };
}

export interface BlocksFaqSection extends Struct.ComponentSchema {
  collectionName: 'components_blocks_faq_sections';
  info: {
    description: 'Frequently asked questions \u2014 expandable accordion with Q&A items.';
    displayName: '\u2753 \u0421\u0435\u043A\u0446\u0438\u044F FAQ';
    icon: 'question';
  };
  attributes: {
    heading: Schema.Attribute.String;
    items: Schema.Attribute.Component<'shared.faq-item', true>;
  };
}

export interface BlocksFeature extends Struct.ComponentSchema {
  collectionName: 'components_blocks_features';
  info: {
    displayName: '\u0424\u0438\u0447\u0430';
    icon: 'apps';
  };
  attributes: {
    description: Schema.Attribute.Text;
    label: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 255;
      }>;
    logo: Schema.Attribute.Media<'images', true>;
  };
}

export interface BlocksGallery extends Struct.ComponentSchema {
  collectionName: 'components_blocks_galleries';
  info: {
    description: 'Image gallery \u2014 office photos, events, team pictures.';
    displayName: '\uD83D\uDDBC\uFE0F \u0413\u0430\u043B\u0435\u0440\u0435\u044F';
    icon: 'picture';
  };
  attributes: {
    heading: Schema.Attribute.String;
    images: Schema.Attribute.Media<'images', true>;
  };
}

export interface BlocksGartnerAwards extends Struct.ComponentSchema {
  collectionName: 'components_blocks_gartner_awards';
  info: {
    description: 'Industry awards \u2014 Gartner Magic Quadrant, Peer Insights badges, analyst recognitions.';
    displayName: '\uD83C\uDFC6 \u041D\u0430\u0433\u0440\u0430\u0434\u044B Gartner';
    icon: 'star';
  };
  attributes: {
    awards: Schema.Attribute.Component<'shared.award-item', true>;
    description: Schema.Attribute.Text;
    heading: Schema.Attribute.String;
  };
}

export interface BlocksHomeProductsSection extends Struct.ComponentSchema {
  collectionName: 'components_blocks_home_products_sections';
  info: {
    description: '\u0420\u0430\u0437\u0434\u0435\u043B \u043D\u0430 \u0433\u043B\u0430\u0432\u043D\u043E\u0439: \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A, \u043F\u0435\u0440\u0432\u044B\u0439 (\u043A\u0440\u0443\u043F\u043D\u044B\u0439) \u043F\u0440\u043E\u0434\u0443\u043A\u0442 \u0438 \u0441\u043F\u0438\u0441\u043E\u043A \u043F\u0440\u043E\u0434\u0443\u043A\u0442\u043E\u0432';
    displayName: '\uD83D\uDDC2\uFE0F \u0421\u0435\u043A\u0446\u0438\u044F \u043F\u0440\u043E\u0434\u0443\u043A\u0442\u043E\u0432 (\u0433\u043B\u0430\u0432\u043D\u0430\u044F)';
    icon: 'apps';
  };
  attributes: {
    detailsButtonLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u041F\u043E\u0434\u0440\u043E\u0431\u043D\u0435\u0435'>;
    featuredProduct: Schema.Attribute.Relation<
      'oneToOne',
      'api::product.product'
    >;
    products: Schema.Attribute.Relation<'manyToMany', 'api::product.product'>;
    title: Schema.Attribute.String;
  };
}

export interface BlocksHrManifesto extends Struct.ComponentSchema {
  collectionName: 'components_blocks_hr_manifestos';
  info: {
    description: 'Company culture manifesto \u2014 rich text body with team statistics.';
    displayName: '\uD83D\uDCBC HR \u043C\u0430\u043D\u0438\u0444\u0435\u0441\u0442';
    icon: 'information';
  };
  attributes: {
    badgeText: Schema.Attribute.String;
    body: Schema.Attribute.RichText;
    heading: Schema.Attribute.String;
    stats: Schema.Attribute.Component<'shared.stat-item', true>;
  };
}

export interface BlocksLibraryCatalog extends Struct.ComponentSchema {
  collectionName: 'components_blocks_library_catalogs';
  info: {
    description: '\u0421\u0435\u043A\u0446\u0438\u044F \u043A\u0430\u0440\u0442\u043E\u0447\u0435\u043A \u0431\u0438\u0431\u043B\u0438\u043E\u0442\u0435\u043A\u0438: \u0432\u044B\u0431\u043E\u0440 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u043E\u0432 \u0438\u0437 \u043A\u043E\u043B\u043B\u0435\u043A\u0446\u0438\u0438';
    displayName: '\uD83D\uDCDA \u041A\u0430\u0442\u0430\u043B\u043E\u0433 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u043E\u0432';
    icon: 'archive';
  };
  attributes: {
    detailsButtonLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0421\u043A\u0430\u0447\u0430\u0442\u044C'>;
    gatedButtonLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u041F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u0434\u043E\u0441\u0442\u0443\u043F'>;
    resources: Schema.Attribute.Relation<
      'manyToMany',
      'api::library-resource.library-resource'
    >;
  };
}

export interface BlocksLibraryAccessModal extends Struct.ComponentSchema {
  collectionName: 'components_blocks_library_access_modals';
  info: {
    description: 'Тексты и настройки формы запроса доступа к закрытым материалам библиотеки';
    displayName: '🔐 Модалка доступа к материалу';
    icon: 'lock';
  };
  attributes: {
    aboutLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Расскажите о себе'>;
    aboutPlaceholder: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'Опишите вашу роль, компанию, задачу и зачем вам нужен этот материал.'>;
    attachmentButtonLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Прикрепить файлы'>;
    attachmentsHelpText: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'Можно приложить фото, PDF, DOC или DOCX. Например: визитку, документ компании, удостоверение или другой подтверждающий файл. До 5 файлов, до 10 МБ каждый.'>;
    attachmentsLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Подтверждающие файлы'>;
    badgeLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Закрытый материал'>;
    consentLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Я согласен с политикой обработки персональных данных'>;
    description: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'Оставьте имя, рабочий email и коротко расскажите о себе. Мы рассмотрим запрос и после одобрения отправим материал на почту.'>;
    emailLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Рабочий email'>;
    emailPlaceholder: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Корпоративный Email'>;
    errorMessage: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Не удалось отправить заявку'>;
    missingResourceMessage: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Не удалось определить материал'>;
    nameLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Как к вам обращаться'>;
    namePlaceholder: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Имя'>;
    submitLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Отправить'>;
    submittingLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Отправка...'>;
    successMessage: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Запрос отправлен. Мы рассмотрим его и вернемся к вам по email.'>;
    title: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Получить доступ'>;
  };
}

export interface BlocksLogosSection extends Struct.ComponentSchema {
  collectionName: 'components_blocks_logos_sections';
  info: {
    description: 'Scrolling logo carousel \u2014 client, partner, or vendor logos.';
    displayName: '\uD83C\uDFF7\uFE0F \u041B\u0435\u043D\u0442\u0430 \u043B\u043E\u0433\u043E\u0442\u0438\u043F\u043E\u0432';
    icon: 'picture';
  };
  attributes: {
    heading: Schema.Attribute.String;
    logos: Schema.Attribute.Component<'shared.logo-card', true>;
  };
}

export interface BlocksMapSection extends Struct.ComponentSchema {
  collectionName: 'components_blocks_map_sections';
  info: {
    description: 'Presence map text \u2014 heading and subtitle.';
    displayName: '\uD83D\uDDFA\uFE0F \u0413\u0435\u043E\u0433\u0440\u0430\u0444\u0438\u044F';
    icon: 'pinMap';
  };
  attributes: {
    heading: Schema.Attribute.String;
    subheading: Schema.Attribute.String;
  };
}

export interface BlocksNewsPreview extends Struct.ComponentSchema {
  collectionName: 'components_blocks_news_previews';
  info: {
    description: "Latest news block \u2014 heading, selected posts (ordered), 'View All' button.";
    displayName: '\uD83D\uDCF0 \u041F\u0440\u0435\u0432\u044C\u044E \u043D\u043E\u0432\u043E\u0441\u0442\u0435\u0439';
    icon: 'file';
  };
  attributes: {
    ctaButton: Schema.Attribute.Component<'shared.link', false>;
    heading: Schema.Attribute.String;
    media_posts: Schema.Attribute.Relation<
      'manyToMany',
      'api::media-post.media-post'
    >;
    subheading: Schema.Attribute.String;
  };
}

export interface BlocksNewsletter extends Struct.ComponentSchema {
  collectionName: 'components_blocks_newsletters';
  info: {
    description: 'Email subscription form \u2014 heading, description, email input, submit button.';
    displayName: '\uD83D\uDCE7 \u041F\u043E\u0434\u043F\u0438\u0441\u043A\u0430 \u043D\u0430 \u0440\u0430\u0441\u0441\u044B\u043B\u043A\u0443';
    icon: 'envelop';
  };
  attributes: {
    buttonLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u041F\u043E\u0434\u043F\u0438\u0441\u0430\u0442\u044C\u0441\u044F'>;
    heading: Schema.Attribute.String;
    placeholder: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0412\u0430\u0448 email'>;
    text: Schema.Attribute.Text;
  };
}

export interface BlocksOfficesSection extends Struct.ComponentSchema {
  collectionName: 'components_blocks_offices_sections';
  info: {
    description: 'Office locations list \u2014 city, address, contacts, hours.';
    displayName: '\uD83C\uDFEC \u0421\u043F\u0438\u0441\u043E\u043A \u043E\u0444\u0438\u0441\u043E\u0432';
    icon: 'pinMap';
  };
  attributes: {
    heading: Schema.Attribute.String;
    offices: Schema.Attribute.Relation<'manyToMany', 'api::office.office'>;
  };
}

export interface BlocksProductCardEntry extends Struct.ComponentSchema {
  collectionName: 'components_blocks_product_card_entries';
  info: {
    displayName: '\uD83E\uDDE9 \u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u043F\u0440\u043E\u0434\u0443\u043A\u0442\u0430 (\u0434\u043B\u044F \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B)';
    icon: 'apps';
  };
  attributes: {
    product: Schema.Attribute.Relation<'oneToOne', 'api::product.product'>;
  };
}

export interface BlocksProductsCatalog extends Struct.ComponentSchema {
  collectionName: 'components_blocks_products_catalogs';
  info: {
    description: '\u0421\u0435\u043A\u0446\u0438\u044F \u043A\u0430\u0440\u0442\u043E\u0447\u0435\u043A \u043F\u0440\u043E\u0434\u0443\u043A\u0442\u043E\u0432: \u0432\u044B\u0431\u043E\u0440 \u0438\u0437 \u043A\u043E\u043B\u043B\u0435\u043A\u0446\u0438\u0438 + \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0435 \u043E\u043F\u0438\u0441\u0430\u043D\u0438\u0435/\u0442\u0435\u0433\u0438';
    displayName: '\uD83D\uDCE6 \u041A\u0430\u0442\u0430\u043B\u043E\u0433 \u043F\u0440\u043E\u0434\u0443\u043A\u0442\u043E\u0432';
    icon: 'grid';
  };
  attributes: {
    detailsButtonLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0423\u0437\u043D\u0430\u0442\u044C \u043F\u043E\u0434\u0440\u043E\u0431\u043D\u0435\u0435'>;
    products: Schema.Attribute.Relation<'manyToMany', 'api::product.product'>;
  };
}

export interface BlocksRichText extends Struct.ComponentSchema {
  collectionName: 'components_blocks_rich_text';
  info: {
    description: 'Free-form formatted text \u2014 headings, lists, links, images.';
    displayName: '\uD83D\uDCC4 \u0411\u043E\u0433\u0430\u0442\u044B\u0439 \u0442\u0435\u043A\u0441\u0442';
    icon: 'pencil';
  };
  attributes: {
    body: Schema.Attribute.RichText;
    heading: Schema.Attribute.String;
  };
}

export interface BlocksSolutionsTabs extends Struct.ComponentSchema {
  collectionName: 'components_blocks_solutions_tabs';
  info: {
    description: 'Two-tab switcher \u2014 Citrix (remote work) vs Informatica (Data AI). Product cards in each tab.';
    displayName: '\uD83D\uDD00 \u0412\u043A\u043B\u0430\u0434\u043A\u0438 \u0440\u0435\u0448\u0435\u043D\u0438\u0439';
    icon: 'layer';
  };
  attributes: {
    ctaButton: Schema.Attribute.Component<'shared.link', false>;
    dataProducts: Schema.Attribute.Component<'shared.card', true>;
    dataTabLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Data AI & \u0410\u043D\u0430\u043B\u0438\u0442\u0438\u043A\u0430'>;
    heading: Schema.Attribute.String;
    remoteProducts: Schema.Attribute.Component<'shared.card', true>;
    remoteTabLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u0440\u0430\u0431\u043E\u0442\u044B'>;
  };
}

export interface BlocksStatsSection extends Struct.ComponentSchema {
  collectionName: 'components_blocks_stats_sections';
  info: {
    description: 'Key numbers block \u2014 clients, years of experience, projects, etc.';
    displayName: '\uD83D\uDCCA \u0421\u0447\u0451\u0442\u0447\u0438\u043A \u0441\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0438';
    icon: 'chartBubble';
  };
  attributes: {
    heading: Schema.Attribute.String;
    items: Schema.Attribute.Component<'shared.stat-item', true>;
  };
}

export interface BlocksTestimonialsSection extends Struct.ComponentSchema {
  collectionName: 'components_blocks_testimonials_sections';
  info: {
    description: 'Client testimonials carousel \u2014 name, role, quote, avatar photo.';
    displayName: '\uD83D\uDCAC \u041A\u0430\u0440\u0443\u0441\u0435\u043B\u044C \u043E\u0442\u0437\u044B\u0432\u043E\u0432';
    icon: 'quote';
  };
  attributes: {
    buttonText: Schema.Attribute.String;
    heading: Schema.Attribute.String;
    testimonials: Schema.Attribute.Relation<
      'manyToMany',
      'api::testimonial.testimonial'
    >;
  };
}

export interface BlocksVacanciesSection extends Struct.ComponentSchema {
  collectionName: 'components_blocks_vacancies_sections';
  info: {
    description: 'Open positions list \u2014 title, description, details link.';
    displayName: '\uD83D\uDC65 \u0421\u043F\u0438\u0441\u043E\u043A \u0432\u0430\u043A\u0430\u043D\u0441\u0438\u0439';
    icon: 'user';
  };
  attributes: {
    heading: Schema.Attribute.String;
    subheading: Schema.Attribute.String;
    vacancies: Schema.Attribute.Component<'shared.card', true>;
  };
}

export interface CaseHighlightCard extends Struct.ComponentSchema {
  collectionName: 'components_case_highlight_cards';
  info: {
    description: '\u041D\u0438\u0436\u043D\u044F\u044F \u0430\u043A\u0446\u0435\u043D\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0441 \u043D\u0430\u0433\u0440\u0430\u0434\u043E\u0439/\u0438\u0442\u043E\u0433\u043E\u043C';
    displayName: '\u0410\u043A\u0446\u0435\u043D\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430';
    icon: 'star';
  };
  attributes: {
    icon: Schema.Attribute.Enumeration<['Award', 'CheckCircle2', 'Target']> &
      Schema.Attribute.DefaultTo<'Award'>;
    text: Schema.Attribute.Text & Schema.Attribute.Required;
    title: Schema.Attribute.String;
  };
}

export interface CaseSection extends Struct.ComponentSchema {
  collectionName: 'components_case_sections';
  info: {
    description: '\u0421\u0435\u043A\u0446\u0438\u044F \u0442\u0435\u043A\u0441\u0442\u0430 \u043A\u0435\u0439\u0441\u0430 \u0441 \u0438\u043A\u043E\u043D\u043A\u043E\u0439, \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u043E\u043C \u0438 \u0441\u043F\u0438\u0441\u043A\u043E\u043C';
    displayName: '\u0421\u0435\u043A\u0446\u0438\u044F \u043A\u0435\u0439\u0441\u0430';
    icon: 'bulletList';
  };
  attributes: {
    body: Schema.Attribute.RichText;
    icon: Schema.Attribute.Enumeration<
      ['Target', 'Zap', 'CheckCircle2', 'Award', 'Layers', 'Server']
    > &
      Schema.Attribute.DefaultTo<'Target'>;
    listItems: Schema.Attribute.Component<'shared.title-item', true>;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface CaseShareLink extends Struct.ComponentSchema {
  collectionName: 'components_case_share_links';
  info: {
    description: '\u041A\u043D\u043E\u043F\u043A\u0430 \u0448\u0430\u0440\u0438\u043D\u0433\u0430 \u0441 \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u043E\u0439 \u0438 \u0441\u0441\u044B\u043B\u043A\u043E\u0439';
    displayName: '\u041A\u043D\u043E\u043F\u043A\u0430 \u043F\u043E\u0434\u0435\u043B\u0438\u0442\u044C\u0441\u044F';
    icon: 'link';
  };
  attributes: {
    platform: Schema.Attribute.Enumeration<
      ['facebook', 'twitter', 'linkedin', 'link']
    > &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'link'>;
    url: Schema.Attribute.String;
  };
}

export interface MediaHero extends Struct.ComponentSchema {
  collectionName: 'components_media_heroes';
  info: {
    description: 'Hero-\u0441\u0435\u043A\u0446\u0438\u044F \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \u041C\u0435\u0434\u0438\u0430 \u0441 \u0434\u0432\u0443\u0445\u0447\u0430\u0441\u0442\u043D\u044B\u043C \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u043E\u043C';
    displayName: '\uD83C\uDFAF \u0428\u0430\u043F\u043A\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \u041C\u0435\u0434\u0438\u0430';
    icon: 'star';
  };
  attributes: {
    badgeText: Schema.Attribute.String;
    subtitle: Schema.Attribute.Text;
    titleAccent: Schema.Attribute.String;
    titlePrimary: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface MediaPostsFeed extends Struct.ComponentSchema {
  collectionName: 'components_media_posts_feeds';
  info: {
    description: '\u0422\u0435\u043A\u0441\u0442\u044B, \u043F\u043E\u0434\u043F\u0438\u0441\u0438 \u0438 \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B \u043E\u0442\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F \u043B\u0435\u043D\u0442\u044B \u0441\u0442\u0430\u0442\u0435\u0439';
    displayName: '\uD83D\uDCCB \u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u043B\u0435\u043D\u0442\u044B \u0441\u0442\u0430\u0442\u0435\u0439';
    icon: 'layer';
  };
  attributes: {
    allCategoryLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0412\u0441\u0435 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u044B'>;
    emptyStateText: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0421\u0442\u0430\u0442\u044C\u0438 \u0441\u043A\u043E\u0440\u043E \u043F\u043E\u044F\u0432\u044F\u0442\u0441\u044F'>;
    featuredBadge: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0413\u043B\u0430\u0432\u043D\u043E\u0435'>;
    initialItemsCount: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<6>;
    loadMoreLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u0435\u0449\u0451'>;
    readMoreLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0427\u0438\u0442\u0430\u0442\u044C \u043F\u043E\u043B\u043D\u043E\u0441\u0442\u044C\u044E'>;
    showFeaturedCard: Schema.Attribute.Boolean &
      Schema.Attribute.DefaultTo<true>;
  };
}

export interface MediaSocialCta extends Struct.ComponentSchema {
  collectionName: 'components_media_social_ctas';
  info: {
    description: '\u0411\u043B\u043E\u043A \u00AB\u0411\u0443\u0434\u044C\u0442\u0435 \u0432 \u043A\u0443\u0440\u0441\u0435 IT-\u0442\u0440\u0435\u043D\u0434\u043E\u0432\u00BB \u0441 \u043A\u043D\u043E\u043F\u043A\u0430\u043C\u0438 \u0441\u043E\u0446\u0441\u0435\u0442\u0435\u0439';
    displayName: '\uD83D\uDCE3 \u0411\u043B\u043E\u043A \u043F\u043E\u0434\u043F\u0438\u0441\u043A\u0438 \u0432 \u0441\u043E\u0446\u0441\u0435\u0442\u044F\u0445';
    icon: 'share';
  };
  attributes: {
    description: Schema.Attribute.String;
    heading: Schema.Attribute.String & Schema.Attribute.Required;
    links: Schema.Attribute.Component<'media.social-link', true>;
  };
}

export interface MediaSocialLink extends Struct.ComponentSchema {
  collectionName: 'components_media_social_links';
  info: {
    description: '\u041E\u0434\u043D\u0430 \u0441\u0441\u044B\u043B\u043A\u0430 \u043D\u0430 \u0441\u043E\u0446\u0441\u0435\u0442\u044C: \u0438\u043A\u043E\u043D\u043A\u0430 \u0444\u0438\u043A\u0441\u0438\u0440\u043E\u0432\u0430\u043D\u0430 \u043F\u043E \u0442\u0438\u043F\u0443, \u043F\u043E\u0434\u043F\u0438\u0441\u044C \u0438 \u0441\u0441\u044B\u043B\u043A\u0430 \u0437\u0430\u0434\u0430\u044E\u0442\u0441\u044F \u0432\u0440\u0443\u0447\u043D\u0443\u044E';
    displayName: '\uD83D\uDD17 \u0421\u0441\u044B\u043B\u043A\u0430 \u043D\u0430 \u0441\u043E\u0446\u0441\u0435\u0442\u044C';
    icon: 'link';
  };
  attributes: {
    label: Schema.Attribute.String & Schema.Attribute.Required;
    network: Schema.Attribute.Enumeration<
      ['linkedin', 'instagram', 'telegram', 'youtube']
    > &
      Schema.Attribute.Required;
    url: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface ProductArchitecture extends Struct.ComponentSchema {
  collectionName: 'components_product_architecture';
  info: {
    description: 'Product architecture diagram and description.';
    displayName: '\uD83C\uDFD7\uFE0F \u0410\u0440\u0445\u0438\u0442\u0435\u043A\u0442\u0443\u0440\u0430';
    icon: 'layer';
  };
  attributes: {
    heading: Schema.Attribute.String;
    steps: Schema.Attribute.Component<'shared.card', true>;
  };
}

export interface ProductCommonQuestions extends Struct.ComponentSchema {
  collectionName: 'components_product_common_questions';
  info: {
    displayName: '\u2049\uFE0F \u0427\u0430\u0441\u0442\u044B\u0435 \u0432\u043E\u043F\u0440\u043E\u0441\u044B';
    icon: 'stack';
  };
  attributes: {
    heading: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 255;
      }>;
    question_answer: Schema.Attribute.Component<'shared.question-answer', true>;
  };
}

export interface ProductDocItem extends Struct.ComponentSchema {
  collectionName: 'components_product_doc_items';
  info: {
    description: 'Single document entry \u2014 title, type, download link.';
    displayName: '\uD83D\uDCC4 \u042D\u043B\u0435\u043C\u0435\u043D\u0442 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430';
    icon: 'file';
  };
  attributes: {
    file: Schema.Attribute.Media<'files'>;
    tag: Schema.Attribute.String;
    title: Schema.Attribute.String & Schema.Attribute.Required;
    url: Schema.Attribute.String;
  };
}

export interface ProductDocsLinks extends Struct.ComponentSchema {
  collectionName: 'components_product_docs_links';
  info: {
    description: 'Documentation links \u2014 datasheets, guides, API docs.';
    displayName: '\uD83D\uDCCE \u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u044B \u0438 \u0441\u0441\u044B\u043B\u043A\u0438';
    icon: 'file';
  };
  attributes: {
    heading: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 255;
      }>;
    items: Schema.Attribute.Component<'product.doc-item', true>;
  };
}

export interface ProductFeatures extends Struct.ComponentSchema {
  collectionName: 'components_product_features';
  info: {
    description: 'Key capabilities and features of the product.';
    displayName: '\u2B50 \u0424\u0443\u043D\u043A\u0446\u0438\u0438 \u043F\u0440\u043E\u0434\u0443\u043A\u0442\u0430';
    icon: 'star';
  };
  attributes: {
    heading: Schema.Attribute.String;
    items: Schema.Attribute.Component<'product.feature-item', true>;
  };
}

export interface ProductFeatureItem extends Struct.ComponentSchema {
  collectionName: 'components_product_feature_items';
  info: {
    description: 'Product feature item with title and description only.';
    displayName: '\u042D\u043B\u0435\u043C\u0435\u043D\u0442 \u0432\u043E\u0437\u043C\u043E\u0436\u043D\u043E\u0441\u0442\u0438';
    icon: 'bulletList';
  };
  attributes: {
    description: Schema.Attribute.Text;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface ProductPainPoints extends Struct.ComponentSchema {
  collectionName: 'components_product_pain_points';
  info: {
    description: 'Client pain points that this product solves.';
    displayName: '\u26A1 \u0411\u043E\u043B\u0435\u0432\u044B\u0435 \u0442\u043E\u0447\u043A\u0438';
    icon: 'question';
  };
  attributes: {
    heading: Schema.Attribute.String;
    items: Schema.Attribute.Component<'product.pain-point-item', true>;
  };
}

export interface ProductPainPointItem extends Struct.ComponentSchema {
  collectionName: 'components_product_pain_point_items';
  info: {
    description: 'Pain point item with title and description only.';
    displayName: '\u042D\u043B\u0435\u043C\u0435\u043D\u0442 \u0431\u043E\u043B\u0435\u0432\u043E\u0439 \u0442\u043E\u0447\u043A\u0438';
    icon: 'bulletList';
  };
  attributes: {
    description: Schema.Attribute.Text;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface ProductTrustBlock extends Struct.ComponentSchema {
  collectionName: 'components_product_trust_blocks';
  info: {
    description: 'Trust signals \u2014 certifications, awards, analyst ratings for the product.';
    displayName: '\uD83E\uDD1D \u0411\u043B\u043E\u043A \u0434\u043E\u0432\u0435\u0440\u0438\u044F';
    icon: 'shield';
  };
  attributes: {
    badges: Schema.Attribute.Component<'shared.card', true>;
    body: Schema.Attribute.RichText;
    heading: Schema.Attribute.String;
  };
}

export interface SharedAwardItem extends Struct.ComponentSchema {
  collectionName: 'components_shared_award_items';
  info: {
    description: 'Award item with title only.';
    displayName: '\uD83C\uDFC5 \u042D\u043B\u0435\u043C\u0435\u043D\u0442 \u043D\u0430\u0433\u0440\u0430\u0434\u044B';
    icon: 'star';
  };
  attributes: {
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SharedCard extends Struct.ComponentSchema {
  collectionName: 'components_shared_cards';
  info: {
    description: 'Universal card \u2014 title, text, image, icon key, link URL.';
    displayName: '\uD83C\uDCCF \u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430';
    icon: 'grid';
  };
  attributes: {
    description: Schema.Attribute.Text;
    logo: Schema.Attribute.Media<'images'>;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SharedFaqItem extends Struct.ComponentSchema {
  collectionName: 'components_shared_faq_items';
  info: {
    description: 'Single Q&A \u2014 question text + richtext answer.';
    displayName: '\u2753 \u042D\u043B\u0435\u043C\u0435\u043D\u0442 FAQ';
    icon: 'question';
  };
  attributes: {
    answer: Schema.Attribute.RichText & Schema.Attribute.Required;
    question: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SharedHero extends Struct.ComponentSchema {
  collectionName: 'components_shared_heroes';
  info: {
    description: '\u0428\u0430\u043F\u043A\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B: \u0431\u0435\u0439\u0434\u0436, \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A, \u0430\u043A\u0446\u0435\u043D\u0442\u043D\u0430\u044F \u0441\u0442\u0440\u043E\u043A\u0430 \u0438 \u043F\u043E\u0434\u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A';
    displayName: '\uD83C\uDFAF Hero \u0431\u0430\u043D\u043D\u0435\u0440';
    icon: 'star';
  };
  attributes: {
    badgeText: Schema.Attribute.String;
    subtitle: Schema.Attribute.Text;
    title: Schema.Attribute.String;
    titleAccent: Schema.Attribute.String;
    titlePrimary: Schema.Attribute.String;
  };
}

export interface SharedHeroHome extends Struct.ComponentSchema {
  collectionName: 'components_shared_hero_homes';
  info: {
    description: 'Hero-\u0441\u0435\u043A\u0446\u0438\u044F \u0433\u043B\u0430\u0432\u043D\u043E\u0439 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B: \u0431\u0435\u0439\u0434\u0436, \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A, \u043F\u043E\u0434\u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A \u0438 2 CTA-\u043A\u043D\u043E\u043F\u043A\u0438.';
    displayName: '\uD83C\uDFAF Hero \u0431\u0430\u043D\u043D\u0435\u0440 (\u0413\u043B\u0430\u0432\u043D\u0430\u044F)';
    icon: 'star';
  };
  attributes: {
    badgeText: Schema.Attribute.String;
    primaryCta: Schema.Attribute.Component<'shared.link', false>;
    secondaryCta: Schema.Attribute.Component<'shared.link', false>;
    subtitle: Schema.Attribute.Text;
    titleAccent: Schema.Attribute.String;
    titlePrimary: Schema.Attribute.String;
  };
}

export interface SharedLink extends Struct.ComponentSchema {
  collectionName: 'components_shared_links';
  info: {
    description: '\u041F\u0435\u0440\u0435\u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0435\u043C\u0430\u044F \u0441\u0441\u044B\u043B\u043A\u0430 \u0438\u043B\u0438 \u043A\u043D\u043E\u043F\u043A\u0430';
    displayName: '\uD83D\uDD17 \u0421\u0441\u044B\u043B\u043A\u0430 / \u043A\u043D\u043E\u043F\u043A\u0430';
    icon: 'link';
  };
  attributes: {
    label: Schema.Attribute.String & Schema.Attribute.Required;
    url: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SharedLogoCard extends Struct.ComponentSchema {
  collectionName: 'components_shared_logo_cards';
  info: {
    displayName: '\u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u043B\u043E\u0433\u043E\u0442\u0438\u043F\u0430';
    icon: 'star';
  };
  attributes: {
    logo: Schema.Attribute.Media<'images' | 'files' | 'videos'>;
    title: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 255;
      }>;
  };
}

export interface SharedMetricItem extends Struct.ComponentSchema {
  collectionName: 'components_shared_metric_items';
  info: {
    description: 'Single metric \u2014 label and value pair for case study results.';
    displayName: '\uD83D\uDCCF \u042D\u043B\u0435\u043C\u0435\u043D\u0442 \u043C\u0435\u0442\u0440\u0438\u043A\u0438';
    icon: 'chartBubble';
  };
  attributes: {
    label: Schema.Attribute.String & Schema.Attribute.Required;
    value: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SharedMediaTag extends Struct.ComponentSchema {
  collectionName: 'components_shared_media_tags';
  info: {
    displayName: 'Хэштег публикации';
    icon: 'hashtag';
  };
  attributes: {
    label: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 255;
      }>;
  };
}

export interface SharedOfficeCard extends Struct.ComponentSchema {
  collectionName: 'components_shared_office_cards';
  info: {
    displayName: '\u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u043E\u0444\u0438\u0441\u0430';
    icon: 'alien';
  };
  attributes: {
    Address: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 255;
      }>;
    City: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 255;
      }>;
    detail_office_address: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 255;
      }>;
    email: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 255;
      }>;
  };
}

export interface SharedPageSettings extends Struct.ComponentSchema {
  collectionName: 'components_shared_page_settings';
  info: {
    description: 'Page-level toggles \u2014 show newsletter, show CTA, CTA button label & URL.';
    displayName: '\u2699\uFE0F \u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B';
    icon: 'cog';
  };
  attributes: {
    ctaButtonLabel: Schema.Attribute.String;
    ctaButtonUrl: Schema.Attribute.String;
    showCta: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    showNewsletter: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
  };
}

export interface SharedProductTag extends Struct.ComponentSchema {
  collectionName: 'components_shared_product_tags';
  info: {
    displayName: '\u0422\u0435\u0433 \u043F\u0440\u043E\u0434\u0443\u043A\u0442\u0430';
    icon: 'bulletList';
  };
  attributes: {
    label: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 255;
      }>;
  };
}

export interface SharedQuestionAnswer extends Struct.ComponentSchema {
  collectionName: 'components_shared_question_answers';
  info: {
    displayName: '\u2049\uFE0F \u0412\u043E\u043F\u0440\u043E\u0441 / \u043E\u0442\u0432\u0435\u0442';
    icon: 'alien';
  };
  attributes: {
    answer: Schema.Attribute.Text & Schema.Attribute.Required;
    question: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 255;
      }>;
  };
}

export interface SharedStatItem extends Struct.ComponentSchema {
  collectionName: 'components_shared_stat_items';
  info: {
    description: "Single stat \u2014 value (e.g. '500+') and label (e.g. 'clients').";
    displayName: '\uD83D\uDCC8 \u042D\u043B\u0435\u043C\u0435\u043D\u0442 \u0441\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0438';
    icon: 'chartBubble';
  };
  attributes: {
    label: Schema.Attribute.String & Schema.Attribute.Required;
    value: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SharedTitleItem extends Struct.ComponentSchema {
  collectionName: 'components_shared_title_items';
  info: {
    description: 'Single text item with title only.';
    displayName: '\uD83C\uDFF7\uFE0F \u0417\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A \u043F\u0443\u043D\u043A\u0442\u0430';
    icon: 'bulletList';
  };
  attributes: {
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

declare module '@strapi/strapi' {
  export module Public {
    export interface ComponentSchemas {
      'about.application-form': AboutApplicationForm;
      'about.benefit-item': AboutBenefitItem;
      'about.benefits-section': AboutBenefitsSection;
      'about.hero': AboutHero;
      'about.hr-brand': AboutHrBrand;
      'about.hr-stat': AboutHrStat;
      'about.vacancies-block': AboutVacanciesBlock;
      'blocks.about-preview': BlocksAboutPreview;
      'blocks.article-image': BlocksArticleImage;
      'blocks.article-text': BlocksArticleText;
      'blocks.article-video': BlocksArticleVideo;
      'blocks.benefits-grid': BlocksBenefitsGrid;
      'blocks.cards-grid': BlocksCardsGrid;
      'blocks.career-form': BlocksCareerForm;
      'blocks.cases-content': BlocksCasesContent;
      'blocks.contact-form': BlocksContactForm;
      'blocks.cta-banner': BlocksCtaBanner;
      'blocks.cta-products': BlocksCtaProducts;
      'blocks.cta-section': BlocksCtaSection;
      'blocks.docs': BlocksDocs;
      'blocks.faq-section': BlocksFaqSection;
      'blocks.feature': BlocksFeature;
      'blocks.gallery': BlocksGallery;
      'blocks.gartner-awards': BlocksGartnerAwards;
      'blocks.home-products-section': BlocksHomeProductsSection;
      'blocks.hr-manifesto': BlocksHrManifesto;
      'blocks.library-access-modal': BlocksLibraryAccessModal;
      'blocks.library-catalog': BlocksLibraryCatalog;
      'blocks.logos-section': BlocksLogosSection;
      'blocks.map-section': BlocksMapSection;
      'blocks.news-preview': BlocksNewsPreview;
      'blocks.newsletter': BlocksNewsletter;
      'blocks.offices-section': BlocksOfficesSection;
      'blocks.product-card-entry': BlocksProductCardEntry;
      'blocks.products-catalog': BlocksProductsCatalog;
      'blocks.rich-text': BlocksRichText;
      'blocks.solutions-tabs': BlocksSolutionsTabs;
      'blocks.stats-section': BlocksStatsSection;
      'blocks.testimonials-section': BlocksTestimonialsSection;
      'blocks.vacancies-section': BlocksVacanciesSection;
      'case.highlight-card': CaseHighlightCard;
      'case.section': CaseSection;
      'case.share-link': CaseShareLink;
      'media.hero': MediaHero;
      'media.posts-feed': MediaPostsFeed;
      'media.social-cta': MediaSocialCta;
      'media.social-link': MediaSocialLink;
      'product.architecture': ProductArchitecture;
      'product.common-questions': ProductCommonQuestions;
      'product.doc-item': ProductDocItem;
      'product.docs-links': ProductDocsLinks;
      'product.feature-item': ProductFeatureItem;
      'product.features': ProductFeatures;
      'product.pain-point-item': ProductPainPointItem;
      'product.pain-points': ProductPainPoints;
      'product.trust-block': ProductTrustBlock;
      'shared.award-item': SharedAwardItem;
      'shared.card': SharedCard;
      'shared.faq-item': SharedFaqItem;
      'shared.hero': SharedHero;
      'shared.hero-home': SharedHeroHome;
      'shared.link': SharedLink;
      'shared.logo-card': SharedLogoCard;
      'shared.media-tag': SharedMediaTag;
      'shared.metric-item': SharedMetricItem;
      'shared.office-card': SharedOfficeCard;
      'shared.page-settings': SharedPageSettings;
      'shared.product-tag': SharedProductTag;
      'shared.question-answer': SharedQuestionAnswer;
      'shared.stat-item': SharedStatItem;
      'shared.title-item': SharedTitleItem;
    }
  }
}
