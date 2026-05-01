import fs from 'node:fs/promises';
import { sendHtmlEmail } from '../../../utils/email';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toSafeUrl(value?: string): string | null {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

export default {
  async submit(ctx) {
    try {
      const { firstName, lastName, email, phone, resumeLink } = (ctx.request.body || {}) as Record<string, string>;
      const files = (ctx.request.files || {}) as Record<string, any>;
      const resumeFileRaw = files.resumeFile;
      const resumeFile = Array.isArray(resumeFileRaw) ? resumeFileRaw[0] : resumeFileRaw;

      if (!firstName || !lastName || !email) {
        return ctx.badRequest('Имя, фамилия и email обязательны');
      }

      // Input length limits
      if (firstName.length > 100 || lastName.length > 100) {
        return ctx.badRequest('Имя или фамилия слишком длинные');
      }
      if (email.length > 254) {
        return ctx.badRequest('Email слишком длинный');
      }
      if (phone && phone.length > 30) {
        return ctx.badRequest('Номер телефона слишком длинный');
      }
      if (resumeLink && resumeLink.length > 2000) {
        return ctx.badRequest('Ссылка слишком длинная');
      }

      // Basic email format validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return ctx.badRequest('Некорректный формат email');
      }

      const safeFirstName = escapeHtml(firstName || '');
      const safeLastName = escapeHtml(lastName || '');
      const safeEmail = escapeHtml(email || '');
      const safePhone = escapeHtml(phone || '');
      const safeResumeUrl = toSafeUrl(resumeLink);
      const safeResumeFileName = resumeFile?.originalFilename ? escapeHtml(resumeFile.originalFilename) : null;

      if (resumeFile) {
        const allowedTypes = new Set([
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ]);

        const fileName = resumeFile.originalFilename || '';
        const isAllowedType = allowedTypes.has(resumeFile.mimetype) || /\.(pdf|doc|docx)$/i.test(fileName);
        if (!isAllowedType) {
          return ctx.badRequest('Разрешены только PDF, DOC и DOCX файлы');
        }

        if (resumeFile.size > 5 * 1024 * 1024) {
          return ctx.badRequest('Файл слишком большой. Максимум 5MB');
        }
      }

      // Read recipientEmail from CMS about-page
      let recipientEmail: string | null = null;
      try {
        const aboutPage = await (strapi as any).documents('api::about-page.about-page').findFirst({
          populate: { applicationForm: true },
        });
        recipientEmail = aboutPage?.applicationForm?.recipientEmail ?? null;
      } catch (e) {
        strapi.log.warn('[application] Could not fetch about-page for recipientEmail:', e);
      }

      if (!recipientEmail) {
        strapi.log.warn('[application] No recipientEmail set in CMS — email not sent');
      }

      if (recipientEmail) {
        const attachments = [];
        if (resumeFile?.filepath) {
          attachments.push({
            filename: resumeFile.originalFilename || 'resume',
            content: await fs.readFile(resumeFile.filepath),
            contentType: resumeFile.mimetype || undefined,
          });
        }

        await sendHtmlEmail({
          to: recipientEmail,
          subject: `Новая заявка от ${firstName} ${lastName}`,
          html: `
            <h2 style="color:#00A8B5">Заявка соискателя</h2>
            <table cellpadding="6" style="border-collapse:collapse">
              <tr><td><b>Имя:</b></td><td>${safeFirstName} ${safeLastName}</td></tr>
              <tr><td><b>Email:</b></td><td><a href="mailto:${safeEmail}">${safeEmail}</a></td></tr>
              <tr><td><b>Телефон:</b></td><td>${safePhone || '—'}</td></tr>
              <tr><td><b>Резюме / LinkedIn:</b></td><td>${safeResumeUrl ? `<a href="${safeResumeUrl}">${escapeHtml(safeResumeUrl)}</a>` : '—'}</td></tr>
              <tr><td><b>Файл резюме:</b></td><td>${safeResumeFileName || '—'}</td></tr>
            </table>
          `,
          attachments,
        });

        strapi.log.info(`[application] Email sent to ${recipientEmail}`);
      } else {
        strapi.log.warn('[application] No recipientEmail set in CMS — email not sent');
        strapi.log.info(`[application] Application received: ${firstName} ${lastName} <${email}>`);
      }

      ctx.body = { ok: true };
    } catch (err) {
      strapi.log.error('[application] Error processing submission:', err);
      return ctx.internalServerError('Ошибка отправки заявки');
    }
  },
};
