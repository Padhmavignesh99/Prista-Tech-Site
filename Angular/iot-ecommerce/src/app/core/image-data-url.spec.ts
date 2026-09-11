import { describe, expect, it } from 'vitest';
import { productLogoImageSrc, productPreviewImageSources, toImageDataUrl } from './image-data-url';

describe('toImageDataUrl', () => {
  it('keeps API-relative image URLs usable with the local proxy', () => {
    expect(toImageDataUrl('/api/products/42/logo')).toContain('/api/products/42/logo');
  });

  it('converts stored PNG bytes to a data URL', () => {
    expect(toImageDataUrl('iVBORw0KGgoAAA')).toBe('data:image/png;base64,iVBORw0KGgoAAA');
  });

  it('uses the fallback for missing image data', () => {
    expect(toImageDataUrl('', '/placeholder.png')).toBe('/placeholder.png');
  });

  it('prefers API media URLs for product logos and preview images', () => {
    const product = {
      logoUrl: '/api/products/42/logo',
      logoFileNameBase64: 'iVBORw0KGgoAAA',
      productPreviewImageUrls: ['/api/products/42/preview-images/7'],
      productPreviewImagesBase64: ['iVBORw0KGgoBBB']
    };

    expect(productLogoImageSrc(product)).toContain('/api/products/42/logo');
    expect(productPreviewImageSources(product)).toEqual(['/api/products/42/preview-images/7']);
  });

  it('falls back to Base64 media for older API responses', () => {
    const product = {
      logoFileNameBase64: 'iVBORw0KGgoAAA',
      productPreviewImagesBase64: ['iVBORw0KGgoBBB']
    };

    expect(productLogoImageSrc(product)).toBe('data:image/png;base64,iVBORw0KGgoAAA');
    expect(productPreviewImageSources(product)).toEqual(['iVBORw0KGgoBBB']);
  });
});
