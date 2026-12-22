import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';

async function listen(t, handler) {
  const server = createServer(handler).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  return 'http://127.0.0.1:' + server.address().port;
}

test('production SSR and client routes enforce script policy without breaking Angular event replay', async t => {
  process.env.API_BASE_URL = await listen(t, (_req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end('[]');
  });
  process.env.NG_ALLOWED_HOSTS = '127.0.0.1';
  const { reqHandler } = await import('../dist/iot-ecommerce/server/server.mjs');
  const origin = await listen(t, reqHandler);
  const seen = new Set();

  for (const path of ['/login', '/index.csr.html', '/terms', '/terms']) {
    const response = await fetch(origin + path, { signal: AbortSignal.timeout(15000) });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('x-frame-options'), 'DENY');
    assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
    assert.match(response.headers.get('cache-control'), path.endsWith('.html') ? /no-cache/ : /no-store/);
    const dom = new JSDOM(await response.text());
    const doc = dom.window.document;
    const policy = doc.querySelector('meta[http-equiv="Content-Security-Policy"]').content;
    assert.match(policy, /script-src 'self'/);
    assert.match(policy, /script-src-attr 'none'/);
    assert.doesNotMatch(policy, /unsafe-inline|unsafe-eval/);
    assert.ok(doc.querySelector('script[type="module"][src]'));
    const scripts = [...doc.scripts].filter(s => !s.src && !['application/json', 'application/ld+json'].includes(s.type));
    if (path === '/terms') {
      assert.ok(doc.querySelector('[ng-server-context]'));
      const nonce = doc.getElementById('ng-event-dispatch-contract').nonce;
      assert.ok(nonce && policy.includes("'nonce-" + nonce + "'"));
      assert.equal(seen.has(nonce), false);
      seen.add(nonce);
      assert.equal(scripts.length, 2);
      assert.ok(scripts.every(s => s.nonce === nonce));
    } else {
      assert.equal(scripts.length, 0);
    }
    dom.window.close();
  }
});
