const loopback = new Set(['localhost', '127.0.0.1', '[::1]']);

function parseAddress(raw: string): URL | null {
  try {
    const url = new URL(raw);
    if (url.username || url.password) return null;
    if (url.protocol === 'https:' || (url.protocol === 'http:' && loopback.has(url.hostname))) return url;
  } catch { /* Invalid handoff from the API. */ }
  return null;
}

// The API selects the configured app origin. The browser accepts only the fixed
// handoff route and a single fragment ticket, never a query or a redirect URL.
export function appHandoff(raw: string, expectedState?: string, allowLink = false): URL | null {
  const url = parseAddress(raw);
  if (!url || url.pathname !== '/prista/connect' || url.search) return null;
  const params = new URLSearchParams(url.hash.slice(1));
  const purpose = params.get('purpose');
  if (purpose !== 'sso' && !(allowLink && purpose === 'link')) return null;
  if (params.get('state') !== (expectedState ?? null) || params.size !== (expectedState ? 3 : 2)) return null;
  return /^[a-f0-9]{64}$/i.test(params.get('ticket') ?? '') ? url : null;
}

export function harnessHandoff(raw: string): URL | null {
  const url = parseAddress(raw);
  if (!url || !loopback.has(url.hostname) || url.hash || !/^\/s\/[a-f0-9]{32}\/$/i.test(url.pathname)) return null;
  return url.searchParams.size === 1 && /^[a-f0-9]{64}$/i.test(url.searchParams.get('ticket') ?? '') ? url : null;
}
