import type { Core } from '@strapi/strapi';

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Middlewares => [
  'global::request-logger',
  'strapi::errors',
  'strapi::security',
  'strapi::cors',
  'strapi::poweredBy',
  'strapi::query',
  {
    name: 'strapi::body',
    config: {
      formLimit: env('BODY_FORM_LIMIT', '256mb'),
      jsonLimit: env('BODY_JSON_LIMIT', '10mb'),
      textLimit: env('BODY_TEXT_LIMIT', '10mb'),
      formidable: {
        maxFileSize: env.int('BODY_MAX_FILE_SIZE', 256 * 1024 * 1024),
      },
    },
  },
  'global::admin-library-access-sanitize',
  'strapi::session',
  'strapi::favicon',
  'strapi::public',
  'global::deep-populate',
];

export default config;
