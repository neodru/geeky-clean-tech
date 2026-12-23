export const $ = <T extends Element = HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;
export const $$ = <T extends Element = HTMLElement>(selector: string): T[] => [
  ...document.querySelectorAll<T>(selector),
];

/** Controls are disabled in the HTML. Each script enables its own once it is listening. */
export const enable = (selector: string): void =>
  $$<HTMLButtonElement>(selector).forEach((el) => (el.disabled = false));
