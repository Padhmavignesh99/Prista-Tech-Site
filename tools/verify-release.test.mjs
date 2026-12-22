import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { verifyRelease } from './verify-release.mjs';

function fixture(t, type) {
  const root = mkdtempSync(join(tmpdir(), 'prista-release-test-'));
  const files = new Set();
  const dirs = new Set([root]);
  t.after(() => {
    for (const path of files) unlinkSync(path);
    for (const path of [...dirs].reverse()) rmdirSync(path);
  });
  function add(name, value = '') {
    let parent = root;
    const parts = name.split('/');
    const file = parts.pop();
    for (const part of parts) {
      parent = join(parent, part);
      if (!dirs.has(parent)) mkdirSync(parent);
      dirs.add(parent);
    }
    const target = join(parent, file);
    writeFileSync(target, value);
    files.add(target);
  }
  if (type === 'api') {
    add('API.dll');
    add('appsettings.json', '{"Jwt":{"Secret":""},"ConnectionStrings":{"PostgreSql":""}}');
    add('SeedData/countries+states.json', '[]');
  } else {
    if (type === 'storefront') {
      add('browser/index.csr.html');
      add('server/server.mjs');
    } else add('browser/index.html');
    add('browser/app-config.js', 'window.__APP_CONFIG__ = window.__APP_CONFIG__ || {};');
  }
  return { add, check: apiOrigin => verifyRelease(type, root, apiOrigin) };
}

test('API release rejects local settings, stale Harness state, unexpected JSON and private keys', async t => {
  for (const path of ['appsettings.Local.json', 'appsettings.Development.json',
    'App_Data/harness/1/2/home/session.json', 'data/private.json', 'secret.pfx', '.env.local']) {
    const { add, check } = fixture(t, 'api');
    assert.equal(await check(), 3);
    add(path);
    await assert.rejects(check, /Release rejected/);
  }
});

test('release error output omits secrets and malformed settings', async t => {
  const { add, check } = fixture(t, 'api');
  const marker = 'sensitive-fixture';
  for (const value of [marker, JSON.stringify({ JWT: { secret: marker } }),
    JSON.stringify({ PurchasedAppSecrets: { test: marker } }),
    JSON.stringify({ Gateway: { api_key: marker } }),
    JSON.stringify({ ConnectionStrings: { Postgres: marker } })]) {
    add('appsettings.json', value);
    await assert.rejects(check, error => error.message.startsWith('Release rejected.') && !error.message.includes(marker));
  }
});

test('storefront release rejects private keys, deployment overrides and debug maps', async t => {
  for (const [path, value] of [['browser/main.js', '-----BEGIN PRIVATE KEY-----'],
    ['browser/app-config.js', 'window.__APP_CONFIG__ = { credential: "fixture" };'],
    ['server/main.js.map', '{}']]) {
    const { add, check } = fixture(t, 'storefront');
    assert.equal(await check(), 3);
    add(path, value);
    await assert.rejects(check, /Release rejected/);
  }
});

test('mobile release accepts only the selected HTTPS endpoint with no additional credentials', async t => {
  const { add, check } = fixture(t, 'mobile');
  const target = 'https://api.example.test';
  add('browser/app-config.js', 'window.__APP_CONFIG__ = {"apiBaseUrl":"https://api.example.test/api"};');
  await check(target);
  await assert.rejects(() => check('https://another.example.test'), /Release rejected/);
  await assert.rejects(() => check('http://localhost'), /Release rejected/);
  add('browser/app-config.js', 'window.__APP_CONFIG__ = {"apiBaseUrl":"https://api.example.test/api","credential":"fixture"};');
  await assert.rejects(() => check(target), /Release rejected/);
  add('browser/app-config.js', 'window.__APP_CONFIG__ = {"apiBaseUrl":"https://api.example.test/api"};');
  add('server/server.mjs');
  await assert.rejects(() => check(target), /Release rejected/);
});
