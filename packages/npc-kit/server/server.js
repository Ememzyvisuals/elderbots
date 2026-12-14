#!/usr/bin/env node
// Elderbots NPC server: lets game engines that cannot run JavaScript (Godot,
// Unity, Unreal, anything with HTTP) talk to every Elderbots brain. It runs on
// the player's own machine, needs no internet and no LLM.
//
//   node packages/npc-kit/server/server.js            (port 7701)
//   node packages/npc-kit/server/server.js --port 8000 --host 0.0.0.0
//
// API (JSON in, JSON out):
//   GET  /bots                          -> [{ id, name, year, language, engine, character }]
//   POST /chat  { bot, session, text }  -> { session, reply, spoken, mood }
//        session is any id the game picks, one per NPC (and per player if you like).
//        Leave text out to get the bot's greeting (reply is null if it has none).
//   POST /reset { session }             -> { session, reply }   (the greeting again)
//   POST /save  { session }             -> { session, data }    (what a learning bot learned)
//   POST /load  { session, bot, data }  -> { session }
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { loadBot, brains } from '../../brains/open.js';

const IDLE_MS = 30 * 60 * 1000;
const MAX_SESSIONS = 2000;

export function createElderbotsServer({ log = () => {} } = {}) {
  const sessions = new Map(); // id -> { bot, botId, seen }

  async function session(id, botId) {
    let s = sessions.get(id);
    if (s && botId && s.botId !== botId) { sessions.delete(id); s = null; }
    if (!s) {
      if (!botId) throw new HttpError(400, 'Unknown session. Send "bot" with the first message.');
      if (!brains[botId]) throw new HttpError(404, `No bot called ${botId}. GET /bots lists them.`);
      if (sessions.size >= MAX_SESSIONS) sweep(0);
      s = { bot: await loadBot(botId), botId, seen: Date.now() };
      sessions.set(id, s);
      log(`new session ${id} with ${botId}`);
    }
    s.seen = Date.now();
    return s;
  }

  function sweep(idle = IDLE_MS) {
    const now = Date.now();
    let oldest = null;
    for (const [id, s] of sessions) {
      if (now - s.seen > idle) sessions.delete(id);
      else if (!oldest || s.seen < sessions.get(oldest).seen) oldest = id;
    }
    if (idle === 0 && oldest && sessions.size >= MAX_SESSIONS) sessions.delete(oldest);
  }
  const timer = setInterval(() => sweep(), 60 * 1000);
  timer.unref();

  const out = (s, reply) => ({ reply, spoken: reply == null ? null : s.bot.lastSpoken ?? reply, mood: s.bot.mood ?? null });

  const routes = {
    'GET /bots': async () => Object.values(brains).map(({ id, name, year, language, engine, character }) => ({ id, name, year, language, engine, character })),
    'POST /chat': async (body) => {
      const id = String(body.session || body.bot || 'default');
      const s = await session(id, body.bot);
      const text = body.text;
      const reply = text == null ? s.bot.greeting() ?? null : s.bot.respond(String(text));
      return { session: id, ...out(s, reply) };
    },
    'POST /reset': async (body) => {
      const s = await session(String(body.session), body.bot);
      s.bot.reset();
      return { session: String(body.session), ...out(s, s.bot.greeting() ?? null) };
    },
    'POST /save': async (body) => {
      const s = await session(String(body.session));
      return { session: String(body.session), data: s.bot.export ? s.bot.export() : null };
    },
    'POST /load': async (body) => {
      const s = await session(String(body.session), body.bot);
      if (s.bot.load && body.data) s.bot.load(body.data);
      return { session: String(body.session) };
    },
  };

  const server = http.createServer(async (req, res) => {
    const headers = { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' };
    if (req.method === 'OPTIONS') { res.writeHead(204, headers); res.end(); return; }
    try {
      const route = routes[`${req.method} ${new URL(req.url, 'http://x').pathname}`];
      if (!route) throw new HttpError(404, 'Not found. Try GET /bots or POST /chat.');
      let body = {};
      if (req.method === 'POST') {
        let raw = '';
        for await (const chunk of req) { raw += chunk; if (raw.length > 1e6) throw new HttpError(413, 'Too big.'); }
        try { body = raw ? JSON.parse(raw) : {}; } catch { throw new HttpError(400, 'Body must be JSON.'); }
      }
      const result = await route(body);
      res.writeHead(200, headers);
      res.end(JSON.stringify(result));
    } catch (e) {
      res.writeHead(e.status || 500, headers);
      res.end(JSON.stringify({ error: e.message }));
    }
  });
  server.on('close', () => clearInterval(timer));
  server.sessions = sessions;
  return server;
}

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : def; };
  const port = Number(arg('port', 7701));
  const host = arg('host', '127.0.0.1');
  createElderbotsServer({ log: (m) => console.log(m) }).listen(port, host, () => {
    console.log(`Elderbots NPC server on http://${host}:${port}  (GET /bots, POST /chat)`);
  });
}
