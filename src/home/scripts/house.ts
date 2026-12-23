// The house: six rooms, the panel beside them and the city lights behind.
import { houseText, rooms } from '../data/rooms';
import { heroLead } from '../data/site';
import { paintAddButton } from './cart';
import { $, $$, enable } from './dom';
import { house } from './scene';
import { getState, subscribe, update } from './store';

const svg = $('#house > svg');
const panel = $('#con');
const buttons = $$<HTMLButtonElement>('#house .rm');

function drawScene() {
  const { mode, fixed } = getState();
  svg.innerHTML = house(mode, fixed[mode]);
  svg.setAttribute('aria-label', houseText.drawing(houseText.place[mode]));
  $('#hl').textContent = heroLead[mode];
}

/** Changes classes on the drawing in place, so the lights fade in. */
function paintRooms() {
  const { mode, fixed, sel } = getState();
  const done = fixed[mode];
  buttons.forEach((button, i) => {
    const { name, title } = rooms[mode][i];
    const ok = done.includes(i);
    button.classList.toggle('ok', ok);
    button.classList.toggle('sel', sel === i);
    button.setAttribute('aria-label', ok ? houseText.fixedLabel(name) : houseText.brokenLabel(name, title));
    button.querySelector('span')!.textContent = name;
    button.querySelector('b')!.textContent = ok ? '✓' : '!';
    svg.querySelector(`[data-r="${i}"]`)!.classList.toggle('on', ok);
  });
  $$('#house .pane').forEach((pane) => pane.classList.toggle('lit', done.length === rooms[mode].length));
  $$('#sky .pane').forEach((pane) => pane.classList.toggle('lit', Number(pane.dataset.n) < done.length));
}

// Room copy comes from src/data, never from anything a visitor typed.
function drawPanel() {
  const { mode, fixed, sel } = getState();
  const count = fixed[mode].length;
  const total = rooms[mode].length;
  const done = count === total;
  const room = sel === null ? null : rooms[mode][sel];
  panel.innerHTML =
    `<div class="st"><span>${done ? houseText.allClear : houseText.count(count, total)}</span>` +
    `<span id="pips">${rooms[mode].map((_, i) => `<i class="${i < count ? 'y' : ''}"></i>`).join('')}</span></div>` +
    (room
      ? `<h2>${room.title}</h2><p>${room.text}</p><button type="button" class="btn add" data-add="${room.service}"></button>`
      : `<h2>${houseText.wrong(houseText.place[mode])}</h2><p>${houseText.hint}</p>`) +
    (done ? ' <button type="button" class="btn btn-outline" id="again">' + houseText.again + '</button>' : '');
  const add = panel.querySelector<HTMLElement>('[data-add]');
  if (add) paintAddButton(add);
}

buttons.forEach((button, i) =>
  button.addEventListener('click', () => {
    const { mode, fixed } = getState();
    const done = fixed[mode].includes(i) ? fixed[mode] : [...fixed[mode], i];
    update({ sel: i, fixed: { ...fixed, [mode]: done } });
  })
);

panel.addEventListener('click', (event: MouseEvent) => {
  if ((event.target as Element).id !== 'again') return;
  const { mode, fixed } = getState();
  update({ sel: null, fixed: { ...fixed, [mode]: [] } });
  // The button just went away with the panel.
  if (event.detail === 0) buttons[0].focus();
});

subscribe((_, changed) => {
  if (changed.has('mode')) drawScene();
  if (changed.has('mode') || changed.has('fixed') || changed.has('sel')) {
    paintRooms();
    drawPanel();
  }
});

enable('#house .rm');
