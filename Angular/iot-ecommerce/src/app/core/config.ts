function resolveApiBaseUrl(): string {
  const normalize = (value: string): string => {
    const trimmed = value.trim().replace(/\/+$/, '');
    if (!trimmed) {
      return '';
    }

    return trimmed.toLowerCase().endsWith('/api') ? trimmed : `${trimmed}/api`;
  };

  const runtime = (globalThis as any).__APP_CONFIG__ as { apiBaseUrl?: string } | undefined;
  const runtimeUrl = normalize(runtime?.apiBaseUrl || '');
  if (runtimeUrl) {
    return runtimeUrl;
  }

  try {
    const localOverride = normalize(localStorage.getItem('apiBaseUrl') || '');
    if (localOverride) {
      return localOverride;
    }
  } catch {
    // ignore
  }

  const hasWindow = typeof window !== 'undefined';
  const protocol = hasWindow ? window.location.protocol : 'http:';
  const host = hasWindow ? window.location.hostname : 'localhost';
  const port = hasWindow ? window.location.port : '';
  const isLocalHost = host === 'localhost' || host === '127.0.0.1';

  /*
   * Default to same-origin `/api` so:
   * - Dev server + proxy (Angular port 4200/4300/etc.) forwards to backend without CORS issues.
   * - Deployed SPA served by the API or a reverse proxy keeps using the same origin.
   * Custom domains or ports can still override via runtime config or localStorage.
   */
  if (isLocalHost) {
    return '/api';
  }

  const portSegment = port ? `:${port}` : '';
  return `${protocol}//${host}${portSegment}/api`;
}

function resolveCallIceServers(): RTCIceServer[] {
  const runtime = (globalThis as any).__APP_CONFIG__ as { callIceServers?: RTCIceServer[] } | undefined;
  if (Array.isArray(runtime?.callIceServers) && runtime.callIceServers.length > 0) {
    return runtime.callIceServers;
  }
  return [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ];
}

export const appConfigValues = {
  apiBaseUrl: resolveApiBaseUrl(),
  appName: 'PristaTech',
  googleClientId: 'REPLACE_WITH_GOOGLE_WEB_CLIENT_ID',
  callIceServers: resolveCallIceServers()
};

