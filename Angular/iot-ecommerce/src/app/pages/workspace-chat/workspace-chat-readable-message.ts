export interface WorkspaceChatReadableState {
  isEndToEndEncrypted?: boolean;
  isTombstoned?: boolean;
  decryptedBody?: string;
}

export function workspaceChatMessageIsReadable(message: WorkspaceChatReadableState): boolean {
  return Boolean(message.isTombstoned || !message.isEndToEndEncrypted || message.decryptedBody);
}

export function suppressLegacyEncryptedPreview(value?: string): string {
  const preview = value?.trim() || '';
  return /encrypted message|end-to-end encrypted|encrypted content|encrypted attachment/i.test(preview) ? '' : preview;
}
