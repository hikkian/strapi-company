import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { hashLibraryAccessToken, sanitizeText } from '../../../utils/library-access';

type AccessPayload = {
  resourceId?: number | string;
  name?: string;
  email?: string;
  about?: string;
  consent?: boolean;
  locale?: string;
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseConsent(value: unknown): boolean {
  return value === true || value === 'true' || value === '1' || value === 'on';
}

function getRequestOrigin(ctx: any): string {
  const forwardedProto = sanitizeText(ctx.request.headers['x-forwarded-proto'], 16);
  const forwardedHost = sanitizeText(ctx.request.headers['x-forwarded-host'], 255);

  if (forwardedProto && forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`.replace(/\/$/, '');
  }

  return sanitizeText(ctx.request.origin, 500).replace(/\/$/, '');
}

async function loadDownloadBuffer(fileUrl: string): Promise<Buffer> {
  if (/^https?:\/\//i.test(fileUrl)) {
    const response = await fetch(fileUrl, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) {
      throw new Error(`Не удалось скачать файл: ${response.status}`);
    }
    return Buffer.from(await response.arrayBuffer());
  }

  return readFile(path.join(process.cwd(), 'public', fileUrl.replace(/^\//, '')));
}

export default {
  async request(ctx) {
    try {
      const body = (ctx.request.body || {}) as Record<string, unknown>;
      const payload = (body.data && typeof body.data === 'object')
        ? (body.data as Record<string, unknown>)
        : body;

      const { resourceId, consent } = payload as AccessPayload;
      const name = sanitizeText(payload.name, 160);
      const email = sanitizeText(payload.email, 254).toLowerCase();
      const about = sanitizeText(payload.about, 3000);
      const locale = sanitizeText(payload.locale, 20) || 'en';
      const consentAccepted = parseConsent(consent);
      const requestOrigin = getRequestOrigin(ctx);

      if (!resourceId) {
        return ctx.badRequest('resourceId обязателен');
      }

      if (!name) {
        return ctx.badRequest('Имя обязательно');
      }

      if (!email || !EMAIL_REGEX.test(email)) {
        return ctx.badRequest('Некорректный email');
      }

      if (!about) {
        return ctx.badRequest('Расскажите о себе, чтобы получить материал');
      }

      if (!consentAccepted) {
        return ctx.badRequest('Необходимо согласие с политикой');
      }

      const idNum = Number(resourceId);
      if (!Number.isFinite(idNum) || idNum <= 0) {
        return ctx.badRequest('Некорректный resourceId');
      }

      let resource = await strapi.db.query('api::library-resource.library-resource').findOne({
        where: {
          id: idNum,
          locale,
          is_public: false,
        },
        populate: ['file'],
      });

      if (!resource) {
        resource = await strapi.db.query('api::library-resource.library-resource').findOne({
          where: {
            id: idNum,
            is_public: false,
          },
          populate: ['file'],
        });
      }

      if (!resource) {
        return ctx.notFound('Непубличный материал не найден');
      }

      const title = sanitizeText(resource.title, 300) || 'Материал';
      await strapi.db.query('api::library-access-request.library-access-request').create({
        data: {
          requesterName: name,
          requesterEmail: email,
          about,
          requestStatus: 'new',
          libraryResource: resource.id,
          resourceTitle: title,
          consent: consentAccepted,
          locale,
          source: 'website',
          requestOrigin,
          requestedAt: new Date(),
        },
      });

      ctx.body = {
        ok: true,
        message: 'Запрос отправлен на проверку',
      };
    } catch (error) {
      strapi.log.error('[library-access] Request error:', error);
      return ctx.internalServerError('Не удалось отправить заявку');
    }
  },

  async download(ctx) {
    try {
      const token = sanitizeText(ctx.params?.token, 128);

      if (!token) {
        return ctx.badRequest('Некорректная ссылка');
      }

      const tokenHash = hashLibraryAccessToken(token);
      const accessRequest = await strapi.db.query('api::library-access-request.library-access-request').findOne({
        where: { accessTokenHash: tokenHash },
        populate: {
          libraryResource: {
            populate: ['file'],
          },
        },
      });

      if (!accessRequest) {
        return ctx.notFound('Ссылка недействительна');
      }

      const expiresAtValue = accessRequest.accessTokenExpiresAt ? new Date(accessRequest.accessTokenExpiresAt) : null;
      if (!expiresAtValue || Number.isNaN(expiresAtValue.getTime()) || expiresAtValue.getTime() < Date.now()) {
        return ctx.forbidden('Срок действия ссылки истек');
      }

      if (String(accessRequest.requestStatus || '') !== 'sent') {
        return ctx.forbidden('Доступ еще не подтвержден');
      }

      const resource = accessRequest.libraryResource;
      if (!resource?.file?.url) {
        return ctx.notFound('Файл не найден');
      }

      const fileBuffer = await loadDownloadBuffer(resource.file.url);
      const fileName = sanitizeText(resource.file.name || resource.title, 180) || 'material';
      const mimeType = sanitizeText(resource.file.mime, 120) || 'application/octet-stream';

      await strapi.db.query('api::library-access-request.library-access-request').update({
        where: { id: accessRequest.id },
        data: {
          downloadCount: Number(accessRequest.downloadCount || 0) + 1,
          lastDownloadedAt: new Date(),
        },
      });

      ctx.set('Content-Type', mimeType);
      ctx.set('Content-Disposition', `attachment; filename="${fileName.replace(/"/g, '')}"`);
      ctx.body = fileBuffer;
    } catch (error) {
      strapi.log.error('[library-access] Download error:', error);
      return ctx.internalServerError('Не удалось скачать файл');
    }
  },
};
