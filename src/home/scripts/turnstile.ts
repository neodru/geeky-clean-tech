// Cloudflare Turnstile, loaded the way src/pages/contact.astro loads it: explicit rendering, and the
// token is read from the form's cf-turnstile-response field. The homepage loads it only when the
// ticket is about to be used, so it costs nothing on first paint.
interface Turnstile {
  render(
    container: HTMLElement,
    options: {
      sitekey: string;
      theme?: 'dark';
      'error-callback'?: () => void;
      'expired-callback'?: () => void;
    }
  ): string;
  reset(widgetId: string): void;
}

const turnstileOnWindow = () => (window as unknown as { turnstile?: Turnstile }).turnstile;

let script: Promise<Turnstile> | undefined;

export function loadTurnstile(): Promise<Turnstile> {
  script ??= new Promise((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    tag.async = true;
    tag.onload = () => {
      const turnstile = turnstileOnWindow();
      return turnstile ? resolve(turnstile) : reject(new Error('Turnstile missing'));
    };
    tag.onerror = () => reject(new Error('Turnstile failed to load'));
    document.head.appendChild(tag);
  });
  // A failed load is not kept, so a later attempt can try again.
  script.catch(() => (script = undefined));
  return script;
}
