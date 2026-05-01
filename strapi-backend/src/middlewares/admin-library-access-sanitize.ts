const TARGET_UID = 'api::library-access-request.library-access-request';

const AUTO_MANAGED_FIELDS = [
  'approvedAt',
  'rejectedAt',
  'sentAt',
  'accessTokenHash',
  'accessTokenExpiresAt',
  'accessLinkSentAt',
  'downloadCount',
  'lastDownloadedAt',
  'requestOrigin',
];

function isTargetRequest(ctx: any): boolean {
  return ctx.method === 'PUT'
    && typeof ctx.path === 'string'
    && ctx.path.includes('/content-manager/collection-types/')
    && ctx.path.includes(TARGET_UID);
}

function sanitizePayload(payload: Record<string, unknown>) {
  for (const field of AUTO_MANAGED_FIELDS) {
    const value = payload[field];

    if (value === '' || value === null) {
      delete payload[field];
      continue;
    }

    if (field === 'downloadCount' && typeof value === 'string' && value.trim() === '') {
      delete payload[field];
    }
  }
}

export default () => {
  return async (ctx: any, next: () => Promise<void>) => {
    if (isTargetRequest(ctx)) {
      const body = ctx.request.body;
      if (body && typeof body === 'object') {
        sanitizePayload(body as Record<string, unknown>);
      }
    }

    await next();
  };
};