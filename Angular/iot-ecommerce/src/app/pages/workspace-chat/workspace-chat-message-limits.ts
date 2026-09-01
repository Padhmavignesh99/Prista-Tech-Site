export const WORKSPACE_CHAT_TEXT_MAX_GRAPHEMES = 65_536;

export function workspaceChatGraphemes(value: string): string[] {
  try {
    return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(value), item => item.segment);
  } catch {
    return Array.from(value);
  }
}

export function workspaceChatGraphemeCount(value: string): number {
  return workspaceChatGraphemes(value).length;
}

export function isWorkspaceChatTextWithinLimit(value: string): boolean {
  return workspaceChatGraphemeCount(value) <= WORKSPACE_CHAT_TEXT_MAX_GRAPHEMES;
}
