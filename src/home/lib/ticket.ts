// Builds the ticket as plain text. No DOM access. Anything typed stays text.
import { scoreChecks } from '../data/checkup';
import { rates } from '../data/rates';
import { audienceFor, contactService, otherService } from '../data/contact';
import { serviceName } from '../data/services';
import { ticketText } from '../data/ticket';
import type { State } from '../scripts/store';
import { formatHours, total, usd } from './pricing';

type Ticket = Pick<
  State,
  'mode' | 'audience' | 'name' | 'email' | 'phone' | 'note' | 'cart' | 'gaps' | 'chk' | 'est' | 'rate' | 'hrs'
>;

/** What the ticket holds before anything has been added. */
export const emptyTicket: Ticket = {
  mode: 'home',
  audience: audienceFor('home'),
  name: '',
  email: '',
  phone: '',
  note: '',
  cart: [],
  gaps: false,
  chk: [],
  est: false,
  rate: 'home',
  hrs: 1,
};

/** The fixes listed on the ticket: the heaviest three, if the visitor added them. */
export const ticketGaps = ({ mode, chk, gaps }: Ticket): string[] =>
  gaps
    ? scoreChecks(mode, chk)
        .gaps.slice(0, 3)
        .map((gap) => gap.fix)
    : [];

/** Everything on the ticket except who it is from: services, gaps, estimate, details. This is what the server gets as the message. */
export function ticketMessage(ticket: Ticket): string {
  const { note, cart, est, rate, hrs } = ticket;
  const lines: string[] = [ticketText.help];
  lines.push(...(cart.length ? cart.map(serviceName) : [ticketText.unsure]).map((item) => `- ${item}`));
  const gaps = ticketGaps(ticket);
  if (gaps.length) lines.push('', ticketText.gaps, ...gaps.map((fix) => `- ${fix}`));
  if (est) lines.push('', ticketText.estimate(rates[rate].label, formatHours(hrs), usd(total(rate, hrs))));
  const details = note.trim();
  if (details) lines.push('', ticketText.details, details);
  return lines.join('\n');
}

/** The whole ticket as text, for the slip, the email and the copy button. */
export function ticketLines(ticket: Ticket): string {
  const { audience, name, email, phone } = ticket;
  const head = [ticketText.forAudience(audience), ticketText.name(name), ticketText.email(email)];
  if (phone.trim()) head.push(ticketText.phone(phone.trim()));
  return [...head, '', ticketMessage(ticket)].join('\n');
}

/**
 * How long the server will count the message. A browser sends line breaks in form data as CRLF,
 * so each one counts twice. Staying under the limit by this count is what keeps a 422 from happening.
 */
export const serverLength = (message: string): number => message.replace(/\r?\n/g, '\r\n').length;

/** The fields POST /api/contact expects. The first selected service is the service; the rest stay in the message. */
export function leadFields(
  ticket: Ticket
): Record<'name' | 'email' | 'phone' | 'audience' | 'service' | 'message', string> {
  return {
    name: ticket.name.trim(),
    email: ticket.email.trim(),
    phone: ticket.phone.trim(),
    audience: ticket.audience,
    service: ticket.cart.length ? contactService[ticket.cart[0]] : otherService,
    message: ticketMessage(ticket),
  };
}
