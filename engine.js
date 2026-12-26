// Hidden Front: game rules. Runs in the browser (practice) and on the server (online).
// Change numbers here to rebalance the game; both sides use this same file.

export const W = 8, H = 8, LAND = 6; // rows 0-5 are land, rows 6-7 are water
export const SETUP_SECS = 150, TURN_SECS = 90, UNIT_CAP = 10, ENERGY_CAP = 10;

export const FACTIONS = {
  human: {
    name: 'Human', tag: 'Steady defenders',
    perk: 'Engineers repair every building by 2 each turn. Defenses cost 80 less.',
    hp: 1.05, shield: 0, spells: ['scan', 'strike', 'nuke'],
    b: { hq: 'Command Center', ref: 'Supply Depot', bar: 'Human Camp', arm: 'Armory', tank: 'Tank Camp', air: 'Airfield', ship: 'Shipyard', tur: 'Gun Turret', aa: 'Missile Site', uni: 'Radar Tower' },
    u: { inf: 'Rifleman', elite: 'Rocket Trooper', tank: 'Battle Tank', air: 'Bomber', ship: 'Destroyer' },
    uni: 'Scouts 3 random enemy squares at the start of each turn.',
  },
  robot: {
    name: 'Robot', tag: 'Heavy armor',
    perk: 'Buildings have 10% more health, units have +1. Get back 40% of the cost of lost units.',
    hp: 1.1, shield: 0, spells: ['emp', 'nano', 'laser'],
    b: { hq: 'Core Mainframe', ref: 'Scrap Smelter', bar: 'Drone Bay', arm: 'Weapon Forge', tank: 'Mech Factory', air: 'Rotor Pad', ship: 'Hull Foundry', tur: 'Sentry Gun', aa: 'Flak Array', uni: 'Assembler' },
    u: { inf: 'Walker Drone', elite: 'Rail Unit', tank: 'Siege Mech', air: 'Rotor Drone', ship: 'Iron Barge' },
    uni: 'Builds 1 free Walker Drone each turn.',
  },
  alien: {
    name: 'Alien', tag: 'Shields and tricks',
    perk: 'Every building has a shield of 2 that regrows 1 each turn. Aircraft hit harder.',
    hp: 0.85, shield: 2, spells: ['warp', 'mind', 'swarm'],
    b: { hq: 'Hive Heart', ref: 'Crystal Garden', bar: 'Spawning Pool', arm: 'Relic Vault', tank: 'Beast Pit', air: 'Saucer Nest', ship: 'Tide Womb', tur: 'Spine Coil', aa: 'Sky Eye', uni: 'Psi Obelisk' },
    u: { inf: 'Crawler', elite: 'Mind Lancer', tank: 'Tripod Beast', air: 'Saucer', ship: 'Leviathan' },
    uni: 'Gives +1 energy each turn.',
  },
};

export const BUILDINGS = {
  hq:   { w: 2, h: 2, hp: 24, cost: 0, max: 1, info: 'Lose this and you lose the war. Fires one free cannon shot each turn.' },
  ref:  { w: 2, h: 1, hp: 5, cost: 350, max: 3, info: '+120 credits each turn.' },
  bar:  { w: 2, h: 1, hp: 5, cost: 250, max: 2, info: 'Trains basic soldiers.' },
  arm:  { w: 2, h: 1, hp: 5, cost: 450, max: 1, need: 'bar', info: 'Advanced weapons: elite soldiers and your super weapon.' },
  tank: { w: 2, h: 2, hp: 8, cost: 600, max: 2, need: 'bar', info: 'Builds tanks.' },
  air:  { w: 3, h: 1, hp: 6, cost: 700, max: 2, need: 'arm', info: 'Builds aircraft.' },
  ship: { w: 3, h: 1, hp: 7, cost: 700, max: 1, need: 'bar', water: true, info: 'Builds ships. Must be on water.' },
  tur:  { w: 1, h: 1, hp: 4, cost: 250, max: 4, info: 'Shoots back at ground units that hit within 2 squares.' },
  aa:   { w: 1, h: 1, hp: 4, cost: 250, max: 4, info: 'Shoots back at aircraft that hit within 2 squares.' },
  uni:  { w: 1, h: 1, hp: 4, cost: 400, max: 1, need: 'bar', info: '' },
};

export const UNITS = {
  inf:   { from: 'bar', cost: 100, hp: 2, dmg: 1, cells: [[0, 0]], move: 'ground', info: '1 damage, 1 square' },
  elite: { from: 'arm', cost: 250, hp: 3, dmg: 3, cells: [[0, 0]], move: 'ground', info: '3 damage, 1 square' },
  tank:  { from: 'tank', cost: 350, hp: 5, dmg: 2, cells: [[0, 0], [1, 0]], move: 'ground', info: '2 damage, 2 squares wide' },
  air:   { from: 'air', cost: 450, hp: 3, dmg: 2, cells: [[0, -1], [0, 0], [0, 1]], move: 'air', info: '2 damage, 3 squares tall' },
  ship:  { from: 'ship', cost: 550, hp: 6, dmg: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]], move: 'sea', rest: 2, info: '2 damage, 2x2. Safe from defenses. Fires every 2nd turn' },
};

export const SPELLS = {
  scan:   { name: 'Spy Satellite', cost: 3, side: 'enemy', area: 'box3', info: 'Reveal a 3x3 area.' },
  strike: { name: 'Air Strike', cost: 5, side: 'enemy', area: 'row', dmg: 1, info: '1 damage to a whole row.' },
  nuke:   { name: 'Nuclear Missile', cost: 7, side: 'enemy', area: 'box3', dmg: 2, need: 'arm', info: '2 damage to every square in 3x3. Needs Armory.' },
  emp:    { name: 'EMP Blast', cost: 3, side: 'enemy', area: 'box3', info: 'Reveal 3x3 and shut down buildings there for 2 turns.' },
  nano:   { name: 'Nano Repair', cost: 3, side: 'own', area: 'one', info: 'Repair one of your buildings by 6.' },
  laser:  { name: 'Orbital Laser', cost: 10, side: 'enemy', area: 'col', dmg: 2, need: 'arm', info: '2 damage to a whole column. Needs Weapon Forge.' },
  warp:   { name: 'Warp Move', cost: 3, side: 'own', area: 'move', info: 'Teleport one of your buildings. The enemy loses track of it.' },
  mind:   { name: 'Mind Control', cost: 5, side: 'none', area: 'none', info: 'Steal one random enemy unit.' },
  swarm:  { name: 'Meteor Swarm', cost: 8, side: 'enemy', area: 'box4', dmg: 2, need: 'arm', info: '8 random hits of 2 damage in a 4x4 area. Needs Relic Vault.' },
};

const err = m => { throw new Error(m); };
const key = (x, y) => x + ',' + y;
const inside = (x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < W && y < H;
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

export function buildCost(f, k) { return BUILDINGS[k].cost - (f === 'human' && (k === 'tur' || k === 'aa') ? 80 : 0); }
export function buildHp(f, k) { return Math.max(1, Math.round(BUILDINGS[k].hp * FACTIONS[f].hp)); }
export function unitDmg(f, k) { return UNITS[k].dmg + (f === 'alien' && k === 'air' ? 1 : 0); }
export function unitHp(f, k) { return UNITS[k].hp + (f === 'robot' ? 1 : 0); }
export function size(k, rot) { const b = BUILDINGS[k]; return rot ? [b.h, b.w] : [b.w, b.h]; }
export function at(list, x, y) { return list.find(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h); }

export function area(kind, x, y) {
  const c = [];
  if (kind === 'row') for (let i = 0; i < W; i++) c.push([i, y]);
  else if (kind === 'col') for (let i = 0; i < H; i++) c.push([x, i]);
  else if (kind === 'box3') for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) c.push([x + i, y + j]);
  else if (kind === 'box4') for (let j = -1; j < 3; j++) for (let i = -1; i < 3; i++) c.push([x + i, y + j]);
  else c.push([x, y]);
  return c.filter(([a, b]) => inside(a, b));
}
export function unitCells(k, x, y) { return UNITS[k].cells.map(([a, b]) => [x + a, y + b]).filter(([a, b]) => inside(a, b)); }

export function canPlace(list, k, x, y, rot, skip) {
  const [w, h] = size(k, rot);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!inside(x + i, y + j)) return false;
    if ((y + j >= LAND) !== !!BUILDINGS[k].water) return false;
    const b = at(list, x + i, y + j);
    if (b && b.id !== skip) return false;
  }
  return true;
}

export function newGame(code = '') {
  return { v: 1, n: 1, code, phase: 'lobby', turn: 0, round: 0, deadline: 0, winner: null, why: '', players: [], log: [], fx: [] };
}
export function join(s, name, faction, token = '') {
  if (s.players.length > 1) err('This room is full.');
  if (!own(FACTIONS, faction)) err('Pick a faction.');
  s.players.push({
    name: String(name || 'Commander').trim().slice(0, 14) || 'Commander', token, faction, ready: false,
    credits: 1200, energy: 2, buildings: [], units: [], intel: {}, cannon: true, skips: 0, lost: 0, kills: 0,
  });
  return s.players.length - 1;
}
export function startSetup(s, now) { s.phase = 'setup'; s.deadline = now + SETUP_SECS * 1000; }

function log(s, m, to = null) { s.log.push({ i: s.n++, m, to }); if (s.log.length > 40) s.log.shift(); }
function fx(s, side, kind, cells, o = {}) { s.fx.push({ i: s.n++, side, kind, cells, ...o }); if (s.fx.length > 30) s.fx.shift(); }
const has = (p, k) => p.buildings.some(b => b.k === k && !b.emp);
const bname = (p, k) => FACTIONS[p.faction].b[k];

function addBuilding(s, p, k, x, y, rot) {
  const [w, h] = size(k, rot), hp = buildHp(p.faction, k), sh = FACTIONS[p.faction].shield;
  const b = { id: s.n++, k, x, y, w, h, hp, max: hp, sh, shMax: sh, emp: 0 };
  p.buildings.push(b); return b;
}
function mark(s, pi, x, y, t, id) { s.players[pi].intel[key(x, y)] = { t, id, r: s.round }; }
function forget(p, b) { for (const k in p.intel) if (p.intel[k].id === b.id) delete p.intel[k]; }

function hit(s, pi, x, y, dmg) { // player pi damages the other base at x,y
  const me = s.players[pi], foe = s.players[1 - pi], b = at(foe.buildings, x, y);
  if (!b) { mark(s, pi, x, y, 'miss'); return { x, y, r: 'miss' }; }
  mark(s, pi, x, y, 'b', b.id);
  const a = Math.min(b.sh, dmg); b.sh -= a; b.hp -= dmg - a;
  if (b.hp > 0) return { x, y, r: a === dmg ? 'shield' : 'hit' };
  foe.buildings = foe.buildings.filter(q => q !== b);
  forget(me, b);
  for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) mark(s, pi, b.x + i, b.y + j, 'wreck');
  me.kills++; foe.lost++;
  log(s, `${me.name} destroyed ${foe.name}'s ${bname(foe, b.k)}!`);
  if (b.k === 'hq') finish(s, pi, `${bname(foe, 'hq')} destroyed`);
  return { x, y, r: 'kill', k: b.k };
}
function finish(s, w, why) { if (s.phase === 'over') return; s.phase = 'over'; s.winner = w; s.why = why; s.deadline = 0; log(s, `${s.players[w].name} wins the war.`); }
function reveal(s, pi, x, y) {
  const b = at(s.players[1 - pi].buildings, x, y);
  mark(s, pi, x, y, b ? 'b' : 'miss', b && b.id);
  return { x, y, r: b ? 'found' : 'miss' };
}
function summary(cells) {
  const n = r => cells.filter(c => c.r === r).length;
  if (n('kill')) return 'building destroyed';
  if (n('hit') + n('shield')) return `${n('hit') + n('shield')} hit`;
  return 'missed';
}

function autoPlace(s, p, k, rng) {
  const o = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const r of [0, 1]) if (canPlace(p.buildings, k, x, y, r)) o.push([x, y, r]);
  if (!o.length) return false;
  const c = o[Math.floor(rng() * o.length)]; addBuilding(s, p, k, ...c); return true;
}
function begin(s, now, rng) {
  s.phase = 'battle'; s.round = 1; s.turn = rng() < 0.5 ? 0 : 1;
  s.players[1 - s.turn].credits += 200; s.players[1 - s.turn].energy += 1; // going second bonus
  log(s, `${s.players[s.turn].name} moves first. ${s.players[1 - s.turn].name} gets 200 extra credits.`);
  s.players[s.turn].cannon = true;
  s.deadline = now + TURN_SECS * 1000;
}
function startTurn(s, now, rng) {
  const pi = s.turn, p = s.players[pi];
  p.cannon = true;
  p.credits += income(p);
  p.energy = Math.min(ENERGY_CAP, p.energy + 1 + (p.faction === 'alien' && has(p, 'uni') ? 1 : 0));
  for (const u of p.units) u.cd = Math.max(0, u.cd - 1);
  if (p.faction === 'human') {
    for (const b of p.buildings) b.hp = Math.min(b.max, b.hp + 2);
    if (has(p, 'uni')) {
      const c = [];
      for (let i = 0; i < 3; i++) c.push(reveal(s, pi, Math.floor(rng() * W), Math.floor(rng() * H)));
      fx(s, 1 - pi, 'scan', c, { to: pi });
    }
  }
  if (p.faction === 'robot' && has(p, 'uni') && p.units.length < UNIT_CAP) addUnit(s, p, 'inf', 0);
  for (const b of p.buildings) if (b.sh < b.shMax && !b.emp) b.sh++;
  for (const k in p.intel) if (p.intel[k].t !== 'b' && s.round - p.intel[k].r >= 5) delete p.intel[k];
  for (const b of p.buildings) b.fired = 0;
  s.deadline = now + TURN_SECS * 1000;
}
export function income(p) { return 200 + 120 * p.buildings.filter(b => b.k === 'ref' && !b.emp).length; }
function addUnit(s, p, k, cd) { const hp = unitHp(p.faction, k); p.units.push({ id: s.n++, k, hp, max: hp, cd }); }

function endTurn(s, now, rng) {
  // EMP on my buildings counts down at the end of my own turn
  for (const b of s.players[s.turn].buildings) if (b.emp) b.emp--;
  s.turn = 1 - s.turn; s.half = (s.half || 0) + 1;
  if (s.half % 2 === 0) s.round++;
  startTurn(s, now, rng);
}

// Call before every read: moves the game on when a clock runs out. Returns true if changed.
export function tick(s, now, rng = Math.random) {
  if (!s.deadline || now < s.deadline + 1500) return false;
  if (s.phase === 'setup') {
    for (const p of s.players) if (!p.ready) { if (!p.buildings.some(b => b.k === 'hq')) if (!autoPlace(s, p, 'hq', rng)) { p.buildings = []; autoPlace(s, p, 'hq', rng); } p.ready = true; }
    begin(s, now, rng);
  } else if (s.phase === 'battle') {
    const p = s.players[s.turn]; p.skips++;
    if (p.skips >= 3) finish(s, 1 - s.turn, `${p.name} stopped playing`);
    else { log(s, `${p.name} ran out of time.`); endTurn(s, now, rng); }
  } else return false;
  s.v++; return true;
}

export function act(s, pi, a, now = Date.now(), rng = Math.random) {
  const p = s.players[pi], foe = s.players[1 - pi], T = a && a.type;
  if (s.phase === 'over') err('The war is over.');
  if (T === 'surrender') { if (!foe) err('No opponent yet.'); finish(s, 1 - pi, `${p.name} surrendered`); s.v++; return; }
  if (s.phase === 'lobby') err('Waiting for an opponent.');
  const setup = s.phase === 'setup';
  if (setup ? p.ready : s.turn !== pi) err(setup ? 'Waiting for the enemy.' : 'Not your turn.');

  if (T === 'build') {
    const { k, x, y } = a, rot = a.rot ? 1 : 0;
    if (!own(BUILDINGS, k)) err('Unknown building.');
    const B = BUILDINGS[k], c = buildCost(p.faction, k);
    if (!setup && k === 'hq') err('You cannot build another one.');
    if (p.buildings.filter(b => b.k === k).length >= B.max) err(`Limit is ${B.max}.`);
    if (B.need && !has(p, B.need)) err(`Needs ${bname(p, B.need)} first.`);
    if (p.credits < c) err('Not enough credits.');
    if (!canPlace(p.buildings, k, x, y, rot)) err(B.water ? 'Place it on free water.' : 'It does not fit there.');
    p.credits -= c; const b = addBuilding(s, p, k, x, y, rot);
    fx(s, pi, 'build', [{ x, y, r: 'build', w: b.w, h: b.h }], { to: pi });
  } else if (T === 'sell') {
    const b = p.buildings.find(q => q.id === a.id); if (!b) err('No building there.');
    if (b.k === 'hq' && !setup) err('You cannot sell your HQ.');
    if (setup && p.buildings.some(q => BUILDINGS[q.k].need === b.k) && p.buildings.filter(q => q.k === b.k).length < 2) err('Remove the buildings that need it first.');
    p.buildings = p.buildings.filter(q => q !== b);
    p.credits += Math.floor(buildCost(p.faction, b.k) * (setup ? 1 : 0.4 * b.hp / b.max));
    if (foe) forget(foe, b);
  } else if (T === 'ready') {
    if (!setup) err('Already fighting.');
    if (!p.buildings.some(b => b.k === 'hq')) err(`Place your ${bname(p, 'hq')} first.`);
    p.ready = true; if (foe.ready) begin(s, now, rng);
  } else if (setup) err('The battle has not started.');
  else if (T === 'train') {
    if (!own(UNITS, a.k)) err('Unknown unit.');
    const U = UNITS[a.k];
    const f = p.buildings.filter(b => b.k === U.from && !b.emp).length;
    if (!f) err(`Needs ${bname(p, U.from)}.`);
    if (p.credits < U.cost) err('Not enough credits.');
    if (p.units.length >= UNIT_CAP) err(`Army is full (${UNIT_CAP}).`);
    p.credits -= U.cost; addUnit(s, p, a.k, 1);
  } else if (T === 'cannon' || T === 'fire') {
    const { x, y } = a; if (!inside(x, y)) err('Pick a square.');
    if (T === 'cannon') {
      if (!p.cannon) err('Cannon already fired.');
      p.cannon = false; const c = [hit(s, pi, x, y, 1)];
      fx(s, 1 - pi, 'shell', c); log(s, `${p.name}'s HQ cannon: ${summary(c)}.`);
    } else {
      const u = p.units.find(q => q.id === a.id); if (!u) err('Pick a unit.');
      if (u.cd > 0) err('This unit is not ready.');
      const U = UNITS[u.k], dmg = unitDmg(p.faction, u.k), nm = FACTIONS[p.faction].u[u.k];
      const guard = U.move === 'air' ? 'aa' : U.move === 'ground' ? 'tur' : '';
      u.cd = U.rest || 1;
      const c = []; for (const [cx, cy] of unitCells(u.k, x, y)) { c.push(hit(s, pi, cx, cy, dmg)); if (s.phase === 'over') break; }
      let back = null, lost = false;
      if (s.phase !== 'over') for (const g of foe.buildings) {
        if (g.k !== guard || g.emp || (g.fired || 0) >= 2 || Math.max(Math.abs(g.x - x), Math.abs(g.y - y)) > 2) continue;
        g.fired = (g.fired || 0) + 1; u.hp -= 2; back = [g.x, g.y]; mark(s, pi, g.x, g.y, 'b', g.id);
        if (u.hp <= 0) break;
      }
      if (u.hp <= 0) { lost = true; p.units = p.units.filter(q => q !== u); if (p.faction === 'robot') p.credits += Math.floor(U.cost * 0.4); }
      fx(s, 1 - pi, u.k, c, { back });
      log(s, `${p.name}'s ${nm}: ${summary(c)}${lost ? ', then was destroyed' : back ? ', took return fire' : ''}.`);
    }
  } else if (T === 'spell') {
    if (!FACTIONS[p.faction].spells.includes(a.k)) err('Not your power.');
    const S = SPELLS[a.k], { x, y } = a;
    if (p.energy < S.cost) err('Not enough energy.');
    if (S.need && !has(p, S.need)) err(`Needs ${bname(p, S.need)}.`);
    if (S.side !== 'none' && !inside(x, y)) err('Pick a square.');
    if (a.k === 'nano') {
      const b = at(p.buildings, x, y); if (!b) err('Pick one of your buildings.');
      if (b.hp >= b.max && !b.emp) err('That building is fine.');
      b.hp = Math.min(b.max, b.hp + 6); b.emp = 0; fx(s, pi, 'heal', [{ x: b.x, y: b.y, r: 'heal', w: b.w, h: b.h }], { to: pi });
      log(s, `Repaired ${bname(p, b.k)}.`, pi);
    } else if (a.k === 'warp') {
      const b = p.buildings.find(q => q.id === a.id); if (!b) err('Pick a building to move.');
      const rot = b.w !== BUILDINGS[b.k].w ? 1 : 0;
      if (!canPlace(p.buildings, b.k, x, y, rot, b.id)) err('It does not fit there.');
      if (b.x === x && b.y === y) err('Pick a new place.');
      b.x = x; b.y = y; forget(foe, b); fx(s, pi, 'heal', [{ x, y, r: 'heal', w: b.w, h: b.h }], { to: pi });
      log(s, `${p.name} warped a building somewhere.`);
    } else if (a.k === 'mind') {
      if (!foe.units.length) err('The enemy has no units.');
      if (p.units.length >= UNIT_CAP) err('Your army is full.');
      const u = foe.units[Math.floor(rng() * foe.units.length)];
      foe.units = foe.units.filter(q => q !== u); u.cd = 1; p.units.push(u);
      log(s, `${p.name} took control of ${foe.name}'s ${FACTIONS[foe.faction].u[u.k]}!`);
    } else {
      let cells = area(S.area, x, y), out = [];
      if (a.k === 'swarm') { const src = cells; cells = Array.from({ length: 8 }, () => src[Math.floor(rng() * src.length)]); }
      for (const [cx, cy] of cells) {
        if (S.dmg) { out.push(hit(s, pi, cx, cy, S.dmg)); if (s.phase === 'over') break; }
        else { const r = reveal(s, pi, cx, cy); out.push(r); if (a.k === 'emp') { const b = at(foe.buildings, cx, cy); if (b) b.emp = 2; } }
      }
      const quiet = a.k === 'scan';
      fx(s, 1 - pi, a.k, out, quiet ? { to: pi } : {});
      const found = out.filter(c => c.r === 'found').length;
      log(s, `${p.name} used ${S.name}${S.dmg ? ': ' + summary(out) : ''}.`);
      if (!S.dmg) log(s, `${S.name}: ${found ? 'enemy buildings found' : 'nothing there'}.`, pi);
    }
    p.energy -= S.cost;
  } else if (T === 'end') { p.skips = 0; endTurn(s, now, rng); }
  else err('Unknown action.');
  s.v++;
}

// Only what player pi may know. The server never sends the hidden enemy base.
export function view(s, pi, now = Date.now()) {
  const p = s.players[pi], foe = s.players[1 - pi];
  const { token, ...me } = p, seen = {};
  if (foe) for (const k in p.intel) {
    const q = p.intel[k], b = q.t === 'b' && foe.buildings.find(z => z.id === q.id);
    if (q.t === 'b' && !b) continue;
    seen[k] = b ? { t: 'b', k: b.k, id: b.id, hp: b.hp, max: b.max, sh: b.sh, emp: b.emp } : { t: q.t };
  }
  delete me.intel;
  const mine = l => l.filter(e => e.to == null || e.to === pi);
  return JSON.parse(JSON.stringify({
    v: s.v, code: s.code, phase: s.phase, turn: s.turn, round: s.round, you: pi, winner: s.winner, why: s.why,
    left: s.deadline ? Math.max(0, s.deadline - now) : null, me, income: income(p), seen,
    foe: foe ? { name: foe.name, faction: foe.faction, ready: foe.ready, units: foe.units.length, kills: foe.kills, lost: foe.lost, buildings: s.phase === 'over' ? foe.buildings : null } : null,
    log: mine(s.log), fx: mine(s.fx),
  }));
}

// ---------- Computer player. It reads only its own view, so it does not cheat. ----------
export function aiSetup(s, pi, now, rng = Math.random) {
  const p = s.players[pi];
  autoPlace(s, p, 'hq', rng);
  for (const k of ['ref', 'bar']) { p.credits -= buildCost(p.faction, k); autoPlace(s, p, k, rng); }
  act(s, pi, { type: 'ready' }, now, rng);
}
export function aiStep(s, pi, now = Date.now(), rng = Math.random) { // does one action; false when the turn ended
  const go = a => { try { act(s, pi, a, now, rng); return true; } catch { return false; } };
  const v = view(s, pi, now), p = v.me, n = k => p.buildings.filter(b => b.k === k).length;
  const pick = l => l[Math.floor(rng() * l.length)];
  const known = Object.entries(v.seen).filter(([, c]) => c.t === 'b').map(([k, c]) => ({ x: +k.split(',')[0], y: +k.split(',')[1], ...c }));
  const want = { hq: 0, arm: 2, tank: 2, ref: 3, air: 3, uni: 3, bar: 3, ship: 4, tur: 5, aa: 5 };
  known.sort((a, b) => want[a.k] - want[b.k] || a.hp - b.hp);
  const target = () => {
    if (known.length && known[0].k === 'hq') return known[0];
    if (known.length && rng() < 0.75) return known[0];
    const u = [], near = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!v.seen[key(x, y)]) {
      (y < LAND ? u : rng() < 0.15 ? u : []).push({ x, y });
      if (known.some(k => Math.abs(k.x - x) + Math.abs(k.y - y) === 1)) near.push({ x, y });
    }
    return near.length && rng() < 0.5 ? pick(near) : u.length ? pick(u) : known[0] || { x: 3, y: 3 };
  };
  const F = p.faction, hqSeen = known.find(k => k.k === 'hq');
  // powers
  if (F === 'robot') { const h = p.buildings.find(b => b.hp <= b.max - 5); if (h && go({ type: 'spell', k: 'nano', x: h.x, y: h.y })) return true; }
  if (F === 'alien') {
    const hq = p.buildings.find(b => b.k === 'hq');
    if (hq && hq.hp < hq.max - 3) for (let i = 0; i < 6; i++) if (go({ type: 'spell', k: 'warp', id: hq.id, x: Math.floor(rng() * W), y: Math.floor(rng() * LAND) })) return true;
    if (p.energy >= 9 && !n('arm') && go({ type: 'spell', k: 'mind' })) return true;
  }
  const big = FACTIONS[F].spells[2];
  if (hqSeen && go({ type: 'spell', k: big, x: hqSeen.x, y: hqSeen.y })) return true;
  if (!hqSeen && (p.energy >= 9 || !n('arm') || rng() < 0.1)) {
    const k = F === 'human' ? 'scan' : F === 'robot' ? 'emp' : null, t = target();
    if (k && go({ type: 'spell', k, x: Math.min(6, Math.max(1, t.x)), y: Math.min(4, Math.max(1, t.y)) })) return true;
    if (p.energy >= ENERGY_CAP && go({ type: 'spell', k: big, ...{ x: t.x, y: t.y } })) return true;
  }
  // shoot
  if (p.cannon) { const t = target(); if (go({ type: 'cannon', x: t.x, y: t.y })) return true; }
  const u = p.units.find(q => q.cd === 0);
  if (u) { const t = target(); let { x, y } = t; if (x === W - 1 && (u.k === 'tank' || u.k === 'ship')) x--; if (go({ type: 'fire', id: u.id, x, y })) return true; }
  // build, saving up for the next item on the list
  const order = ['ref', 'bar', 'tur', 'arm', 'ref', 'tank', 'uni', 'aa', 'air', 'ref', 'tur', 'ship', 'aa'], c = {};
  const next = order.find(k => { c[k] = (c[k] || 0) + 1; return n(k) < c[k]; });
  let save = 0;
  if (next) {
    save = buildCost(F, next);
    if (p.credits >= save) {
      const hq = p.buildings.find(b => b.k === 'hq'), o = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const r of [0, 1]) if (canPlace(p.buildings, next, x, y, r)) o.push([x, y, r]);
      if (o.length) {
        let q = pick(o);
        if (next === 'tur' || next === 'aa') q = o.sort((a, b) => Math.hypot(a[0] - hq.x, a[1] - hq.y) - Math.hypot(b[0] - hq.x, b[1] - hq.y))[Math.min(o.length - 1, 3 + Math.floor(rng() * 5))];
        if (go({ type: 'build', k: next, x: q[0], y: q[1], rot: q[2] })) return true;
      } else save = 0;
    }
  }
  const reserve = p.units.length < 3 ? 0 : save;
  for (const k of ['air', 'elite', 'tank', 'ship', 'inf']) if (n(UNITS[k].from) && p.credits - UNITS[k].cost >= (p.units.length < 3 ? 0 : reserve * 0.6)) {
    if (k === 'inf' && p.units.length >= 6) continue;
    if (rng() < 0.7 && go({ type: 'train', k })) return true;
  }
  if (!go({ type: 'end' })) s.phase = s.phase;
  return false;
}
