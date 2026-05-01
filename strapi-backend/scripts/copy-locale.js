#!/usr/bin/env node
/**
 * Copy content between locales.
 * By default copies COLLECTIONS only.
 * To include SINGLE TYPES, run with COPY_SINGLE_TYPES=true
 *
 * Defaults:
 *   SOURCE_LOCALE=en
 *   TARGET_LOCALE=ru
 */

const { readStrapiAdminConfig } = require('../../scripts/lib/strapi-admin');

const { url: STRAPI, email: ADMIN_EMAIL, password: ADMIN_PASSWORD } = readStrapiAdminConfig();
const COPY_SINGLE_TYPES = ['1', 'true', 'yes', 'on'].includes(String(process.env.COPY_SINGLE_TYPES || '').toLowerCase());
const SOURCE_LOCALE = String(process.env.SOURCE_LOCALE || 'en').trim();
const TARGET_LOCALE = String(process.env.TARGET_LOCALE || 'ru').trim();
let JWT = '';

async function login() {
  const res = await fetch(`${STRAPI}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  const json = await res.json();
  JWT = json.data.token;
  console.log('✅ Logged in');
}

async function cmGet(path) {
  const res = await fetch(`${STRAPI}${path}`, {
    headers: { Authorization: `Bearer ${JWT}` },
  });
  return res.json();
}

async function cmPut(path, body) {
  const res = await fetch(`${STRAPI}${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${JWT}` },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = text; }
  return { ok: res.ok, status: res.status, data: json };
}

async function cmPost(path, body = {}) {
  const res = await fetch(`${STRAPI}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${JWT}` },
    body: JSON.stringify(body),
  });
  return { ok: res.ok, status: res.status };
}

// Strip all 'id' keys from nested objects (components need new IDs for new locale)
function stripIds(obj) {
  if (Array.isArray(obj)) return obj.map(stripIds);
  if (obj && typeof obj === 'object') {
    const result = {};
    for (const [k, v] of Object.entries(obj)) {
      if (k === 'id') continue;
      result[k] = stripIds(v);
    }
    return result;
  }
  return obj;
}

const SYSTEM_FIELDS = new Set([
  'id', 'documentId', 'createdAt', 'updatedAt', 'publishedAt', 
  'locale', 'localizations', 'createdBy', 'updatedBy', 'meta', 'status'
]);

function extractContent(data) {
  const content = {};
  for (const [k, v] of Object.entries(data)) {
    if (!SYSTEM_FIELDS.has(k) && v !== null && v !== undefined) {
      content[k] = v;
    }
  }
  return stripIds(content);
}

// ── Single Types ──
const SINGLE_TYPES = [
  'api::header.header',
  'api::footer.footer',
  'api::home-page.home-page',
  'api::products-page.products-page',
  'api::cases-page.cases-page',
  'api::library-page.library-page',
  'api::media-page.media-page',
  'api::about-page.about-page',
  'api::contacts-page.contacts-page',
  'api::not-found-page.not-found-page',
];

async function copySingleType(uid) {
  const name = uid.split('::')[1].split('.')[0];
  
  // Get source locale data
  const sourceEntry = await cmGet(`/content-manager/single-types/${uid}?locale=${encodeURIComponent(SOURCE_LOCALE)}`);
  const sourceData = sourceEntry.data || sourceEntry;
  const content = extractContent(sourceData);
  
  if (Object.keys(content).length === 0) {
    console.log(`  ⚠️ ${name}: no content in ${SOURCE_LOCALE}`);
    return;
  }
  
  console.log(`  📝 ${name}: ${Object.keys(content).length} fields`);
  
  // PUT to target locale
  const result = await cmPut(`/content-manager/single-types/${uid}?locale=${encodeURIComponent(TARGET_LOCALE)}`, content);
  if (result.ok) {
    console.log(`  ✅ ${name}: ${TARGET_LOCALE} updated`);
    // Publish
    const pub = await cmPost(`/content-manager/single-types/${uid}/actions/publish?locale=${encodeURIComponent(TARGET_LOCALE)}`);
    console.log(`  ✅ ${name}: ${TARGET_LOCALE} published (${pub.status})`);
  } else {
    console.log(`  ❌ ${name}: PUT failed ${result.status}`);
    console.log(`     ${JSON.stringify(result.data).slice(0, 300)}`);
  }
}

// ── Collections ──
const COLLECTIONS = [
  'api::ai-knowledge.ai-knowledge',
  'api::category-home.category-home',
  'api::category-media.category-media',
  'api::category-product.category-product',
  'api::case-taxonomy.case-taxonomy',
  'api::library-category.library-category',
  'api::office.office',
  'api::product.product',
  'api::media-post.media-post',
  'api::testimonial.testimonial',
  'api::vacancy.vacancy',
  'api::case.case',
  'api::library-resource.library-resource',
  'api::universal-page.universal-page',
];

async function copyCollection(uid) {
  const name = uid.split('.').pop();
  
  const list = await cmGet(`/content-manager/collection-types/${uid}?locale=${encodeURIComponent(SOURCE_LOCALE)}&page=1&pageSize=100`);
  const items = list.results || list.data?.results || [];
  console.log(`  📋 ${name}: ${items.length} items`);
  
  for (const item of items) {
    const docId = item.documentId;
    
    // Get full source locale data
    const full = await cmGet(`/content-manager/collection-types/${uid}/${docId}?locale=${encodeURIComponent(SOURCE_LOCALE)}`);
    const fullData = full.data || full;
    const content = extractContent(fullData);
    
    // PUT to target locale
    const result = await cmPut(`/content-manager/collection-types/${uid}/${docId}?locale=${encodeURIComponent(TARGET_LOCALE)}`, content);
    if (result.ok) {
      const pub = await cmPost(`/content-manager/collection-types/${uid}/${docId}/actions/publish?locale=${encodeURIComponent(TARGET_LOCALE)}`);
      console.log(`    ✅ ${item.title || item.quote || item.clientName || item.city || docId}`);
    } else {
      console.log(`    ❌ ${item.title || docId}: ${result.status}`);
    }
  }
}

async function main() {
  if (!SOURCE_LOCALE || !TARGET_LOCALE) {
    throw new Error('SOURCE_LOCALE and TARGET_LOCALE must be non-empty');
  }

  if (SOURCE_LOCALE === TARGET_LOCALE) {
    throw new Error('SOURCE_LOCALE and TARGET_LOCALE must be different');
  }

  await login();

  if (COPY_SINGLE_TYPES) {
    console.log(`\n📄 Copying single types ${SOURCE_LOCALE} → ${TARGET_LOCALE}...`);
    for (const uid of SINGLE_TYPES) {
      await copySingleType(uid);
    }
  } else {
    console.log('\n⏭️  Skip single types (set COPY_SINGLE_TYPES=true to include them).');
  }
  
  console.log(`\n📚 Copying collections ${SOURCE_LOCALE} → ${TARGET_LOCALE}...`);
  for (const uid of COLLECTIONS) {
    await copyCollection(uid);
  }
  
  console.log('\n🎉 Done!');
}

main().catch(console.error);
