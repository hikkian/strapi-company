import type { Core } from '@strapi/strapi';

const config = ({ env }: Core.Config.Shared.ConfigParams) => ({
  host: env('HOST', '0.0.0.0'),
  port: env.int('PORT', 1337),
  url: env('PUBLIC_URL', ''),
  proxy: env.bool('IS_PROXIED', true),
  app: {
    keys: env.array('APP_KEYS'),
  },
  chatWebhookUrl: env('CHAT_WEBHOOK_URL', ''),
  chatWebhookBearerToken: env('CHAT_WEBHOOK_BEARER_TOKEN', ''),
  chatWebhookTimeoutMs: env.int('CHAT_WEBHOOK_TIMEOUT_MS', 25000),
});

export default config;
