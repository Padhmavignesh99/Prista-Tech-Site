import { isWorkspaceChatTextWithinLimit, workspaceChatGraphemeCount } from './workspace-chat-message-limits';

describe('workspace chat message limits', () => {
  it.each([527, 10_000, 65_536])('accepts %i plain-text graphemes', length => {
    const message = 'x'.repeat(length);
    expect(workspaceChatGraphemeCount(message)).toBe(length);
    expect(isWorkspaceChatTextWithinLimit(message)).toBe(true);
  });

  it('rejects the 65,537th grapheme', () => {
    expect(isWorkspaceChatTextWithinLimit('x'.repeat(65_537))).toBe(false);
  });

  it('counts multiline and joined emoji as user-perceived characters', () => {
    expect(workspaceChatGraphemeCount('first line\nsecond line')).toBe(22);
    expect(workspaceChatGraphemeCount('\u{1F468}\u200D\u{1F469}\u200D\u{1F467}\u200D\u{1F466}')).toBe(1);
  });
});
