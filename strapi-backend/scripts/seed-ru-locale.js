#!/usr/bin/env node
/**
 * Create Russian locale versions for all content
 * that was previously seeded under 'en' locale
 */

const { readStrapiAdminConfig } = require('../../scripts/lib/strapi-admin');

const { url: STRAPI, email: ADMIN_EMAIL, password: ADMIN_PASSWORD } = readStrapiAdminConfig({
  defaultUrl: 'http://localhost:1337',
});
let JWT = '';

async function login() {
  const res = await fetch(`${STRAPI}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  const json = await res.json();
  if (!json.data?.token) throw new Error('Login failed');
  JWT = json.data.token;
  console.log('✅ Logged in');
}

async function api(method, path, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${JWT}` },
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${STRAPI}${path}`, opts);
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = text; }
  return { ok: res.ok, status: res.status, data: json };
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

// ── Collection Types ──
const COLLECTIONS = [
  'api::product.product',
  'api::media-post.media-post',
  'api::testimonial.testimonial',
  'api::client-logo.client-logo',
  'api::office.office',
  'api::vacancy.vacancy',
  'api::case-taxonomy.case-taxonomy',
  'api::case.case',
  'api::library-resource.library-resource',
];

async function createLocaleForSingleType(uid) {
  const name = uid.split('.')[0].replace('api::', '');
  
  // 1. Get current en content
  const getRes = await api('GET', `/content-manager/single-types/${uid}?locale=en`);
  if (!getRes.ok) {
    console.log(`  ⚠️ ${name}: no en content (${getRes.status})`);
    return;
  }
  
  const enData = getRes.data;
  
  // 2. Remove system fields, keep content
  const { id, documentId, createdAt, updatedAt, publishedAt, locale, localizations, createdBy, updatedBy, ...contentFields } = enData;
  
  // 3. Create ru locale version
  const createRes = await api('PUT', `/content-manager/single-types/${uid}?locale=ru`, contentFields);
  if (createRes.ok) {
    console.log(`  ✅ ${name}: ru locale created`);
    // 4. Publish
    const publishRes = await api('POST', `/content-manager/single-types/${uid}/actions/publish?locale=ru`);
    if (publishRes.ok) console.log(`  ✅ ${name}: ru published`);
    else console.log(`  ⚠️ ${name}: publish status ${publishRes.status}`);
  } else {
    console.log(`  ❌ ${name}: create failed (${createRes.status}) ${JSON.stringify(createRes.data).slice(0,200)}`);
  }
}

async function createLocaleForCollection(uid) {
  const name = uid.split('.').pop();
  
  // 1. Get all en items
  const listRes = await api('GET', `/content-manager/collection-types/${uid}?locale=en&page=1&pageSize=100`);
  if (!listRes.ok) {
    console.log(`  ⚠️ ${name}: list failed (${listRes.status})`);
    return;
  }
  
  const results = listRes.data?.results || listRes.data?.data || [];
  console.log(`  📋 ${name}: ${results.length} items found`);
  
  for (const item of results) {
    const docId = item.documentId;
    
    // Get full item data
    const getRes = await api('GET', `/content-manager/collection-types/${uid}/${docId}?locale=en`);
    if (!getRes.ok) continue;
    
    const enData = getRes.data;
    const { id, documentId, createdAt, updatedAt, publishedAt, locale, localizations, createdBy, updatedBy, ...contentFields } = enData;
    
    // Create ru locale
    const createRes = await api('PUT', `/content-manager/collection-types/${uid}/${docId}?locale=ru`, contentFields);
    if (createRes.ok) {
      // Publish
      const publishRes = await api('POST', `/content-manager/collection-types/${uid}/${docId}/actions/publish?locale=ru`);
      const pubOk = publishRes.ok || publishRes.status === 500; // 500 for non-draft content types
      console.log(`    ✅ ${item.title || item.name || item.clientName || item.city || docId} → ru ${pubOk ? '✓' : '!'}` );
    } else {
      console.log(`    ❌ ${docId}: ${createRes.status}`);
    }
  }
}

async function main() {
  await login();
  
  console.log('\n📄 Creating RU locale for single types...');
  for (const uid of SINGLE_TYPES) {
    await createLocaleForSingleType(uid);
  }
  
  console.log('\n📚 Creating RU locale for collections...');
  for (const uid of COLLECTIONS) {
    await createLocaleForCollection(uid);
  }
  
  console.log('\n🎉 Done!');
}

main().catch(console.error);
