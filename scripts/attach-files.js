/**
 * Attach the uploaded file (ID=2) to all library-resource entries
 * via Strapi Content Manager Admin API.
 *
 * Usage: node scripts/attach-files.js
 */

const { readStrapiAdminConfig } = require('./lib/strapi-admin');

const { url: BASE, email: EMAIL, password: PASSWORD } = readStrapiAdminConfig();
const FILE_ID = 2; // uploaded sample.pdf

async function login() {
  const res = await fetch(`${BASE}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  const json = await res.json();
  return json.data.token;
}

async function run() {
  const token = await login();
  console.log('Logged in');

  // Get all library resources
  const listRes = await fetch(`${BASE}/content-manager/collection-types/api::library-resource.library-resource?locale=en&page=1&pageSize=100`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const listJson = await listRes.json();
  const resources = listJson.results || listJson.data || [];
  console.log(`Found ${resources.length} library resources`);

  for (const r of resources) {
    const docId = r.documentId;
    const title = r.title;
    console.log(`\nUpdating: ${title} (${docId})`);

    // Update via Content Manager API — attach file
    const updateRes = await fetch(
      `${BASE}/content-manager/collection-types/api::library-resource.library-resource/${docId}`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          file: FILE_ID,
        }),
      }
    );

    if (updateRes.ok) {
      const updated = await updateRes.json();
      console.log(`  ✅ File attached. file id=${updated.data?.file?.id || updated.file?.id || 'set'}`);
    } else {
      const err = await updateRes.text();
      console.log(`  ❌ Failed: ${updateRes.status} ${err.substring(0, 200)}`);
    }
  }

  // Also publish them
  console.log('\n--- Publishing all ---');
  for (const r of resources) {
    const docId = r.documentId;
    const pubRes = await fetch(
      `${BASE}/content-manager/collection-types/api::library-resource.library-resource/${docId}/actions/publish`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      }
    );
    if (pubRes.ok) {
      console.log(`  ✅ Published: ${r.title}`);
    } else {
      console.log(`  ⚠️ ${r.title}: ${pubRes.status}`);
    }
  }

  console.log('\n✅ Done!');
}

run().catch(console.error);
