export const phone = { label: '619-289-9205', href: 'tel:+16192899205' };
export const email = 'support@geekycleantechnology.com';
export const website = 'geekycleantechnology.com';

export const nav = [
  { href: '#services', label: 'Services' },
  { href: '#scam', label: 'Scam test' },
  { href: '#checkup', label: 'Checkup' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#about', label: 'About' },
  { href: '#ticket', label: 'Contact' },
];

export type Mode = 'home' | 'business';

export const heroLead: Record<Mode, string> = {
  home: 'Patient, private help with the technology in your home, on site or by secure remote session.',
  business: 'Managed IT, security and planning for small businesses, from one accountable technician.',
};
