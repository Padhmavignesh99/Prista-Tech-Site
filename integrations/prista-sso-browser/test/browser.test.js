import { test } from 'node:test';
import assert from 'node:assert/strict';
import { capturePristaHandoff, safePristaReturnUrl, PristaBrowserSso } from '../index.js';

test('capture removes credentials before returning an in-memory handoff', () => {
  let erased = false;
  const handoff = capturePristaHandoff({ hash: '#purpose=sso&ticket=' + 'A'.repeat(64) + '&state=' + 's'.repeat(43), pathname: '/prista/connect', search: '?view=1' },
    { state: null, replaceState: (_state, _title, path) => { assert.equal(path, '/prista/connect?view=1'); erased = true; } });
  assert.equal(erased, true); assert.equal(handoff.valid, true); assert.equal(Object.isFrozen(handoff), true);
});
test('malformed callbacks are erased and never exchanged', async () => {
  const handoff = capturePristaHandoff({ hash: '#purpose=sso&ticket=bad', pathname: '/prista/connect', search: '' }, { replaceState() {} });
  let requests = 0;
  const client = new PristaBrowserSso({ apiBase: 'https://app.example/api/integrations/prista', request: async () => { requests++; } });
  await assert.rejects(client.complete(handoff)); assert.equal(requests, 0);
});
test('direct and portal entry use their separate server exchanges and restore local pages', async () => {
  const requests = [];
  const client = new PristaBrowserSso({ apiBase: 'https://app.example/api/integrations/prista', defaultReturnUrl: '/dashboard', request: async (url, body) => {
    requests.push({ url, body });
    return url.endsWith('/sign-in/complete') ? { auth: { accessToken: 'signed-app-session' }, returnUrl: '/reports?name=Factory%20A' } : { accessToken: 'portal-session' };
  } });
  const handoff = { ticket: 'A'.repeat(64), purpose: 'sso', state: 's'.repeat(43), valid: true };
  assert.equal((await client.complete(handoff)).returnUrl, '/reports?name=Factory%20A');
  assert.equal(requests[0].url.endsWith('/sign-in/complete'), true);
  assert.deepEqual(requests[0].body, { ticket: handoff.ticket, state: handoff.state });
  assert.equal((await client.complete({ ...handoff, state: null })).returnUrl, '/dashboard');
  assert.equal(requests[1].url.endsWith('/exchange'), true);
});
test('return paths cannot leave the app or loop through authentication', () => {
  for (const value of ['//other.example', '/\\other.example', '/%2fother.example', '/%5cother.example', '/a/../auth/login', '/auth/login', '/prista/sign-in', '/%252fother.example'])
    assert.equal(safePristaReturnUrl(value, '/dashboard'), '/dashboard');
  assert.equal(safePristaReturnUrl('/reports?q=hello%20world'), '/reports?q=hello%20world');
});
