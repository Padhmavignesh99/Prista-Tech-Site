export function toImageDataUrl(value?: string | null, fallback = ''): string {
  const trimmed = (value || '').trim();
  if (!trimmed) {
    return fallback;
  }

  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }

  if (/^(https?:\/\/|\/|\.\/|\.\.\/)/i.test(trimmed)) {
    return trimmed;
  }

  return `data:${inferImageMimeFromBase64(trimmed)};base64,${trimmed}`;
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
