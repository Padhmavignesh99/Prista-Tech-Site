import { Component } from '@angular/core';

@Component({
  selector: 'app-technologies-page',
  standalone: true,
  template: `
    <section class="simple-page">
      <header class="page-head">
        <h2>Technologies</h2>
        <p>Explore the platforms and innovations powering our products.</p>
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
export class TechnologiesPageComponent {}
