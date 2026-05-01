#!/usr/bin/env node
/**
 * Setup Admin Roles — Company CMS
 *
 * Creates two admin roles:
 *   1. Super Admin (already exists) — full access incl. Content-Type Builder
 *   2. Content Manager              — can manage all content & media,
 *                                     but CANNOT access Content-Type Builder
 *
 * Usage: node scripts/setup-roles.js
 *
 * Requires Strapi to be running at http://localhost:1337
 * Super Admin credentials are used during setup.
 */

const { readStrapiAdminConfig } = require('../../scripts/lib/strapi-admin');

const {
  url: STRAPI,
  email: SUPER_ADMIN_EMAIL,
  password: SUPER_ADMIN_PASSWORD,
} = readStrapiAdminConfig({ defaultUrl: 'http://localhost:1337' });

// ─── Helpers ──────────────────────────────────────────────────────────────────

let JWT = '';

async function login() {
  const res = await fetch(`${STRAPI}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: SUPER_ADMIN_EMAIL, password: SUPER_ADMIN_PASSWORD }),
  });
  const json = await res.json();
  if (!json.data?.token) throw new Error('Login failed: ' + JSON.stringify(json));
  JWT = json.data.token;
  console.log('✅ Logged in as Super Admin');
}

async function api(method, path, body) {
  const opts = {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${JWT}`,
    },
  };
  if (body !== undefined) opts.body = JSON.stringify(body);
  const res = await fetch(`${STRAPI}${path}`, opts);
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = text; }
  return { ok: res.ok, status: res.status, data: json };
}

// ─── Fetch all available admin permissions ────────────────────────────────────

async function getAllPermissions() {
  const res = await api('GET', '/admin/permissions');
  if (!res.ok) throw new Error('Failed to fetch permissions: ' + JSON.stringify(res.data));
  // Returns { data: { sections: { ... } } } in Strapi 5
  return res.data?.data ?? res.data;
}

// ─── Collect permission IDs for Content Manager role ─────────────────────────
// We include everything EXCEPT:
//   - plugin::content-type-builder  (content type editing)
//   - admin::webhooks                (optional — keep excluded)
//   - admin::roles                   (role management — Super Admin only)
//   - admin::users                   (user management — Super Admin only)
//   - admin::audit-logs              (Super Admin only)
//   - admin::providers               (Super Admin only)
//   - admin::api-tokens              (Super Admin only)

const EXCLUDED_PREFIXES = [
  // Content-Type Builder (структура типов)
  'plugin::content-type-builder',
  // Пользователи и роли (admin panel)
  'admin::audit-logs',
  'admin::roles',
  'admin::users',
  'admin::providers',
  'admin::api-tokens',
  'admin::webhooks',
  // Настройки (Settings — шестерёнка)
  'admin::project-settings',
  'admin::transfer.tokens',
  'admin::marketplace',
  'plugin::email',
  'plugin::upload.settings',
  'plugin::upload.configure-view',
  // i18n в Settings (локали) — только Super Admin
  'plugin::i18n.locale',
  // Users-permissions в Settings — только Super Admin
  'plugin::users-permissions',
  // Деплой (Strapi Cloud)
  'plugin::cloud',
  'admin::cloud',
];

function shouldInclude(action) {
  return !EXCLUDED_PREFIXES.some((prefix) => action.startsWith(prefix));
}

function extractPermissions(permissionsData) {
  const result = [];

  // Strapi 5 structure:
  // sections.collectionTypes = { actions: [{ actionId, subjects, applyToProperties }] }
  // sections.singleTypes     = { actions: [{ actionId, subjects, applyToProperties }] }
  // sections.plugins         = [{ action, ... }]    (flat array)
  // sections.settings        = [{ action, ... }]    (flat array)

  const sections = permissionsData?.sections ?? {};

  // ── Collection types & Single types ─────────────────────────────────────
  for (const sectionKey of ['collectionTypes', 'singleTypes']) {
    const section = sections[sectionKey];
    if (!section) continue;

    const actions = section.actions ?? [];
    for (const actionDef of actions) {
      const actionId = actionDef.actionId;
      if (!actionId || !shouldInclude(actionId)) continue;

      const subjects = actionDef.subjects ?? [];
      const applyToProps = actionDef.applyToProperties ?? [];

      if (subjects.length === 0) {
        result.push({ action: actionId, subject: null, properties: {}, conditions: [] });
      } else {
        for (const subject of subjects) {
          // null = "all allowed" in Strapi permission model
          // [] = "nothing allowed" — DO NOT use empty array
          const properties = {};
          for (const prop of applyToProps) {
            properties[prop] = null;
          }
          result.push({
            action: actionId,
            subject,
            properties,
            conditions: [],
          });
        }
      }
    }
  }

  // ── Plugins (flat array: each item has .action) ──────────────────────────
  for (const item of sections.plugins ?? []) {
    const action = item.action;
    if (!action || !shouldInclude(action)) continue;
    result.push({ action, subject: null, properties: {}, conditions: [] });
  }

  // ── Settings (flat array: each item has .action) ─────────────────────────
  for (const item of sections.settings ?? []) {
    const action = item.action;
    if (!action || !shouldInclude(action)) continue;
    result.push({ action, subject: null, properties: {}, conditions: [] });
  }

  // Deduplicate by action+subject
  const seen = new Set();
  return result.filter((p) => {
    const key = `${p.action}::${p.subject}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ─── Role management ──────────────────────────────────────────────────────────

async function listRoles() {
  const res = await api('GET', '/admin/roles');
  if (!res.ok) throw new Error('Cannot list roles: ' + JSON.stringify(res.data));
  return res.data?.data ?? [];
}

async function createRole(name, description) {
  const res = await api('POST', '/admin/roles', { name, description });
  if (!res.ok) throw new Error(`Cannot create role "${name}": ` + JSON.stringify(res.data));
  return res.data?.data;
}

async function updateRolePermissions(roleId, permissions) {
  const res = await api('PUT', `/admin/roles/${roleId}/permissions`, { permissions });
  if (!res.ok) {
    console.error('  Response:', JSON.stringify(res.data).slice(0, 600));
    throw new Error(`Cannot update permissions for role ${roleId}`);
  }
  return res.data;
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n🔧 Company CMS — Role Setup\n');

  await login();

  // 1. List existing roles
  const roles = await listRoles();
  console.log(`\n📋 Existing roles: ${roles.map((r) => r.name).join(', ')}`);

  const ROLE_NAME = 'Content Manager';
  const existing = roles.find((r) => r.name === ROLE_NAME);

  let contentManagerRole;

  if (existing) {
    console.log(`\n⚠️  Role "${ROLE_NAME}" already exists (id=${existing.id}). Updating permissions...`);
    contentManagerRole = existing;
  } else {
    console.log(`\n➕ Creating role: "${ROLE_NAME}"...`);
    contentManagerRole = await createRole(
      ROLE_NAME,
      'Can create, edit and delete all content and media. Cannot modify content types or manage users/roles.'
    );
    console.log(`   Created with id=${contentManagerRole.id}`);
  }

  // 2. Get Super Admin permissions and copy them (minus excluded actions)
  const superAdminRole = roles.find((r) => r.name === 'Super Admin');
  if (!superAdminRole) throw new Error('Super Admin role not found');

  console.log(`\n🔍 Copying permissions from Super Admin (id=${superAdminRole.id})...`);
  const saRes = await api('GET', `/admin/roles/${superAdminRole.id}/permissions`);
  if (!saRes.ok) throw new Error('Cannot fetch Super Admin permissions');

  const allSaPerms = saRes.data?.data ?? [];
  console.log(`   Super Admin has ${allSaPerms.length} permissions`);

  // Filter out excluded actions
  const filteredPerms = allSaPerms
    .filter((p) => shouldInclude(p.action))
    .map((p) => ({
      action: p.action,
      subject: p.subject ?? null,
      properties: p.properties ?? {},
      conditions: p.conditions ?? [],
    }));

  console.log(`   Keeping ${filteredPerms.length} permissions after exclusions`);

  // 3. Log excluded
  console.log('\n🚫 Excluded permission prefixes (Super Admin only):');
  for (const p of EXCLUDED_PREFIXES) console.log(`   - ${p}`);

  // 4. Assign permissions to Content Manager role
  console.log(`\n⚙️  Assigning ${filteredPerms.length} permissions to "${ROLE_NAME}"...`);
  await updateRolePermissions(contentManagerRole.id, filteredPerms);

  console.log(`\n✅ Role "${ROLE_NAME}" configured successfully!\n`);

  // 5. Summary
  console.log('─────────────────────────────────────────────────────────');
  console.log('📊 Role Summary:');
  console.log('');
  console.log('  🔴 Super Admin');
  console.log('     • Full access to everything');
  console.log('     • Can edit Content Types (Content-Type Builder)');
  console.log('     • Can manage users, roles, API tokens, webhooks');
  console.log('     • Can view audit logs');
  console.log('');
  console.log('  🟢 Content Manager');
  console.log('     • Can create / edit / delete ALL content entries');
  console.log('     • Can upload and manage media files');
  console.log('     • Can manage i18n translations');
  console.log('     • ❌ Cannot access Content-Type Builder');
  console.log('     • ❌ Cannot manage users or roles');
  console.log('     • ❌ Cannot manage API tokens or webhooks');
  console.log('');
  console.log('  💡 To create a Content Manager user:');
  console.log('     Go to Settings → Administration Panel → Users → Invite new user');
  console.log('     Select role: "Content Manager"');
  console.log('─────────────────────────────────────────────────────────\n');
}

main().catch((err) => {
  console.error('\n❌ Error:', err.message);
  process.exit(1);
});
