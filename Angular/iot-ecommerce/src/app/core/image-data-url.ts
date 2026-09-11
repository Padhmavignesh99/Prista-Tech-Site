import { appConfigValues } from './config';
import type { Product } from './models';

type ProductImageFields = Pick<
  Product,
  'logoUrl' | 'logoFileNameBase64' | 'productPreviewImageUrls' | 'productPreviewImagesBase64'
>;

export function toImageDataUrl(value?: string | null, fallback = ''): string {
  const trimmed = (value || '').trim();
  if (!trimmed) {
    return fallback;
  }

  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  if (/^(\/|\.\/|\.\.\/)/i.test(trimmed)) {
    return resolveApiRelativeImageUrl(trimmed);
  }

  return `data:${inferImageMimeFromBase64(trimmed)};base64,${trimmed}`;
}

export function productLogoImageSrc(product?: ProductImageFields | null, fallback = ''): string {
  return toImageDataUrl(product?.logoUrl || product?.logoFileNameBase64, fallback);
}

export function productPreviewImageSources(product?: ProductImageFields | null): string[] {
  const urls = normalizedImageValues(product?.productPreviewImageUrls);
  return urls.length > 0 ? urls : normalizedImageValues(product?.productPreviewImagesBase64);
}

function normalizedImageValues(values?: string[] | null): string[] {
  return (values ?? [])
    .map((item) => (item || '').trim())
    .filter(Boolean);
}

function resolveApiRelativeImageUrl(path: string): string {
  const apiBaseUrl = appConfigValues.apiBaseUrl.replace(/\/+$/, '');
  if (!apiBaseUrl || apiBaseUrl.startsWith('/')) {
    return path;
  }

  try {
    return new URL(path, `${apiBaseUrl}/`).toString();
  } catch {
    return path;
  }
}

function inferImageMimeFromBase64(base64: string): string {
  if (base64.startsWith('/9j/')) {
    return 'image/jpeg';
  }
  if (base64.startsWith('iVBORw0KGgo')) {
    return 'image/png';
  }
  if (base64.startsWith('R0lGOD')) {
    return 'image/gif';
  }
  if (base64.startsWith('UklGR')) {
    return 'image/webp';
  }
  if (base64.startsWith('Qk')) {
    return 'image/bmp';
  }
  if (base64.startsWith('PHN2Zy')) {
    return 'image/svg+xml';
  }
  return 'image/png';
}
