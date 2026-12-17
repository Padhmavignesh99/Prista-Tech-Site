/** Capture once, erase credentials before any network request, and keep the result only in memory. */
export function capturePristaHandoff(location = window.location, history = window.history) {
  const fragment = new URLSearchParams(location.hash.slice(1));
  history.replaceState(history.state, '', location.pathname + location.search);
  const ticket = fragment.get('ticket') ?? '';
  const purpose = fragment.get('purpose') ?? '';
  const state = fragment.get('state');
  const valid = /^[A-Fa-f0-9]{64}$/.test(ticket) && (purpose === 'sso' || purpose === 'link') &&
    (state === null || purpose === 'sso' && /^[A-Za-z0-9_-]{43}$/.test(state));
  return Object.freeze({ ticket: valid ? ticket : '', purpose, state, valid });
}

export function safePristaReturnUrl(value, fallback = '/') {
  if (typeof value !== 'string' || value.length > 2048 || !value.startsWith('/') || value.startsWith('//') || /[\\\x00-\x1f\x7f]/.test(value)) return fallback;
  let path;
  try { path = decodeURIComponent(value.split(/[?#]/, 1)[0]); } catch { return fallback; }
  if (path.startsWith('//') || /[%\\\x00-\x1f\x7f]/.test(path) || path.split('/').some(part => part === '.' || part === '..') ||
      /^\/(prista|auth)(\/|$)/i.test(path)) return fallback;
  return value;
}

/** Framework-independent destination client. The app owns its signed session and local permissions. */
export class PristaBrowserSso {
  constructor({ apiBase, defaultReturnUrl = '/', request, location, history }) {
    const browserLocation = location ?? globalThis.location;
    const origin = new URL(apiBase, browserLocation?.origin);
    if (origin.username || origin.password || origin.search || origin.hash ||
        !(origin.protocol === 'https:' || origin.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)))
      throw new Error('Prista SSO API must use HTTPS or an HTTP loopback URL.');
    this.base = origin.href.replace(/\/$/, '');
    this.defaultReturnUrl = safePristaReturnUrl(defaultReturnUrl);
    this.location = browserLocation;
    this.history = history ?? globalThis.history;
    this.request = request ?? (async (url, body) => {
      const response = await fetch(url, { method: 'POST', credentials: 'include', redirect: 'error',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
      if (!response.ok) throw new Error('Prista sign-in could not complete. Start again from the app.');
      return response.json();
    });
  }
  async start(returnUrl) {
    const response = await this.request(this.base + '/sign-in/start', { returnUrl: safePristaReturnUrl(returnUrl, this.defaultReturnUrl) });
    return response.destination;
  }
  async complete(handoff = capturePristaHandoff(this.location, this.history)) {
    if (!handoff.valid || handoff.purpose !== 'sso') throw new Error('Invalid Prista sign-in link. Start again from the app.');
    if (handoff.state !== null) {
      const response = await this.request(this.base + '/sign-in/complete', { ticket: handoff.ticket, state: handoff.state });
      return { auth: response.auth, returnUrl: safePristaReturnUrl(response.returnUrl, this.defaultReturnUrl) };
    }
    return { auth: await this.request(this.base + '/exchange', { ticket: handoff.ticket }), returnUrl: this.defaultReturnUrl };
  }
}
