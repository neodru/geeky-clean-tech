// Header: the Home/Business switch and the Menu button.
import type { Mode } from '../data/site';
import { $, $$, enable } from './dom';
import { setMode, subscribe } from './store';

const nav = $('#nav');
const menu = $('#mb');
const modes = $$<HTMLButtonElement>('header [data-m]');

const openMenu = (open: boolean) => {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
};
menu.addEventListener('click', (event) => {
  openMenu(!nav.classList.contains('open'));
  // The links come before the button in the page, so take keyboard users to them.
  if (event.detail === 0 && nav.classList.contains('open')) nav.querySelector('a')!.focus();
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !nav.classList.contains('open')) return;
  openMenu(false);
  menu.focus();
});
nav.addEventListener('click', () => openMenu(false));
modes.forEach((button) => button.addEventListener('click', () => setMode(button.dataset.m as Mode)));

subscribe(({ mode }, changed) => {
  if (!changed.has('mode')) return;
  document.body.dataset.mode = mode;
  modes.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.m === mode)));
});

enable('header button');
