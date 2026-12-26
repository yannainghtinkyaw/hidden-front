// Online rooms. Vercel runs this as a serverless function; rooms live in Upstash Redis.
import { randomBytes, randomInt } from 'node:crypto';
import { newGame, join, startSetup, act, tick, view } from '../engine.js';

const env = process.env;
const URL_ = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
const TOKEN = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
const TTL = 60 * 60 * 6; // rooms are deleted 6 hours after the last move
const LOCAL = !URL_ && !env.VERCEL; // memory storage only for local testing
const mem = new Map();

async function redis(...cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error('Database: ' + j.error);
  return j.result;
}
const load = async code => { const t = LOCAL ? mem.get(code) : await redis('GET', 'hf:' + code); return t ? JSON.parse(t) : null; };

// Save only if nobody else saved since we read (compares the version number).
const CAS = `local c=redis.call('GET',KEYS[1]) if not c then return 0 end if cjson.decode(c).v~=tonumber(ARGV[1]) then return 0 end redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]) return 1`;
async function save(s, oldV) {
  const t = JSON.stringify(s), k = s.code;
  if (LOCAL) { if (JSON.parse(mem.get(k) || '{}').v !== oldV) return false; mem.set(k, t); return true; }
  return (await redis('EVAL', CAS, 1, 'hf:' + k, oldV, t, TTL)) === 1;
}
async function create(s) {
  const t = JSON.stringify(s);
  if (LOCAL) { if (mem.has(s.code)) return false; mem.set(s.code, t); return true; }
  return (await redis('SET', 'hf:' + s.code, t, 'EX', TTL, 'NX')) === 'OK';
}
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 5 }, () => ABC[randomInt(ABC.length)]).join('');

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const fail = (c, m) => res.status(c).json({ error: m });
  if (req.method !== 'POST') return fail(405, 'POST only');
  if (!LOCAL && (!URL_ || !TOKEN)) return fail(503, 'Online play needs a database. In Vercel open Storage, add Upstash Redis, then redeploy.');
  try {
    const b = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) || {};
    if (b.op === 'create') {
      const token = randomBytes(16).toString('hex');
      for (let i = 0; i < 5; i++) {
        const s = newGame(newCode()); join(s, b.name, b.faction, token);
        if (await create(s)) return res.status(200).json({ token, code: s.code, view: view(s, 0) });
      }
      return fail(500, 'Could not make a room. Try again.');
    }
    const code = String(b.code || '').toUpperCase();
    if (!/^[A-Z0-9]{5}$/.test(code)) return fail(400, 'Room codes have 5 letters or numbers.');
    for (let i = 0; i < 6; i++) {
      const s = await load(code);
      if (!s) return fail(404, 'Room not found. It may have expired.');
      const v0 = s.v, now = Date.now();
      let changed = tick(s, now), token = b.token, pi;
      if (b.op === 'join') {
        token = randomBytes(16).toString('hex');
        pi = join(s, b.name, b.faction, token); startSetup(s, now); s.v++; changed = true;
      } else {
        pi = s.players.findIndex(p => token && p.token === token);
        if (pi < 0) return fail(403, 'You are not in this room.');
        if (b.op === 'act') { act(s, pi, b.action || {}, now); changed = true; }
        else if (b.op !== 'poll') return fail(400, 'Unknown request.');
      }
      if (changed && !(await save(s, v0))) continue; // someone saved first: try again
      if (b.op === 'poll' && b.v === s.v) return res.status(200).json({ same: true });
      return res.status(200).json({ token: b.op === 'join' ? token : undefined, code, view: view(s, pi, now) });
    }
    return fail(409, 'Busy, try again.');
  } catch (e) {
    const db = /^Database|fetch failed/.test(e.message);
    if (db) console.error(e);
    return fail(db ? 502 : 400, db ? 'Database problem. Check the Upstash settings.' : e.message);
  }
}
