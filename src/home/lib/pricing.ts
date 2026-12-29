// Pure price math. No DOM access.
import { estimateText, homeMinimum, rates, type RateKey } from '../data/rates';

export const usd = (n: number): string =>
  '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export const formatHours = (n: number): string => {
  const h = Math.floor(n);
  const m = (n - h) * 60;
  return [h ? `${h} hr` : '', m ? `${m} min` : ''].filter(Boolean).join(' ');
};

/** The shortest visit the slider allows: rates with a flat first hour start at one hour. */
export const minimumHours = (rate: RateKey): number => (rates[rate].firstHour ? 1 : 0.25);

export function total(rate: RateKey, hours: number): number {
  const { firstHour, hourly } = rates[rate];
  return firstHour ? firstHour + (hours - 1) * hourly : Math.max(homeMinimum, hours * hourly);
}

/** The two captions under the price bar, and the relative size of each part of the bar. */
export function breakdown(rate: RateKey, hours: number) {
  const { firstHour, hourly } = rates[rate];
  if (!firstHour) {
    const detail =
      hours * hourly < homeMinimum
        ? estimateText.minimum(usd(homeMinimum))
        : `${formatHours(hours)} at ${usd(hourly)}/hr`;
    return { first: estimateText.waived, detail, firstShare: 0, restShare: total(rate, hours) };
  }
  const rest = (hours - 1) * hourly;
  const detail = rest ? `${formatHours(hours - 1)} at ${usd(hourly)}/hr = ${usd(rest)}` : '';
  return { first: estimateText.firstHour(usd(firstHour)), detail, firstShare: firstHour, restShare: rest };
}
