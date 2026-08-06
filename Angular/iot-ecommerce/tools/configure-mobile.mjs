import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const rawApiUrl = String(process.env.PRISTA_API_BASE_URL || '').trim().replace(/\/+$/, '');
if (!rawApiUrl) {
  throw new Error('PRISTA_API_BASE_URL is required for a native build (for example https://api.example.com/api).');
}

const apiUrl = new URL(rawApiUrl);
const localDevelopment = apiUrl.hostname === 'localhost' || apiUrl.hostname === '127.0.0.1';
if (apiUrl.protocol !== 'https:' && !localDevelopment) {
  throw new Error('PRISTA_API_BASE_URL must use HTTPS outside localhost development.');
}

const normalizedApiUrl = apiUrl.toString().replace(/\/+$/, '').replace(/\/api$/i, '') + '/api';
const iceServers = process.env.PRISTA_TURN_URL && process.env.PRISTA_TURN_USERNAME && process.env.PRISTA_TURN_CREDENTIAL
  ? [
      { urls: ['stun:stun.l.google.com:19302'] },
      {
        urls: process.env.PRISTA_TURN_URL.split(',').map((item) => item.trim()).filter(Boolean),
        username: process.env.PRISTA_TURN_USERNAME,
        credential: process.env.PRISTA_TURN_CREDENTIAL
      }
    ]
  : [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];

const outputDirectory = resolve('dist', 'iot-ecommerce', 'browser');
await mkdir(outputDirectory, { recursive: true });
await writeFile(
  resolve(outputDirectory, 'app-config.js'),
  `window.__APP_CONFIG__ = ${JSON.stringify({ apiBaseUrl: normalizedApiUrl, callIceServers: iceServers })};\n`,
  'utf8'
);
console.log(`Configured native API origin: ${new URL(normalizedApiUrl).origin}`);
