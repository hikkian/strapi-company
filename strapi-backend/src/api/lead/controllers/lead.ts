import { getOutboundDispatcher } from '../../../utils/network';

const outboundDispatcher = getOutboundDispatcher();
const CONTACT_FORM_SOURCE_ID = '3';

type LeadPayload = {
  fullName?: string;
  phone?: string;
  email?: string;
  message?: string;
  direction?: string;
  locale?: string;
};

function sanitize(value: unknown, maxLength = 500): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

async function sendLeadToBitrix(leadData: {
  fullName: string;
  phone: string;
  email: string;
  comment: string;
  sourceId: string;
  productName?: string;
}, log: any): Promise<void> {
  const bitrixUrl = process.env.BITRIX_LEAD_URL || '';
  const bitrixApiKey = process.env.BITRIX_API_KEY || '';

  if (!bitrixUrl) {
    log.warn('[lead] BITRIX_LEAD_URL not set, lead not sent');
    return;
  }

  const nameParts = leadData.fullName.split(' ');
  const firstName = nameParts[0] !== 'none' ? nameParts[0] : '';
  const lastName = nameParts.slice(1).join(' ');

  const formData = new URLSearchParams();
  formData.append('title', `Лид с сайта company.local — ${leadData.fullName}`);
  formData.append('name', firstName);
  formData.append('lastName', lastName !== 'none' ? lastName : '');
  formData.append('phone', leadData.phone !== 'none' ? leadData.phone : '');
  formData.append('email', leadData.email !== 'none' ? leadData.email : '');
  formData.append('comment', leadData.comment || '');
  formData.append('source_id', leadData.sourceId);
  if (leadData.productName) {
    formData.append('productName', leadData.productName);
  }

  log.info(`[lead] 📤 Sending lead to Bitrix: ${bitrixUrl} | source_id=${leadData.sourceId} | product=${leadData.productName} | name=${leadData.fullName} | phone=${leadData.phone} | email=${leadData.email}`);

  const response = await fetch(bitrixUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'X-API-KEY': bitrixApiKey,
    },
    body: formData.toString(),
    signal: AbortSignal.timeout(10000),
    ...(outboundDispatcher ? { dispatcher: outboundDispatcher } : {}),
  });

  if (!response.ok) {
    const responseText = await response.text().catch(() => '');
    throw new Error(`Bitrix responded ${response.status}: ${responseText}`);
  }

  const result = await response.json().catch(() => ({}));
  log.info(`[lead] ✅ Lead sent to Bitrix: ${JSON.stringify(result)}`);
}

export default {
  async submit(ctx) {
    try {
      const body = (ctx.request.body || {}) as Record<string, unknown>;
      const payload = (body.data && typeof body.data === 'object')
        ? (body.data as Record<string, unknown>)
        : body;

      const fullName = sanitize(payload.fullName, 160);
      const phone = sanitize(payload.phone, 80);
      const email = sanitize(payload.email, 254);
      const message = sanitize(payload.message, 3000);
      const direction = sanitize(payload.direction, 160);
      const locale = sanitize(payload.locale, 20) || 'ru';

      if (!fullName) {
        return ctx.badRequest('Имя обязательно');
      }

      if (!phone && !email) {
        return ctx.badRequest('Укажите телефон или email');
      }

      const commentParts = [
        direction ? `Направление: ${direction}` : '',
        message ? `Сообщение: ${message}` : '',
        `Источник ID: ${CONTACT_FORM_SOURCE_ID}`,
        `Язык: ${locale}`,
      ].filter(Boolean);

      try {
        await sendLeadToBitrix(
          {
            fullName,
            phone: phone || 'none',
            email: email || 'none',
            comment: commentParts.join('\n'),
            sourceId: CONTACT_FORM_SOURCE_ID,
            productName: direction || '',
          },
          strapi.log,
        );
      } catch (bitrixErr: any) {
        const cause = bitrixErr.cause ? ` | cause: ${bitrixErr.cause?.code || bitrixErr.cause?.message || bitrixErr.cause}` : '';
        strapi.log.error(`[lead] ❌ Bitrix lead failed (non-blocking): ${bitrixErr.message}${cause}`);
      }

      ctx.body = {
        ok: true,
        message: 'Заявка отправлена',
      };
    } catch (error: any) {
      const cause = error.cause ? ` | cause: ${error.cause?.code || error.cause?.message || error.cause}` : '';
      strapi.log.error(`[lead] Submit error: ${error.message}${cause}`);
      return ctx.internalServerError('Не удалось отправить заявку');
    }
  },
};
