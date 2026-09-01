import { SiteContentSectionKey, SiteMenuSection } from './models';

type GroupSeed = { title: string; showTitle?: boolean; topics: Array<string | [string, string]> };

const seeds: Array<{ key: SiteContentSectionKey; name: string; eyebrow: string; title: string; summary: string; groups: GroupSeed[] }> = [
  {
    key: 'solutions', name: 'Solutions', eyebrow: 'Featured Solution', title: 'Smart Campus Security',
    summary: 'Unified monitoring, access control, and alerts for safer learning environments.',
    groups: [
      { title: 'Solutions by Industry', topics: ['Education', 'Healthcare', 'Retail', 'Manufacturing'] },
      { title: 'Solutions by Scenario', topics: ['Campus Safety', 'Warehouse Automation', 'Smart City', 'Traffic Management'] },
      { title: 'Solutions by Function', topics: ['Access Control', 'Attendance', 'Information Display', 'Remote Monitoring'] }
    ]
  },
  {
    key: 'support', name: 'Support', eyebrow: 'Support Hub', title: 'How To Video',
    summary: 'Watch tutorials to master setup, maintenance, and best practices.',
    groups: [
      { title: 'Download', topics: ['Software', 'SDK', 'Firmware', 'Marketing Materials', 'Regional Support', 'Add-on Download'] },
      { title: 'How To', topics: ['How To Video', 'How To Guide', 'FAQ', 'Tips for NVRs & DVRs'] },
      { title: 'Cybersecurity', topics: ['Security Advisory', 'White Paper', 'Standards & Certifications', 'Best Practices', 'Report an Issue'] },
      { title: 'Tools', topics: ['Product Selectors', 'Installation Tools', 'Management Software', 'Integration SDKs'] },
      { title: 'Training', topics: ['eLearning', 'Certification Query'] }
    ]
  },
  {
    key: 'technologies', name: 'Technologies', eyebrow: 'Technology Spotlight', title: 'AI at the Edge',
    summary: 'Faster decisions, lower latency, and smarter devices.',
    groups: [
      { title: 'Imaging', showTitle: false, topics: [['See Clearer Technology', 'Enhanced imaging for sharper detail in any light.'], ['Thermal Imaging', 'Unrivaled detection in low-visibility environments.']] },
      { title: 'Intelligence and Audio', showTitle: false, topics: [['See Smarter Technology', 'AI-powered analytics for real-time insights.'], ['Audio Technology', 'Crystal-clear audio capture and playback.']] },
      { title: 'Coverage and Sensing', showTitle: false, topics: [['See Vaster Technology', 'Multi-lens coverage for wider perspective.'], ['Radar Technology', 'Millimeter-wave sensing for precision tracking.']] },
      { title: 'Infrastructure', showTitle: false, topics: [['Storage & Bandwidth', 'Optimized storage for continuous recording.'], ['Security Inspection', 'Advanced screening for safer environments.']] }
    ]
  }
];

const slug = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const DEFAULT_SITE_NAVIGATION: SiteMenuSection[] = seeds.map((section, sectionIndex) => ({
  sectionKey: section.key,
  displayName: section.name,
  spotlightEyebrow: section.eyebrow,
  spotlightTitle: section.title,
  spotlightSummary: section.summary,
  spotlightCtaLabel: 'View All',
  isActive: true,
  sortOrder: sectionIndex + 1,
  groups: section.groups.map((group, groupIndex) => ({
    siteMenuGroupId: -(sectionIndex * 10 + groupIndex + 1), sectionKey: section.key, title: group.title,
    showTitle: group.showTitle !== false, isActive: true, sortOrder: groupIndex + 1,
    topics: group.topics.map((value, topicIndex) => {
      const [title, menuSummary] = Array.isArray(value) ? value : [value, undefined];
      return { siteMenuTopicId: -(sectionIndex * 100 + groupIndex * 10 + topicIndex + 1), siteMenuGroupId: -(sectionIndex * 10 + groupIndex + 1), slug: slug(title), title, menuSummary, isActive: true, sortOrder: topicIndex + 1 };
    })
  }))
}));
