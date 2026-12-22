import { lstat, readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mobileApiUrl } from '../Angular/iot-ecommerce/tools/mobile-api-url.mjs';

const apiJson = new Set(['API.deps.json', 'API.runtimeconfig.json', 'API.staticwebassets.endpoints.json',
  'appsettings.json', 'SeedData/countries+states.json']);
const restricted = /^(?:App_Data|\.git|\.env(?:\..*)?|\.credentials(?:\..*)?|\.npmrc|.*\.(?:pem|key|p12|pfx|jks|keystore|sqlite3?|db|bak|log|ya?ml|jsonl))$/i;
const credential = /(?:password|passphrase|secret|apikey|accesstoken|refreshtoken|privatekey|signingkey|credential|token)$/i;
const sensitiveText = /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----|\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{20,}/;

function reject(reason) {
  // Artifact names, contents and JSON exceptions can contain private data.
  throw new Error('Release rejected. ' + reason);
}

function checkSettings(settings, sensitive = false) {
  if (settings && typeof settings === 'object') {
    for (const [key, value] of Object.entries(settings)) {
      const name = key.replace(/[_-]/g, '');
      checkSettings(value, sensitive || credential.test(name) || /^(connectionstrings|purchasedappsecrets)(:|$)/i.test(name));
    }
  } else if (sensitive && settings != null && settings !== '') {
    reject('Remove credentials and connection strings from application settings.');
  }
}

export async function verifyRelease(kind, root, apiOrigin = process.env.PRISTA_API_BASE_URL) {
  if (!['api', 'storefront', 'mobile'].includes(kind)) reject('Unknown release type.');
  const files = new Set();
  async function visit(relative) {
    const path = join(root, relative);
    const stat = await lstat(path);
    if (stat.isSymbolicLink()) reject('Symbolic links are not permitted.');
    if (stat.isDirectory()) {
      for (const name of await readdir(path)) {
        if (restricted.test(name)) reject('Remove runtime files, local settings and key material.');
        await visit(relative ? relative + '/' + name : name);
      }
      return;
    }
    if (!stat.isFile()) reject('Unexpected file type.');
    if (kind === 'mobile' && /^server\//i.test(relative)) reject('Server bundles must stay out of mobile packages.');
    files.add(relative);
    if (kind === 'api' && /\.json$/i.test(relative) && !apiJson.has(relative)) reject('Unexpected API JSON file.');
    if (kind !== 'api' && /(?:^|\/)(?:appsettings(?:\..*)?\.json|.*\.map)$/i.test(relative))
      reject('Remove server configuration and source maps from web output.');
    if (!/\.(?:json|[mc]?js|html?|txt|config|xml|css|svg|webmanifest)$/i.test(relative)) return;
    const text = (await readFile(path, 'utf8')).replace(/^\uFEFF/, '');
    if (sensitiveText.test(text)) reject('A private key or signed token was detected.');
    if (kind === 'api' && relative === 'appsettings.json') {
      let settings;
      try { settings = JSON.parse(text); } catch { reject('Invalid API settings file.'); }
      if (!settings || typeof settings !== 'object' || Array.isArray(settings)) reject('Invalid API settings structure.');
      checkSettings(settings);
    }
    if (kind === 'mobile' && relative === 'browser/app-config.js') {
      let apiBaseUrl;
      try { apiBaseUrl = mobileApiUrl(apiOrigin); }
      catch { reject('Configure the expected HTTPS API URL for mobile release verification.'); }
      const expected = 'window.__APP_CONFIG__ = ' + JSON.stringify({ apiBaseUrl }) + ';';
      if (text.trim() !== expected) reject('Mobile runtime configuration differs from the approved API address.');
    }
    if (kind === 'storefront' && relative === 'browser/app-config.js') {
      // Release archives contain the neutral bootstrap only. Native release
      // configuration is injected separately by configure-mobile.mjs.
      if (!/^(?:\/\*[^*]*\*\/\s*)?window\.__APP_CONFIG__\s*=\s*window\.__APP_CONFIG__\s*\|\|\s*\{\s*\};\s*$/.test(text))
        reject('The storefront bootstrap contains a deployment override.');
    }
  }
  try { await visit(''); } catch (error) {
    if (error.message?.startsWith('Release rejected.')) throw error;
    reject('The artifact could not be read.');
  }
  const required = kind === 'api' ? ['API.dll', 'appsettings.json', 'SeedData/countries+states.json']
    : kind === 'mobile' ? ['browser/index.html', 'browser/app-config.js']
    : ['browser/index.csr.html', 'browser/app-config.js', 'server/server.mjs'];
  if (!required.every(name => files.has(name))) reject('Required release files are missing.');
  return files.size;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  try {
    if (!args.length || args.length % 2) reject('Provide --api, --storefront or --mobile and its publish directory.');
    for (let i = 0; i < args.length; i += 2) {
      const kind = args[i].replace(/^--/, '');
      const count = await verifyRelease(kind, args[i + 1]);
      console.log('Verified', count, kind, 'release files.');
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
