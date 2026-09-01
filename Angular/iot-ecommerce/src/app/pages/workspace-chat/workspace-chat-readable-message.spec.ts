import { describe, expect, it } from 'vitest';
import { suppressLegacyEncryptedPreview, workspaceChatMessageIsReadable } from './workspace-chat-readable-message';

describe('readable workspace chat messages', () => {
  it('shows new server-readable messages and tombstones', () => {
    expect(workspaceChatMessageIsReadable({ isEndToEndEncrypted: false })).toBe(true);
    expect(workspaceChatMessageIsReadable({ isEndToEndEncrypted: true, isTombstoned: true })).toBe(true);
  });

  it('shows recoverable legacy messages and hides unrecoverable ciphertext', () => {
    expect(workspaceChatMessageIsReadable({ isEndToEndEncrypted: true, decryptedBody: 'Recovered history' })).toBe(true);
    expect(workspaceChatMessageIsReadable({ isEndToEndEncrypted: true })).toBe(false);
  });

  it('removes legacy encrypted placeholders from conversation previews', () => {
    expect(suppressLegacyEncryptedPreview('🔒 Encrypted message')).toBe('');
    expect(suppressLegacyEncryptedPreview('End-to-end encrypted content')).toBe('');
    expect(suppressLegacyEncryptedPreview('Actual readable message')).toBe('Actual readable message');
  });
});
