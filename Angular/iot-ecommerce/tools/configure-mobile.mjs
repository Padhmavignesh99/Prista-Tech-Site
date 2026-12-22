import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { mobileApiUrl } from './mobile-api-url.mjs';

const normalizedApiUrl = mobileApiUrl(process.env.PRISTA_API_BASE_URL, { allowLocalHttp: true });
// TURN credentials are issued by the authenticated call hub after admission.
const outputDirectory = resolve('dist', 'iot-ecommerce', 'browser');
await mkdir(outputDirectory, { recursive: true });
await writeFile(
  resolve(outputDirectory, 'app-config.js'),
  `window.__APP_CONFIG__ = ${JSON.stringify({ apiBaseUrl: normalizedApiUrl })};\n`,
  'utf8'
);
console.log(`Configured native API origin: ${new URL(normalizedApiUrl).origin}`);
