import { describe, expect, it } from 'vitest';
import { WorkspaceChatPageComponent } from './workspace-chat.page';

describe('workspace chat rich text', () => {
  it('keeps untrusted punctuation and markup out of link attributes and editor elements', () => {
    const editor = document.createElement('div');
    const chat = Object.create(WorkspaceChatPageComponent.prototype) as WorkspaceChatPageComponent;
    editor.innerHTML = chat.formatMessage('**Welcome** https://example.test/"<img> & "quoted"');
    expect(editor.querySelector('strong')?.textContent).toBe('Welcome');
    expect(editor.querySelector('img')).toBeNull();
    expect(editor.querySelector('a')?.getAttribute('href')).toBe('https://example.test/"<img>');
    expect(editor.querySelector('a')?.getAttributeNames().sort()).toEqual(['href', 'rel', 'target']);
  });
});
