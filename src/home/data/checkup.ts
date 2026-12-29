import type { Mode } from './site';

export interface Check {
  question: string;
  weight: number;
  /** Advice shown, and copied to the ticket, when this is not yet true. */
  fix: string;
}

const shared: Check[] = [
  {
    question: 'Two-step sign-in is on for my email',
    weight: 20,
    fix: 'Turn on two-step sign-in for email. It protects every account that resets through it.',
  },
  { question: 'I use a password manager', weight: 15, fix: 'Move passwords into a manager and stop reusing them.' },
  {
    question: 'I have a backup, and I have restored from it',
    weight: 20,
    fix: 'Set up a backup, then test a restore.',
  },
  { question: 'Updates install by themselves', weight: 10, fix: 'Turn on automatic updates everywhere.' },
  {
    question: 'Old phones, laptops and people no longer have access',
    weight: 10,
    fix: 'Sign out old devices and close old accounts.',
  },
  {
    question: 'I changed the default Wi-Fi password',
    weight: 10,
    fix: 'Change the router password and add a guest network.',
  },
  {
    question: 'I know who to call about a suspicious message',
    weight: 5,
    fix: 'Pick one person to call before you click. We are happy to be that person.',
  },
];

const extra: Record<Mode, Check> = {
  home: {
    question: 'My account recovery phone and email are current',
    weight: 10,
    fix: 'Update your recovery phone and email, so you can get back in.',
  },
  business: {
    question: 'We confirm payment changes by phone',
    weight: 10,
    fix: 'Confirm every bank-detail change by phone, using a number you already have.',
  },
};

export const checksFor = (mode: Mode): Check[] => [...shared, extra[mode]];

/**
 * The number an answer is stored under. The shared questions use their position; the last question is a
 * different one in each mode, so each gets its own number and an answer to one never counts for the other.
 */
export const checkId = (mode: Mode, position: number): number =>
  position === shared.length && mode === 'business' ? position + 1 : position;

/** Answers (see checkId) that start switched on, as an example. */
export const exampleChecked = [3, 5, 6];

/** What is left to do, heaviest first, and the score out of 100. */
export function scoreChecks(mode: Mode, checked: number[]) {
  const gaps = checksFor(mode)
    .filter((_, i) => !checked.includes(checkId(mode, i)))
    .sort((a, b) => b.weight - a.weight);
  return { gaps, score: 100 - gaps.reduce((sum, c) => sum + c.weight, 0) };
}

export const checkupText = {
  fixFirst: 'Fix these first',
  nothing: 'Nothing left on this list',
  add: 'Add these gaps to my ticket',
  added: 'Gaps on your ticket',
};
