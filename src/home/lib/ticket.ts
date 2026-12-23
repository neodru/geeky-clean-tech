// Builds the ticket as plain text. No DOM access. Anything typed stays text.
import { scoreChecks } from '../data/checkup';
import { rates } from '../data/rates';
import { serviceName } from '../data/services';
import { ticketText } from '../data/ticket';
import type { State } from '../scripts/store';
import { formatHours, total, usd } from './pricing';

type Ticket = Pick<State, 'mode' | 'name' | 'reply' | 'note' | 'cart' | 'gaps' | 'chk' | 'est' | 'rate' | 'hrs'>;

/** What the ticket holds before anything has been added. */
export const emptyTicket: Ticket = {
  mode: 'home',
  name: '',
  reply: '',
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

export function ticketLines(ticket: Ticket): string {
  const { mode, name, reply, note, cart, est, rate, hrs } = ticket;
  const lines = [ticketText.forMode(mode), ticketText.name(name), ticketText.reply(reply), '', ticketText.help];
  lines.push(...(cart.length ? cart.map(serviceName) : [ticketText.unsure]).map((item) => `- ${item}`));
  const gaps = ticketGaps(ticket);
  if (gaps.length) lines.push('', ticketText.gaps, ...gaps.map((fix) => `- ${fix}`));
  if (est) lines.push('', ticketText.estimate(rates[rate].label, formatHours(hrs), usd(total(rate, hrs))));
  if (note) lines.push('', ticketText.details, note);
  return lines.join('\n');
}
