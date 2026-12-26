import * as G from './engine.js';
import { buildArt, unitArt, svg, terrain } from './art.js';

const $ = i => document.getElementById(i);
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return JSON.parse(localStorage.getItem('hf-' + k)); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem('hf-' + k) : localStorage.setItem('hf-' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
const PRACTICE_ONLY = !!window.PRACTICE_ONLY;

let faction = store.get('faction') || 'human';
if (!G.FACTIONS[faction]) faction = 'human';
let net = null;      // {code, token} when online
let solo = null;     // full game state when playing the computer
let V = null;        // what this player sees
let ui = reset();
let lastFx = 0, clockEnd = 0, timer = 0, busy = false, aiTimer = 0, muted = !!store.get('mute'), overShown = false, fails = 0;
function reset() { return { tab: 'build', board: 'own', sel: null, aim: null, rot: 0, pick: null }; }

// ---------- home ----------
function home() {
  $('home').hidden = false; $('game').hidden = true;
  clearTimeout(timer); clearTimeout(aiTimer); net = null; solo = null; V = null;
  const spots = [['hq', 4, 2], ['tank', 6, 1], ['ref', 2, 3], ['tur', 5, 1], ['aa', 3, 4], ['uni', 6, 3], ['bar', 6, 4], ['air', 0, 4]];
  const map = terrain();
  $('hero').innerHTML = `<svg viewBox="0 40 320 210" preserveAspectRatio="xMidYMid slice" style="max-height:44dvh" role="img" aria-label="A ${G.FACTIONS[faction].name} base">${map}` +
    spots.map(([k, x, y]) => `<g transform="translate(${x * 40} ${y * 40})">${buildArt(k, faction)}</g>`).join('') + `</svg><h1>Hidden<br>Front</h1>`;
  $('facs').innerHTML = Object.entries(G.FACTIONS).map(([k, f]) => `<button class="fac" data-f="${k}" aria-pressed="${k === faction}">${svg(unitArt('elite', k))}${f.name}</button>`).join('');
  const f = G.FACTIONS[faction];
  $('about').innerHTML = `<h2>${f.name}: ${f.tag.toLowerCase()}</h2><p>${f.perk}</p><ul>${f.spells.map(s => `<li><b>${G.SPELLS[s].name}.</b> ${G.SPELLS[s].info}</li>`).join('')}<li><b>${f.b.uni}.</b> ${f.uni}</li></ul>`;
  $('resume').hidden = !(store.get('net') && !PRACTICE_ONLY) && !store.get('solo');
  $('online').hidden = PRACTICE_ONLY;
}
$('facs').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { faction = b.dataset.f; store.set('faction', faction); home(); } };
$('name').value = store.get('name') || '';
$('name').oninput = () => store.set('name', $('name').value);
const myName = () => $('name').value.trim() || 'Commander';
$('solo').onclick = () => {
  const s = G.newGame(), others = Object.keys(G.FACTIONS).filter(f => f !== faction);
  G.join(s, myName(), faction); G.join(s, 'Computer', others[Math.floor(Math.random() * 2)]);
  G.startSetup(s, Date.now()); s.deadline = 0; G.aiSetup(s, 1, Date.now()); s.deadline = 0;
  store.set('net', null); openSolo(s);
};
function openSolo(s) { net = null; solo = s; ui = reset(); lastFx = Math.max(0, ...s.fx.map(f => f.i)); show(G.view(s, 0)); aiLoop(); }
$('resume').onclick = () => {
  const n = store.get('net');
  if (n && !PRACTICE_ONLY) { net = n; ui = reset(); lastFx = -1; $('msg').textContent = 'Connecting...'; poll(); } else if (store.get('solo')) openSolo(store.get('solo'));
};
async function api(b) {
  let r, j;
  try { r = await fetch('/api/game', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); } catch { throw Object.assign(new Error('No connection. Trying again...'), { net: true }); }
  try { j = await r.json(); } catch { throw Object.assign(new Error('Online play is not set up on this site yet.'), { status: r.status, net: r.status >= 500 }); }
  if (!r.ok) throw Object.assign(new Error(j.error || 'Server problem.'), { status: r.status, net: r.status >= 500 });
  return j;
}
async function enter(op) {
  $('msg').textContent = 'Connecting...'; $('create').disabled = $('join').disabled = true;
  try {
    const r = await api({ op, name: myName(), faction, code: $('code').value.trim() });
    net = { code: r.code, token: r.token }; store.set('net', net); store.set('solo', null);
    ui = reset(); lastFx = 0; $('msg').textContent = ''; show(r.view); next();
  } catch (e) { $('msg').textContent = e.message; }
  $('create').disabled = $('join').disabled = false;
}
$('create').onclick = () => enter('create');
$('join').onclick = () => enter('join');
$('code').onkeydown = e => { if (e.key === 'Enter') enter('join'); };

// ---------- online sync ----------
function next() { clearTimeout(timer); if (net && !(V && V.phase === 'over')) timer = setTimeout(poll, document.hidden ? 8000 : V && V.phase === 'battle' && V.turn === V.you ? 5000 : 1600); }
async function poll() {
  const n = net; if (!n) return;
  if (busy) return next();
  try {
    const r = await api({ op: 'poll', ...n, v: V ? V.v : 0 });
    if (net !== n) return;
    if (fails) { fails = 0; if (V) draw(); }
    if (!r.same && (!V || r.view.v >= V.v)) { if (lastFx < 0) lastFx = Math.max(0, ...r.view.fx.map(f => f.i)); $('msg').textContent = ''; show(r.view); }
  } catch (e) {
    if (net !== n) return;
    if (e.status === 404 || e.status === 403) { store.set('net', null); $('dlg').close(); home(); $('msg').textContent = e.message; return; }
    fails++; if (V) say(e.message); else $('msg').textContent = e.message;
  }
  next();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && net) poll(); });

async function send(a) { // returns true when the move was accepted
  if (busy) return false;
  if (solo) {
    try { G.act(solo, 0, a); solo.deadline = 0; } catch (e) { say(e.message); return false; }
    store.set('solo', solo.phase === 'over' ? null : solo); show(G.view(solo, 0)); aiLoop(); return true;
  }
  busy = true; const n = net;
  try { const r = await api({ op: 'act', ...n, action: a }); busy = false; if (net === n) show(r.view); next(); return true; }
  catch (e) { busy = false; say(e.message); return false; }
}
function aiLoop() {
  clearTimeout(aiTimer);
  if (!solo || solo.phase !== 'battle' || solo.turn !== 1) return;
  aiTimer = setTimeout(() => {
    const f = solo.n; G.aiStep(solo, 1); solo.deadline = 0;
    store.set('solo', solo.phase === 'over' ? null : solo);
    const seen = solo.fx.some(x => x.i >= f && (x.to == null || x.to === 0));
    show(G.view(solo, 0)); clearTimeout(aiTimer);
    if (solo.turn === 1) { if (seen) aiLoop(); else { aiTimer = setTimeout(aiLoop, 0); } }
  }, solo.fx.length && solo.fx.at(-1).side === 0 && solo.fx.at(-1).to == null ? 950 : 250);
}

// ---------- game screen ----------
const mine = () => V.phase === 'setup' ? !V.me.ready : V.phase === 'battle' && V.turn === V.you;
const F = () => G.FACTIONS[V.me.faction];
function say(m) { ui.note = m; drawHint(); clearTimeout(say.t); say.t = setTimeout(() => { ui.note = ''; if (V) drawHint(); }, 3500); }

function show(v) {
  const was = V; V = v;
  $('home').hidden = true; $('game').hidden = false;
  clockEnd = v.left == null ? 0 : Date.now() + v.left;
  if (v.phase === 'over' ? !(was && was.phase === 'over') : false) { ui.sel = null; overShown = false; store.set('net', null); }
  const my = mine(), before = was && was.phase === v.phase && was.turn === v.turn;
  if (was && v.phase === 'battle' && !before) { ui.sel = ui.aim = ui.pick = null; if (my) { ui.tab = 'army'; ui.board = 'foe'; beep('turn'); } else ui.board = 'foe'; }
  if (ui.sel && ui.sel.t === 'unit' && !v.me.units.some(u => u.id === ui.sel.id && !u.cd)) { const same = v.me.units.find(u => !u.cd); ui.sel = same ? { t: 'unit', id: same.id } : null; ui.aim = null; }
  if (ui.sel && ui.sel.t === 'cannon' && !v.me.cannon) { const u = v.me.units.find(u => !u.cd); ui.sel = u ? { t: 'unit', id: u.id } : null; ui.aim = null; }
  const fresh = v.fx.filter(f => f.i > lastFx);
  if (fresh.length) { lastFx = fresh.at(-1).i; const attack = fresh.findLast(f => f.side === v.you && f.to == null); if (attack && v.turn !== v.you) ui.board = 'own'; }
  draw(); play(fresh);
  if (v.phase === 'lobby') lobby(); else if ($('dlg').dataset.kind === 'lobby') { $('dlg').dataset.kind = ''; $('dlg').close(); beep('turn'); }
  if (v.phase === 'over' && !overShown) { overShown = true; setTimeout(over, 1100); }
}
function pos(x, y, w = 1, h = 1) { return `left:${x * 12.5}%;top:${y * 12.5}%;width:${w * 12.5}%;height:${h * 12.5}%`; }
function buildingHtml(b, f, extra = '') {
  const rot = b.w !== G.BUILDINGS[b.k].w, p = b.hp / b.max;
  return `<div class="th ${b.emp ? 'emp' : ''} ${extra}" style="${pos(b.x, b.y, b.w, b.h)}">${svg(buildArt(b.k, f, rot), b.w * 40, b.h * 40)}${b.sh ? `<div class="sh ${b.sh < 2 ? 'one' : ''}"></div>` : ''}${p < 1 ? `<div class="hpb"><i class="${p < .4 ? 'low' : ''}" style="width:${p * 100}%"></i></div>` : ''}</div>`;
}
for (const id of ['own', 'foe']) {
  let c = ''; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) c += `<button data-x="${x}" data-y="${y}" aria-label="${'ABCDEFGH'[x]}${y + 1}"></button>`;
  const b = $(id).querySelector('.board');
  b.innerHTML = `<svg class="map" viewBox="0 0 320 320">${terrain(id === 'foe')}</svg><div class="things"></div><div class="cells">${c}</div><div class="fxs"></div>`;
  b.querySelector('.cells').onclick = e => { const d = e.target.dataset; if (d.x) tap(id, +d.x, +d.y); };
}

function selSide() { const s = ui.sel; if (!s) return null; if (s.t === 'build') return 'own'; if (s.t === 'spell') return { own: 'own', enemy: 'foe' }[G.SPELLS[s.k].side]; return 'foe'; }
function moving() { return ui.sel && ui.sel.k === 'warp' && ui.sel.id ? V.me.buildings.find(b => b.id === ui.sel.id) : null; }
function aimCells() { // squares covered by the current aim, and whether it is allowed
  const s = ui.sel; if (!s || !ui.aim) return null; const [x, y] = ui.aim;
  if (s.t === 'build') { const [w, h] = G.size(s.k, ui.rot); return { c: G.area('one', 0, 0) && rect(x, y, w, h), ok: G.canPlace(V.me.buildings, s.k, x, y, ui.rot) }; }
  if (s.t === 'cannon') return { c: [[x, y]] };
  if (s.t === 'unit') return { c: G.unitCells(V.me.units.find(u => u.id === s.id).k, x, y) };
  const m = moving(); if (m) return { c: rect(x, y, m.w, m.h), ok: G.canPlace(V.me.buildings, m.k, x, y, m.w !== G.BUILDINGS[m.k].w, m.id) };
  return { c: G.area(G.SPELLS[s.k].area, x, y) };
}
function rect(x, y, w, h) { const c = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) c.push([x + i, y + j]); return c.filter(([a, b]) => a < 8 && b < 8); }
function fit(x, y) { // keep a building inside the map
  const s = ui.sel, m = moving(), [w, h] = m ? [m.w, m.h] : s.t === 'build' ? G.size(s.k, ui.rot) : [1, 1];
  return [Math.min(x, 8 - w), Math.min(y, 8 - h)];
}
function tap(side, x, y) {
  if (!V) return;
  if (!mine() || !ui.sel || selSide() !== side) {
    if (side === 'own') { const b = G.at(V.me.buildings, x, y); ui.pick = b && (!ui.pick || ui.pick !== b.id) ? b.id : null; if (b) ui.sel = null; ui.note = ''; draw(); }
    else { const c = V.seen[x + ',' + y]; if (c && c.t === 'b') say(`${G.FACTIONS[V.foe.faction].b[c.k]}: health ${c.hp}/${c.max}${c.sh ? `, shield ${c.sh}` : ''}`); else if (mine()) say('Pick a weapon below, then tap a square.'); }
    return;
  }
  ui.note = ''; const s = ui.sel;
  if (s.k === 'warp' && !s.id) { const b = G.at(V.me.buildings, x, y); if (b) { s.id = b.id; ui.aim = null; } else ui.note = 'Tap one of your buildings.'; return draw(); }
  const p = aimCells();
  if (p && (p.c.length > 1 && (s.t === 'build' || moving()) ? p.c.some(c => c[0] === x && c[1] === y) : ui.aim[0] === x && ui.aim[1] === y)) return fire();
  ui.aim = fit(x, y); draw();
}
async function fire() {
  const s = ui.sel; if (!s) return;
  if (s.t === 'spell' && G.SPELLS[s.k].side === 'none') { if (await send({ type: 'spell', k: s.k })) { ui.sel = null; draw(); } return; }
  if (!ui.aim) return say('Tap a square first.');
  const [x, y] = ui.aim; let a;
  if (s.t === 'build') a = { type: 'build', k: s.k, x, y, rot: ui.rot };
  else if (s.t === 'cannon') a = { type: 'cannon', x, y };
  else if (s.t === 'unit') a = { type: 'fire', id: s.id, x, y };
  else a = { type: 'spell', k: s.k, x, y, id: s.id };
  if (s.t !== 'unit' && s.t !== 'cannon') { if (await send(a)) { ui.sel = ui.aim = null; draw(); } }
  else await send(a);
}

function draw() {
  const me = V.me, my = mine(), a = aimCells();
  const foe = V.foe || { name: 'Waiting...', faction: null, units: 0 };
  const who = (p, n, on, el) => { el.className = 'who' + (on ? ' on' : ''); el.innerHTML = (p.faction ? svg(unitArt('inf', p.faction)) : '') + `<div><b>${esc(p.name)}</b>${n}</div>`; };
  who(me, G.FACTIONS[me.faction].name, V.phase === 'battle' && V.turn === V.you, $('w0'));
  who(foe, foe.faction ? (V.phase === 'setup' ? (foe.ready ? 'Ready' : 'Building...') : `${G.FACTIONS[foe.faction].name}, army ${foe.units}`) : '', V.phase === 'battle' && V.turn !== V.you, $('w1'));
  $('stats').innerHTML = `<span><b>${me.credits}</b> credits${V.phase === 'battle' ? ` (+${V.income})` : ''}</span><span>Energy <b>${me.energy}</b> <span class="pips">${[...Array(G.ENERGY_CAP)].map((_, i) => `<i class="${i < me.energy ? 'f' : ''}"></i>`).join('')}</span></span>`;
  for (const b of $('sw').children) b.setAttribute('aria-pressed', b.dataset.b === ui.board);
  for (const id of ['own', 'foe']) $(id).toggleAttribute('data-off', ui.board !== id);
  // own base
  let h = me.buildings.map(b => buildingHtml(b, me.faction, b.id === ui.pick || (ui.sel && ui.sel.id === b.id && ui.sel.k === 'warp') ? 'selb' : '')).join('');
  const side = selSide();
  if (a && side === 'own') {
    if (ui.sel.t === 'build') { const [w, H] = G.size(ui.sel.k, ui.rot); h += `<div class="th" style="${pos(...ui.aim, w, H)};opacity:.75">${svg(buildArt(ui.sel.k, me.faction, ui.rot), w * 40, H * 40)}</div>`; }
    h += a.c.map(c => `<div class="aim ${a.ok === false ? 'bad' : 'good'}" style="${pos(...c)}"></div>`).join('');
  }
  $('own').querySelector('.things').innerHTML = h;
  // enemy base
  h = '';
  if (V.phase === 'over' && V.foe && V.foe.buildings) h += V.foe.buildings.map(b => buildingHtml(b, V.foe.faction)).join('');
  for (const [k, c] of Object.entries(V.seen)) {
    const [x, y] = k.split(',').map(Number);
    if (c.t !== 'b') h += `<div class="dot ${c.t}" style="${pos(x, y)}"></div>`;
    else if (V.phase !== 'over') { const B = G.BUILDINGS[c.k], m = Math.max(B.w, B.h) * 40; h += `<div class="dot b ${c.emp ? 'emp' : ''}" style="${pos(x, y)}">${svg(`<g transform="translate(${(m - B.w * 40) / 2} ${(m - B.h * 40) / 2})">${buildArt(c.k, V.foe.faction)}</g>`, m, m)}<span>${c.hp + c.sh}</span></div>`; }
  }
  if (a && side === 'foe') h += a.c.map(c => `<div class="aim" style="${pos(...c)}"></div>`).join('');
  $('foe').querySelector('.things').innerHTML = h;
  // panel
  if (V.phase === 'setup') ui.tab = 'build';
  $('tabs').hidden = V.phase !== 'battle';
  for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.t === ui.tab);
  const sl = $('cards').dataset.t === ui.tab ? $('cards').scrollLeft : 0;
  $('cards').innerHTML = V.phase === 'over' ? '' : cards(my); $('cards').dataset.t = ui.tab; $('cards').scrollLeft = sl;
  $('end').hidden = V.phase === 'lobby';
  $('end').disabled = V.phase !== 'over' && !my;
  $('end').textContent = V.phase === 'over' ? 'Back to start' : V.phase === 'setup' ? (my ? 'Start battle' : 'Waiting for enemy...') : my ? 'End turn' : 'Enemy turn...';
  $('log').innerHTML = V.log.slice().reverse().map(l => `<li>${esc(l.m)}</li>`).join('');
  $('log').hidden = !V.log.length;
  drawHint(); drawClock();
}
function card(id, on, no, art, name, price, info) { return `<button class="card ${on ? 'sel' : ''} ${no ? 'no' : ''}" data-c="${id}">${art}<b>${name}</b><em>${price}</em><small>${no || info}</small></button>`; }
function cards(my) {
  const me = V.me, f = F(), s = ui.sel || {}, has = k => me.buildings.some(b => b.k === k && !b.emp);
  if (ui.tab === 'build') return Object.keys(G.BUILDINGS).filter(k => k !== 'hq' || V.phase === 'setup').map(k => {
    const B = G.BUILDINGS[k], c = G.buildCost(me.faction, k), n = me.buildings.filter(b => b.k === k).length;
    const no = n >= B.max ? (B.max === 1 ? 'Already built' : `Limit ${B.max} reached`) : B.need && !has(B.need) ? `Needs ${f.b[B.need]}` : me.credits < c ? 'Not enough credits' : '';
    return card('build:' + k, s.t === 'build' && s.k === k, no, svg(buildArt(k, me.faction), B.w * 40, B.h * 40), f.b[k], k === 'hq' ? 'Free, place first' : `${c} cr`, k === 'uni' ? f.uni : B.info);
  }).join('');
  if (ui.tab === 'power') return f.spells.map(k => {
    const S = G.SPELLS[k], no = S.need && !has(S.need) ? `Needs ${f.b[S.need]}` : me.energy < S.cost ? `Needs ${S.cost} energy` : '';
    return card('spell:' + k, s.t === 'spell' && s.k === k, no, `<span class="big">${S.cost}</span>`, S.name, `${S.cost} energy`, S.info);
  }).join('');
  const w = [card('cannon', s.t === 'cannon', me.cannon ? '' : 'Fired', svg(buildArt('hq', me.faction), 80, 80), 'HQ Cannon', 'Free', '1 damage, 1 square')];
  const units = l => { for (const u of l) { const U = G.UNITS[u.k]; w.push(card('unit:' + u.id, s.t === 'unit' && s.id === u.id, u.cd ? (u.cd > 1 ? 'Ready in 2 turns' : 'Ready next turn') : '', svg(unitArt(u.k, me.faction)), f.u[u.k], `Health ${u.hp}/${u.max}`, `${G.unitDmg(me.faction, u.k)}${U.info.slice(1)}`)); } };
  units(me.units.filter(u => !u.cd));
  for (const k of Object.keys(G.UNITS)) { const U = G.UNITS[k]; if (has(U.from)) w.push(card('train:' + k, false, me.credits < U.cost ? 'Not enough credits' : me.units.length >= G.UNIT_CAP ? 'Army is full' : '', svg(unitArt(k, me.faction)), `Train ${f.u[k]}`, `${U.cost} cr`, `${G.unitDmg(me.faction, k)}${U.info.slice(1)}`)); }
  units(me.units.filter(u => u.cd));
  if (!has('bar')) w.push(`<div class="card no"><span></span><b>Need units?</b><em></em><small>Build a ${f.b.bar} to train soldiers.</small></div>`);
  return w.join('');
}
function drawHint() {
  if (!V) return;
  const s = ui.sel, my = mine(), btn = (id, t, c = '') => `<button data-h="${id}" class="${c}">${t}</button>`; let t = '', b = '';
  const p = ui.pick && V.me.buildings.find(q => q.id === ui.pick);
  if (V.phase === 'over') t = V.winner === V.you ? 'You won.' : 'You lost. The enemy base is now visible.';
  else if (!my) t = V.phase === 'setup' ? 'Your base is ready. Waiting for the enemy.' : V.phase === 'battle' ? 'The enemy is moving.' : 'Waiting for a second player.';
  else if (s) {
    const none = s.t === 'spell' && G.SPELLS[s.k].side === 'none', a = aimCells();
    t = s.k === 'warp' && !s.id ? 'Tap the building to move.' : none ? G.SPELLS[s.k].info : !ui.aim ? (s.t === 'build' || s.k === 'warp' ? (s.t === 'build' && G.BUILDINGS[s.k].water ? 'Tap the water to place it.' : 'Tap your map to place it.') : s.k === 'nano' ? 'Tap a damaged building.' : 'Tap a target square.') : a && a.ok === false ? 'It does not fit there.' : 'Tap again to confirm.';
    if (s.t === 'build' && G.BUILDINGS[s.k].w !== G.BUILDINGS[s.k].h) b += btn('rot', 'Rotate');
    if (none || (ui.aim && !(a && a.ok === false))) b += btn('go', s.t === 'build' || s.k === 'warp' ? 'Place' : s.t === 'spell' ? 'Use' : 'Fire', 'go');
    b += btn('x', 'Cancel');
  } else if (p) {
    t = `<b>${F().b[p.k]}</b> health ${p.hp}/${p.max}${p.shMax ? `, shield ${p.sh}/${p.shMax}` : ''}`;
    if (V.phase === 'setup') b = btn('sell', 'Remove'); else if (p.k !== 'hq') b = btn('sell', `Sell +${Math.floor(G.buildCost(V.me.faction, p.k) * .4 * p.hp / p.max)}`);
  } else if (V.phase === 'setup') t = V.me.buildings.some(q => q.k === 'hq') ? 'Spend your credits, then press Start battle.' : `First, place your ${F().b.hq}.`;
  else t = ui.tab === 'build' ? 'Pick a building.' : ui.tab === 'army' ? 'Pick a weapon, then tap the enemy map.' : 'Pick a power.';
  $('hint').innerHTML = `<span>${ui.note ? esc(ui.note) : t}</span>${b}`;
}
$('hint').onclick = async e => {
  const h = e.target.dataset.h; if (!h) return;
  if (h === 'rot') { ui.rot = 1 - ui.rot; if (ui.aim) ui.aim = fit(...ui.aim); draw(); }
  if (h === 'x') { ui.sel = ui.aim = null; draw(); }
  if (h === 'go') fire();
  if (h === 'sell') { const id = ui.pick; if (await send({ type: 'sell', id })) { ui.pick = null; draw(); } }
};
$('sw').onclick = e => { const b = e.target.dataset.b; if (b) { ui.board = b; draw(); } };
$('tabs').onclick = e => { const t = e.target.dataset.t; if (!t) return; ui.tab = t; ui.sel = ui.aim = ui.pick = null; ui.board = t === 'build' ? 'own' : 'foe'; draw(); };
$('cards').onclick = e => {
  const el = e.target.closest('[data-c]'); if (!el) return;
  const [t, k] = el.dataset.c.split(':'); ui.pick = null; ui.note = '';
  if (!mine()) return say(V.phase === 'setup' ? 'You are ready. Waiting for the enemy.' : 'Wait for your turn.');
  if (el.classList.contains('no')) return say(el.querySelector('small').textContent + '.');
  if (t === 'train') return send({ type: 'train', k });
  const same = ui.sel && ui.sel.t === t && (ui.sel.k || ui.sel.id || '') == (k || '');
  ui.aim = null; ui.sel = same ? null : t === 'unit' ? { t, id: +k } : t === 'cannon' ? { t } : { t, k };
  if (ui.sel) ui.board = selSide() || ui.board; draw();
};
$('end').onclick = () => { if (V.phase === 'over') return home(); ui.sel = ui.aim = ui.pick = null; send({ type: V.phase === 'setup' ? 'ready' : 'end' }); };
function drawClock() {
  const el = $('clock'); if (!V || !clockEnd || V.phase === 'over') { el.textContent = V && V.phase === 'battle' ? 'R' + V.round : 'vs'; el.style.color = ''; return; }
  const s = Math.max(0, Math.ceil((clockEnd - Date.now()) / 1000)); el.textContent = s; el.style.color = s <= 15 ? 'var(--red)' : '';
}
setInterval(drawClock, 500);

// ---------- effects and sound ----------
let ac;
function beep(kind) {
  if (muted || !ac) return; const t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination);
  if (kind === 'boom' || kind === 'miss') {
    const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = kind === 'boom' ? 700 : 2200; g.gain.value = kind === 'boom' ? .7 : .12; n.buffer = b; n.connect(f).connect(g); n.start(t);
  } else {
    const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(kind === 'turn' ? 440 : 620, t); o.frequency.setValueAtTime(kind === 'turn' ? 660 : 820, t + .1); g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g); o.start(t); o.stop(t + .3);
  }
}
addEventListener('pointerdown', () => { try { ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume(); } catch { /* no sound */ } });
function play(list) {
  let d = 0;
  for (const f of list.slice(-6)) {
    const box = $(f.side === V.you ? 'own' : 'foe').querySelector('.board'), lay = box.querySelector('.fxs');
    f.cells.forEach((c, i) => setTimeout(() => {
      const e = document.createElement('div'); e.className = 'boom ' + c.r; e.style.cssText = pos(c.x, c.y, c.w, c.h); lay.append(e); setTimeout(() => e.remove(), 800);
      if (i % 3 === 0 || c.r === 'hit' || c.r === 'kill') beep(c.r === 'hit' || c.r === 'kill' ? 'boom' : c.r === 'miss' ? 'miss' : 'ping');
      if (c.r === 'hit' || c.r === 'kill') { box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }
    }, d + i * 60));
    if (f.back) setTimeout(() => { const e = document.createElement('div'); e.className = 'boom found'; e.style.cssText = pos(...f.back); lay.append(e); setTimeout(() => e.remove(), 800); }, d + 350);
    d += 300;
  }
}

// ---------- dialogs ----------
function dialog(kind, html) { const d = $('dlg'); d.dataset.kind = kind; d.innerHTML = html; if (!d.open) d.showModal(); }
$('dlg').addEventListener('cancel', e => { if ($('dlg').dataset.kind === 'lobby') e.preventDefault(); });
function lobby() {
  if ($('dlg').dataset.kind === 'lobby' && $('dlg').open) return;
  dialog('lobby', `<h2>Send this code to your friend</h2><div class="room">${esc(V.code)}</div><p>The game starts when they join. Keep this page open.</p><div class="row"><button class="go" data-d="link">Copy invite link</button><button data-d="leave">Cancel room</button></div>`);
}
function over() {
  if (!V || V.phase !== 'over') return; const w = V.winner === V.you;
  dialog('over', `<h2 style="font-size:32px">${w ? 'Victory!' : 'Defeat'}</h2><p>${esc(V.why)}. You destroyed ${V.me.kills} building${V.me.kills === 1 ? '' : 's'} and lost ${V.me.lost}.</p><div class="row"><button class="go" data-d="home">Play again</button><button data-d="close">Look at the maps</button></div>`);
}
function help() {
  dialog('help', `<h2>How to play</h2><ol><li>Place your HQ and spend your starting credits. The enemy cannot see your base.</li><li>On your turn you can do as many things as you can pay for: build, train, attack and use powers. Then press End turn.</li><li>Tap a target once to aim. Tap again to fire.</li><li>White dot: empty. Red square: enemy building, with its remaining health. Old empty marks fade after 5 rounds, because the enemy may build there.</li><li>Each unit attacks once per turn. New units are ready next turn.</li><li>Turrets shoot back at ground units. Anti-air shoots back at aircraft. Ships are safe from both.</li><li>Destroy the enemy HQ to win.</li></ol><p>Online turns last ${G.TURN_SECS} seconds. Missing 3 turns in a row loses the game.</p><button class="go" data-d="close">OK</button>`);
}
$('help1').onclick = help;
$('menu').onclick = () => dialog('menu', `<h2>Menu</h2><div class="row"><button data-d="help">How to play</button><button data-d="mute">Sound: ${muted ? 'off' : 'on'}</button></div><div class="row"><button data-d="${V.phase === 'over' ? 'home' : 'give'}">${V.phase === 'over' ? 'Leave' : 'Surrender'}</button><button class="go" data-d="close">Back to game</button></div>`);
$('dlg').onclick = async e => {
  const d = e.target.dataset.d; if (!d) return; const D = $('dlg');
  if (d === 'link') { const u = location.origin + location.pathname + '?room=' + V.code; try { await navigator.clipboard.writeText(u); e.target.textContent = 'Copied'; } catch { e.target.outerHTML = `<input readonly value="${esc(u)}">`; } return; }
  if (d === 'help') return help();
  if (d === 'mute') { muted = !muted; store.set('mute', muted); e.target.textContent = 'Sound: ' + (muted ? 'off' : 'on'); return; }
  if (d === 'give') return dialog('give', `<h2>Give up this game?</h2><div class="row"><button class="go" data-d="yes">Surrender</button><button data-d="close">Keep playing</button></div>`);
  D.dataset.kind = ''; D.close();
  if (d === 'yes') send({ type: 'surrender' });
  if (d === 'leave') { store.set('net', null); home(); }
  if (d === 'home') home();
};

if (window.claude?.hot) window.claude.hot.snapshot(() => ({ solo }));
home();
const room = new URLSearchParams(location.search).get('room');
if (room && !PRACTICE_ONLY) { $('code').value = room.slice(0, 5).toUpperCase(); $('msg').textContent = 'Pick a faction, then press Join room.'; }
