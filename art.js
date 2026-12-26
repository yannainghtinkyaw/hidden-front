// All drawings are made here as SVG. One square of the map is 40 units.
import { BUILDINGS } from './engine.js';

export const COL = {
  human: { c: '#3d7bd0', d: '#1f4a87', l: '#a9cdf7', p: '#8f9087', e: '#5f6059', g: '#ffd75e' },
  robot: { c: '#dd5f22', d: '#7e2f0d', l: '#ffc09a', p: '#575c63', e: '#30343a', g: '#ff4a3a' },
  alien: { c: '#7b4cc9', d: '#432480', l: '#cdb2ff', p: '#3f6b4a', e: '#223f2c', g: '#a6f04e' },
};
const R = (x, y, w, h, f, r = 0, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" rx="${r}" ${o}/>`;
const C = (x, y, r, f, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}/>`;
const E = (x, y, a, b, f, o = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${o}/>`;
const P = (d, f, o = '') => `<path d="${d}" fill="${f}" ${o}/>`;
const L = (d, s, w = 2) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round"/>`;
const cham = (x, y, w, h, k) => `M${x + k} ${y}h${w - 2 * k}l${k} ${k}v${h - 2 * k}l${-k} ${k}h${-(w - 2 * k)}l${-k} ${-k}v${-(h - 2 * k)}z`;

function plate(f, W, H, wet) { // ground under the building
  const q = COL[f];
  if (wet) return '';
  if (f === 'human') return R(2, 2, W - 4, H - 4, q.e, 3) + R(2, 2, W - 4, H - 6, q.p, 3) + L(`M5 ${H - 7}H${W - 5}`, '#ffffff55', 1);
  if (f === 'robot') return P(cham(1.5, 1.5, W - 3, H - 3, 7), q.e) + P(cham(3, 3, W - 6, H - 8, 6), q.p) + [[8, 8], [W - 8, 8], [8, H - 10], [W - 8, H - 10]].map(([x, y]) => C(x, y, 1.4, '#c9ced4')).join('');
  return P(`M${W * .12} ${H * .1}Q${W * .5} ${-H * .04} ${W * .9} ${H * .12}Q${W * 1.02} ${H * .5} ${W * .9} ${H * .9}Q${W * .5} ${H * 1.05} ${W * .1} ${H * .9}Q${-W * .02} ${H * .5} ${W * .12} ${H * .1}Z`, q.e) + E(W / 2, H / 2 - 1, W * .42, H * .38, q.p);
}
function mass(f, x, y, w, h) { // one raised block, dome or bunker
  const q = COL[f], s = Math.min(6, h * .25);
  if (f === 'human') return R(x + 2, y + 3, w, h, '#0004', 2) + R(x, y, w, h, q.d, 2) + R(x, y, w, h - s, q.c, 2) + R(x, y, w, (h - s) / 2, q.l, 2, 'opacity=".45"') + [...Array(Math.max(1, Math.floor(w / 9)))].map((_, i) => R(x + 3 + i * 9, y + h - s + 1, 4, s - 2, q.g)).join('');
  if (f === 'robot') return P(cham(x + 2, y + 3, w, h, 4), '#0005') + P(cham(x, y, w, h, 4), q.d) + P(cham(x + 1, y + 1, w - 2, h - s - 1, 4), q.c) + [0, 1, 2].map(i => R(x + w * .25, y + (h - s) * (.28 + i * .2), w * .5, 1.8, q.d)).join('') + C(x + w - 5, y + h - 4, 1.8, q.g);
  return E(x + w / 2 + 2, y + h / 2 + 3, w / 2, h / 2, '#0005') + E(x + w / 2, y + h / 2, w / 2, h / 2, q.d) + E(x + w / 2, y + h * .42, w * .44, h * .4, q.c) + E(x + w * .4, y + h * .3, w * .18, h * .13, q.l, 'opacity=".8"') + C(x + w * .3, y + h * .72, 1.8, q.g) + C(x + w * .52, y + h * .8, 1.8, q.g) + C(x + w * .73, y + h * .7, 1.8, q.g);
}

// ---- units, each drawn in a 40x40 box ----
export function unitArt(k, f) {
  const q = COL[f], A = {
    human: {
      inf: () => E(20, 35, 9, 2.5, '#0004') + R(15, 24, 4, 10, '#2c3138', 1) + R(21, 24, 4, 10, '#2c3138', 1) + R(13, 13, 14, 13, q.c, 3) + C(20, 9, 5, '#e6b48c') + P('M14 9a6 6 0 0 1 12 0z', q.d) + R(22, 17, 14, 2.6, '#22262b', 1),
      elite: () => E(20, 35, 9, 2.5, '#0004') + R(15, 24, 4, 10, '#2c3138', 1) + R(21, 24, 4, 10, '#2c3138', 1) + R(12, 13, 16, 13, q.d, 3) + C(20, 9, 5, '#e6b48c') + P('M14 9a6 6 0 0 1 12 0z', q.g) + R(6, 12, 28, 5, '#4d5a48', 2) + P('M34 11l5 3.5-5 3.5z', '#d9402f'),
      tank: () => E(20, 33, 17, 3, '#0004') + R(3, 21, 34, 11, '#2a2e33', 5) + [9, 16, 24, 31].map(x => C(x, 26.5, 3, '#6a7078')).join('') + P('M5 21l4-6h23l4 6z', q.c) + R(13, 9, 14, 8, q.d, 3) + R(25, 11, 14, 3, q.d, 1),
      air: () => P('M20 2l3 10 15 9v4l-15-4-1 10 4 4v2l-6-2-6 2v-2l4-4-1-10-15 4v-4l15-9z', q.c) + P('M20 2l3 10-3 22-3-22z', q.l) + C(20, 12, 2, '#1c2a3a'),
      ship: () => P('M2 24h36l-6 10H8z', q.d) + R(8, 20, 24, 4, q.c) + R(15, 11, 10, 9, q.l, 1) + R(19, 4, 2, 7, '#dfe5ea') + R(26, 17, 11, 2, '#2a2e33') + R(4, 17, 9, 2, '#2a2e33') + L('M1 36q5-3 10 0t10 0 10 0 8 0', '#ffffff99', 1.5),
    },
    robot: {
      inf: () => E(20, 35, 11, 2.5, '#0004') + L('M14 22L7 34M26 22l7 12M17 23l-2 11M23 23l2 11', '#3a3f46', 2.6) + P(cham(10, 9, 20, 15, 4), q.c) + R(13, 13, 14, 4, '#1d2024', 2) + C(23, 15, 1.8, q.g) + R(28, 17, 9, 2.6, '#3a3f46'),
      elite: () => E(20, 35, 11, 2.5, '#0004') + R(12, 24, 5, 11, '#3a3f46') + R(23, 24, 5, 11, '#3a3f46') + P(cham(9, 11, 22, 15, 4), q.d) + P(cham(14, 3, 12, 9, 3), q.c) + R(16, 6, 8, 2.4, q.g) + R(4, 14, 33, 4, '#aeb5bd', 1) + R(4, 15.5, 33, 1, '#6fe0ff'),
      tank: () => E(20, 36, 15, 2.5, '#0004') + L('M12 22L6 28l2 7M28 22l6 6-2 7', '#3a3f46', 4.5) + P(cham(8, 8, 24, 17, 5), q.c) + P(cham(12, 11, 16, 8, 3), '#22262b') + R(14, 14, 12, 2, q.g) + R(0, 11, 9, 5, '#767d86', 1) + R(31, 11, 9, 5, '#767d86', 1),
      air: () => L('M9 10l22 18M31 10L9 28', '#3a3f46', 3) + [[9, 10], [31, 10], [9, 28], [31, 28]].map(([x, y]) => E(x, y, 8, 3, '#dfe5ea', 'opacity=".7"') + C(x, y, 2, q.d)).join('') + P(cham(12, 12, 16, 14, 4), q.c) + C(20, 19, 3.4, '#1d2024') + C(20, 19, 1.8, q.g),
      ship: () => P('M1 22h38l-4 12H5z', '#4c5259') + P('M1 22h38l-1 3H2z', q.c) + P(cham(12, 10, 16, 12, 3), q.d) + R(15, 13, 10, 2, q.g) + R(27, 15, 12, 3, '#aeb5bd') + R(1, 15, 12, 3, '#aeb5bd') + L('M1 36q5-3 10 0t10 0 10 0 8 0', '#ffffff99', 1.5),
    },
    alien: {
      inf: () => E(20, 34, 12, 2.5, '#0004') + L('M12 22Q4 20 5 33M28 22q8-2 7 11M15 25q-4 2-4 9M25 25q4 2 4 9', q.d, 2.6) + E(20, 19, 11, 8, q.c) + E(17, 15, 4, 2, q.l) + C(15, 20, 2, q.g) + C(20, 22, 2, q.g) + C(25, 20, 2, q.g),
      elite: () => E(20, 35, 8, 2.5, '#0004') + P('M13 35q1-16 7-18 6 2 7 18z', q.d) + E(20, 11, 8, 9, q.c) + E(16.5, 12, 2, 3.2, q.g, 'transform="rotate(20 16.5 12)"') + E(23.5, 12, 2, 3.2, q.g, 'transform="rotate(-20 23.5 12)"') + L('M32 34L34 6', q.l, 2) + C(34, 6, 3.4, q.g),
      tank: () => E(20, 36, 15, 2.5, '#0004') + L('M14 16Q3 20 5 35M26 16q11 4 9 19M20 18v17', q.d, 3.4) + E(20, 13, 14, 9, q.c) + E(16, 8.5, 6, 2.6, q.l) + C(20, 15, 4, '#1c1030') + C(20, 15, 2.2, q.g),
      air: () => E(20, 32, 11, 2.4, '#0003') + E(20, 21, 18, 7, q.d) + E(20, 19, 18, 6, q.c) + E(20, 14, 8, 7, q.g, 'opacity=".85"') + E(17, 11, 2.5, 2, '#fff', 'opacity=".8"') + [6, 13, 20, 27, 34].map(x => C(x, 21, 1.5, q.g)).join(''),
      ship: () => P('M2 25Q8 10 24 12q12 2 14 12-6 10-18 10T2 25z', q.c) + P('M2 25q16 6 36-1-6 10-18 10T2 25z', q.d) + P('M14 13l4-9 6 8z', q.d) + C(30, 19, 2.6, q.g) + L('M8 22q4 2 8 0t8 0', q.l, 1.6) + L('M1 36q5-3 10 0t10 0 10 0 8 0', '#ffffff99', 1.5),
    },
  };
  return A[f][k]();
}
const mini = (k, f, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${unitArt(k, f)}</g>`;

const DRAW = {
  hq: (f, q) => mass(f, 8, 12, 30, 58) + mass(f, 42, 34, 30, 36) + (f === 'human'
    ? C(57, 20, 11, q.e) + C(57, 20, 9, '#d9dcd6') + P('M53 15v10M61 15v10M53 20h8', 'none', `stroke="${q.c}" stroke-width="2.6"`) + L('M23 14V3', '#dfe5ea', 2) + P('M24 3h10l-3 3 3 3H24z', '#d9402f')
    : f === 'robot' ? C(57, 21, 12, q.e) + C(57, 21, 8, '#1d2024') + C(57, 21, 5, q.g) + C(55.5, 19, 1.6, '#fff') + L('M17 14V4M29 14V7', '#c9ced4', 2) + C(17, 4, 2, q.g)
      : P('M57 5q9 9 5 26H52q-4-17 5-26z', q.g) + P('M57 5q3 12 1 26h-6q-4-17 5-26z', '#fff', 'opacity=".35"') + L('M12 16Q4 8 9 3M34 15q8-6 5-12', q.l, 3)),
  ref: (f, q) => mass(f, 7, 8, 30, 23) + (f === 'alien'
    ? [[46, 30, 14], [56, 32, 22], [67, 30, 16]].map(([x, y, h]) => P(`M${x - 5} ${y}l5 ${-h} 5 ${h}z`, q.g) + P(`M${x - 5} ${y}l5 ${-h}v${h}z`, '#fff', 'opacity=".4"')).join('')
    : C(51, 20, 9, q.e) + C(51, 19, 8, '#d3b04a') + C(51, 19, 4, '#f3da86') + C(68, 20, 7, q.e) + C(68, 19, 6, '#d3b04a') + L('M37 26h30', '#c9ced4', 2)),
  bar: (f, q) => mass(f, 6, 7, 20, 12) + mass(f, 6, 22, 20, 12) + mass(f, 30, 7, 20, 12) + mini('inf', f, 48, 7, .72),
  arm: (f, q) => mass(f, 6, 7, 40, 26) + mini('elite', f, 47, 5, .76) + P('M16 21l6-9 6 9z', q.g) + R(19, 20, 6, 4, q.g),
  tank: (f, q) => mass(f, 8, 8, 64, 34) + R(22, 30, 36, 13, '#1b1d20', 2) + [0, 1, 2].map(i => R(22, 31 + i * 4, 36, 1.4, q.g, 0, 'opacity=".5"')).join('') + mini('tank', f, 6, 41, .85) + mini('tank', f, 41, 41, .85),
  air: (f, q) => R(30, 10, 84, 20, '#33363a', f === 'alien' ? 10 : 2) + [0, 1, 2, 3, 4].map(i => R(36 + i * 15, 19, 8, 2, f === 'alien' ? q.g : '#f2efe4')).join('') + mass(f, 6, 7, 21, 25) + mini('air', f, 40, 4, .8) + mini('air', f, 78, 4, .8),
  ship: (f, q) => R(3, 4, 114, 9, f === 'alien' ? q.e : '#7b6a52', 3) + R(3, 4, 10, 32, f === 'alien' ? q.e : '#7b6a52', 3) + R(107, 4, 10, 32, f === 'alien' ? q.e : '#7b6a52', 3) + mass(f, 14, 3, 26, 17) + mini('ship', f, 44, 1, .95) + L('M100 12V2H82v7', q.g, 2),
  tur: (f, q) => C(20, 20, 13, q.e) + (f === 'alien' ? P('M20 3q9 11 5 24H15Q11 14 20 3z', q.c) + C(20, 12, 4, q.g) : C(20, 21, 9, q.c) + R(17, 2, 3, 17, '#22262b') + R(21, 2, 3, 17, '#22262b') + C(20, 21, 4, q.d) + C(20, 21, 1.8, q.g)),
  aa: (f, q) => C(20, 20, 14, q.e) + (f === 'alien' ? E(20, 20, 12, 8, '#f3ecff') + C(20, 20, 6, q.c) + C(20, 20, 3, '#150a26') + C(18, 18, 1.4, '#fff') : P(cham(8, 14, 24, 16, 3), q.c) + [10, 17, 24].map(x => R(x, 7, 5, 16, '#e8e6de', 1) + P(`M${x} 8l2.5-6 2.5 6z`, '#d9402f')).join('')),
  uni: (f, q) => f === 'human' ? R(17, 18, 6, 17, q.d) + P('M6 6q4 20 26 18z', '#e4e8ea') + P('M6 6q10 6 26 18Q10 26 6 6z', q.c) + L('M18 16L28 6', '#e4e8ea', 2) + C(28, 6, 2.6, '#d9402f')
    : f === 'robot' ? [...Array(8)].map((_, i) => R(17.5, 3, 5, 34, q.c, 1, `transform="rotate(${i * 22.5} 20 20)"`)).join('') + C(20, 20, 12, q.d) + C(20, 20, 6, '#1d2024') + C(20, 20, 3, q.g)
      : P('M15 34L18 5h4l3 29z', q.d) + P('M18 5h4l1 12h-6z', q.g) + E(20, 34, 11, 3, q.d) + C(20, 4, 3, '#fff'),
};
// Inner drawing of a building at its normal size, or turned when rot is true.
export function buildArt(k, f, rot) {
  const B = BUILDINGS[k], W = B.w * 40, H = B.h * 40, g = plate(f, W, H, B.water) + DRAW[k](f, COL[f]);
  return rot ? `<g transform="translate(${H} 0) rotate(90)">${g}</g>` : g;
}
export function svg(inner, w = 40, h = 40, cls = '') { return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${inner}</svg>`; }

// Map ground: 8x8 squares, land on top and sea below. Same seed gives the same map.
export function terrain(night) {
  let r = 7; const n = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const T = night ? { a: '#5c4a45', b: '#554440', t: '#463734', s: '#234a50', s2: '#2d5b61', f: '#7b6257', k: '#3b2d2b' }
    : { a: '#d6b176', b: '#cda76b', t: '#b58d52', s: '#2f8188', s2: '#46a0a4', f: '#efdcae', k: '#6f7f3f' };
  let g = R(0, 0, 320, 320, T.a);
  for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) g += R(x * 40, y * 40, 40, 40, T.b);
  for (let i = 0; i < 46; i++) { const x = n() * 320, y = n() * 232; g += E(x, y, 2 + n() * 5, 1 + n() * 2, T.t, 'opacity=".55"'); }
  for (let i = 0; i < 16; i++) { const x = n() * 320, y = n() * 225; g += C(x, y, 3, T.k) + C(x + 4, y + 1, 2.4, T.k) + C(x + 1, y - 3, 2.2, T.k); }
  g += P('M0 238q20-7 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V320H0z', T.f) + P('M0 243q20-7 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V320H0z', T.s);
  for (let i = 0; i < 18; i++) { const x = n() * 300, y = 254 + n() * 60; g += L(`M${x} ${y}q4-3 8 0t8 0`, T.s2, 1.6); }
  let l = ''; for (let i = 1; i < 8; i++) l += `M${i * 40} 0V320M0 ${i * 40}H320`;
  return g + `<path d="${l}" stroke="${night ? '#0006' : '#5b3d1a44'}" stroke-width="1"/>`;
}
