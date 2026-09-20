import { ManagedPageContentComponent } from '../shared/managed-page-content.component';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

type BlogTrack = 'hardware' | 'software';

interface BlogArticle {
  category: string;
  level: string;
  title: string;
  excerpt: string;
  readTime: string;
  image: string;
}

interface BlogDesk {
  eyebrow: string;
  heroTitle: string;
  heroExcerpt: string;
  heroImage: string;
  issue: string;
  chips: string[];
  articles: BlogArticle[];
  popular: { number: string; title: string; meta: string }[];
  assets: string[];
  editorTitle: string;
}

const DESKS: Record<BlogTrack, BlogDesk> = {
  hardware: {
    eyebrow: 'Hardware Intelligence',
    heroTitle: 'The Next Generation of Enterprise Silicon: A Clinical Breakdown',
    heroExcerpt:
      'Inside the edge processors, connected devices and resilient infrastructure shaping the next era of industrial IoT.',
    heroImage: '/blog/hardware-datacenter.png',
    issue: 'Issue 08.30.26',
    chips: ['All', 'IoT', 'Enterprise Hardware', 'Infrastructure'],
    articles: [
      {
        category: 'Industrial IoT',
        level: 'Field Guide',
        title: 'Industrial IoT Network Architectures Built for the Real World',
        excerpt: 'A practical blueprint for connecting sensors, gateways and cloud systems without sacrificing uptime.',
        readTime: '8 min read',
        image: '/blog/hardware-iot-lab.png'
      },
      {
        category: 'Edge Computing',
        level: 'Technical',
        title: 'Edge Intelligence: Moving Decisions Closer to the Device',
        excerpt: 'How local inference reduces latency, bandwidth and operational risk across distributed device fleets.',
        readTime: '6 min read',
        image: '/blog/hardware-datacenter.png'
      },
      {
        category: 'Device Operations',
        level: 'Explainer',
        title: 'Designing Reliable Sensor Fleets at Scale',
        excerpt: 'Provisioning, telemetry and lifecycle patterns for hardware that needs to work beyond the lab.',
        readTime: '7 min read',
        image: '/blog/hardware-iot-lab.png'
      },
      {
        category: 'Security',
        level: 'Deep Dive',
        title: 'A Secure Hardware Lifecycle for Connected Products',
        excerpt: 'From trusted boot to signed updates, the controls every modern IoT device needs by design.',
        readTime: '10 min read',
        image: '/blog/hardware-datacenter.png'
      }
    ],
    popular: [
      { number: '01', title: 'Why edge gateways still matter in 2026', meta: 'Architecture · 6 min' },
      { number: '02', title: 'Choosing the right protocol for constrained devices', meta: 'IoT · 9 min' },
      { number: '03', title: 'Inside the modern smart factory stack', meta: 'Industry · 7 min' }
    ],
    assets: ['IoT deployment checklist', 'Edge gateway comparison', 'Device security field guide'],
    editorTitle: 'The quiet redesign of the industrial computer'
  },
  software: {
    eyebrow: 'Software Intelligence',
    heroTitle: 'Modern Application Architecture: From Product Idea to Resilient Platform',
    heroExcerpt:
      'A clinical look at the web, mobile and cloud decisions that turn ambitious product concepts into dependable software.',
    heroImage: '/blog/software-workstation.png',
    issue: 'Issue 08.30.26',
    chips: ['All', 'Web Application', 'Mobile App', 'Cloud'],
    articles: [
      {
        category: 'Web Application',
        level: 'Architecture',
        title: 'Refactoring Legacy Codebases for Modern Scale',
        excerpt: 'A staged modernization playbook that improves reliability while the product stays in service.',
        readTime: '9 min read',
        image: '/blog/software-workstation.png'
      },
      {
        category: 'Performance',
        level: 'Technical',
        title: 'Server-Side Rendering for High-Performance Web Apps',
        excerpt: 'Where rendering strategy, caching and hydration make the largest measurable difference.',
        readTime: '7 min read',
        image: '/blog/software-app-platform.png'
      },
      {
        category: 'Product Design',
        level: 'Field Guide',
        title: 'One Design System Across Web and Mobile',
        excerpt: 'How shared tokens and platform-aware components create consistency without flattening native behavior.',
        readTime: '6 min read',
        image: '/blog/software-app-platform.png'
      },
      {
        category: 'Platform',
        level: 'Deep Dive',
        title: 'Observability That Product Teams Can Actually Use',
        excerpt: 'Connecting traces, metrics and user journeys to the decisions engineers make every day.',
        readTime: '8 min read',
        image: '/blog/software-workstation.png'
      }
    ],
    popular: [
      { number: '01', title: 'The web platform features ready for production', meta: 'Web · 8 min' },
      { number: '02', title: 'Native, cross-platform or PWA?', meta: 'Mobile · 6 min' },
      { number: '03', title: 'A calmer approach to cloud architecture', meta: 'Cloud · 10 min' }
    ],
    assets: ['Web performance checklist', 'Mobile release playbook', 'Cloud architecture worksheet'],
    editorTitle: 'Why the best software teams are reducing complexity'
  }
};

@Component({
  selector: 'app-blog-page',
  imports: [ManagedPageContentComponent],
  templateUrl: './blog.page.html',
  styleUrl: './blog.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BlogPageComponent {
  readonly selectedTrack = signal<BlogTrack>('hardware');
  // Categories are immediately available in the page toolbar, not a chooser dialog.
  readonly pickerOpen = signal(false);
  readonly activeChip = signal('All');
  readonly desks = DESKS;
  readonly softwareDesk = DESKS.software;

  get desk(): BlogDesk {
    return this.desks[this.selectedTrack()];
  }

  selectTrack(track: BlogTrack): void {
    this.selectedTrack.set(track);
    this.activeChip.set('All');
  }

  selectChip(chip: string): void {
    this.activeChip.set(chip);
  }
}
