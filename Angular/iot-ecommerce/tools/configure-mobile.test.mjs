import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmdirSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./configure-mobile.mjs', import.meta.url));
const marker = 'private-fixture-value';

function configure(t, url) {
  const cwd = mkdtempSync(join(tmpdir(), 'prista-mobile-'));
  const dist = join(cwd, 'dist');
  const app = join(dist, 'iot-ecommerce');
  const browser = join(app, 'browser');
  const config = join(browser, 'app-config.js');
  t.after(() => {
    if (existsSync(config)) unlinkSync(config);
    for (const dir of [browser, app, dist, cwd]) if (existsSync(dir)) rmdirSync(dir);
  });
  const result = spawnSync(process.execPath, [script], {
    cwd,
    encoding: 'utf8',
    env: { PRISTA_API_BASE_URL: url, PRISTA_TURN_CREDENTIAL: marker, PRISTA_TURN_USERNAME: marker,
      PRISTA_TURN_URLS: 'turns:relay.example.test', SystemRoot: process.env.SystemRoot }
  });
  assert.ifError(result.error);
  assert.equal((result.stdout + result.stderr).includes(marker), false);
  return { status: result.status, output: existsSync(config) ? readFileSync(config, 'utf8') : null };
}

test('native config contains only the normalized API endpoint', t => {
  const result = configure(t, 'https://api.example.test/API/');
  assert.equal(result.status, 0);
  assert.equal(result.output, 'window.__APP_CONFIG__ = {"apiBaseUrl":"https://api.example.test/api"};\n');
});

test('invalid and credential-bearing endpoints fail without leaking input', t => {
  for (const url of [marker, 'http://example.test/api', 'https://u:' + marker + '@example.test',
    'https://example.test/api?key=' + marker, 'https://example.test/#' + marker]) {
    const result = configure(t, url);
    assert.equal(result.status, 1);
    assert.equal(result.output, null);
  }
});
