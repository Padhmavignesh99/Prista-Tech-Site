import { Component } from '@angular/core';

@Component({
  selector: 'app-solutions-page',
  standalone: true,
  template: `
    <section class="simple-page">
      <header class="page-head">
        <h2>Solutions</h2>
        <p>Purpose-built solutions that connect devices, data, and outcomes.</p>
      </header>
      <p class="page-note">More content coming soon.</p>
    </section>
  `,
  styles: `
    .simple-page { padding: 1.2rem 1.1rem 1.6rem; }
    .page-head { margin-bottom: .8rem; }
    .page-head h2 { margin: 0 0 .35rem; font-size: 1.6rem; color: #143746; }
    .page-head p { margin: 0; color: #3a5b69; }
    .page-note { margin: 0; color: #577485; font-size: .92rem; }
  `
})
export class SolutionsPageComponent {}
