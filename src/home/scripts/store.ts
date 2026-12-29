// The one shared state. Each section script subscribes and redraws only its own DOM.
import type { RateKey } from '../data/rates';
import { defaultHours } from '../data/rates';
import { exampleChecked } from '../data/checkup';
import { minimumHours } from '../lib/pricing';
import type { ServiceKey } from '../data/services';
import type { Mode } from '../data/site';
import { audienceFor, type Audience } from '../data/contact';

export interface State {
  mode: Mode;
  /** Rooms fixed in each mode. */
  fixed: Record<Mode, number[]>;
  /** Room shown in the panel. */
  sel: number | null;
  cart: ServiceKey[];
  /** Positions of the checkup switches that are on. */
  chk: number[];
  /** Security gaps are on the ticket. */
  gaps: boolean;
  rate: RateKey;
  hrs: number;
  /** The estimate is on the ticket. */
  est: boolean;
  /** Warning signs found in the practice email. */
  hit: number[];
  name: string;
  email: string;
  phone: string;
  /** "Who is this for?". Follows Home/Business until the visitor picks one. */
  audience: Audience;
  audienceChosen: boolean;
  note: string;
}

const state: State = {
  mode: 'home',
  fixed: { home: [], business: [] },
  sel: null,
  cart: [],
  chk: [...exampleChecked],
  gaps: false,
  rate: 'home',
  hrs: defaultHours,
  est: false,
  hit: [],
  name: '',
  email: '',
  phone: '',
  audience: audienceFor('home'),
  audienceChosen: false,
  note: '',
};

type Listener = (state: Readonly<State>, changed: ReadonlySet<keyof State>) => void;
const listeners: Listener[] = [];

export const getState = (): Readonly<State> => state;
export const subscribe = (listener: Listener): void => void listeners.push(listener);

export function update(patch: Partial<State>): void {
  Object.assign(state, patch);
  const changed = new Set(Object.keys(patch) as (keyof State)[]);
  listeners.forEach((listener) => listener(state, changed));
}

/** Switching mode clears the room panel, and the price follows unless "After hours" was picked. */
export function setMode(mode: Mode): void {
  if (mode === state.mode) return;
  const rate = state.rate === 'urgent' ? 'urgent' : mode;
  update({
    mode,
    sel: null,
    rate,
    hrs: Math.max(state.hrs, minimumHours(rate)),
    ...(state.audienceChosen ? {} : { audience: audienceFor(mode) }),
  });
}
