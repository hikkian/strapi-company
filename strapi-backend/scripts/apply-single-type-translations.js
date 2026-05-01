#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const { readStrapiAdminConfig } = require('../../scripts/lib/strapi-admin');

const { url: STRAPI, email: ADMIN_EMAIL, password: ADMIN_PASSWORD } = readStrapiAdminConfig();
const SOURCE_FILE = process.env.SOURCE_FILE || path.resolve(__dirname, '../.tmp/ru-single-types-clean.json');
const TRANSLATIONS_FILE = process.env.TRANSLATIONS_FILE || path.resolve(__dirname, '../.tmp/az-single-type-translations.json');
const TARGET_LOCALE = String(process.env.TARGET_LOCALE || 'az').trim();

let jwt = '';

async function login() {
  const res = await fetch(`${STRAPI}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  const json = await res.json();
  jwt = json.data.token;
}

async function cmPut(pathname, body) {
  const res = await fetch(`${STRAPI}${pathname}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${jwt}`,
    },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }

  return { ok: res.ok, status: res.status, data };
}

async function cmPost(pathname) {
  const res = await fetch(`${STRAPI}${pathname}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${jwt}`,
    },
    body: JSON.stringify({}),
  });

  return { ok: res.ok, status: res.status };
}

function setByPath(target, relativePath, value) {
  const segments = relativePath.split('.');
  let current = target;

  for (let index = 0; index < segments.length - 1; index += 1) {
    const segment = segments[index];
    const key = /^\d+$/.test(segment) ? Number(segment) : segment;
    current = current[key];
  }

  const lastSegment = segments[segments.length - 1];
  const lastKey = /^\d+$/.test(lastSegment) ? Number(lastSegment) : lastSegment;
  current[lastKey] = value;
}

async function main() {
  if (!fs.existsSync(SOURCE_FILE)) {
    throw new Error(`Missing source file: ${SOURCE_FILE}`);
  }

  if (!fs.existsSync(TRANSLATIONS_FILE)) {
    throw new Error(`Missing translations file: ${TRANSLATIONS_FILE}`);
  }

  const source = JSON.parse(fs.readFileSync(SOURCE_FILE, 'utf8'));
  const translations = JSON.parse(fs.readFileSync(TRANSLATIONS_FILE, 'utf8'));

  for (const [uid, pathMap] of Object.entries(translations)) {
    if (!source[uid]?.content) {
      throw new Error(`Missing uid in source export: ${uid}`);
    }

    for (const [relativePath, translatedValue] of Object.entries(pathMap)) {
      setByPath(source[uid].content, relativePath, translatedValue);
    }
  }

  fs.writeFileSync(path.resolve(__dirname, '../.tmp/az-single-types-preview.json'), JSON.stringify(source, null, 2));

  await login();

  for (const [uid, entry] of Object.entries(source)) {
    const update = await cmPut(`/content-manager/single-types/${uid}?locale=${encodeURIComponent(TARGET_LOCALE)}`, entry.content);
    if (!update.ok) {
      throw new Error(`Failed to update ${uid}: ${update.status} ${JSON.stringify(update.data).slice(0, 400)}`);
    }

    const publish = await cmPost(`/content-manager/single-types/${uid}/actions/publish?locale=${encodeURIComponent(TARGET_LOCALE)}`);
    if (!publish.ok) {
      throw new Error(`Failed to publish ${uid}: ${publish.status}`);
    }

    console.log(`Updated ${uid} -> ${TARGET_LOCALE}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});