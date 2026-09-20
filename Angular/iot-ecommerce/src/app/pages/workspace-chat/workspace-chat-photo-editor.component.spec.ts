import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  WorkspaceChatPhotoEditorComponent,
  clampCropPosition,
  cropBounds,
} from './workspace-chat-photo-editor.component';
import { WorkspaceChatPageComponent } from '../workspace-chat.page';

class MockImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  naturalWidth = 1200;
  naturalHeight = 800;
  set src(value: string) {
    if (!value) return;
    queueMicrotask(() => value === 'broken' ? this.onerror?.() : this.onload?.());
  }
}

describe('group photo crop geometry', () => {
  it('fills portrait, landscape and square sources without empty edges', () => {
    expect(cropBounds(1200, 800, 0, 1)).toEqual({ scale: 0.64, x: 128, y: 0 });
    expect(cropBounds(800, 1200, 0, 1)).toEqual({ scale: 0.64, x: 0, y: 128 });
    expect(cropBounds(512, 512, 0, 1)).toEqual({ scale: 1, x: 0, y: 0 });
  });

  it('recalculates dimensions after both 90 degree rotations and applies zoom', () => {
    expect(cropBounds(1200, 800, 90, 1)).toEqual({ scale: 0.64, x: 0, y: 128 });
    expect(cropBounds(1200, 800, 270, 2)).toEqual({ scale: 1.28, x: 256, y: 512 });
  });

  it('constrains movement to the covered image area', () => {
    expect(clampCropPosition(999, -999, { x: 128, y: 32 })).toEqual({ x: 128, y: -32 });
    expect(clampCropPosition(20, -10, { x: 128, y: 32 })).toEqual({ x: 20, y: -10 });
  });
});

describe('WorkspaceChatPhotoEditorComponent', () => {
  const context = {
    clearRect: vi.fn(), save: vi.fn(), translate: vi.fn(), rotate: vi.fn(),
    scale: vi.fn(), drawImage: vi.fn(), restore: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
  let originalImage: typeof Image;

  beforeEach(() => {
    originalImage = globalThis.Image;
    Object.defineProperty(globalThis, 'Image', { configurable: true, writable: true, value: MockImage });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => context) as unknown as typeof HTMLCanvasElement.prototype.getContext);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,crop');
    HTMLDialogElement.prototype.showModal = function() { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close = function() { this.removeAttribute('open'); };
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'Image', { configurable: true, writable: true, value: originalImage });
    vi.restoreAllMocks();
  });

  async function create(source = 'data:image/png;base64,source') {
    const fixture = TestBed.createComponent(WorkspaceChatPhotoEditorComponent);
    fixture.componentRef.setInput('source', source);
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
    return fixture;
  }

  it('exports the visible 512px PNG only when Apply is selected', async () => {
    const fixture = await create();
    const applied = vi.fn();
    const cancelled = vi.fn();
    fixture.componentInstance.applied.subscribe(applied);
    fixture.componentInstance.cancelled.subscribe(cancelled);

    fixture.componentInstance.apply();
    expect(applied).toHaveBeenCalledWith('data:image/png;base64,crop');
    expect(cancelled).not.toHaveBeenCalled();

    fixture.nativeElement.querySelector('footer button').click();
    expect(cancelled).toHaveBeenCalledOnce();
    fixture.destroy();
  });

  it('uses account-profile labels when supplied by another page', async () => {
    const fixture = TestBed.createComponent(WorkspaceChatPhotoEditorComponent);
    fixture.componentRef.setInput('source', 'data:image/png;base64,source');
    fixture.componentRef.setInput('title', 'Adjust profile picture');
    fixture.componentRef.setInput('previewLabel', 'Profile picture crop preview');
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Adjust profile picture');
    expect(fixture.nativeElement.querySelector('canvas').getAttribute('aria-label')).toBe('Profile picture crop preview');
    fixture.destroy();
  });

  it('shows a recoverable error and disables Apply when image decoding fails', async () => {
    const fixture = await create('broken');
    expect(fixture.componentInstance.ready()).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('Unable to load');
    expect(fixture.nativeElement.querySelector('button.apply').disabled).toBe(true);
    fixture.destroy();
  });

  it('resets the crop position and recalculates bounds after rotation', async () => {
    const fixture = await create();
    const editor = fixture.componentInstance;
    editor.x = 80; editor.y = -20;
    editor.rotate(90);
    expect({ rotation: editor.rotation, x: editor.x, y: editor.y }).toEqual({ rotation: 90, x: 0, y: 0 });
    editor.rotate(-90);
    expect(editor.rotation).toBe(0);
    fixture.destroy();
  });
});

describe('group photo workflow', () => {
  function pageWithGroup() {
    const page = Object.create(WorkspaceChatPageComponent.prototype) as any;
    page.selectedGroup = signal({
      groupId: 7, name: 'Team', canManageMembers: true, isActive: true,
      adminEmployeeIds: [], requireAdminApproval: false, muteByDefault: false,
      messagePermission: 'all-members', privacy: 'private', color: '#fff',
    });
    page.groupInfoEditingField = signal('photo');
    page.groupInfoSaving = signal(false);
    page.groupInfoError = signal('');
    page.groupPhotoSource = signal(null);
    page.groupPhotoDraft = 'existing-photo';
    page.groupNameDraft = 'Team';
    page.groupAboutDraft = '';
    page.groupMessagePermissionDraft = 'all-members';
    page.groupPhotoSequence = 0;
    page.groupEditSequence = 0;
    return page;
  }

  it('rejects invalid and oversized files without replacing the existing draft', () => {
    const page = pageWithGroup();
    const eventFor = (file: File) => ({ target: { files: [file], value: 'selected' } } as unknown as Event);
    page.onGroupInfoPhotoSelected(eventFor(new File(['text'], 'bad.txt', { type: 'text/plain' })));
    expect(page.groupInfoError()).toContain('image file');
    expect(page.groupPhotoDraft).toBe('existing-photo');

    page.onGroupInfoPhotoSelected(eventFor(new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' })));
    expect(page.groupInfoError()).toContain('2 MB');
    expect(page.groupPhotoSource()).toBeNull();
  });

  it('ignores a file result after switching conversations', () => {
    const page = pageWithGroup();
    let reader: { result: string; onload?: () => void; onerror?: () => void; abort: ReturnType<typeof vi.fn> };
    class MockReader {
      result = 'data:image/png;base64,new';
      onload?: () => void;
      onerror?: () => void;
      abort = vi.fn();
      readAsDataURL = vi.fn();
      constructor() { reader = this; }
    }
    const original = globalThis.FileReader;
    Object.defineProperty(globalThis, 'FileReader', { configurable: true, value: MockReader });
    try {
      page.onGroupInfoPhotoSelected({ target: { files: [new File(['image'], 'ok.png', { type: 'image/png' })], value: 'selected' } } as unknown as Event);
      page.selectedGroup.set({ ...page.selectedGroup(), groupId: 8 });
      reader!.onload?.();
      expect(page.groupPhotoSource()).toBeNull();
      expect(page.groupPhotoDraft).toBe('existing-photo');
    } finally {
      Object.defineProperty(globalThis, 'FileReader', { configurable: true, value: original });
    }
  });

  it('prevents duplicate saves and keeps the draft when saving fails', () => {
    const page = pageWithGroup();
    const pending = new Subject<any>();
    page.api = { updateGroup: vi.fn(() => pending) };
    page.saveGroupInfoField('photo');
    page.saveGroupInfoField('photo');
    expect(page.api.updateGroup).toHaveBeenCalledOnce();
    expect(page.groupInfoSaving()).toBe(true);
    pending.error(new Error('offline'));
    expect(page.groupInfoSaving()).toBe(false);
    expect(page.groupInfoError()).toContain('draft is kept');
    expect(page.groupPhotoDraft).toBe('existing-photo');

    page.api.updateGroup = vi.fn(() => throwError(() => new Error('offline')));
    page.saveGroupInfoField('photo');
    expect(page.api.updateGroup).toHaveBeenCalledOnce();
  });
});
