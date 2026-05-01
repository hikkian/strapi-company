const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.trim().toLowerCase();
}

export default {
  async subscribe(ctx) {
    try {
      const body = (ctx.request.body || {}) as Record<string, unknown>;
      const payload = (body.data && typeof body.data === 'object')
        ? (body.data as Record<string, unknown>)
        : body;

      const email = normalizeEmail(payload.email);
      const source = typeof payload.source === 'string' ? payload.source.slice(0, 120) : 'website';
      const locale = typeof payload.locale === 'string' ? payload.locale.slice(0, 20) : 'ru';

      if (!email) {
        return ctx.badRequest('Email обязателен');
      }

      if (!EMAIL_REGEX.test(email) || email.length > 254) {
        return ctx.badRequest('Некорректный формат email');
      }

      const uid = 'api::newsletter-subscriber.newsletter-subscriber';
      const now = new Date();

      const existing = await strapi.db.query(uid).findOne({
        where: { email },
      });

      if (existing) {
        await strapi.db.query(uid).update({
          where: { id: existing.id },
          data: {
            subscriptionStatus: 'active',
            source,
            locale,
            lastSubscribedAt: now,
          },
        });

        ctx.body = {
          ok: true,
          message: 'Email уже был в базе, подписка обновлена.',
        };
        return;
      }

      await strapi.db.query(uid).create({
        data: {
          email,
          subscriptionStatus: 'active',
          source,
          locale,
          subscribedAt: now,
          lastSubscribedAt: now,
        },
      });

      ctx.body = {
        ok: true,
        message: 'Подписка оформлена.',
      };
    } catch (error) {
      strapi.log.error('[newsletter] Subscribe error:', error);
      return ctx.internalServerError('Не удалось оформить подписку');
    }
  },
};
