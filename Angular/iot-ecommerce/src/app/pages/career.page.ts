import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-career-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="page-shell">
      <h2>Careers at Prista Tech</h2>
      <p>Build products that simplify everyday shopping and delivery.</p>

      <div class="grid">
        <div class="card">
          <h3>Current openings</h3>
          <ul>
            <li>Frontend Developer (Angular)</li>
            <li>Backend Developer (.NET)</li>
            <li>Customer Support Executive</li>
          </ul>
          <p class="note">Email: <a [href]="careersMailto">careers@pristatech.com</a></p>
        </div>

        <div class="card">
          <h3>Apply now</h3>

          <form class="form">
            <div class="row">
              <label>
                Full name
                <input
                  type="text"
                  placeholder="Your name"
                  [ngModel]="fullName()"
                  (ngModelChange)="fullName.set(($event || '').toString())"
                  name="fullName"
                  required />
              </label>

              <label>
                Applying for
                <select
                  [ngModel]="position()"
                  (ngModelChange)="position.set(($event || '').toString())"
                  name="position"
                  required>
                  <option value="" disabled>Select role</option>
                  @for (p of positions; track p) {
                    <option [value]="p">{{ p }}</option>
                  }
                </select>
              </label>
            </div>

            <div class="row">
              <label>
                Email
                <input
                  type="email"
                  placeholder="you@example.com"
                  [ngModel]="email()"
                  (ngModelChange)="email.set(($event || '').toString())"
                  name="email"
                  required />
              </label>

              <label>
                Phone
                <input
                  type="tel"
                  placeholder="+91 ..."
                  [ngModel]="phone()"
                  (ngModelChange)="phone.set(($event || '').toString())"
                  name="phone" />
              </label>
            </div>

            <div class="row">
              <label>
                Experience (years)
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder="0"
                  [ngModel]="experienceYears()"
                  (ngModelChange)="experienceYears.set(toNumber($event))"
                  name="experienceYears" />
              </label>

              <label>
                Resume (PDF)
                <input type="file" accept="application/pdf,.pdf" (change)="onResumeSelected($event)" />
                @if (resumeFile()?.name) {
                  <small class="file-note">Selected: {{ resumeFile()!.name }}</small>
                }
              </label>
            </div>

            @if (error()) {
              <p class="error">{{ error() }}</p>
            }
            @if (savedNote()) {
              <p class="saved">{{ savedNote() }}</p>
            }

            <div class="actions">
              <button type="button" class="btn-apply" [disabled]="saving()" (click)="saveToDb($event)">
                {{ saving() ? 'Saving...' : 'Save' }}
              </button>
            </div>

          </form>
        </div>
      </div>
    </section>
  `,
  styles: `
    .page-shell { background: #fff; border: 1px solid #d8e7ee; border-radius: 1rem; padding: 1rem; color: #214b57; }
    h2 { margin: .2rem 0 .7rem; color: #173e4a; }
    p { margin: .45rem 0; }
    h3 { margin: 0 0 .65rem; color: #173e4a; }
    a { color: #111827; font-weight: 700; text-decoration: none; }
    a:hover { text-decoration: underline; }
    ul { margin: .45rem 0 .55rem 1.1rem; padding: 0; }
    li { margin: .2rem 0; }
    .grid { display: grid; grid-template-columns: 1fr 1.25fr; gap: 1rem; align-items: start; }
    .card { border: 1px solid #d7e6ed; border-radius: .9rem; padding: 1rem; background: #fbfeff; }
    .note { margin-top: .75rem; }
    .form { display: grid; gap: .75rem; }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem; }
    label { display: grid; gap: .35rem; font-weight: 700; color: #214652; font-size: .92rem; }
    input, select, textarea {
      border: 1px solid #d7e6ed;
      border-radius: .65rem;
      padding: .6rem .65rem;
      font: inherit;
      color: #173e4a;
      background: #fff;
      outline: none;
    }
    input:focus, select:focus, textarea:focus { border-color: rgba(45, 125, 146, 0.65); box-shadow: 0 0 0 3px rgba(27, 106, 126, 0.12); }
    .full { grid-column: 1 / -1; }
    .actions { display: flex; gap: .6rem; align-items: center; flex-wrap: wrap; }
    .actions { justify-content: flex-end; }
    .actions button[disabled] { opacity: .65; cursor: not-allowed; }
    .btn-apply {
      color: #ffffff;
      background: #ff0000;
      font-weight: 700;
      padding: 8px 12px;
      box-shadow: 0 5px 10px rgba(72, 70, 70, 0.12);
      border: none;
      border-radius: 8px;
      cursor: pointer;
    }
    .btn-apply:hover { filter: brightness(0.95); }
    .error { margin: 0; color: #b42318; font-weight: 800; }
    .saved { margin: 0; color: #027a48; font-weight: 800; }
    .file-note { color: rgba(0, 0, 0, 0.72); font-weight: 700; font-size: .82rem; }
    @media (max-width: 900px) { .grid { grid-template-columns: 1fr; } }
    @media (max-width: 767px) {
      .row { grid-template-columns: 1fr; }
      .btn-apply { width: 100%; }
    }
  `
})
export class CareerPageComponent {
  readonly positions = [
    'Frontend Developer (Angular)',
    'Backend Developer (.NET)',
    'Customer Support Executive'
  ] as const;

  readonly careersEmail = 'careers@pristatech.com';
  readonly careersMailto = `mailto:${this.careersEmail}`;
  readonly emailSubject = 'Career Application - PristaTech';

  readonly fullName = signal('');
  readonly email = signal('');
  readonly phone = signal('');
  readonly position = signal<(typeof this.positions)[number] | ''>('');
  readonly experienceYears = signal<number>(0);
  readonly resumeFile = signal<File | null>(null);
  readonly error = signal('');
  readonly saving = signal(false);
  readonly savedNote = signal('');

  private readonly emailBody = computed(() => {
    const lines = [
      `Full name: ${this.fullName().trim()}`,
      `Applying for: ${this.position()}`,
      `Email: ${this.email().trim()}`,
      this.phone().trim() ? `Phone: ${this.phone().trim()}` : '',
      this.experienceYears() ? `Experience: ${this.experienceYears()} years` : '',
      this.resumeFile()?.name ? `Resume file: ${this.resumeFile()!.name}` : '',
    ].filter(Boolean);

    return lines.join('\n');
  });

  constructor(
    private readonly api: ApiService,
    private readonly toast: ToastService
  ) {}

  toNumber(value: unknown): number {
    const parsed = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  onResumeSelected(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0] ?? null;
    this.error.set('');
    this.savedNote.set('');

    if (!file) {
      this.resumeFile.set(null);
      return;
    }

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      this.resumeFile.set(null);
      this.error.set('Resume must be a PDF file.');
      return;
    }

    this.resumeFile.set(file);
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    this.error.set('');
    this.savedNote.set('');

    if (!this.fullName().trim() || !this.email().trim() || !this.position() || !this.resumeFile()) {
      this.error.set('Please fill Full name, Email, Applying for, and attach a PDF resume.');
      return;
    }
  }

  saveToDb(event: Event): void {
    event.preventDefault();
    this.error.set('');
    this.savedNote.set('');

    const resume = this.resumeFile();
    if (!this.fullName().trim() || !this.email().trim() || !this.position() || !resume) {
      this.error.set('Please fill Full name, Email, Applying for, and attach a PDF resume.');
      return;
    }

    const payload = new FormData();
    payload.append('fullName', this.fullName().trim());
    payload.append('email', this.email().trim());
    payload.append('phone', this.phone().trim());
    payload.append('position', this.position());
    payload.append('experienceYears', String(this.experienceYears()));
    payload.append('resumePdf', resume, resume.name);

    this.saving.set(true);
    this.api.createCareerSubmission(payload).subscribe({
      next: () => {
        this.toast.show('Career details saved.');
        this.savedNote.set('Saved successfully. Our team will get back to you.');
        this.fullName.set('');
        this.email.set('');
        this.phone.set('');
        this.position.set('');
        this.experienceYears.set(0);
        this.resumeFile.set(null);
      },
      error: () => {
        this.error.set('Unable to save. Please try again.');
      },
      complete: () => this.saving.set(false)
    });
  }
}
