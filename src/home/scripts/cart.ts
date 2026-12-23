// The "Add ... to my ticket" buttons, in the service list and in the room panel.
import { addedLabel, addLabel, type ServiceKey } from '../data/services';
import { $$, enable } from './dom';
import { getState, subscribe, update } from './store';

export function paintAddButton(button: HTMLElement): void {
  const key = button.dataset.add as ServiceKey;
  const added = getState().cart.includes(key);
  button.textContent = added ? addedLabel : addLabel(key);
  button.setAttribute('aria-pressed', String(added));
}

export const toggleService = (key: ServiceKey): void => {
  const { cart } = getState();
  update({ cart: cart.includes(key) ? cart.filter((k) => k !== key) : [...cart, key] });
};

document.addEventListener('click', (event) => {
  const button = (event.target as Element).closest<HTMLElement>('[data-add]');
  if (button) toggleService(button.dataset.add as ServiceKey);
});

subscribe((_, changed) => {
  if (changed.has('cart')) $$('[data-add]').forEach(paintAddButton);
});

enable('[data-add]');
