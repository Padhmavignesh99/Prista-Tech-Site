import { describe, expect, it } from 'vitest';
import { appHandoff, harnessHandoff } from './handoff-url';

describe('application handoff boundaries', () => {
  const ticket = 'b'.repeat(64);
  const app = 'https://app.example/prista/connect';
  const sso = '#purpose=sso&ticket=' + ticket;
  const gateway = 'http://localhost:5300/s/' + 'c'.repeat(32) + '/?ticket=' + ticket;

  it('accepts the expected handoff and binds the browser transaction', () => {
    expect(appHandoff(app + sso)?.href).toBe(app + sso);
    expect(appHandoff(app + sso + '&state=match', 'match')?.origin).toBe('https://app.example');
    expect(appHandoff(app + sso + '&state=old', 'match')).toBeNull();
    expect(appHandoff(app + sso.replace('sso', 'link'))).toBeNull();
    expect(appHandoff(app + sso.replace('sso', 'link'), undefined, true)).toBeTruthy();
  });

  it('rejects alternate protocols, embedded credentials, duplicate or misplaced tickets and redirects', () => {
    for (const raw of ['javascript:alert(1)', app.replace('https:', 'http:') + sso,
      app.replace('app.', 'user@app.') + sso, app + '?ticket=' + ticket, app + sso + '&ticket=' + ticket,
      app + sso + '&next=elsewhere', app + '/other' + sso]) expect(appHandoff(raw)).toBeNull();
  });

  it('restricts the trusted frame to the local runtime bootstrap', () => {
    expect(harnessHandoff(gateway)?.href).toBe(gateway);
    for (const raw of [gateway.replace('localhost', 'localhost.example'), gateway.replace('/s/', '/other/'),
      gateway + '&next=elsewhere', gateway + '#another', gateway.slice(0, -1)]) expect(harnessHandoff(raw)).toBeNull();
  });
});
