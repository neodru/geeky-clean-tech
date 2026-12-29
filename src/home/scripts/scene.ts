// SVG drawing code, ported from reference/index.html. No DOM access, so it runs at build time and in the browser.
import type { Mode } from '../data/site';

/* ---- drawing kit: each room is 216 x 160, floor line at 146 ---- */
const r = (x: number, y: number, w: number, h: number, f: string, c = '', q = 2) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" ${f ? `fill="${f}"` : ''} class="${c}"/>`;
const p = (d: string, f: string, c = '') => `<path d="${d}" ${f ? `fill="${f}"` : ''} class="${c}"/>`;
const o = (x: number, y: number, q: number, f: string) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}"/>`;
const D = '#0b1222',
  W = '#5b3a2c';
const lamp = (x: number) =>
  p(`M${x - 14} 32 L${x - 62} 146 H${x + 62} L${x + 14} 32Z`, '', 'glow') +
  r(x - 1, 0, 2, 20, D) +
  p(`M${x - 16} 33q3-15 16-15t16 15z`, '#22304e');
const desk = (x: number, w: number) => r(x, 102, w, 7, W) + r(x + 5, 109, 5, 37, W) + r(x + w - 10, 109, 5, 37, W);
const mon = (x: number, y: number, w: number, h: number) =>
  r(x + w / 2 - 3, y + h, 6, 10, D) +
  r(x + w / 2 - 12, y + h + 8, 24, 4, D) +
  r(x, y, w, h, D, '', 3) +
  r(x + 4, y + 4, w - 8, h - 8, '', 'scr');
const lap = (x: number) =>
  r(x + 4, 76, 40, 26, D, '', 3) + r(x + 7, 79, 34, 20, '', 'scr') + r(x, 99, 48, 4, '#93a4c2');
const man = (x: number, y: number, s: string, h = '#3a2418', k = '#c98f69') =>
  p(`M${x - 17} ${y + 52}V${y + 30}q0-15 17-15t17 15v22z`, s) +
  o(x, y, 12, k) +
  p(`M${x - 13} ${y}q-1-15 13-15t13 13q-9-1-13-6q-5 7-13 8z`, h);
const chair = (x: number) =>
  r(x - 13, 96, 26, 30, '#22304e', '', 6) + r(x - 2, 124, 4, 16, D) + r(x - 12, 140, 24, 5, D);
const plant = (x: number, y = 146) =>
  p(`M${x} ${y - 20}q-22-14-18-34q16 6 18 30q0-32 12-42q12 20-8 46z`, '#2f8f6b') +
  p(`M${x - 10} ${y - 22}h20l-3 22h-14z`, '#b65a3c');
const pic = (x: number, y: number, w: number, h: number, f: string) =>
  r(x, y, w, h, '#f1e4cf') + r(x + 4, y + 4, w - 8, h - 8, f);

// Room artwork, in the same order as the rooms in src/data/rooms.ts.
const art: Record<Mode, string[]> = {
  home: [
    lamp(160) +
      pic(26, 44, 46, 32, '#3d6ea8') +
      r(10, 84, 8, 62, W) +
      r(14, 110, 120, 24, '#e8edf6', '', 5) +
      p('M46 110h80q8 0 8 9v17H46z', '#3f63a8') +
      r(18, 102, 32, 13, '#fff', '', 5) +
      r(14, 134, 5, 12, W) +
      r(128, 134, 5, 12, W) +
      r(156, 108, 38, 38, W) +
      r(167, 82, 16, 27, D, '', 3) +
      r(169, 85, 12, 20, '', 'scr'),
    lamp(142) +
      r(14, 52, 52, 5, W) +
      r(18, 32, 8, 20, '#c44f45') +
      r(28, 28, 8, 24, '#e0b354') +
      r(38, 34, 8, 18, '#4d8d9a') +
      r(48, 30, 8, 22, '#e8edf6') +
      man(74, 82, '#d8674e') +
      chair(74) +
      desk(86, 112) +
      lap(104) +
      r(168, 90, 11, 12, '#e8edf6', '', 3),
    lamp(108) +
      plant(196) +
      p('M36 146V92q0-14 16-14h26q16 0 16 14v54z', '#7a4b8f') +
      man(66, 72, '#e9c46a', '#e8edf6', '#dba57f') +
      r(26, 112, 14, 34, '#653c78', '', 5) +
      r(90, 112, 14, 34, '#653c78', '', 5) +
      r(112, 72, 56, 40, D, '', 4) +
      r(116, 76, 48, 32, '', 'scr') +
      r(136, 112, 6, 30, D) +
      r(124, 141, 30, 5, D),
    lamp(66) +
      r(116, 46, 86, 54, D, '', 3) +
      r(120, 50, 78, 46, '', 'scr') +
      r(108, 118, 100, 28, W) +
      r(114, 124, 40, 16, '#452b20') +
      r(162, 124, 40, 16, '#452b20') +
      p('M10 146v-34q0-9 9-9t9 9v4h54v-4q0-9 9-9t9 9v34z', '#b65a3c') +
      man(54, 80, '#4d8d9a') +
      r(22, 116, 66, 18, '#cf7452', '', 5),
    lamp(108) +
      r(10, 40, 44, 106, '#dfe6f0', '', 4) +
      r(10, 80, 44, 2, '#93a4c2') +
      r(46, 54, 3, 18, '#93a4c2') +
      r(46, 88, 3, 26, '#93a4c2') +
      r(62, 106, 144, 40, '#e8edf6') +
      r(60, 100, 148, 7, W) +
      r(108, 112, 2, 30, '#b9c6da') +
      r(156, 112, 2, 30, '#b9c6da') +
      r(70, 82, 26, 18, '#c44f45', '', 5) +
      r(166, 72, 26, 28, D, '', 6) +
      r(170, 76, 18, 13, '', 'scr') +
      r(142, 36, 62, 26, '#8ba0c4'),
    lamp(150) +
      r(12, 34, 58, 112, W) +
      [46, 74, 102]
        .map(
          (y, i) =>
            r(17, y, 48, 22, '#2c1b14') +
            r(20, y + 4, 7, 18, '#4d8d9a') +
            r(29, y + 6, 7, 16, '#e0b354') +
            r(38 + i * 3, y + 3, 8, 19, '#c44f45')
        )
        .join('') +
      desk(88, 116) +
      r(110, 70, 66, 32, '#c9d3e2', '', 5) +
      r(120, 58, 46, 14, '#fff') +
      r(118, 82, 28, 10, '', 'scr') +
      r(116, 97, 54, 6, '#fff'),
  ],
  business: [
    lamp(150) +
      plant(24) +
      man(94, 74, '#d8674e') +
      r(48, 100, 142, 46, '#24365c', '', 4) +
      r(44, 94, 150, 8, '#e8edf6') +
      mon(122, 58, 48, 28),
    lamp(108) +
      r(58, 34, 100, 48, D, '', 3) +
      r(62, 38, 92, 40, '', 'scr') +
      man(38, 82, '#e9c46a') +
      man(178, 82, '#4d8d9a', '#17110e') +
      r(26, 112, 164, 8, '#e8edf6') +
      r(98, 120, 20, 26, D),
    lamp(150) +
      pic(20, 38, 56, 38, '#e08b62') +
      r(76, 78, 42, 60, '#17243f', '', 9) +
      man(97, 72, '#e8edf6') +
      desk(62, 142) +
      mon(136, 58, 54, 34),
    lamp(108) +
      man(38, 78, '#d8674e') +
      chair(38) +
      man(140, 78, '#7a4b8f', '#17110e') +
      chair(140) +
      desk(48, 62) +
      desk(150, 60) +
      mon(58, 66, 42, 26) +
      mon(160, 66, 42, 26),
    lamp(170) +
      [14, 78]
        .map(
          (x) =>
            r(x, 34, 56, 112, D, '', 3) +
            [42, 60, 78, 96, 114]
              .map(
                (y) =>
                  r(x + 5, y, 46, 13, '#22304e') +
                  r(x + 9, y + 4, 12, 5, '', 'scr') +
                  o(x + 44, y + 6.5, 2.5, '#93a4c2')
              )
              .join('')
        )
        .join('') +
      man(172, 88, '#22a6bd') +
      r(160, 120, 24, 26, '#22304e'),
    lamp(60) +
      r(112, 30, 92, 68, D, '', 4) +
      r(116, 34, 84, 60, '', 'scr') +
      r(122, 40, 34, 5, '#ffffffb0') +
      r(122, 50, 72, 20, '#ffffff70') +
      r(122, 76, 20, 12, '#ffffffb0') +
      r(147, 76, 20, 12, '#ffffffb0') +
      r(172, 76, 20, 12, '#ffffffb0') +
      desk(104, 106) +
      man(60, 92, '#e0b354') +
      chair(60),
  ],
};

/** Contents of the #sky svg (viewBox 0 0 1400 760): stars, moon and skyline. The seed makes it repeatable. */
export function sky(): string {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let g = '';
  for (let i = 0; i < 90; i++)
    g += `<circle cx="${(rnd() * 1400) | 0}" cy="${(rnd() * 380) | 0}" r="${(rnd() * 1.3 + 0.5).toFixed(1)}" fill="#dbe8ff" opacity="${(rnd() * 0.6 + 0.25).toFixed(2)}"/>`;
  g += `<path class="moon" d="M1010 84a46 46 0 1 0 36 66a38 38 0 0 1-36-66z" fill="#ffeccb"/>`;
  const panes = ['', '', '', '', '', ''];
  let x = 0,
    n = 0;
  while (x < 1400) {
    const w = (44 + rnd() * 56) | 0,
      h = (90 + rnd() * 190) | 0,
      y = 650 - h;
    g += r(x, y, w, h + 20, '#122347', '', 0);
    for (let a = y + 12; a < 630; a += 20)
      for (let b = x + 8; b < x + w - 10; b += 15) if (rnd() > 0.45) panes[n++ % 6] += `M${b} ${a}h7v10h-7z`;
    x += w + 4;
  }
  // The windows light up in six groups, so each group is one path of small rectangles, not a few hundred elements.
  g += panes.map((d, k) => `<path class="pane" data-n="${k}" d="${d}"/>`).join('');
  g += r(0, 650, 1400, 110, '#0c1a33', '', 0);
  return g;
}

const palm = (x: number, h: number, s: number) =>
  `<path d="M${x} 516q${s * 14} ${-h / 2} ${s * 4} ${-h}" stroke="#2a1d1f" stroke-width="9" fill="none"/>` +
  [
    [-58, 14],
    [-46, -22],
    [-10, -40],
    [30, -34],
    [56, -6],
    [48, 26],
  ]
    .map(
      ([a, b]) =>
        `<path d="M${x + s * 4} ${516 - h}q${a * 0.5} ${b - 24} ${a} ${b + 8}q${-a * 0.35} ${-14} ${-a} ${-b - 8}" fill="#12382f"/>`
    )
    .join('');

/** Top left corner of room i inside the 760 x 560 house drawing. */
export const roomPosition = (i: number) => ({ x: 48 + (i % 3) * 224, y: 170 + Math.floor(i / 3) * 168 });

/** Contents of the house svg (viewBox 0 0 760 560). */
export function house(mode: Mode, fixed: number[] = []): string {
  const b = mode === 'business';
  return (
    `${palm(22, 250, 1)}${palm(738, 200, -1)}` +
    (b
      ? r(28, 134, 704, 30, '#1b2a4a', '', 3) +
        r(28, 134, 704, 6, '#4d679c') +
        r(250, 82, 260, 52, '#0b1222', '', 5) +
        `<text x="380" y="116" text-anchor="middle" font-family="Space Grotesk,sans-serif" font-weight="700" font-size="25" fill="#22d3ee">Open for business</text>` +
        r(590, 104, 70, 30, '#33466e') +
        r(600, 110, 50, 4, '#0b1222') +
        r(600, 119, 50, 4, '#0b1222')
      : r(560, 56, 44, 80, '#7d3f33') +
        r(554, 50, 56, 10, '#a2574a') +
        p('M8 166 380 32 752 166Z', '#7a3a37') +
        p('M380 32 752 166H700L380 50Z', '#582829') +
        p('M8 166 380 32 392 37 44 166Z', '#a9564b') +
        o(380, 112, 24, '#0b1222') +
        `<circle cx="380" cy="112" r="17" class="pane ${fixed.length > 5 ? 'lit' : ''}"/>` +
        r(378, 95, 4, 34, '#0b1222') +
        r(363, 110, 34, 4, '#0b1222')) +
    r(40, 160, 680, 350, b ? '#33466e' : '#e6d3ba', '', 0) +
    art[mode]
      .map((drawing, i) => {
        const { x, y } = roomPosition(i);
        return `<svg x="${x}" y="${y}" width="216" height="160" viewBox="0 0 216 160"><g data-r="${i}" class="${fixed.includes(i) ? 'on' : ''}">${r(0, 0, 216, 160, '', 'wall', 0)}${drawing}${r(0, 146, 216, 14, b ? '#1c2a48' : '#4a2d22', '', 0)}</g></svg>`;
      })
      .join('') +
    r(0, 508, 760, 52, '#0a1428', '', 0) +
    r(0, 508, 760, 5, '#2f8f6b', '', 0) +
    p('M330 513h100l50 47H280z', '#33415f')
  );
}
