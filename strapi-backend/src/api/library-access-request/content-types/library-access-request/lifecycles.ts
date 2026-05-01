import { sendHtmlEmail } from '../../../../utils/email';
import {
  buildLibraryAccessDownloadUrl,
  buildLibraryAccessExpiryDate,
  createLibraryAccessToken,
  getLibraryAccessPublicBaseUrl,
  hashLibraryAccessToken,
  sanitizeText,
} from '../../../../utils/library-access';

function normalizeLocale(locale?: string): 'ru' | 'en' | 'kk' | 'az' {
  const code = String(locale || 'en').toLowerCase().split('-')[0];
  if (code === 'en') return 'en';
  if (code === 'kk' || code === 'kz') return 'kk';
  if (code === 'az') return 'az';
  if (code === 'ru') return 'ru';
  return 'en';
}

function getEmailCopy(locale?: string) {
  const normalizedLocale = normalizeLocale(locale);

  const copy = {
    ru: {
      subject: 'Ваша ссылка на материал',
      heading: 'Материал из библиотеки Company',
      greeting: 'Здравствуйте',
      intro: 'Ваш запрос был одобрен. Материал доступен по персональной ссылке ниже:',
      button: 'Скачать материал',
      expires: 'Ссылка действует до',
      footer: 'Если срок ссылки истечет, ответьте на это письмо — мы отправим новую.',
      colleague: 'коллега',
      localeTag: 'ru-RU',
    },
    en: {
      subject: 'Your access link for the material',
      heading: 'Material from the Company library',
      greeting: 'Hello',
      intro: 'Your request has been approved. You can access the material using the personal link below:',
      button: 'Download material',
      expires: 'This link is valid until',
      footer: 'If the link expires, reply to this email and we will send you a new one.',
      colleague: 'colleague',
      localeTag: 'en-US',
    },
    kk: {
      subject: 'Материалға арналған сілтемеңіз',
      heading: 'Company кітапханасындағы материал',
      greeting: 'Сәлеметсіз бе',
      intro: 'Сіздің сұранысыңыз мақұлданды. Материал төмендегі жеке сілтеме арқылы қолжетімді:',
      button: 'Материалды жүктеу',
      expires: 'Сілтеме мына уақытқа дейін жарамды',
      footer: 'Сілтеменің мерзімі өтіп кетсе, осы хатқа жауап беріңіз — біз жаңасын жібереміз.',
      colleague: 'әріптес',
      localeTag: 'kk-KZ',
    },
    az: {
      subject: 'Material üçün giriş linkiniz',
      heading: 'Company kitabxanasından material',
      greeting: 'Salam',
      intro: 'Sorğunuz təsdiqləndi. Materiala aşağıdakı şəxsi link vasitəsilə daxil ola bilərsiniz:',
      button: 'Materialı yüklə',
      expires: 'Bu link aşağıdakı tarixədək etibarlıdır',
      footer: 'Linkin müddəti bitsə, bu məktuba cavab verin və biz sizə yenisini göndərək.',
      colleague: 'həmkar',
      localeTag: 'az-AZ',
    },
  };

  return copy[normalizedLocale];
}

function buildFallbackHtml(name: string, title: string, downloadUrl: string, expiresAtLabel: string, locale?: string): string {
  const copy = getEmailCopy(locale);

  return `
    <div style="font-family:Arial,Helvetica,sans-serif;line-height:1.6;color:#1f2937;max-width:640px;margin:0 auto;">
      <h2 style="margin:0 0 16px;">${copy.heading}</h2>
      <p style="margin:0 0 12px;">${copy.greeting}, ${name || copy.colleague}!</p>
      <p style="margin:0 0 12px;">${copy.intro}</p>
      <p style="margin:0 0 12px;"><strong>${title}</strong></p>
      <p style="margin:16px 0 20px;">
        <a href="${downloadUrl}" style="display:inline-block;padding:12px 18px;background:#15d1dc;color:#0f172a;text-decoration:none;border-radius:8px;font-weight:700;">${copy.button}</a>
      </p>
      <p style="margin:0 0 12px;font-size:13px;color:#4b5563;">${copy.expires} ${expiresAtLabel}.</p>
      <p style="font-size:12px;color:#6b7280;">${copy.footer}</p>
    </div>
  `;
}

function renderEmailHtml(template: string, params: { name: string; title: string; fileUrl: string }): string {
  return template
    .split('{{name}}').join(params.name)
    .split('{{title}}').join(params.title)
    .split('{{file_url}}').join(params.fileUrl);
}

async function prepareSentRequest(event: any) {
  const requestId = event?.params?.where?.id;
  const data = event?.params?.data || {};

  if (!requestId || data.requestStatus !== 'sent' || data.sentAt) return;

  const requestEntry = await strapi.db.query('api::library-access-request.library-access-request').findOne({
    where: { id: requestId },
    populate: {
      libraryResource: {
        populate: ['file'],
      },
    },
  });

  if (!requestEntry || requestEntry.sentAt) return;

  const resource = requestEntry?.libraryResource;
  if (!resource?.file?.url) throw new Error(`Resource file is missing for request #${requestId}`);

  const publicBaseUrl = getLibraryAccessPublicBaseUrl(requestEntry?.requestOrigin || '');
  if (!publicBaseUrl) {
    throw new Error(`STRAPI_PUBLIC_URL or PUBLIC_URL is not configured for request #${requestId}`);
  }

  const requestLocale = normalizeLocale(requestEntry?.locale);
  const emailCopy = getEmailCopy(requestLocale);

  const token = createLibraryAccessToken();
  const tokenHash = hashLibraryAccessToken(token);
  const expiresAt = buildLibraryAccessExpiryDate();
  const downloadUrl = buildLibraryAccessDownloadUrl(token, requestEntry?.requestOrigin || '');
  const expiresAtLabel = expiresAt.toLocaleString(emailCopy.localeTag, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const title = sanitizeText(resource.title || requestEntry.resourceTitle, 300) || 'Материал';
  const requesterName = sanitizeText(requestEntry.requesterName, 160);
  const requesterEmail = sanitizeText(requestEntry.requesterEmail, 254).toLowerCase();
  const templateHtml = sanitizeText(resource.email_html, 20000);
  const html = templateHtml
    ? renderEmailHtml(templateHtml, { name: requesterName, title, fileUrl: downloadUrl })
    : buildFallbackHtml(requesterName, title, downloadUrl, expiresAtLabel, requestLocale);

  const emailResult = await sendHtmlEmail({
    to: requesterEmail,
    subject: `${emailCopy.subject}: ${title}`,
    html,
  });

  strapi.log.info(
    `[library-access] Email sent successfully for request #${requestId}: provider=${emailResult.provider || 'unknown'} status=${emailResult.status || 'n/a'} recipients=${emailResult.recipientCount || 1}`,
  );

  data.sentAt = new Date();
  data.accessTokenHash = tokenHash;
  data.accessTokenExpiresAt = expiresAt;
  data.accessLinkSentAt = new Date();
}

export default {
  async beforeCreate(event: any) {
    const data = event?.params?.data || {};

    if (data.requestStatus === 'rejected' && !data.rejectedAt) {
      data.rejectedAt = new Date();
    }
  },

  async beforeUpdate(event: any) {
    const data = event?.params?.data || {};

    if (data.requestStatus === 'rejected' && !data.rejectedAt) {
      data.rejectedAt = new Date();
    }

    await prepareSentRequest(event);
  },
};