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
  forAudience: (audience: string) => `For: ${audience}`,
  name: (name: string) => `Name: ${name || '(add your name)'}`,
  email: (email: string) => `Email: ${email || '(add your email)'}`,
  phone: (phone: string) => `Phone: ${phone}`,
  help: 'Help with:',
  unsure: 'Not sure yet',
  gaps: 'Security gaps:',
  estimate: (rate: string, time: string, price: string) => `Estimate viewed: ${rate}, ${time}, ${price} before parts`,
  details: 'Details:',
};

// DRAFT: needs Dru's approval (every string in this block is new copy for the send form).
export const sendText = {
  heading: 'Your ticket is already half written',
  lead: 'Everything you added on this page lands here. Add the details, then send it, or email it or read it out when you call.',
  name: 'Your name',
  email: 'Email',
  phone: 'Phone (optional)',
  audience: 'Who is this for?',
  details: "What's going on?",
  detailsHint: "When it started, what you've tried",
  send: 'Send my request',
  sending: 'Sending…',
  backup: (email: string, phone: string) =>
    `Prefer not to send it here? Open it in your email or copy it, and send it to ${email}. Or call ${phone}.`,
  noJs: 'The ticket builder needs JavaScript.',
  noJsLink: 'Open the contact form',
  // The success line is the contact page's own, so the two forms answer the same way.
  sent: 'Thanks! Your request is in. We typically respond the same business day.',
  failed: 'Sorry, your request could not be sent.',
  offline: 'We could not reach the server. Check your connection and try again.',
  verifying: 'The security check is still loading. Give it a moment and press send again.',
  verifyFailed: 'The security check could not load.',
  tooLong: (length: number, limit: number) =>
    `Your ticket is ${length.toLocaleString('en-US')} characters, and the limit is ${limit.toLocaleString('en-US')}. Shorten the details, or take something off the ticket.`,
  /** Every error ends with this, the number as a link. */
  callInstead: 'You can also call',
};
