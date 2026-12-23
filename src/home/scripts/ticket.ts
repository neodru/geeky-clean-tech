// The ticket: everything added on the page, as text to email or copy. Nothing is sent from here.
import { serviceName } from '../data/services';
import { email } from '../data/site';
import { ticketText } from '../data/ticket';
import { total, usd } from '../lib/pricing';
import { ticketGaps, ticketLines } from '../lib/ticket';
import { toggleService } from './cart';
import { $, $$, enable } from './dom';
import { getState, subscribe, update } from './store';

const fields = {
  name: $<HTMLInputElement>('#fn'),
  reply: $<HTMLInputElement>('#fr'),
  note: $<HTMLTextAreaElement>('#fo'),
};

/** A button on the ticket that takes one thing off it again. */
function chip(label: string, remove: () => void): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = `${label} ×`;
  button.setAttribute('aria-label', ticketText.remove(label));
  button.addEventListener('click', (event) => {
    const index = [...$('#ci').children].indexOf(button);
    remove();
    // The chips were redrawn. Keep keyboard users in place without opening a phone keyboard on a tap.
    if (event.detail !== 0) return;
    const left = $$<HTMLButtonElement>('#ci button');
    (left[Math.min(index, left.length - 1)] ?? fields.name).focus();
  });
  return button;
}

function draw() {
  const state = getState();
  const chips = state.cart.map((key) => chip(serviceName(key), () => toggleService(key)));
  if (ticketGaps(state).length) chips.push(chip(ticketText.gapsChip, () => update({ gaps: false })));
  if (state.est)
    chips.push(chip(ticketText.estimateChip(usd(total(state.rate, state.hrs))), () => update({ est: false })));
  const empty = Object.assign(document.createElement('p'), { textContent: ticketText.empty });
  $('#ci').replaceChildren(...(chips.length ? chips : [empty]));

  const text = ticketLines(state);
  $('#tx').textContent = text;
  $<HTMLAnchorElement>('#te').href =
    `mailto:${email}?subject=${encodeURIComponent(ticketText.subject)}&body=${encodeURIComponent(text)}`;
}

$('#fm').addEventListener('submit', (event) => event.preventDefault());
for (const [key, field] of Object.entries(fields))
  field.addEventListener('input', () => update({ [key]: field.value }));

$('#tc').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(ticketLines(getState()));
    $('#tm').textContent = ticketText.copied;
  } catch {
    $('#tm').textContent = ticketText.copyBlocked;
  }
});

subscribe(draw);
// The browser may have kept what was typed before a reload, so start from the fields.
update({ name: fields.name.value, reply: fields.reply.value, note: fields.note.value });

enable('#fn, #fr, #fo, #tc');
