// The security checkup: switches, score and the three gaps to fix first.
import { checkId, checksFor, checkupText, scoreChecks } from '../data/checkup';
import { $, $$, enable } from './dom';
import { getState, subscribe, update } from './store';

const switches = $$<HTMLInputElement>('#cq input');
const add = $<HTMLButtonElement>('#ca');

function draw() {
  const { mode, chk, gaps: added } = getState();
  // Only the last question differs between home and business.
  checksFor(mode).forEach((check, i) => {
    switches[i].checked = chk.includes(checkId(mode, i));
    switches[i].nextElementSibling!.textContent = check.question;
  });
  const { gaps, score } = scoreChecks(mode, chk);
  $('#cs').textContent = String(score);
  $('#cb').style.width = `${score}%`;
  $('#ch').textContent = gaps.length ? checkupText.fixFirst : checkupText.nothing;
  $('#cl').replaceChildren(
    ...gaps.slice(0, 3).map((gap) => Object.assign(document.createElement('li'), { textContent: gap.fix }))
  );
  add.hidden = !gaps.length;
  add.setAttribute('aria-pressed', String(added));
  add.textContent = added ? checkupText.added : checkupText.add;
}

switches.forEach((input, i) =>
  input.addEventListener('change', () => {
    const { mode, chk } = getState();
    const id = checkId(mode, i);
    update({ chk: input.checked ? [...chk, id] : chk.filter((x) => x !== id) });
  })
);
add.addEventListener('click', () => update({ gaps: !getState().gaps }));

subscribe((_, changed) => {
  if (changed.has('mode') || changed.has('chk') || changed.has('gaps')) draw();
});

enable('#cq input, #ca');
