// The ticket: everything added on the page, as text to send, email or copy.
// Send posts to /api/contact, the same handler the contact page uses, and says "sent" only when the
// server answers { ok: true }. Any other outcome keeps what was typed and says what went wrong.
import { audiences, defaultEndpoint, limits, type Audience } from '../data/contact';
import { serviceName } from '../data/services';
import { email, phone } from '../data/site';
import { sendText, ticketText } from '../data/ticket';
import { total, usd } from '../lib/pricing';
import { leadFields, serverLength, ticketGaps, ticketLines } from '../lib/ticket';
import { toggleService } from './cart';
import { $, $$, enable } from './dom';
import { getState, subscribe, update } from './store';
import { loadTurnstile } from './turnstile';

const form = $<HTMLFormElement>('#fm');
const fields = {
  name: $<HTMLInputElement>('#fn'),
  email: $<HTMLInputElement>('#fe'),
  phone: $<HTMLInputElement>('#fp'),
  note: $<HTMLTextAreaElement>('#fo'),
};
const audience = $<HTMLSelectElement>('#fa');
const sendButton = $<HTMLButtonElement>('#ts');
const status = $('#fs');
const lengthNote = $('#fl');
const endpoint = form.dataset.endpoint || defaultEndpoint;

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

  if (audience.value !== state.audience) audience.value = state.audience;
  const length = serverLength(leadFields(state).message);
  lengthNote.hidden = length <= limits.message;
  lengthNote.textContent = length > limits.message ? sendText.tooLong(length, limits.message) : '';
}

/** Says what happened. Errors end with the phone number as a link, so there is always another way. */
function say(kind: 'success' | 'error', message: string) {
  status.hidden = false;
  status.dataset.kind = kind;
  const nodes: (string | Node)[] = [message];
  if (kind === 'error') {
    const call = Object.assign(document.createElement('a'), { href: `tel:+16192899205`, textContent: phone.label });
    nodes.push(` ${sendText.callInstead} `, call, '.');
  }
  status.replaceChildren(...nodes);
}

/* ---- Turnstile, only when the ticket is about to be used ---- */
const widget = form.querySelector<HTMLElement>('[data-turnstile]');
let turnstile: Awaited<ReturnType<typeof loadTurnstile>> | undefined;
let widgetId: string | undefined;
let verifyFailed = false;
let loading = false;

function startTurnstile() {
  if (!widget || loading || widgetId) return;
  loading = true;
  loadTurnstile()
    .then((api) => {
      turnstile = api;
      widgetId = api.render(widget, { sitekey: widget.dataset.sitekey ?? '', theme: 'dark' });
      verifyFailed = false;
    })
    .catch((err) => {
      console.error(err);
      verifyFailed = true;
    })
    .finally(() => (loading = false));
}

if (widget) {
  form.addEventListener('focusin', startTurnstile, { once: true });
  if ('IntersectionObserver' in window) {
    const watch = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        watch.disconnect();
        startTurnstile();
      },
      { rootMargin: '600px' }
    );
    watch.observe($('#ticket'));
  } else startTurnstile();
}

/* ---- sending ---- */
let sending = false;

async function send() {
  // A second click or Enter while a request is out must not write a second lead.
  if (sending) return;
  const state = getState();
  const lead = leadFields(state);

  const length = serverLength(lead.message);
  if (length > limits.message) return say('error', sendText.tooLong(length, limits.message));

  const check = new FormData(form);
  const token = String(check.get('cf-turnstile-response') ?? '');
  if (widget && !token) {
    startTurnstile();
    return say('error', verifyFailed ? sendText.verifyFailed : sendText.verifying);
  }

  sending = true;
  sendButton.disabled = true;
  sendButton.textContent = sendText.sending;
  status.hidden = true;

  const body = new FormData();
  for (const [key, value] of Object.entries(lead)) body.append(key, value);
  body.append('_gotcha', String(check.get('_gotcha') ?? ''));
  if (token) body.append('cf-turnstile-response', token);

  try {
    const res = await fetch(endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body });
    const result = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (res.ok && result?.ok === true) {
      sent();
    } else {
      // A 403 (failed check) or 422 (a field the server refused) carries a message worth showing.
      const actionable = (res.status === 403 || res.status === 422) && result?.error;
      say('error', actionable ? result.error! : sendText.failed);
    }
  } catch (err) {
    console.error(err);
    say('error', sendText.offline);
  } finally {
    sending = false;
    sendButton.disabled = false;
    sendButton.textContent = sendText.send;
    // Turnstile tokens are single use.
    if (turnstile && widgetId) turnstile.reset(widgetId);
  }
}

/** The server said ok. Start a fresh ticket, so the same one cannot go twice by accident. */
function sent() {
  for (const field of Object.values(fields)) field.value = '';
  update({ name: '', email: '', phone: '', note: '', cart: [], gaps: false, est: false });
  say('success', sendText.sent);
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  void send();
});

/* ---- fields ---- */
for (const [key, field] of Object.entries(fields)) {
  field.addEventListener('input', () => update({ [key]: field.value }));
}
audience.addEventListener('change', () => update({ audience: audience.value as Audience, audienceChosen: true }));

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
const kept = audiences.find((choice) => choice === audience.value) ?? getState().audience;
update({
  name: fields.name.value,
  email: fields.email.value,
  phone: fields.phone.value,
  note: fields.note.value,
  audience: kept,
  audienceChosen: kept !== getState().audience,
});

enable('#fn, #fe, #fp, #fa, #fo, #ts, #tc');
