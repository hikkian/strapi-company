const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_STRAPI_URL = 'http://127.0.0.1:1337';
let cachedEnvFile = null;

function readStrapiAdminConfig(options = {}) {
  const {
    defaultUrl = DEFAULT_STRAPI_URL,
    urlEnvNames = ['STRAPI_URL', 'STRAPI_ADMIN_URL'],
    emailEnvNames = ['STRAPI_ADMIN_EMAIL'],
    passwordEnvNames = ['STRAPI_ADMIN_PASSWORD'],
  } = options;

  const url = firstDefinedEnv(urlEnvNames) || defaultUrl;
  const email = firstDefinedEnv(emailEnvNames);
  const password = firstDefinedEnv(passwordEnvNames);

  if (!email || !password) {
    throw new Error(
      'Missing Strapi admin credentials. Set STRAPI_ADMIN_EMAIL and STRAPI_ADMIN_PASSWORD before running this script.'
    );
  }

  return { url, email, password };
}

function firstDefinedEnv(names) {
  const envFileValues = readRootEnvFile();

  for (const name of names) {
    const value = process.env[name] || envFileValues[name];
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }

  return '';
}

function readRootEnvFile() {
  if (cachedEnvFile) {
    return cachedEnvFile;
  }

  const envPath = path.resolve(__dirname, '../../.env');
  const values = {};

  if (!fs.existsSync(envPath)) {
    cachedEnvFile = values;
    return cachedEnvFile;
  }

  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const separatorIndex = line.indexOf('=');
    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim();
    if (key) {
      values[key] = stripWrappingQuotes(value);
    }
  }

  cachedEnvFile = values;
  return cachedEnvFile;
}

function stripWrappingQuotes(value) {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }

  return value;
}

module.exports = {
  DEFAULT_STRAPI_URL,
  readStrapiAdminConfig,
};