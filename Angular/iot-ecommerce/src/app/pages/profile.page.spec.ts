import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProfilePageComponent } from './profile.page';

function createPage() {
  const page = Object.create(ProfilePageComponent.prototype) as any;
  page.loading = signal(false);
  page.activeSection = signal<'personal' | 'addresses' | 'danger'>('personal');
  page.profilePhotoSource = signal<string | null>(null);
  page.profilePhotoSequence = 0;
  page.profileImageDataUrl = 'existing-profile-picture';
  page.fullName = 'Profile User';
  page.toast = { show: vi.fn() };
  page.auth = { setCurrentUserName: vi.fn(), setCurrentUserImage: vi.fn() };
  page.router = { navigateByUrl: vi.fn() };
  return page;
}

function fileEvent(file: File): Event {
  return { target: { files: [file], value: 'selected' } } as unknown as Event;
}

describe('Account Profile picture adjustment', () => {
  it('rejects unsupported and oversized images without changing the saved draft', () => {
    const page = createPage();
    page.onImageSelected(fileEvent(new File(['not-image'], 'profile.gif', { type: 'image/gif' })));
    expect(page.toast.show).toHaveBeenLastCalledWith('Select a PNG, JPG, or SVG profile image.');
    expect(page.profileImageDataUrl).toBe('existing-profile-picture');

    page.onImageSelected(fileEvent(new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' })));
    expect(page.toast.show).toHaveBeenLastCalledWith('Profile image must be 5 MB or smaller.');
    expect(page.profilePhotoSource()).toBeNull();
  });

  it('opens adjustment after reading a valid image and applies only the cropped PNG', () => {
    const page = createPage();
    let reader: any;
    class MockReader {
      result = 'data:image/jpeg;base64,source';
      onload?: () => void;
      onerror?: () => void;
      abort = vi.fn();
      readAsDataURL = vi.fn();
      constructor() { reader = this; }
    }
    const original = globalThis.FileReader;
    Object.defineProperty(globalThis, 'FileReader', { configurable: true, value: MockReader });
    try {
      page.onImageSelected(fileEvent(new File(['image'], 'profile.jpg', { type: 'image/jpeg' })));
      reader.onload();
      expect(page.profilePhotoSource()).toBe('data:image/jpeg;base64,source');
      expect(page.profileImageDataUrl).toBe('existing-profile-picture');

      page.applyProfilePhotoCrop('data:image/png;base64,cropped');
      expect(page.profileImageDataUrl).toBe('data:image/png;base64,cropped');
      expect(page.profilePhotoSource()).toBeNull();
    } finally {
      Object.defineProperty(globalThis, 'FileReader', { configurable: true, value: original });
    }
  });

  it('preserves the prior picture on cancel and ignores a late file result', () => {
    const page = createPage();
    let reader: any;
    class MockReader {
      result = 'data:image/png;base64,late';
      onload?: () => void;
      onerror?: () => void;
      abort = vi.fn();
      readAsDataURL = vi.fn();
      constructor() { reader = this; }
    }
    const original = globalThis.FileReader;
    Object.defineProperty(globalThis, 'FileReader', { configurable: true, value: MockReader });
    try {
      page.onImageSelected(fileEvent(new File(['image'], 'profile.png', { type: 'image/png' })));
      page.cancelProfilePhotoAdjustment();
      expect(reader.abort).toHaveBeenCalledOnce();
      reader.onload();
      expect(page.profilePhotoSource()).toBeNull();
      expect(page.profileImageDataUrl).toBe('existing-profile-picture');
    } finally {
      Object.defineProperty(globalThis, 'FileReader', { configurable: true, value: original });
    }
  });

  it('prevents duplicate profile saves and retains the cropped draft after failure', () => {
    const page = createPage();
    const pending = new Subject<void>();
    page.api = { updateMyProfile: vi.fn(() => pending) };
    page.profileImageDataUrl = 'data:image/png;base64,cropped';

    page.save();
    page.save();
    expect(page.api.updateMyProfile).toHaveBeenCalledOnce();
    expect(page.loading()).toBe(true);

    pending.error(new Error('offline'));
    expect(page.loading()).toBe(false);
    expect(page.profileImageDataUrl).toBe('data:image/png;base64,cropped');
    expect(page.toast.show).toHaveBeenLastCalledWith('Failed to update profile.');
  });
});

function addSection(id: string, top: number): void {
  const section = document.createElement('section');
  section.id = id;
  section.getBoundingClientRect = vi.fn(() => ({ top }) as DOMRect);
  document.body.append(section);
}

describe('Account Profile section navigation', () => {
  afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });

  it('updates the active tab immediately as sections cross the viewport activation line', () => {
    addSection('personal', -500);
    addSection('addresses', 180);
    addSection('danger', 900);
    const page = createPage();

    page.updateActiveSectionFromScroll();
    expect(page.activeSection()).toBe('addresses');

    document.getElementById('addresses')!.getBoundingClientRect = vi.fn(() => ({ top: 300 }) as DOMRect);
    page.updateActiveSectionFromScroll();
    expect(page.activeSection()).toBe('personal');
  });
});
