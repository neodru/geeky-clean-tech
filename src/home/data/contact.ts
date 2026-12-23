// What the ticket sends to POST /api/contact (functions/api/contact.ts). The server owns the rules;
// this file only has to stay inside them. tests/home/ticket.spec.ts runs every value below
// through the real handler and through allowedContactServices(), so a change on either side fails there.
import type { ServiceKey } from './services';
import type { Mode } from './site';

/** The contact page's "This is for" choices, spelled the way the server's list spells them. */
export const audiences = ['Home / Personal', 'Senior / Family', 'Business'] as const;
export type Audience = (typeof audiences)[number];

/** The audience the Home/Business switch starts the form on. */
export const audienceFor = (mode: Mode): Audience => (mode === 'business' ? 'Business' : 'Home / Personal');

/** The contact page's choice for "no service picked". */
export const otherService = 'Other / Not sure';

/** Ticket service to the contact form's "Service needed" value. */
export const contactService: Record<ServiceKey, string> = {
  home: 'Home IT Support',
  senior: 'Senior Tech Support',
  concierge: 'Monthly Technology Concierge',
  repair: 'Computer Repair',
  network: 'Network Support',
  remote: 'Remote Support',
  backup: 'Data Recovery',
  security: 'Cybersecurity',
  business: 'Business IT Services',
  web: 'Web Design & Management',
};

/** The server's limits (MAX_MESSAGE, and the name, email and phone lengths in validate()). */
export const limits = { message: 5000, name: 200, email: 254, phone: 40 };

/** Where the form posts. The page passes the build's PUBLIC_CONTACT_FORM_ENDPOINT if there is one. */
export const defaultEndpoint = '/api/contact';

/** How long a send may take before the visitor is told the server could not be reached. */
export const requestTimeoutMs = 20_000;
