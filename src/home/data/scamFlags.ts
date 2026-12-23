/** Why each warning sign matters. The index matches data-f in the practice email. */
export const scamFlags: string[] = [
  'The address is wrong. The bank is Coastline, but the mail comes from a look-alike domain with extra words.',
  'No name. Your bank knows who you are; a scammer sending thousands of these does not.',
  'A deadline. Panic stops people from checking. Real banks do not close accounts in two hours.',
  'The button hides its destination. Go to the bank yourself, by typing the address or using its app.',
  'Never read a sign-in code to anyone. That code is the last lock on the door.',
];

export interface MailLine {
  text: string;
  /** Index into scamFlags. Lines without one are harmless. */
  flag?: number;
  bold?: boolean;
  /** Drawn as the email's button. */
  fakeButton?: boolean;
}

export const mailHead: MailLine[] = [
  { text: 'To: you' },
  { text: 'From: Coastline Bank <alerts@coastline-secure-verify.example>', flag: 0 },
  { text: 'Subject: Your account', bold: true },
];

export const mailBody: MailLine[] = [
  { text: 'Dear valued customer,', flag: 1 },
  { text: 'We noticed a sign-in from a new device.' },
  { text: 'Your account will be permanently closed in 2 hours unless you act.', flag: 2 },
  { text: 'Verify my account', flag: 3, fakeButton: true },
  { text: 'When our agent calls, read them the 6-digit code we text you.', flag: 4 },
  { text: 'Coastline Bank customer care' },
];

export const scamStart = 'Start with who sent it.';

export const scamText = {
  reveal: 'Show me the rest',
  retry: 'Try again',
  harmless: 'That part is harmless on its own. Keep looking.',
  allFound: ' That is all five.',
  done: 'That is all five. Send this page to someone who would have clicked.',
};
