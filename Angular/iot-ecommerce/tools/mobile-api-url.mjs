export function mobileApiUrl(input, { allowLocalHttp = false } = {}) {
  const rawApiUrl = String(input || '').trim().replace(/\/+$/, '');
  if (!rawApiUrl) {
    throw new Error('PRISTA_API_BASE_URL is required for a native build (for example https://api.example.com/api).');
  }

  // A URL parsing error can include the entire input, including credentials, in CI logs.
  if (!URL.canParse(rawApiUrl)) throw new Error('Invalid API address.');
  const apiUrl = new URL(rawApiUrl);
  const localDevelopment = apiUrl.hostname === 'localhost' || apiUrl.hostname === '127.0.0.1';
  if (apiUrl.username || apiUrl.password || apiUrl.search || apiUrl.hash ||
      (apiUrl.protocol !== 'https:' && !(apiUrl.protocol === 'http:' && allowLocalHttp && localDevelopment))) {
    throw new Error('Use an HTTPS API address without credentials, query or fragment.');
  }

  return apiUrl.toString().replace(/\/+$/, '').replace(/\/api$/i, '') + '/api';
}
