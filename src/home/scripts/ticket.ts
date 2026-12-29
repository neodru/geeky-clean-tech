// The ticket: everything added on the page, as text to send, email or copy.
// Send posts to /api/contact, the same handler the contact page uses, and says "sent" only when the
// server answers { ok: true }. Any other outcome keeps what was typed and says what went wrong.
import { audiences, defaultEndpoint, limits, requestTimeoutMs, type Audience } from '../data/contact';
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
  lengthNote.textContent = length > limits.message ? sendText.tooLong(length, limits.message) : '';
}

/** Says what happened. Errors end with the phone number as a link, so there is always another way. */
function say(kind: 'success' | 'error', message: string) {
  // The region is always in the page and only its text changes, so screen readers announce the message.
  status.dataset.kind = kind;
  const nodes: (string | Node)[] = [message];
  if (kind === 'error') {
    const call = Object.assign(document.createElement('a'), { href: phone.href, textContent: phone.label });
    nodes.push(` ${sendText.callInstead} `, call, '.');
  }
  status.replaceChildren(...nodes);
}

function clearStatus() {
  delete status.dataset.kind;
  status.replaceChildren();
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
      widgetId = api.render(widget, {
        sitekey: widget.dataset.sitekey ?? '',
        theme: 'dark',
        // If the check itself fails (blocked, broken), say so instead of asking to "press send again" forever.
        'error-callback': () => {
          verifyFailed = true;
        },
        'expired-callback': () => {
          verifyFailed = false;
        },
      });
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
  // aria-disabled, not disabled, so keyboard focus stays on the button while the request is out.
  sendButton.setAttribute('aria-disabled', 'true');
  sendButton.textContent = sendText.sending;
  clearStatus();
  const before = structuredClone(getState());

  const body = new FormData();
  for (const [key, value] of Object.entries(lead)) body.append(key, value);
  body.append('_gotcha', String(check.get('_gotcha') ?? ''));
  if (token) body.append('cf-turnstile-response', token);

  try {
    // A request that never answers (captive network, stalled server) must not freeze the form.
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body,
      signal: AbortSignal.timeout(requestTimeoutMs),
    });
    const result = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (res.ok && result?.ok === true) {
      sent(before);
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
    sendButton.removeAttribute('aria-disabled');
    sendButton.textContent = sendText.send;
    // Turnstile tokens are single use.
    if (turnstile && widgetId) turnstile.reset(widgetId);
  }
}

/**
 * The server said ok. Start a fresh ticket so the same one cannot go twice by accident, but only clear what
 * is still what was sent: anything typed or added while the request was out belongs to the next ticket.
 */
function sent(before: ReturnType<typeof getState>) {
  const now = getState();
  const patch: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(fields)) {
    if (field.value === before[key as keyof typeof before]) {
      field.value = '';
      patch[key] = '';
    }
  }
  // Services, gaps and the estimate are separate choices, so each is judged on its own.
  patch.cart = now.cart.filter((key) => !before.cart.includes(key));
  if (JSON.stringify(ticketGaps(now)) === JSON.stringify(ticketGaps(before))) patch.gaps = false;
  if (before.est && now.rate === before.rate && now.hrs === before.hrs) patch.est = false;
  update(patch);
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
