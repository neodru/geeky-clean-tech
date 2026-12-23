// The price calculator. The math is in src/lib/pricing.ts.
import { estimateText, partsNote, rates, type RateKey } from '../data/rates';
import { breakdown, formatHours, minimumHours, total, usd } from '../lib/pricing';
import { $, $$, enable } from './dom';
import { getState, subscribe, update } from './store';

const types = $$<HTMLButtonElement>('#rs [data-r]');
const slider = $<HTMLInputElement>('#hr');
const add = $('#pa');

function draw() {
  const { rate, hrs, est } = getState();
  types.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.r === rate)));
  slider.min = String(minimumHours(rate));
  slider.value = String(hrs);
  slider.setAttribute('aria-valuetext', formatHours(hrs));
  $('#hv').textContent = formatHours(hrs);
  $('#rn').textContent = `${rates[rate].note} ${partsNote}`;
  const shown = usd(total(rate, hrs));
  $('#pt2').textContent = shown;
  $('#pt2').style.setProperty('--chars', String(shown.length));
  const { first, detail, firstShare, restShare } = breakdown(rate, hrs);
  const [firstBar, restBar] = [$('#s1'), $('#s2')];
  firstBar.style.flexGrow = String(firstShare);
  firstBar.style.display = firstShare ? '' : 'none';
  restBar.style.flexGrow = String(restShare);
  restBar.style.display = restShare ? '' : 'none';
  $('#b1').textContent = first;
  $('#b2').textContent = detail;
  add.setAttribute('aria-pressed', String(est));
  add.textContent = est ? estimateText.added : estimateText.add;
}

types.forEach((button) =>
  button.addEventListener('click', () => {
    const rate = button.dataset.r as RateKey;
    update({ rate, hrs: Math.max(getState().hrs, minimumHours(rate)) });
  })
);
slider.addEventListener('input', () => update({ hrs: Number(slider.value) }));
add.addEventListener('click', () => update({ est: !getState().est }));

subscribe((_, changed) => {
  if (changed.has('rate') || changed.has('hrs') || changed.has('est')) draw();
});

enable('#rs button, #hr, #pa');
