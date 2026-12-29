export type RateKey = 'home' | 'business' | 'urgent';

export interface Rate {
  label: string;
  /** Flat first hour in dollars. 0 means billed by the step from the start. */
  firstHour: number;
  hourly: number;
  note: string;
}

export const rates: Record<RateKey, Rate> = {
  home: {
    label: 'Home',
    firstHour: 0,
    hourly: 155,
    note: 'The $80 diagnostic is waived with every repair. Decide not to repair, and $80 is all you pay. Minimum repair charge is $80.',
  },
  business: {
    label: 'Business',
    firstHour: 175,
    hourly: 155,
    note: 'The $175 first hour includes the diagnosis and is billed even if you stop there. Time after that is $155 an hour.',
  },
  urgent: {
    label: 'After hours',
    firstHour: 250,
    hourly: 200,
    note: 'For incidents that cannot wait until morning.',
  },
};

export const homeMinimum = 80;
export const partsNote = 'Parts are extra.';
export const defaultHours = 2;

export const packages = [
  { price: '$435+', label: 'Monthly technology concierge, per month' },
  { price: '$1,500', label: 'Landing page' },
  { price: '$3,500', label: 'Small business website' },
  { price: '$6,500', label: 'Business website' },
  { price: '$150', label: 'Website care, per site each month' },
];

export const estimateText = {
  add: 'Add estimate to my ticket',
  added: 'Estimate on your ticket',
  waived: 'Diagnostic waived with repair',
  minimum: (price: string) => `Minimum repair charge ${price}`,
  firstHour: (price: string) => `First hour ${price}`,
};
