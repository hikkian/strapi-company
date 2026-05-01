// import type { Core } from '@strapi/strapi';

export default {
  register(/* { strapi }: { strapi: Core.Strapi } */) {},

  async bootstrap({ strapi }) {
    try {
      const publicUrl = process.env.PUBLIC_URL || '';
      const publicApiUrl = process.env.STRAPI_PUBLIC_URL || publicUrl;
      const allowInsecureTls = ['1', 'true', 'yes', 'on'].includes(String(process.env.ALLOW_INSECURE_OUTBOUND_TLS || '').toLowerCase());
      const hasMailSender = Boolean(process.env.MICROSOFT_DEFAULT_FROM || process.env.SMTP_FROM);

      if (!publicUrl) {
        strapi.log.warn('[bootstrap] PUBLIC_URL is empty. Public links depend on request origin and may break behind proxies or async admin actions.');
      }

      if (!publicApiUrl) {
        strapi.log.warn('[bootstrap] STRAPI_PUBLIC_URL and PUBLIC_URL are empty. Library access download emails cannot build stable public links.');
      }

      if (allowInsecureTls) {
        strapi.log.warn('[bootstrap] ALLOW_INSECURE_OUTBOUND_TLS is enabled. TLS certificate verification is disabled for outbound integrations that opt into this flag.');
      }

      if (!hasMailSender) {
        strapi.log.warn('[bootstrap] No outbound sender configured. Set MICROSOFT_DEFAULT_FROM or SMTP_FROM before using email delivery flows.');
      }

      type PermissionRow = { id: number; action: string };
      type PermissionLinkRow = { permission_id: number };

      // Auto-enable public permissions for API content types and i18n locales endpoint.
      // Keep all DB work inside a single transaction so startup does not exhaust the pool.
      const publicRole = await strapi.db.query('plugin::users-permissions.role').findOne({
        where: { type: 'public' },
      });

      if (!publicRole) return;

      const existingLinkedActionsRaw = await strapi.db.connection('up_permissions_role_lnk as l')
        .join('up_permissions as p', 'p.id', 'l.permission_id')
        .where('l.role_id', publicRole.id)
        .select('p.action');

      const existingActions = new Set(existingLinkedActionsRaw.map((row) => row.action));
      const apis = Object.keys(strapi.contentTypes).filter((uid) => uid.startsWith('api::'));
      const actionsToEnsure: string[] = [];

      for (const uid of apis) {
        const ct = strapi.contentTypes[uid];
        const apiName = ct.info.singularName;
        const controllerName = apiName;

        for (const action of ['find', 'findOne']) {
          const actionId = `api::${apiName}.${controllerName}.${action}`;
          if (!existingActions.has(actionId)) {
            actionsToEnsure.push(actionId);
          }
        }
      }

      for (const actionId of ['plugin::i18n.locales.listLocales', 'plugin::i18n.locale.read']) {
        if (!existingActions.has(actionId)) {
          actionsToEnsure.push(actionId);
        }
      }

      if (actionsToEnsure.length === 0) return;

      await strapi.db.connection.transaction(async (trx) => {
        const existingPermissions = await trx('up_permissions')
          .whereIn('action', actionsToEnsure)
          .select('id', 'action') as PermissionRow[];

        const permissionByAction = new Map<string, PermissionRow>(existingPermissions.map((row) => [row.action, row]));
        const missingActions = actionsToEnsure.filter((action) => !permissionByAction.has(action));

        if (missingActions.length > 0) {
          const insertedPermissions = await trx('up_permissions')
            .insert(missingActions.map((action) => ({ action })), ['id', 'action']) as PermissionRow[];

          for (const permission of insertedPermissions) {
            permissionByAction.set(permission.action, permission);
          }
        }

        const permissionIds = actionsToEnsure
          .map((action) => permissionByAction.get(action)?.id)
          .filter((id): id is number => Number.isInteger(id));

        if (permissionIds.length === 0) return;

        const existingLinks = await trx('up_permissions_role_lnk')
          .where('role_id', publicRole.id)
          .whereIn('permission_id', permissionIds)
          .select('permission_id') as PermissionLinkRow[];

        const linkedPermissionIds = new Set(existingLinks.map((row) => row.permission_id));
        const linksToInsert = permissionIds
          .filter((permissionId) => !linkedPermissionIds.has(permissionId))
          .map((permissionId) => ({
            role_id: publicRole.id,
            permission_id: permissionId,
            permission_ord: null,
          }));

        if (linksToInsert.length > 0) {
          await trx('up_permissions_role_lnk').insert(linksToInsert);
        }
      });

      strapi.log.info(`[bootstrap] Ensured ${actionsToEnsure.length} public permissions`);
    } catch (error) {
      strapi.log.error(`[bootstrap] Failed to ensure public permissions: ${error instanceof Error ? error.message : String(error)}`);
    }
  },
};
