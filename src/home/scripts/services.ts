// Puts this mode's services first. The list is moved, not redrawn, so open items stay open.
import { servicesFor, servicesLead } from '../data/services';
import { $ } from './dom';
import { subscribe } from './store';

subscribe(({ mode }, changed) => {
  if (!changed.has('mode')) return;
  const list = $('#sv');
  const items = servicesFor(mode).map((s) => $<HTMLDetailsElement>(`#sv [data-k="${s.key}"]`));
  const noneOpen = items.every((item) => !item.open);
  items.forEach((item, i) => {
    list.append(item);
    if (noneOpen) item.open = i < 2;
  });
  $('#svl').textContent = servicesLead[mode];
});
