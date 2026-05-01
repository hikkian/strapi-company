/**
 * Deep populate middleware for Strapi v5.
 * When a request comes with `populate=*`, this middleware replaces it
 * with a recursively nested populate object so all nested components,
 * repeatable fields, and media are returned.
 * Dynamic zones always use populate:'*' (Strapi v5 requirement).
 */

const SKIP_ATTRS = new Set(['createdBy', 'updatedBy', 'localizations', 'locale', 'publishedAt', 'createdAt', 'updatedAt', 'documentId', 'strapi_stage', 'strapi_assignee']);

const getDeepPopulate = (modelUid: string, depth = 0, maxDepth = 3): Record<string, any> => {
  if (depth >= maxDepth) return {};
  try {
    const model = strapi.contentTypes[modelUid] || strapi.components[modelUid];
    if (!model?.attributes) return {};

    const populate: Record<string, any> = {};

    for (const [key, attr] of Object.entries(model.attributes as Record<string, any>)) {
      if (SKIP_ATTRS.has(key)) continue;
      if (attr.target?.startsWith('admin::') || attr.target?.startsWith('plugin::')) continue;

      if (attr.type === 'component') {
        const sub = getDeepPopulate(attr.component, depth + 1, maxDepth);
        populate[key] = Object.keys(sub).length ? { populate: sub } : true;
      } else if (attr.type === 'dynamiczone') {
        // Must use '*' for dynamic zones in Strapi v5
        populate[key] = { populate: '*' };
      } else if (attr.type === 'relation') {
        if (!attr.target?.startsWith('admin::') && !attr.target?.startsWith('plugin::')) {
          populate[key] = { populate: '*' };
        }
      } else if (attr.type === 'media') {
        populate[key] = true;
      }
    }

    return populate;
  } catch {
    return {};
  }
};

export default (config, { strapi: _strapi }) => {
  return async (ctx, next) => {
    const { query } = ctx;

    if (query?.populate === '*') {
      // Find the content type UID by matching the URL path against all registered content types
      // /api/home-page → singularName: home-page → api::home-page.home-page
      // /api/media-posts → pluralName: media-posts → api::media-post.media-post
      const pathMatch = ctx.path?.match(/^\/api\/([a-z0-9-]+?)(?:\/|$)/);
      const urlSlug = pathMatch?.[1];

      if (urlSlug) {
        let fullUid: string | undefined;

        // Search all content types by singular or plural name
        for (const [uid, ct] of Object.entries(strapi.contentTypes as Record<string, any>)) {
          if (!uid.startsWith('api::')) continue;
          if (ct.info?.singularName === urlSlug || ct.info?.pluralName === urlSlug) {
            fullUid = uid;
            break;
          }
        }

        if (fullUid) {
          try {
            const deepPop = getDeepPopulate(fullUid, 0, 3);
            if (Object.keys(deepPop).length > 0) {
              ctx.query = { ...query, populate: deepPop };
            }
          } catch {
            // leave populate=* as-is
          }
        }
      }
    }

    await next();
  };
};
