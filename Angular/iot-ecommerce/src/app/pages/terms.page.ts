import { Component } from '@angular/core';

@Component({
  selector: 'app-terms-page',
  standalone: true,
  template: `
    <section class="page-shell">
      <h2>Terms of Service</h2>
      <p>By using Prista Tech, you agree to provide accurate account details and use the platform lawfully.</p>
      <p>All purchases are subject to product availability, pricing, and shipping policies listed at checkout.</p>
      <p>Prista Tech may update these terms from time to time. Continued use means you accept updated terms.</p>
    </section>
  `,
  styles: `
    .page-shell { background: #fff; border: 1px solid #d8e7ee; border-radius: 1rem; padding: 1rem; color: #214b57; }
    h2 { margin: .2rem 0 .7rem; color: #173e4a; }
    p { margin: .45rem 0; }
  `
})
export class TermsPageComponent {}
