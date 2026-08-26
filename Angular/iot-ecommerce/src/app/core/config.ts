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

  if (typeof window === 'undefined') {
    // Keep Angular SSR on the same local API endpoint as the Vite proxy and
    // Visual Studio's HTTP launch profile. This avoids a failed port-5000
    // request before the browser makes its own API call.
    const serverUrl = normalize((globalThis as any).process?.env?.['API_BASE_URL'] || 'http://localhost:5200');
    return serverUrl;
  }

  const protocol = window.location.protocol;
  const host = window.location.hostname;
  const port = window.location.port;
  const isLocalHost = host === 'localhost' || host === '127.0.0.1';

  // Local Angular development must go through its `/api` proxy. A persisted
  // override such as https://localhost:5201 can outlive a development
  // certificate and make every request fail while the UI misleadingly shows
  // empty data. Runtime app-config remains available for mobile builds.
  if (isLocalHost) {
    return '/api';
  }

  try {
    const localOverride = normalize(typeof localStorage === 'undefined' ? '' : localStorage.getItem('apiBaseUrl') || '');
    if (localOverride) {
      return localOverride;
    }
  } catch {
    // ignore
  }

  /*
   * Default to same-origin `/api` so:
   * - Dev server + proxy (Angular port 4200/4300/etc.) forwards to backend without CORS issues.
   * - Deployed SPA served by the API or a reverse proxy keeps using the same origin.
   * Custom domains or ports can still override via runtime config or localStorage.
   */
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

