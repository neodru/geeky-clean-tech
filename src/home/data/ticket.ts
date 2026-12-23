import { email } from './site';

export const ticketText = {
  empty: 'Nothing added yet. Fix a room or open a service above, or just describe the problem.',
  subject: 'Service request',
  gapsChip: 'Security gaps',
  estimateChip: (price: string) => `Estimate ${price}`,
  remove: (label: string) => `Remove ${label}`,
  copied: `Copied. Paste it into an email to ${email}, or a text message.`,
  copyBlocked: 'Copying is blocked here. Select the ticket text and copy it by hand.',
  /* lines of the ticket itself */
  forMode: (mode: string) => `For: ${mode}`,
  name: (name: string) => `Name: ${name || '(add your name)'}`,
  reply: (reply: string) => `Reach me: ${reply || '(phone or email)'}`,
  help: 'Help with:',
  unsure: 'Not sure yet',
  gaps: 'Security gaps:',
  estimate: (rate: string, time: string, price: string) => `Estimate viewed: ${rate}, ${time}, ${price} before parts`,
  details: 'Details:',
};
