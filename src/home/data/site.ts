export const phone = { label: '619-289-9205', href: 'tel:+16192899205' };
export const email = 'support@geekycleantechnology.com';
export const website = 'geekycleantechnology.com';

/** Header links: the live site's pages. The Home/Business switch sits beside them. */
export const nav = [
  { href: '/services', label: 'Services' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/service-area', label: 'Service Area' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

/** Footer "Company" column, in the live footer's order. */
export const footerPages = [
  { href: '/about', label: 'About' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/service-area', label: 'Service Area' },
  { href: '/contact', label: 'Contact' },
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/terms', label: 'Terms of Service' },
];

export type Mode = 'home' | 'business';

export const heroLead: Record<Mode, string> = {
  home: 'Patient, private help with the technology in your home, on site or by secure remote session.',
  business: 'Managed IT, security and planning for small businesses, from one accountable technician.',
};
