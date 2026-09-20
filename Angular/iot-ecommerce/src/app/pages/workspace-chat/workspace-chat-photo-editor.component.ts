import { AfterViewInit, Component, ElementRef, OnDestroy, input, output, signal, viewChild } from '@angular/core';

export function cropBounds(width: number, height: number, rotation: number, zoom: number) {
  const swapped = Math.abs(rotation % 180) === 90;
  const w = swapped ? height : width, h = swapped ? width : height;
  const scale = 512 / Math.min(w, h) * Math.max(1, Math.min(4, zoom));
  return { scale, x: Math.max(0, (w * scale - 512) / 2), y: Math.max(0, (h * scale - 512) / 2) };
}

export function clampCropPosition(
  x: number,
  y: number,
  bounds: Pick<ReturnType<typeof cropBounds>, 'x' | 'y'>,
) {
  return {
    x: Math.max(-bounds.x, Math.min(bounds.x, x)),
    y: Math.max(-bounds.y, Math.min(bounds.y, y)),
  };
}

@Component({
  selector: 'app-workspace-chat-photo-editor',
  standalone: true,
  template: `
    <dialog #dialog aria-labelledby="photo-adjust-title" (cancel)="$event.preventDefault(); cancelled.emit()" (keydown)="trapFocus($event)">
      <h2 id="photo-adjust-title">{{ title() }}</h2>
      <p id="photo-adjust-help">Drag to position, or focus the picture and use arrow keys.</p>
      <canvas #preview width="512" height="512" tabindex="0" role="img" [attr.aria-label]="previewLabel()" aria-describedby="photo-adjust-help"
        (pointerdown)="startDrag($event)" (pointermove)="drag($event)" (pointerup)="endDrag()" (pointercancel)="endDrag()" (lostpointercapture)="endDrag()" (keydown)="moveWithKeys($event)"></canvas>
      @if (loading()) { <p role="status">Loading picture…</p> }
      @if (error()) { <p role="alert">{{ error() }}</p> }
      <label>Zoom <input type="range" min="1" max="4" step="0.01" [value]="zoom" [disabled]="!ready()" (input)="setZoom($event)" /></label>
      <div class="controls">
        <button type="button" [disabled]="!ready()" (click)="rotate(-90)">Rotate left</button>
        <button type="button" [disabled]="!ready()" (click)="rotate(90)">Rotate right</button>
        <button type="button" [disabled]="!ready()" (click)="reset()">Reset</button>
      </div>
      <footer><button type="button" (click)="cancelled.emit()">Cancel</button><button type="button" class="apply" [disabled]="!ready()" (click)="apply()">Apply</button></footer>
    </dialog>
  `,
  styles: `
    dialog {box-sizing:border-box;width:min(440px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;margin:auto;padding:20px;border:1px solid #cbd5e1;border-radius:16px;background:#fff;color:#17253b;box-shadow:0 16px 60px #0004;font:14px Arial,sans-serif}
    dialog::backdrop {background:#102c4580}
    h2 {margin:0;font-size:21px} p {line-height:1.5} [role=alert] {color:#b42318}
    canvas {display:block;width:min(100%,300px,45dvh);height:auto;aspect-ratio:1;margin:16px auto;border-radius:50%;background:#e8edf5;touch-action:none;cursor:grab}
    canvas:active {cursor:grabbing} label {display:flex;align-items:center;gap:12px} input {min-width:0;flex:1}
    .controls,footer {display:flex;flex-wrap:wrap;gap:8px;margin-top:16px} footer {justify-content:flex-end}
    button {min-height:44px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;background:#f1f5f9;color:#17253b;font:inherit;cursor:pointer}
    button.apply {background:#4263eb;color:white} button:disabled {opacity:.5;cursor:default}
    :is(button,input,canvas):focus-visible {outline:3px solid #4263eb;outline-offset:2px}
  `
})
export class WorkspaceChatPhotoEditorComponent implements AfterViewInit, OnDestroy {
  readonly source = input.required<string>();
  readonly title = input('Adjust group picture');
  readonly previewLabel = input('Group picture crop preview');
  readonly applied = output<string>();
  readonly cancelled = output<void>();
  readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  readonly preview = viewChild.required<ElementRef<HTMLCanvasElement>>('preview');
  readonly loading = signal(true);
  readonly error = signal('');
  readonly ready = signal(false);
  zoom = 1;
  rotation = 0;
  x = 0;
  y = 0;
  private image?: HTMLImageElement;
  private opener?: HTMLElement;
  private pointer?: { id: number; x: number; y: number };
  private destroyed = false;

  ngAfterViewInit(): void {
    this.opener = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
    this.dialog().nativeElement.showModal();
    const image = this.image = new Image();
    image.onload = () => {
      if (this.destroyed) return;
      this.loading.set(false); this.ready.set(true); this.reset();
    };
    image.onerror = () => { if (!this.destroyed) { this.loading.set(false); this.error.set('Unable to load this picture. Choose another image.'); } };
    image.src = this.source();
  }
  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.image) { this.image.onload = null; this.image.onerror = null; this.image.src = ''; }
    this.dialog().nativeElement.close();
    if (this.opener?.isConnected) this.opener.focus({ preventScroll: true });
  }
  reset(): void { this.zoom = 1; this.rotation = 0; this.x = 0; this.y = 0; this.draw(); }
  rotate(degrees: number): void {
    this.rotation = (this.rotation + degrees + 360) % 360;
    this.x = 0;
    this.y = 0;
    this.draw();
  }
  setZoom(event: Event): void { this.zoom = Number((event.target as HTMLInputElement).value); this.draw(); }
  draw(): void {
    const image = this.image;
    if (!image || !this.ready()) return;
    const bounds = cropBounds(image.naturalWidth, image.naturalHeight, this.rotation, this.zoom);
    const position = clampCropPosition(this.x, this.y, bounds);
    this.x = position.x; this.y = position.y;
    const context = this.preview().nativeElement.getContext('2d');
    if (!context) { this.ready.set(false); this.error.set('Picture editing is unavailable in this browser.'); return; }
    context.clearRect(0, 0, 512, 512);
    context.save(); context.translate(256 + this.x, 256 + this.y); context.rotate(this.rotation * Math.PI / 180); context.scale(bounds.scale, bounds.scale);
    context.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2); context.restore();
  }
  startDrag(event: PointerEvent): void {
    if (!this.ready() || this.pointer || event.button !== 0) return;
    this.preview().nativeElement.setPointerCapture(event.pointerId);
    this.pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }
  drag(event: PointerEvent): void {
    if (!this.pointer || this.pointer.id !== event.pointerId) return;
    const ratio = 512 / this.preview().nativeElement.getBoundingClientRect().width;
    this.x += (event.clientX - this.pointer.x) * ratio; this.y += (event.clientY - this.pointer.y) * ratio;
    this.pointer = { id: event.pointerId, x: event.clientX, y: event.clientY }; this.draw();
  }
  endDrag(): void { this.pointer = undefined; }
  moveWithKeys(event: KeyboardEvent): void {
    const moves: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const move = moves[event.key]; if (!move || !this.ready()) return;
    event.preventDefault(); const step = event.shiftKey ? 32 : 8; this.x += move[0] * step; this.y += move[1] * step; this.draw();
  }
  apply(): void {
    if (!this.ready()) return;
    try { this.applied.emit(this.preview().nativeElement.toDataURL('image/png')); }
    catch { this.error.set('Unable to prepare this picture. Please try another image.'); }
  }
  trapFocus(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;
    const controls = Array.from(this.dialog().nativeElement.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),[tabindex="0"]'));
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
}
