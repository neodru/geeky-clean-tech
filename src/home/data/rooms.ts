import type { Mode } from './site';
import type { ServiceKey } from './services';

export interface Room {
  name: string;
  title: string;
  text: string;
  /** Service this room offers to add to the ticket. */
  service: ServiceKey;
}

export const rooms: Record<Mode, Room[]> = {
  home: [
    {
      name: 'Bedroom',
      title: 'Photos live only on the phone',
      text: 'One drop in the bay and ten years of pictures are gone. We set up automatic backup, then restore a few photos to prove it works.',
      service: 'backup',
    },
    {
      name: 'Office',
      title: 'A laptop that takes ten minutes to start',
      text: 'Usually a failing drive or a pile of startup programs, not old age. We test the parts first, so you only replace what is broken.',
      service: 'repair',
    },
    {
      name: 'Guest room',
      title: 'A pop-up says to call this number now',
      text: 'It is a scam, and it is good at frightening people. We remove it, check what was touched, and show everyone how to spot the next one.',
      service: 'security',
    },
    {
      name: 'Living room',
      title: 'Wi-Fi that dies on the couch',
      text: 'The router is hiding in the wrong spot. We map the signal, move or add access points, and lock down the network while we are at it.',
      service: 'network',
    },
    {
      name: 'Kitchen',
      title: 'The smart home forgot who you are',
      text: 'Lights, locks and speakers fell off after a router change. We reconnect them and write down how it all fits together.',
      service: 'home',
    },
    {
      name: 'Den',
      title: 'The printer is offline. Again.',
      text: 'We give it a fixed address, a clean driver and a stern talking to. Most printer calls are finished in a remote session.',
      service: 'remote',
    },
  ],
  business: [
    {
      name: 'Front desk',
      title: 'An invoice with new bank details',
      text: 'It looks like your vendor. It is not. We tighten email security and set a rule: payment changes get confirmed by phone.',
      service: 'security',
    },
    {
      name: 'Meetings',
      title: 'Every video call freezes at the good part',
      text: 'One overloaded access point is doing all the work. We plan coverage per room and keep guests off the business network.',
      service: 'network',
    },
    {
      name: 'Owner',
      title: 'A past employee can still sign in',
      text: 'We list every account, close what should be closed, and give you a written offboarding routine, so it never depends on memory.',
      service: 'business',
    },
    {
      name: 'Team desks',
      title: 'Five slow computers, five annoyed people',
      text: 'We test each machine, upgrade the ones worth keeping and tell you plainly which ones are not.',
      service: 'repair',
    },
    {
      name: 'Servers',
      title: 'Backups nobody has ever tested',
      text: 'A backup is a guess until you restore from it. We run the restore, time it, and hand you the result.',
      service: 'backup',
    },
    {
      name: 'Storefront',
      title: 'A website that is out of date',
      text: 'We design, host and maintain sites built to load fast and be found, including for local ranches and rental properties.',
      service: 'web',
    },
  ],
};

/** Split so the page without JavaScript can leave out the instruction. */
const hint = { tap: 'Tap a room to fix it.', city: 'The city lights up as you go.' };

export const houseText = {
  place: { home: 'house', business: 'office' } satisfies Record<Mode, string>,
  drawing: (place: string) => `Cutaway ${place} with six rooms`,
  wrong: (place: string) => `Six things are wrong in this ${place}`,
  tap: hint.tap,
  city: hint.city,
  hint: `${hint.tap} ${hint.city}`,
  count: (fixed: number, total: number) => `${fixed} of ${total} fixed`,
  allClear: 'All clear',
  again: 'Break it again',
  fixedLabel: (name: string) => `${name}: fixed`,
  brokenLabel: (name: string, title: string) => `${name}: needs help. ${title}`,
};
