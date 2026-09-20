import { AfterViewInit, Directive, ElementRef, HostListener, OnDestroy, inject, input } from '@angular/core';
import { WorkspaceChatMessage } from '../../core/models';

@Directive({ selector: 'dialog[chatDetailsDialog]', standalone: true })
export class WorkspaceChatDetailsDialogDirective implements AfterViewInit, OnDestroy {
  readonly chatDetailsDialog = input.required<number>();
  private readonly element = inject<ElementRef<HTMLDialogElement>>(ElementRef);
  private opener: HTMLElement | null = null;
  ngAfterViewInit(): void {
    this.opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.element.nativeElement.showModal();
  }
  @HostListener('keydown', ['$event'])
  keepFocusInDialog(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;
    const controls = Array.from(this.element.nativeElement.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]'))
      .filter(element => element.tabIndex >= 0 && element.getClientRects().length > 0);
    const first = controls[0]; const last = controls[controls.length - 1];
    if (!first) { event.preventDefault(); return; }
    if (event.shiftKey && (document.activeElement === first || document.activeElement === this.element.nativeElement)) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus();
    }
  }
  ngOnDestroy(): void {
    this.element.nativeElement.close();
    const row = document.querySelector<HTMLElement>(`[data-message-id="${this.chatDetailsDialog()}"]`);
    const fallback = row?.querySelector<HTMLElement>('.message-menu-trigger');
    const target = this.opener?.isConnected && this.opener !== document.body ? this.opener : fallback;
    if (target === fallback) row?.focus({ preventScroll: true });
    target?.focus({ preventScroll: true });
  }
}

export function chatDetailsPreview(message: WorkspaceChatMessage): string {
  if (message.isTombstoned) return 'Message deleted';
  if (message.isEndToEndEncrypted && !message.decryptedBody) return 'Message unavailable on this device';
  return message.decryptedBody || message.body || message.attachmentName || 'Attachment';
}

export const chatDetailsStyles = `
  dialog { box-sizing: border-box; color: #18364b; background: #fff; border: 1px solid #d5e0ec; padding: 0; box-shadow: 0 12px 48px #102c4540; }
  dialog::backdrop { background: #102c4559; }
  header { display: flex; align-items: center; gap: 12px; padding: 16px 20px; border-bottom: 1px solid #e5edf4; }
  h2 { font-size: 20px; margin: 0; flex: 1; }
  :host dialog button { font: inherit; color: inherit !important; cursor: pointer; width: auto; min-height: 44px; border: 0; background: transparent !important; border-radius: 8px; box-shadow: none; }
  :host dialog button:focus-visible { outline: 3px solid #2878bd; outline-offset: -3px; }
  :host dialog button:hover { background: #eef5fb !important; }
  button:disabled { cursor: wait; opacity: .65; }
  :host dialog header button { flex: 0 0 44px; width: 44px; padding: 0; font-size: 24px; }
  :host dialog button.person { width: 100%; justify-content: flex-start; padding: 12px 4px; }
  .body { overflow-y: auto; overscroll-behavior: contain; min-height: 0; padding: 16px 20px; }
  .person { display: flex; gap: 12px; align-items: center; padding: 12px 4px; width: 100%; box-sizing: border-box; text-align: left; }
  .avatar { display: grid; place-items: center; width: 40px; height: 40px; flex: 0 0 40px; border-radius: 50%; background: #e8f3ff; color: #235e91; }
  .name { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  small { display: block; color: #52687b; margin-top: 4px; }
  .error { color: #a32424; }
  .preview { white-space: pre-wrap; overflow-wrap: anywhere; background: #f0f6fb; border-radius: 10px; padding: 14px; max-height: 180px; overflow-y: auto; }
  @media (prefers-reduced-motion: reduce) { * { scroll-behavior: auto; } }
`;

export function chatPersonInitials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0] || '').join('').toUpperCase() || '?';
}
