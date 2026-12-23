// The practice email: tap the five warning signs.
import { scamFlags, scamStart, scamText } from '../data/scamFlags';
import { $, $$, enable } from './dom';
import { getState, subscribe, update } from './store';

const mail = $('#mail');
const message = $('#pt');
const reveal = $('#pr');
const flagged = $$<HTMLButtonElement>('#mail [data-f]');
const allDone = () => getState().hit.length === scamFlags.length;

function draw() {
  const { hit } = getState();
  $('#pn').textContent = `${hit.length}/${scamFlags.length}`;
  flagged.forEach((button) => button.classList.toggle('hit', hit.includes(Number(button.dataset.f))));
  reveal.textContent = allDone() ? scamText.retry : scamText.reveal;
  message.textContent = allDone() ? scamText.done : scamStart;
}

mail.addEventListener('click', (event) => {
  const button = (event.target as Element).closest('button');
  if (!button) return;
  if (button.dataset.f === undefined) {
    button.classList.add('fine');
    message.textContent = scamText.harmless;
    return;
  }
  const i = Number(button.dataset.f);
  const { hit } = getState();
  update({ hit: hit.includes(i) ? hit : [...hit, i] });
  message.textContent = scamFlags[i] + (allDone() ? scamText.allFound : '');
});

reveal.addEventListener('click', () => {
  if (allDone()) {
    $$('#mail .fine').forEach((button) => button.classList.remove('fine'));
    update({ hit: [] });
  } else {
    update({ hit: scamFlags.map((_, i) => i) });
  }
});

subscribe((_, changed) => {
  if (changed.has('hit') || changed.has('mode')) draw();
});

enable('#mail button, #pr');
