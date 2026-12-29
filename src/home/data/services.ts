import type { Mode } from './site';

export type ServiceKey =
  'home' | 'senior' | 'concierge' | 'repair' | 'network' | 'remote' | 'backup' | 'security' | 'business' | 'web';

export interface Service {
  key: ServiceKey;
  name: string;
  /** The live page for this service. */
  href: string;
  summary: string;
  audience: Mode | 'both';
  items: string[];
}

export const services: Service[] = [
  {
    key: 'home',
    href: '/home-it-support',
    name: 'Home IT support',
    audience: 'home',
    summary: 'Devices, Wi-Fi, printers and smart home',
    items: ['New computer and phone setup', 'Printers, speakers, cameras and locks', 'Email and account cleanup'],
  },
  {
    key: 'senior',
    href: '/senior-tech-support',
    name: 'Senior tech support',
    audience: 'home',
    summary: 'Patient help for older adults and their families',
    items: [
      'One-on-one phone, tablet and computer lessons',
      'Scam training with real examples',
      'Devices set up to be simple and safe',
    ],
  },
  {
    key: 'concierge',
    href: '/monthly-technology-concierge',
    name: 'Monthly support',
    audience: 'both',
    summary: 'One person who already knows your setup',
    items: [
      'Plans from $435 a month',
      'Ongoing care for your devices and accounts',
      'A technician who already knows your history',
    ],
  },
  {
    key: 'repair',
    href: '/computer-repair',
    name: 'Computer repair',
    audience: 'both',
    summary: 'Mac and PC diagnostics, upgrades and tune-ups',
    items: ['Hardware testing before any parts are ordered', 'Virus and malware removal', 'Pickup and return'],
  },
  {
    key: 'network',
    href: '/network-support',
    name: 'Network support',
    audience: 'both',
    summary: 'Wi-Fi that reaches the whole building',
    items: ['Mesh and access point design', 'Guest networks and firewalls', 'Multi-site business networks'],
  },
  {
    key: 'remote',
    href: '/remote-support',
    name: 'Remote support',
    audience: 'both',
    summary: 'Same-day help without a visit',
    items: [
      'Secure session that you start and can stop',
      'Good for software, email and printers',
      'Available nationwide',
    ],
  },
  {
    key: 'backup',
    href: '/data-recovery',
    name: 'Data recovery and backup',
    audience: 'both',
    summary: 'Photos, documents and business files',
    items: [
      'Recovery from failing drives',
      'Automatic backup with a tested restore',
      'Referral to a lab for severe damage',
    ],
  },
  {
    key: 'security',
    href: '/cybersecurity',
    name: 'Cybersecurity',
    audience: 'both',
    summary: 'Scam recovery, audits and incident response',
    items: [
      'Account takeover and scam cleanup',
      'Two-step sign-in and password managers',
      'After-hours incident response',
    ],
  },
  {
    key: 'business',
    href: '/business-it-services',
    name: 'Business IT services',
    audience: 'business',
    summary: 'Managed IT and a fractional CTO',
    items: [
      'Microsoft 365 and Google Workspace',
      'Staff onboarding and offboarding',
      'Cloud moves, automation and AI tools',
      'Technology planning and budgets',
    ],
  },
  {
    key: 'web',
    href: '/web-design',
    name: 'Web design',
    audience: 'business',
    summary: 'Fast sites, hosted and looked after',
    items: ['Landing pages from $1,500', 'Business sites from $3,500', 'Care plans at $150 per site a month'],
  },
];

export const servicesLead: Record<Mode, string> = {
  home: 'Home services first. Open any one to see what it covers.',
  business: 'Business services first. Open any one to see what it covers.',
};

/** This mode's own services first, then the shared ones, then the other mode's. */
export const servicesFor = (mode: Mode): Service[] => {
  const rank = (s: Service) => (s.audience === mode ? 0 : s.audience === 'both' ? 1 : 2);
  return [...services].sort((a, b) => rank(a) - rank(b));
};

export const serviceName = (key: ServiceKey): string => services.find((s) => s.key === key)!.name;

/** "Add computer repair to my ticket". */
export const addLabel = (key: ServiceKey): string =>
  `Add ${serviceName(key).replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())} to my ticket`;

export const addedLabel = 'On your ticket';
