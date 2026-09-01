import { signal } from '@angular/core';
import { describe, expect, it, vi } from 'vitest';
import { WorkspaceChatMessage } from '../../core/models';
import { WorkspaceChatPageComponent } from '../workspace-chat.page';

const videoMessage = {
  id: 42,
  groupId: 7,
  messageType: 'video',
  attachmentUrl: '/api/workspace-chat/files/video.mp4',
  attachmentName: 'demo.mp4',
  body: 'Video message',
  senderName: 'PristaTech',
  sentAtUtc: '2026-08-31T08:00:00Z'
} as unknown as WorkspaceChatMessage;

function createComponent(mediaUrl?: string): WorkspaceChatPageComponent {
  const component = Object.create(WorkspaceChatPageComponent.prototype) as WorkspaceChatPageComponent;
  Object.defineProperties(component, {
    mediaUrls: { value: signal<Record<number, string>>(mediaUrl ? { [videoMessage.id]: mediaUrl } : {}) },
    attachmentPreview: { value: signal(null) },
    selectedMessageId: { value: signal<number | null>(videoMessage.id) }
  });
  return component;
}

describe('workspace chat video preview', () => {
  it('opens the full-screen preview from the already-loaded video URL', () => {
    const component = createComponent('blob:loaded-video');

    component.openVideoPreview(videoMessage);

    expect(component.attachmentPreview()).toMatchObject({
      message: videoMessage,
      url: 'blob:loaded-video',
      kind: 'video',
      ownsUrl: false
    });
    expect(component.selectedMessageId()).toBeNull();
  });

  it('keeps the inline video URL alive when the popup closes', () => {
    const component = createComponent('blob:loaded-video');
    const revokeObjectUrl = vi.spyOn(URL, 'revokeObjectURL');
    component.openVideoPreview(videoMessage);

    component.closeAttachmentPreview();

    expect(revokeObjectUrl).not.toHaveBeenCalled();
    expect(component.attachmentPreview()).toBeNull();
    revokeObjectUrl.mockRestore();
  });

  it('falls back to the secure attachment loader when video is not cached', () => {
    const component = createComponent();
    const previewAttachment = vi.spyOn(component, 'previewAttachment').mockImplementation(() => undefined);

    component.openVideoPreview(videoMessage);

    expect(previewAttachment).toHaveBeenCalledWith(videoMessage);
  });
});
