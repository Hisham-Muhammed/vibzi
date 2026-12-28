// Vibzi standalone server — zero npm dependencies (Node 18+ built-ins only).
// Auth: Google Identity Services ID token, verified server-side against
// Google's tokeninfo endpoint. Session = HMAC-signed cookie.
// Storage: Supabase (Postgres via REST, service-role key, server-only)
// when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set; otherwise an
// in-memory store for local development only (data lost on restart).
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const SESSION_SECRET = process.env.SESSION_SECRET || 'dev-only-change-me';
const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const USE_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_KEY);
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
// Stay visible until the user taps Hide me. visible_until is a far
// future flag (renewed by heartbeat); freshness comes from last_fix_at:
// fresh (<=30 min) = live, stale but within 24h = recently active.
const VISIBLE_FLAG_MS = 365 * 24 * 3600000;
const STALE_MS = 30 * 60 * 1000;
const MAX_SPEED_KMH = 300; // fake-location / teleport sanity cap
const RECENT_MS = 24 * 3600000; // recently-active window for async connect
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || '';
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || '';
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:vibzi2025@gmail.com';

if (!GOOGLE_CLIENT_ID) console.warn('[vibzi] GOOGLE_CLIENT_ID not set — Google login disabled until configured (see README).');
if (!USE_SUPABASE) console.warn('[vibzi] Supabase not configured — using in-memory store (local dev only, data lost on restart).');
if (SESSION_SECRET === 'dev-only-change-me') console.warn('[vibzi] SESSION_SECRET not set — set a long random value in production.');

// ---------- storage layer ----------
const mem = { users: new Map(), messages: [], blocks: [], reports: [], pushSubs: [], nextMsgId: 1, nextReportId: 1,
              stats: new Map(), visitors: new Set() }; // local-dev store

async function sb(pathname, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${pathname}`, {
    ...options,
    headers: {
      apikey: SUPABASE_KEY,
      // New sb_secret_ keys are not JWTs: sending one as a Bearer token is
      // rejected by PostgREST. Only legacy JWT service-role keys go in
      // the Authorization header; sb_secret_ works via apikey alone.
      ...(SUPABASE_KEY.startsWith('sb_') ? {} : { Authorization: `Bearer ${SUPABASE_KEY}` }),
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const store = {
  async getUser(sub) {
    if (!USE_SUPABASE) return mem.users.get(sub) || null;
    const rows = await sb(`vibzi_users?google_sub=eq.${encodeURIComponent(sub)}&select=*`);
    return rows[0] ? rowToUser(rows[0]) : null;
  },
  async upsertUser(user) {
    if (!USE_SUPABASE) { mem.users.set(user.google_sub, user); return user; }
    const row = userToRow(user);
    const post = body => sb('vibzi_users?on_conflict=google_sub', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify(body),
    });
    // Live DB may not have optional columns yet (gender/status/campus —
    // user hasn't run the ALTER TABLEs). Retry stripping whichever named
    // column is missing so login/profile/visibility keep working; that
    // field simply won't persist until the SQL is run.
    let body = row;
    for (;;) {
      try {
        return rowToUser((await post(body))[0]);
      } catch (err) {
        const missing = OPTIONAL_COLUMNS.find(c => c in body && isColumnError(err, c));
        if (!missing) throw err;
        const { [missing]: _dropped, ...rest } = body;
        body = rest;
      }
    }
  },
  async allVisible() {
    const now = new Date().toISOString();
    if (!USE_SUPABASE) {
      return [...mem.users.values()].filter(u => u.visible_until && u.visible_until > Date.now());
    }
    const rows = await sb(`vibzi_users?visible_until=gt.${encodeURIComponent(now)}&select=*`);
    return rows.map(rowToUser);
  },
  async recentlyActive(sinceMs) {
    if (!USE_SUPABASE) {
      return [...mem.users.values()].filter(u => lastActiveAt(u) > sinceMs);
    }
    const since = new Date(sinceMs).toISOString();
    const rows = await sb(`vibzi_users?last_fix_at=gt.${encodeURIComponent(since)}&select=*`);
    return rows.map(rowToUser);
  },
  async allUsers() {
    if (!USE_SUPABASE) return [...mem.users.values()];
    const rows = await sb('vibzi_users?select=*');
    return rows.map(rowToUser);
  },
  // --- chat ---
  async messagesFor(sub) {
    if (!USE_SUPABASE) {
      return mem.messages.filter(m => m.sender_sub === sub || m.recipient_sub === sub);
    }
    const e = encodeURIComponent(sub);
    const rows = await sb(`vibzi_messages?or=(sender_sub.eq.${e},recipient_sub.eq.${e})&order=created_at.desc&limit=500&select=*`);
    return rows.map(rowToMessage).reverse();
  },
  async messagesBetween(a, b) {
    if (!USE_SUPABASE) {
      return mem.messages.filter(m =>
        (m.sender_sub === a && m.recipient_sub === b) ||
        (m.sender_sub === b && m.recipient_sub === a));
    }
    const ea = encodeURIComponent(a), eb = encodeURIComponent(b);
    const rows = await sb(`vibzi_messages?or=(and(sender_sub.eq.${ea},recipient_sub.eq.${eb}),and(sender_sub.eq.${eb},recipient_sub.eq.${ea}))&order=created_at.asc&limit=200&select=*`);
    return rows.map(rowToMessage);
  },
  async insertMessage(sender, recipient, body) {
    if (!USE_SUPABASE) {
      const m = { id: mem.nextMsgId++, sender_sub: sender, recipient_sub: recipient,
                  body, created_at: Date.now(), read_at: null };
      mem.messages.push(m); return m;
    }
    const rows = await sb('vibzi_messages', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ sender_sub: sender, recipient_sub: recipient, body }),
    });
    return rowToMessage(rows[0]);
  },
  async markRead(reader, sender) {
    if (!USE_SUPABASE) {
      for (const m of mem.messages) {
        if (m.recipient_sub === reader && m.sender_sub === sender && !m.read_at) m.read_at = Date.now();
      }
      return;
    }
    const er = encodeURIComponent(reader), es = encodeURIComponent(sender);
    await sb(`vibzi_messages?recipient_sub=eq.${er}&sender_sub=eq.${es}&read_at=is.null`, {
      method: 'PATCH',
      body: JSON.stringify({ read_at: new Date().toISOString() }),
    });
  },
  async blocksFor(sub) {
    if (!USE_SUPABASE) {
      return mem.blocks.filter(b => b.blocker_sub === sub || b.blocked_sub === sub);
    }
    const e = encodeURIComponent(sub);
    return sb(`vibzi_blocks?or=(blocker_sub.eq.${e},blocked_sub.eq.${e})&select=*`);
  },
  async addBlock(blocker, blocked) {
    if (!USE_SUPABASE) {
      if (!mem.blocks.some(b => b.blocker_sub === blocker && b.blocked_sub === blocked)) {
        mem.blocks.push({ blocker_sub: blocker, blocked_sub: blocked });
      }
      return;
    }
    await sb('vibzi_blocks?on_conflict=blocker_sub,blocked_sub', {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates' },
      body: JSON.stringify({ blocker_sub: blocker, blocked_sub: blocked }),
    });
  },
  async removeBlock(blocker, blocked) {
    if (!USE_SUPABASE) {
      mem.blocks = mem.blocks.filter(b => !(b.blocker_sub === blocker && b.blocked_sub === blocked));
      return;
    }
    await sb(`vibzi_blocks?blocker_sub=eq.${encodeURIComponent(blocker)}&blocked_sub=eq.${encodeURIComponent(blocked)}`,
      { method: 'DELETE' });
  },
  // --- reports ---
  async recentReports(reporter, sinceMs) {
    if (!USE_SUPABASE) {
      return mem.reports.filter(r => r.reporter_sub === reporter && r.created_at > sinceMs);
    }
    const e = encodeURIComponent(reporter);
    const since = new Date(sinceMs).toISOString();
    return sb(`vibzi_reports?reporter_sub=eq.${e}&created_at=gt.${encodeURIComponent(since)}&select=id`);
  },
  async insertReport(reporter, reported, reason, note) {
    if (!USE_SUPABASE) {
      const r = { id: mem.nextReportId++, reporter_sub: reporter, reported_sub: reported,
                  reason, note, created_at: Date.now() };
      mem.reports.push(r); return r;
    }
    const rows = await sb('vibzi_reports', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ reporter_sub: reporter, reported_sub: reported, reason, note }),
    });
    return rows[0];
  },
  // --- web push subscriptions ---
  async upsertPushSub(sub, endpoint, p256dh, auth) {
    if (!USE_SUPABASE) {
      const ex = mem.pushSubs.find(x => x.endpoint === endpoint);
      if (ex) Object.assign(ex, { google_sub: sub, p256dh, auth });
      else mem.pushSubs.push({ google_sub: sub, endpoint, p256dh, auth });
      return;
    }
    await sb('vibzi_push_subs?on_conflict=endpoint', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({ google_sub: sub, endpoint, p256dh, auth }),
    });
  },
  async pushSubsFor(sub) {
    if (!USE_SUPABASE) return mem.pushSubs.filter(x => x.google_sub === sub);
    return sb(`vibzi_push_subs?google_sub=eq.${encodeURIComponent(sub)}&select=*`);
  },
  async deletePushSub(endpoint) {
    if (!USE_SUPABASE) {
      mem.pushSubs = mem.pushSubs.filter(x => x.endpoint !== endpoint);
      return;
    }
    await sb(`vibzi_push_subs?endpoint=eq.${encodeURIComponent(endpoint)}`,
      { method: 'DELETE' });
  },
  // --- delete account: user row + their messages/blocks/reports-by-them ---
  async deleteAccount(sub) {
    if (!USE_SUPABASE) {
      mem.users.delete(sub);
      mem.messages = mem.messages.filter(m => m.sender_sub !== sub && m.recipient_sub !== sub);
      mem.blocks = mem.blocks.filter(b => b.blocker_sub !== sub && b.blocked_sub !== sub);
      mem.reports = mem.reports.filter(r => r.reporter_sub !== sub);
      mem.pushSubs = mem.pushSubs.filter(x => x.google_sub !== sub);
      return;
    }
    const e = encodeURIComponent(sub);
    // Tables added by later migrations may not exist yet; a missing
    // table means there is nothing of theirs to delete in it.
    const del = async pathname => {
      try { await sb(pathname, { method: 'DELETE' }); }
      catch (err) { if (!chatNotSetUp(err)) throw err; }
    };
    await del(`vibzi_messages?or=(sender_sub.eq.${e},recipient_sub.eq.${e})`);
    await del(`vibzi_blocks?or=(blocker_sub.eq.${e},blocked_sub.eq.${e})`);
    await del(`vibzi_reports?reporter_sub=eq.${e}`);
    await del(`vibzi_push_subs?google_sub=eq.${e}`);
    await sb(`vibzi_users?google_sub=eq.${e}`, { method: 'DELETE' });
  },
};

function rowToMessage(r) {
  return {
    id: r.id, sender_sub: r.sender_sub, recipient_sub: r.recipient_sub,
    body: r.body,
    created_at: typeof r.created_at === 'number' ? r.created_at : Date.parse(r.created_at),
    read_at: r.read_at ? Date.parse(r.read_at) : null,
  };
}

// Opaque per-person chat id: HMAC of the google_sub. Other users never see
// google_sub/email; the server resolves a token by recomputing it.
function chatToken(sub) {
  return crypto.createHmac('sha256', SESSION_SECRET).update('chat:' + sub).digest('base64url').slice(0, 32);
}
async function resolveChatToken(token) {
  if (!token || typeof token !== 'string' || token.length > 64) return null;
  const users = await store.allUsers();
  return users.find(u => chatToken(u.google_sub) === token) || null;
}
const isBlockedPair = (blocks, a, b) => blocks.some(x =>
  (x.blocker_sub === a && x.blocked_sub === b) ||
  (x.blocker_sub === b && x.blocked_sub === a));

// Send rate limit: max 20 messages/minute/user (in-memory, per instance).
const sendLog = new Map(); // sub -> [timestamps]
function rateLimited(sub) {
  const now = Date.now();
  const arr = (sendLog.get(sub) || []).filter(ts => now - ts < 60000);
  sendLog.set(sub, arr);
  return arr.length >= 20;
}
function recordSend(sub) {
  const arr = sendLog.get(sub) || []; arr.push(Date.now()); sendLog.set(sub, arr);
}
const chatNotSetUp = err => /vibzi_(messages|blocks|reports|push_subs)/.test(err.message) &&
  /(404|PGRST205|does not exist|Could not find)/.test(err.message);

// Optional profile columns added by later migrations.
const OPTIONAL_COLUMNS = ['gender', 'status', 'campus', 'voice_status', 'streak_days', 'last_visible_date'];
// PostgREST/Postgres errors when an optional column doesn't exist yet.
const isColumnError = (err, col) => err.message.includes(col) &&
  /(PGRST204|42703|does not exist|Could not find)/.test(err.message);

// Wave rate limits: max 10 waves/hour/sender, 1 wave/pair/hour.
// DB message history is checked too, so limits survive restarts.
const waveLog = new Map(); // sub -> [timestamps]
const wavePairLog = new Map(); // 'sender>peer' -> timestamp

function userToRow(u) {
  return {
    google_sub: u.google_sub, email: u.email, name: u.name,
    // Only send optional fields when known/set; undefined = column may
    // not exist yet in the live DB.
    ...(u.gender !== undefined ? { gender: u.gender } : {}),
    ...(u.status !== undefined ? { status: u.status } : {}),
    ...(u.campus !== undefined ? { campus: u.campus } : {}),
    ...(u.voice_status !== undefined ? { voice_status: u.voice_status } : {}),
    ...(u.streak_days !== undefined ? { streak_days: u.streak_days } : {}),
    ...(u.last_visible_date !== undefined ? { last_visible_date: u.last_visible_date } : {}),
    photo_url: u.photo_url || null, handles: u.handles || [],
    lat: u.lat ?? null, lng: u.lng ?? null,
    visible_until: u.visible_until ? new Date(u.visible_until).toISOString() : null,
    last_fix_at: u.last_fix_at ? new Date(u.last_fix_at).toISOString() : null,
    updated_at: new Date().toISOString(),
  };
}
function rowToUser(r) {
  return {
    google_sub: r.google_sub, email: r.email, name: r.name,
    gender: 'gender' in r ? r.gender : undefined, // undefined pre-migration
    status: 'status' in r ? r.status : undefined,
    campus: 'campus' in r ? r.campus : undefined,
    voice_status: 'voice_status' in r ? r.voice_status : undefined,
    streak_days: 'streak_days' in r ? r.streak_days : undefined,
    last_visible_date: 'last_visible_date' in r ? r.last_visible_date : undefined,
    photo_url: r.photo_url, handles: r.handles || [],
    lat: r.lat, lng: r.lng,
    visible_until: r.visible_until ? Date.parse(r.visible_until) : null,
    last_fix_at: r.last_fix_at ? Date.parse(r.last_fix_at) : null,
    created_at: r.created_at
      ? (typeof r.created_at === 'number' ? r.created_at : Date.parse(r.created_at))
      : null,
  };
}


// ---------- private visitor analytics ----------
// Daily counters in vibzi_stats + hashed uniques in vibzi_visitors.
// Raw IPs are never stored: unique hash = HMAC(date + IP + UA) with the
// session secret as salt, so hashes rotate daily and can't be reversed.
// Counting is fire-and-forget and fully swallowed on error — if the
// stats tables don't exist yet (SQL not run), the app is unaffected.
const ADMIN_EMAIL = 'hisham7muhammed@gmail.com';
const istToday = () => new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);
const BOT_UA = /bot|crawl|spider|uptimerobot|pingdom|headless|curl|wget|python-requests|facebookexternalhit|whatsapp|telegram|preview|monitor|healthcheck|lighthouse|node-fetch/i;
let statsBrokenUntil = 0; // back off if tables missing, retry every 5 min
const statsNotSetUp = err => /vibzi_(stats|visitors)/.test(err.message) &&
  /(404|PGRST205|does not exist|Could not find)/.test(err.message);

function memStatRow(date) {
  if (!mem.stats.has(date)) {
    mem.stats.set(date, { date, visits: 0, uniques: 0, signups: 0, visible: 0, messages: 0 });
  }
  return mem.stats.get(date);
}
async function bumpStat(field) {
  const date = istToday();
  if (!USE_SUPABASE) { memStatRow(date)[field]++; return; }
  if (Date.now() < statsBrokenUntil) return;
  try {
    // Atomic increment via RPC (created by schema.sql).
    await sb('rpc/vibzi_bump_stat', {
      method: 'POST', body: JSON.stringify({ p_date: date, p_field: field }),
    });
  } catch (err) {
    if (statsNotSetUp(err)) {
      // Stats tables not created yet — stay quiet, retry in 5 minutes.
      statsBrokenUntil = Date.now() + 5 * 60000;
      return;
    }
    // RPC missing but table exists: read-modify-write fallback.
    try {
      const rows = await sb(`vibzi_stats?date=eq.${date}&select=*`);
      const row = rows[0] || { date, visits: 0, uniques: 0, signups: 0, visible: 0, messages: 0 };
      row[field] = (row[field] || 0) + 1;
      await sb('vibzi_stats?on_conflict=date', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify(row),
      });
    } catch (err2) {
      if (statsNotSetUp(err2)) statsBrokenUntil = Date.now() + 5 * 60000;
    }
  }
}
const bump = field => { bumpStat(field).catch(() => {}); }; // fire-and-forget

// In-memory throttle: hashes already checked today skip the DB round-trip.
const seenHashes = new Set();
let seenHashesDate = '';
async function trackUnique(hash) {
  const date = istToday();
  if (seenHashesDate !== date) { seenHashes.clear(); seenHashesDate = date; }
  if (seenHashes.has(hash)) return;
  seenHashes.add(hash);
  if (!USE_SUPABASE) {
    const key = `${date}:${hash}`;
    if (!mem.visitors.has(key)) { mem.visitors.add(key); memStatRow(date).uniques++; }
    return;
  }
  if (Date.now() < statsBrokenUntil) return;
  try {
    const inserted = await sb('vibzi_visitors?on_conflict=date,hash', {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
      body: JSON.stringify({ date, hash }),
    });
    if (inserted && inserted.length) bump('uniques');
  } catch (err) {
    if (statsNotSetUp(err)) statsBrokenUntil = Date.now() + 5 * 60000;
  }
}
function trackVisit(req) {
  const ua = req.headers['user-agent'] || '';
  if (!ua || BOT_UA.test(ua)) return; // bots / uptime pings excluded
  bump('visits');
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '')
    .split(',')[0].trim();
  const hash = crypto.createHmac('sha256', SESSION_SECRET)
    .update(`${istToday()}|${ip}|${ua}`).digest('hex').slice(0, 32);
  trackUnique(hash).catch(() => {});
}
async function getStats() {
  const days = [];
  for (let i = 13; i >= 0; i--) {
    days.push(new Date(Date.now() + 5.5 * 3600000 - i * 86400000).toISOString().slice(0, 10));
  }
  let rows;
  if (!USE_SUPABASE) {
    rows = days.map(d => mem.stats.get(d) ||
      { date: d, visits: 0, uniques: 0, signups: 0, visible: 0, messages: 0 });
  } else {
    const found = await sb(
      `vibzi_stats?date=gte.${days[0]}&order=date.asc&select=*`); // throws if missing
    const byDate = new Map(found.map(r => [r.date, r]));
    rows = days.map(d => byDate.get(d) ||
      { date: d, visits: 0, uniques: 0, signups: 0, visible: 0, messages: 0 });
  }
  const clean = rows.map(r => ({
    date: r.date, visits: r.visits || 0, uniques: r.uniques || 0,
    signups: r.signups || 0, visible: r.visible || 0, messages: r.messages || 0,
  }));
  const totals = clean.reduce((t, r) => ({
    visits: t.visits + r.visits, uniques: t.uniques + r.uniques,
    signups: t.signups + r.signups, visible: t.visible + r.visible,
    messages: t.messages + r.messages,
  }), { visits: 0, uniques: 0, signups: 0, visible: 0, messages: 0 });
  const all = await store.allUsers();
  const visibleNow = all.filter(u => isLive(u)).length;
  // Aggregate proximity insight from last known lat/lng (admin-only).
  // Only counts leave the server — never individual locations.
  const located = all.filter(u =>
    typeof u.lat === 'number' && typeof u.lng === 'number' &&
    Number.isFinite(u.lat) && Number.isFinite(u.lng) &&
    Math.abs(u.lat) <= 90 && Math.abs(u.lng) <= 180);
  // Cap pair computation sensibly as the user base grows; a latitude
  // pre-filter skips the haversine for pairs that cannot be within 50 km.
  const MAX_PROXIMITY_USERS = 5000;
  const proxUsers = located.slice(0, MAX_PROXIMITY_USERS);
  const pairCounts = { within_1km: 0, within_5km: 0, within_10km: 0,
                       within_25km: 0, within_50km: 0 };
  const hasNeighbor10 = new Set(), hasNeighbor50 = new Set();
  const LAT_50KM_DEG = 0.45; // ~50 km of latitude
  for (let i = 0; i < proxUsers.length; i++) {
    for (let j = i + 1; j < proxUsers.length; j++) {
      const a = proxUsers[i], b = proxUsers[j];
      if (Math.abs(a.lat - b.lat) > LAT_50KM_DEG) continue;
      const d = haversineM(a.lat, a.lng, b.lat, b.lng);
      if (d > 50000) continue;
      pairCounts.within_50km++;
      hasNeighbor50.add(i); hasNeighbor50.add(j);
      if (d <= 25000) pairCounts.within_25km++;
      if (d <= 10000) {
        pairCounts.within_10km++;
        hasNeighbor10.add(i); hasNeighbor10.add(j);
      }
      if (d <= 5000) pairCounts.within_5km++;
      if (d <= 1000) pairCounts.within_1km++;
    }
  }
  const proximity = {
    users_with_location: located.length,
    pairs: pairCounts,
    users_with_neighbor: {
      within_10km: hasNeighbor10.size,
      within_50km: hasNeighbor50.size,
    },
    computed_users: proxUsers.length,
    capped: located.length > MAX_PROXIMITY_USERS,
  };
  // Admin-only registered-users list: name + self-declared handles/campus
  // only. Never email, google_sub or location.
  const users = all
    .slice()
    .sort((a, b) => (b.created_at || 0) - (a.created_at || 0))
    .slice(0, 200)
    .map(u => ({
      name: u.name || 'Vibzi user',
      instagram_ids: (u.handles || []).filter(h => h.platform === 'instagram').map(h => h.value),
      snapchat_ids: (u.handles || []).filter(h => h.platform === 'snapchat').map(h => h.value),
      campus: u.campus || null,
      joined: u.created_at ? new Date(u.created_at).toISOString() : null,
      last_visible: u.last_visible_date || null,
    }));
  return { today: clean[clean.length - 1], days: clean, totals,
           registered: all.length, visible_now: visibleNow, proximity, users };
}

// ---------- helpers ----------
// Last time a user went visible (last_fix_at updates on every heartbeat).
function lastActiveAt(u) {
  return u?.last_fix_at || 0;
}
// Visible flag: on until Hide is tapped (visible_until far future).
// Pre-stay-visible rows have visible_until = last fix + 5 min, so a
// recently-expired flag still counts as "was visible" for 24h grace.
const visibleFlagOn = (u, now = Date.now()) =>
  Boolean(u && u.visible_until && u.visible_until > now - RECENT_MS);
const isVisibleNow = (u, now = Date.now()) =>
  Boolean(u && u.visible_until && u.visible_until > now);
// Live = flag on + fresh fix. Stale flag-on users are recently active.
const isLive = (u, now = Date.now()) =>
  Boolean(u && u.visible_until && u.visible_until > now &&
    now - lastActiveAt(u) <= STALE_MS);
// Coarse "active ago" bucket only — never an exact timestamp.
function activeAgoBucket(lastMs, now = Date.now()) {
  const h = (now - lastMs) / 3600000;
  if (h < 1) return 'under-1h';
  if (h < 3) return '1-3h';
  if (h < 6) return '3-6h';
  if (h < 12) return '6-12h';
  return '12-24h';
}
// Async connect rule: sender must be visible now (fresh location);
// peer must be visible now OR recently active (24h), within radius
// by last known location. Exact locations never leave the server.
function canContact(user, peer, radius, now = Date.now()) {
  if (!isVisibleNow(user, now) || user.lat == null || peer.lat == null) return false;
  // Peer: not hidden (flag on / grace) and active within 24h.
  if (!visibleFlagOn(peer, now) || now - lastActiveAt(peer) > RECENT_MS) return false;
  return haversineM(user.lat, user.lng, peer.lat, peer.lng) <= radius;
}
function haversineM(aLat, aLng, bLat, bLng) {
  const R = 6371000, toRad = d => d * Math.PI / 180;
  const dLat = toRad(bLat - aLat), dLng = toRad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
// Approximate buckets only — exact distance/location never leaves the server.
function distanceBucket(m) {
  if (m < 100) return 'Under 100 m away';
  if (m < 250) return '100-250 m away';
  if (m < 500) return '250-500 m away';
  if (m < 1000) return '500 m - 1 km away';
  if (m < 2000) return '1-2 km away';
  if (m < 5000) return '2-5 km away';
  if (m < 10000) return '5-10 km away';
  if (m < 25000) return '10-25 km away';
  return '25-50 km away';
}
// Rough bearing sector for radar placement (8 sectors, no exact position).
function bearingSector(aLat, aLng, bLat, bLng) {
  const toRad = d => d * Math.PI / 180;
  const y = Math.sin(toRad(bLng - aLng)) * Math.cos(toRad(bLat));
  const x = Math.cos(toRad(aLat)) * Math.sin(toRad(bLat)) -
    Math.sin(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.cos(toRad(bLng - aLng));
  const deg = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  return Math.round(deg / 45) % 8; // 0=N,1=NE,... (radar is schematic)
}

const HANDLE_RE = /^[A-Za-z0-9._]{1,30}$/;
function cleanHandle(raw, platform) {
  if (typeof raw !== 'string') return { error: 'empty' };
  let v = raw.trim();
  if (!v) return { error: 'empty' };
  // Accept a pasted profile link.
  const linkMatch = v.match(/(?:instagram\.com|snapchat\.com\/add)\/([A-Za-z0-9._]+)/i);
  if (linkMatch) v = linkMatch[1];
  if (v.startsWith('@')) v = v.slice(1);
  if (v.includes('@')) return { error: 'at-inside', suggestion: v.split('@')[0] };
  if (!HANDLE_RE.test(v)) return { error: 'invalid-chars' };
  if (platform === 'snapchat' && !/^[A-Za-z0-9._-]{3,15}$/.test(v)) return { error: 'invalid-chars' };
  return { value: v };
}

// ---------- session cookie ----------
function signSession(sub) {
  const payload = Buffer.from(JSON.stringify({ sub, exp: Date.now() + 30 * 24 * 3600 * 1000 })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}
function readSession(req) {
  const cookie = (req.headers.cookie || '').split(';').map(s => s.trim())
    .find(s => s.startsWith('vibzi_session='));
  if (!cookie) return null;
  const [payload, sig] = cookie.slice('vibzi_session='.length).split('.');
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig), expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return data.exp > Date.now() ? data.sub : null;
  } catch { return null; }
}

// ---------- web push (VAPID + aes128gcm, zero dependencies) ----------
const b64u = buf => Buffer.from(buf).toString('base64url');
const fromB64u = str => Buffer.from(str, 'base64url');
function vapidJwt(endpoint) {
  const header = b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const payload = b64u(JSON.stringify({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: VAPID_SUBJECT,
  }));
  const pub = fromB64u(VAPID_PUBLIC_KEY); // 0x04 || x || y
  const key = crypto.createPrivateKey({ format: 'jwk', key: {
    kty: 'EC', crv: 'P-256',
    x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33, 65)),
    d: VAPID_PRIVATE_KEY,
  }});
  const sig = crypto.sign('sha256', Buffer.from(`${header}.${payload}`),
    { key, dsaEncoding: 'ieee-p1363' });
  return `${header}.${payload}.${b64u(sig)}`;
}
// RFC 8291 aes128gcm payload encryption.
function encryptPushPayload(sub, plaintext) {
  const uaPublic = fromB64u(sub.p256dh);
  const authSecret = fromB64u(sub.auth);
  const ecdh = crypto.createECDH('prime256v1');
  ecdh.generateKeys();
  const asPublic = ecdh.getPublicKey(); // uncompressed 65 bytes
  const shared = ecdh.computeSecret(uaPublic);
  const keyInfo = Buffer.concat([
    Buffer.from('WebPush: info\0'), uaPublic, asPublic]);
  const ikm = Buffer.from(crypto.hkdfSync('sha256', shared, authSecret, keyInfo, 32));
  const salt = crypto.randomBytes(16);
  const cek = Buffer.from(crypto.hkdfSync('sha256', ikm, salt,
    Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(crypto.hkdfSync('sha256', ikm, salt,
    Buffer.from('Content-Encoding: nonce\0'), 12));
  const cipher = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const record = Buffer.concat([Buffer.from(plaintext), Buffer.from([2])]); // delimiter
  const encrypted = Buffer.concat([cipher.update(record), cipher.final(),
    cipher.getAuthTag()]);
  const header = Buffer.alloc(16 + 4 + 1);
  salt.copy(header, 0);
  header.writeUInt32BE(4096, 16); // record size
  header[20] = asPublic.length;
  return Buffer.concat([header, asPublic, encrypted]);
}
async function sendPushToUser(sub, payloadObj) {
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    console.warn('[vibzi] push skipped: VAPID keys not configured');
    return { subscriptions: 0, results: [] };
  }
  let subs;
  try { subs = await store.pushSubsFor(sub); }
  catch (err) { // table not created yet — push simply off
    console.warn('[vibzi] push subs lookup failed:', err.message);
    return { subscriptions: 0, results: [] };
  }
  if (!subs.length) console.log('[vibzi] push: recipient has no subscription');
  const plaintext = JSON.stringify(payloadObj);
  const results = await Promise.all(subs.map(async s => {
    const host = (() => { try { return new URL(s.endpoint).host; } catch { return '?'; } })();
    try {
      const res = await fetch(s.endpoint, {
        method: 'POST',
        headers: {
          Authorization: `vapid t=${vapidJwt(s.endpoint)}, k=${VAPID_PUBLIC_KEY}`,
          'Content-Encoding': 'aes128gcm',
          'Content-Type': 'application/octet-stream',
          TTL: '86400', Urgency: 'high',
        },
        body: encryptPushPayload(s, plaintext),
      });
      console.log(`[vibzi] push -> ${host} status ${res.status}`);
      if (res.status === 404 || res.status === 410) {
        await store.deletePushSub(s.endpoint).catch(() => {});
      } else if (!res.ok) {
        console.warn(`[vibzi] push rejected ${res.status}:`,
          (await res.text().catch(() => '')).slice(0, 200));
      }
      return res.status;
    } catch (err) {
      console.warn(`[vibzi] push -> ${host} failed:`, err.message);
      return 0;
    }
  }));
  return { subscriptions: subs.length, results };
}
// New-nearby push: when someone becomes live, tell ALL registered
// users within 10 km (by last known location) who enabled push alerts,
// regardless of when they were last active. Only users with a push
// subscription actually receive it. Max 1/hour/recipient, nearest 50.
// No name or location is included in the notification.
const nearbyPushLog = new Map(); // recipient sub -> last push ts
async function notifyNearbyOfArrival(user) {
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || user.lat == null) return;
  const now = Date.now();
  let blocks = [];
  try { blocks = await store.blocksFor(user.google_sub); } catch { /* ignore */ }
  const targets = (await store.allUsers())
    .filter(o => o.google_sub !== user.google_sub && o.lat != null &&
      !isBlockedPair(blocks, user.google_sub, o.google_sub) &&
      now - (nearbyPushLog.get(o.google_sub) || 0) > 3600000)
    .map(o => ({ o, dist: haversineM(user.lat, user.lng, o.lat, o.lng) }))
    .filter(({ dist }) => dist <= 10000)
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 50)
    .map(({ o }) => o);
  for (const o of targets) {
    nearbyPushLog.set(o.google_sub, now);
    sendPushToUser(o.google_sub, {
      title: 'Vibzi', body: 'Someone near you is on Vibzi 👋 Open to see who', url: '/',
    }).catch(() => {});
  }
}

// ---------- http plumbing ----------
function sendJson(res, status, obj, extraHeaders = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json', ...extraHeaders });
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > 2_000_000) reject(new Error('body too large')); chunks.push(c); });
    req.on('end', () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : {}); }
      catch { reject(new Error('invalid JSON')); }
    });
    req.on('error', reject);
  });
}
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain' };
function serveStatic(req, res, pathname) {
  const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const file = path.join(PUBLIC_DIR, rel);
  if (!file.startsWith(PUBLIC_DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    const nf = path.join(PUBLIC_DIR, '404.html');
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    return fs.existsSync(nf) ? fs.createReadStream(nf).pipe(res) : res.end('Not found');
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}

// Honest badge: NOT identity verification (we can't verify Insta/Snap
// ownership). "Complete profile" = photo + at least one handle +
// status or campus set.
const isCompleteProfile = u => Boolean(u && u.photo_url &&
  (u.handles || []).length && (u.status || u.campus));

function publicProfile(u) {
  return { name: u.name, gender: u.gender ?? null,
           status: u.status ?? null, campus: u.campus ?? null,
           voice_status: u.voice_status ?? null,
           streak_days: u.streak_days ?? 0,
           photo_url: u.photo_url || null, handles: u.handles || [],
           complete: isCompleteProfile(u) };
}

async function requireUser(req, res) {
  const sub = readSession(req);
  if (!sub) { sendJson(res, 401, { error: 'not-logged-in' }); return null; }
  const user = await store.getUser(sub);
  if (!user) { sendJson(res, 401, { error: 'not-logged-in' }); return null; }
  return user;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;
  try {
    if (p === '/api/config') {
      return sendJson(res, 200, { googleClientId: GOOGLE_CLIENT_ID,
        vapidPublicKey: VAPID_PUBLIC_KEY || null });
    }
    if (p === '/api/auth/google' && req.method === 'POST') {
      if (!GOOGLE_CLIENT_ID) return sendJson(res, 503, { error: 'google-not-configured' });
      const { credential } = await readBody(req);
      if (!credential) return sendJson(res, 400, { error: 'missing-credential' });
      // Verify the ID token with Google (checks signature + expiry).
      const infoRes = await fetch('https://oauth2.googleapis.com/tokeninfo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ id_token: credential }),
      });
      if (!infoRes.ok) return sendJson(res, 401, { error: 'invalid-token' });
      const info = await infoRes.json();
      if (info.aud !== GOOGLE_CLIENT_ID) return sendJson(res, 401, { error: 'wrong-audience' });
      if (!['accounts.google.com', 'https://accounts.google.com'].includes(info.iss)) {
        return sendJson(res, 401, { error: 'wrong-issuer' });
      }
      let user = await store.getUser(info.sub);
      const isNewUser = !user;
      if (!user) {
        user = await store.upsertUser({
          google_sub: info.sub, email: info.email, name: info.name || 'Vibzi user',
          photo_url: info.picture || null, handles: [], gender: null,
          status: null, campus: null, voice_status: null,
          streak_days: 0, last_visible_date: null, lat: null, lng: null,
          visible_until: null, last_fix_at: null,
        });
      }
      if (isNewUser) bump('signups');
      const cookie = `vibzi_session=${signSession(info.sub)}; HttpOnly; Path=/; Max-Age=${30 * 24 * 3600}; SameSite=Lax${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;
      return sendJson(res, 200, { user: publicProfile(user) }, { 'Set-Cookie': cookie });
    }
    if (p === '/api/auth/logout' && req.method === 'POST') {
      return sendJson(res, 200, { ok: true },
        { 'Set-Cookie': 'vibzi_session=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax' });
    }
    if (p === '/api/me' && req.method === 'GET') {
      const user = await requireUser(req, res); if (!user) return;
      return sendJson(res, 200, {
        user: publicProfile(user),
        visible: Boolean(user.visible_until && user.visible_until > Date.now()),
        visibleUntil: user.visible_until,
      });
    }
    if (p === '/api/me' && req.method === 'DELETE') {
      const user = await requireUser(req, res); if (!user) return;
      await store.deleteAccount(user.google_sub);
      sendLog.delete(user.google_sub);
      waveLog.delete(user.google_sub);
      for (const k of [...wavePairLog.keys()]) {
        if (k.startsWith(user.google_sub + '>') || k.endsWith('>' + user.google_sub)) {
          wavePairLog.delete(k);
        }
      }
      return sendJson(res, 200, { ok: true, deleted: true },
        { 'Set-Cookie': 'vibzi_session=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax' });
    }
    if (p === '/api/profile' && req.method === 'PUT') {
      const user = await requireUser(req, res); if (!user) return;
      const body = await readBody(req);
      if (typeof body.name === 'string' && body.name.trim()) user.name = body.name.trim().slice(0, 60);
      if (body.photo_url !== undefined) {
        // Accept a small resized data URL (client resizes to <=256px JPEG).
        if (body.photo_url === null || (typeof body.photo_url === 'string' &&
            body.photo_url.startsWith('data:image/') && body.photo_url.length < 400_000)) {
          user.photo_url = body.photo_url;
        } else return sendJson(res, 400, { error: 'photo-too-large' });
      }
      if (Array.isArray(body.handles)) {
        const cleaned = [];
        for (const h of body.handles.slice(0, 6)) {
          if (!['instagram', 'snapchat'].includes(h.platform)) {
            return sendJson(res, 400, { error: 'bad-platform' });
          }
          const r = cleanHandle(h.value, h.platform);
          if (r.error) return sendJson(res, 400, { error: r.error, suggestion: r.suggestion || null, value: h.value });
          cleaned.push({ platform: h.platform, value: r.value });
        }
        user.handles = cleaned;
      }
      if (body.gender !== undefined) {
        // Optional, self-declared only; null/'' = prefer not to say.
        if (body.gender === null || body.gender === '') user.gender = null;
        else if (['female', 'male'].includes(body.gender)) user.gender = body.gender;
        else return sendJson(res, 400, { error: 'bad-gender' });
      }
      for (const field of ['status', 'campus']) {
        if (body[field] !== undefined) {
          if (body[field] === null || body[field] === '') user[field] = null;
          else if (typeof body[field] === 'string') {
            user[field] = body[field].trim().slice(0, field === 'campus' ? 80 : 60) || null;
          } else return sendJson(res, 400, { error: `bad-${field}` });
        }
      }
      if (body.voice_status !== undefined) {
        // Up to 10s voice note as data URL, capped ~300KB base64.
        if (body.voice_status === null || body.voice_status === '') user.voice_status = null;
        else if (typeof body.voice_status === 'string' &&
                 /^data:audio\/[a-z0-9.+-]+(;codecs=[^;,]+)?;base64,/i.test(body.voice_status)) {
          if (body.voice_status.length > 300_000) {
            return sendJson(res, 400, { error: 'voice-too-large' });
          }
          user.voice_status = body.voice_status;
        } else return sendJson(res, 400, { error: 'bad-voice' });
      }
      const saved = await store.upsertUser(user);
      return sendJson(res, 200, { user: publicProfile(saved) });
    }
    if (p === '/api/visible' && req.method === 'POST') {
      const user = await requireUser(req, res); if (!user) return;
      const { lat, lng, accuracy } = await readBody(req);
      if (typeof lat !== 'number' || typeof lng !== 'number' ||
          Math.abs(lat) > 90 || Math.abs(lng) > 180) {
        return sendJson(res, 400, { error: 'bad-location' });
      }
      if (typeof accuracy === 'number' && accuracy > 2000) {
        return sendJson(res, 400, { error: 'location-too-imprecise' });
      }
      // Fake-location / teleport sanity: impossible speed since last fix.
      if (user.lat != null && user.last_fix_at) {
        const distKm = haversineM(user.lat, user.lng, lat, lng) / 1000;
        const hours = (Date.now() - user.last_fix_at) / 3600000;
        if (hours > 0 && distKm / hours > MAX_SPEED_KMH && distKm > 2) {
          return sendJson(res, 400, { error: 'location-jump' });
        }
      }
      const wasVisible = Boolean(user.visible_until && user.visible_until > Date.now());
      const wasLive = isLive(user);
      user.lat = lat; user.lng = lng;
      user.last_fix_at = Date.now();
      user.visible_until = Date.now() + VISIBLE_FLAG_MS; // until Hide
      // Streak: consecutive IST days going visible.
      const istDate = offsetDays => new Date(
        Date.now() + 5.5 * 3600000 + offsetDays * 86400000).toISOString().slice(0, 10);
      const today = istDate(0), yesterday = istDate(-1);
      if (user.last_visible_date === today) {
        user.streak_days = Math.max(1, user.streak_days || 0);
      } else if (user.last_visible_date === yesterday) {
        user.streak_days = (user.streak_days || 0) + 1;
      } else {
        user.streak_days = 1;
      }
      user.last_visible_date = today;
      const savedVisible = await store.upsertUser(user);
      if (!wasVisible) bump('visible');
      if (!wasLive) notifyNearbyOfArrival(user).catch(() => {});
      return sendJson(res, 200, { visible: true, visibleUntil: user.visible_until,
        streak_days: savedVisible.streak_days ?? user.streak_days });
    }
    if (p === '/api/visible/hide' && req.method === 'POST') {
      const user = await requireUser(req, res); if (!user) return;
      user.visible_until = null;
      await store.upsertUser(user);
      return sendJson(res, 200, { visible: false });
    }
    if (p === '/api/nearby') {
      const user = await requireUser(req, res); if (!user) return;
      const radius = [250, 500, 1000, 2000, 5000, 10000, 25000, 50000].includes(Number(url.searchParams.get('radius')))
        ? Number(url.searchParams.get('radius')) : 500;
      // Mutual visibility: you only see people while you are visible too.
      if (!user.visible_until || user.visible_until <= Date.now() || user.lat == null) {
        // Count-only teaser (no names/locations): how many people were
        // recently active within 10 km of their last known location.
        let nearbyRecentCount = 0;
        if (user.lat != null) {
          let teaserBlocks = [];
          try { teaserBlocks = await store.blocksFor(user.google_sub); } catch { /* ignore */ }
          const nowMs = Date.now();
          nearbyRecentCount = (await store.recentlyActive(nowMs - RECENT_MS))
            .filter(o => o.google_sub !== user.google_sub && o.lat != null &&
              visibleFlagOn(o, nowMs) &&
              !isBlockedPair(teaserBlocks, user.google_sub, o.google_sub) &&
              haversineM(user.lat, user.lng, o.lat, o.lng) <= 10000).length;
        }
        return sendJson(res, 200, { visible: false, people: [], recent: [],
          nearby_recent_count: nearbyRecentCount });
      }
      let blocks = [];
      try { blocks = await store.blocksFor(user.google_sub); }
      catch (err) { if (!chatNotSetUp(err)) throw err; }
      const now = Date.now();
      const personCard = (o, dist, extra) => ({
        chat: chatToken(o.google_sub),
        name: o.name, photo_url: o.photo_url || null, handles: o.handles || [],
        complete: isCompleteProfile(o),
        ...(o.gender ? { gender: o.gender } : {}), // only if they set it
        ...(o.status ? { status: o.status } : {}),
        ...(o.campus ? { campus: o.campus } : {}),
        ...(o.voice_status ? { voice_status: o.voice_status } : {}),
        ...((o.streak_days || 0) >= 2 ? { streak_days: o.streak_days } : {}),
        distance: distanceBucket(dist), // bucket only, never exact
        ...extra,
      });
      const within = list => list
        .filter(o => o.google_sub !== user.google_sub && o.lat != null &&
          !isBlockedPair(blocks, user.google_sub, o.google_sub))
        .map(o => ({ o, dist: haversineM(user.lat, user.lng, o.lat, o.lng) }))
        .filter(({ dist }) => dist <= radius)
        .sort((a, b) => a.dist - b.dist);
      // Pool: everyone active in last 24h. Live = flag on + fix fresh
      // (<=30 min). Recently active = flag on (not hidden) but stale,
      // handles required, coarse buckets only, no radar sector.
      const pool = within(await store.recentlyActive(now - RECENT_MS))
        .filter(({ o }) => visibleFlagOn(o, now));
      const others = pool.filter(({ o }) => isLive(o, now))
        .map(({ o, dist }) => personCard(o, dist, {
          ring: dist < radius / 3 ? 1 : dist < (2 * radius) / 3 ? 2 : 3,
          sector: bearingSector(user.lat, user.lng, o.lat, o.lng),
        }));
      const recent = pool
        .filter(({ o }) => !isLive(o, now) && (o.handles || []).length)
        .slice(0, 50)
        .map(({ o, dist }) => personCard(o, dist, {
          recently_active: true,
          active_ago: activeAgoBucket(lastActiveAt(o), now),
        }));
      return sendJson(res, 200, { visible: true, radius, people: others, recent });
    }
    // ---------- chat ----------
    if (p === '/api/chats' && req.method === 'GET') {
      const user = await requireUser(req, res); if (!user) return;
      try {
        const [msgs, blocks, users] = await Promise.all([
          store.messagesFor(user.google_sub), store.blocksFor(user.google_sub), store.allUsers()]);
        const bySub = new Map(users.map(u => [u.google_sub, u]));
        const convos = new Map();
        const waveMsgs = [];
        for (const m of msgs) {
          const peerSub = m.sender_sub === user.google_sub ? m.recipient_sub : m.sender_sub;
          if (isBlockedPair(blocks, user.google_sub, peerSub)) continue;
          const c = convos.get(peerSub) || { peerSub, last: null, unread: 0 };
          if (!c.last || m.created_at >= c.last.created_at) c.last = m;
          if (m.recipient_sub === user.google_sub && !m.read_at) {
            c.unread++;
            if (m.body === '👋 Wave') waveMsgs.push(m);
          }
          convos.set(peerSub, c);
        }
        const list = [...convos.values()]
          .sort((a, b) => b.last.created_at - a.last.created_at)
          .map(c => {
            const peer = bySub.get(c.peerSub);
            return {
              chat: chatToken(c.peerSub),
              name: peer?.name || 'Vibzi user', photo_url: peer?.photo_url || null,
              complete: isCompleteProfile(peer),
              lastBody: c.last.body.slice(0, 80), lastAt: c.last.created_at,
              lastMine: c.last.sender_sub === user.google_sub,
              lastSeen: !!c.last.read_at,
              unread: c.unread,
            };
          });
        const waves = waveMsgs
          .sort((a, b) => a.created_at - b.created_at)
          .map(m => {
            const peer = bySub.get(m.sender_sub);
            return { id: m.id, chat: chatToken(m.sender_sub),
              name: peer?.name || 'Vibzi user', photo_url: peer?.photo_url || null,
              complete: isCompleteProfile(peer), at: m.created_at };
          });
        return sendJson(res, 200, { chats: list, waves,
          unreadTotal: list.reduce((n, c) => n + c.unread, 0) });
      } catch (err) {
        if (chatNotSetUp(err)) return sendJson(res, 503, { error: 'chat-not-set-up' });
        throw err;
      }
    }
    if (p === '/api/blocks' && req.method === 'GET') {
      const user = await requireUser(req, res); if (!user) return;
      try {
        const [blocks, users] = await Promise.all([
          store.blocksFor(user.google_sub), store.allUsers()]);
        const bySub = new Map(users.map(u => [u.google_sub, u]));
        const list = blocks.filter(b => b.blocker_sub === user.google_sub).map(b => {
          const peer = bySub.get(b.blocked_sub);
          return { chat: chatToken(b.blocked_sub), name: peer?.name || 'Vibzi user',
                   photo_url: peer?.photo_url || null,
                   complete: isCompleteProfile(peer) };
        });
        return sendJson(res, 200, { blocked: list });
      } catch (err) {
        if (chatNotSetUp(err)) return sendJson(res, 503, { error: 'chat-not-set-up' });
        throw err;
      }
    }
    const chatMatch = p.match(/^\/api\/chats\/([A-Za-z0-9_-]+)\/(messages|block|unblock|wave|report)$/);
    if (chatMatch) {
      const user = await requireUser(req, res); if (!user) return;
      try {
        const peer = await resolveChatToken(chatMatch[1]);
        if (!peer || peer.google_sub === user.google_sub) {
          return sendJson(res, 404, { error: 'chat-not-found' });
        }
        const blocks = await store.blocksFor(user.google_sub);
        const blocked = isBlockedPair(blocks, user.google_sub, peer.google_sub);
        if (chatMatch[2] === 'block' && req.method === 'POST') {
          await store.addBlock(user.google_sub, peer.google_sub);
          return sendJson(res, 200, { ok: true, blocked: true });
        }
        if (chatMatch[2] === 'unblock' && req.method === 'POST') {
          await store.removeBlock(user.google_sub, peer.google_sub);
          return sendJson(res, 200, { ok: true, blocked: false });
        }
        if (chatMatch[2] === 'report' && req.method === 'POST') {
          const { reason, note } = await readBody(req);
          if (!['spam', 'harassment', 'fake-profile', 'other'].includes(reason)) {
            return sendJson(res, 400, { error: 'bad-reason' });
          }
          const cleanNote = typeof note === 'string' ? note.trim().slice(0, 200) : '';
          if (note !== undefined && typeof note !== 'string') {
            return sendJson(res, 400, { error: 'bad-note' });
          }
          // Max 5 reports/day/reporter (DB-backed, survives restarts).
          const recent = await store.recentReports(
            user.google_sub, Date.now() - 24 * 3600000);
          if (recent.length >= 5) {
            return sendJson(res, 429, { error: 'report-rate-limited' });
          }
          await store.insertReport(
            user.google_sub, peer.google_sub, reason, cleanNote || null);
          // Reporting auto-blocks them. If the blocks table is missing
          // the report still counts; blocking just can't persist yet.
          try { await store.addBlock(user.google_sub, peer.google_sub); }
          catch (err) { if (!chatNotSetUp(err)) throw err; }
          return sendJson(res, 200, { ok: true, reported: true, blocked: true });
        }
        if (chatMatch[2] === 'wave' && req.method === 'POST') {
          if (blocked) return sendJson(res, 403, { error: 'blocked' });
          const { radius } = await readBody(req);
          // Wave: sender visible now; peer visible now OR recently
          // active (24h), within radius — async connect.
          const r = [250, 500, 1000, 2000, 5000, 10000, 25000, 50000].includes(Number(radius)) ? Number(radius) : 500;
          const now = Date.now();
          if (!canContact(user, peer, r, now)) {
            return sendJson(res, 403, { error: 'not-nearby' });
          }
          const hourAgo = now - 3600000;
          const pairKey = `${user.google_sub}>${peer.google_sub}`;
          if ((wavePairLog.get(pairKey) || 0) > hourAgo) {
            return sendJson(res, 429, { error: 'wave-cooldown' });
          }
          const myWaves = (waveLog.get(user.google_sub) || []).filter(ts => ts > hourAgo);
          if (myWaves.length >= 10) {
            return sendJson(res, 429, { error: 'rate-limited' });
          }
          // DB-backed check (survives restarts): recent waves in history.
          const history = await store.messagesFor(user.google_sub);
          const dbWaves = history.filter(m => m.sender_sub === user.google_sub &&
            m.body === '👋 Wave' && m.created_at > hourAgo);
          if (dbWaves.some(m => m.recipient_sub === peer.google_sub)) {
            return sendJson(res, 429, { error: 'wave-cooldown' });
          }
          if (dbWaves.length >= 10) {
            return sendJson(res, 429, { error: 'rate-limited' });
          }
          const m = await store.insertMessage(user.google_sub, peer.google_sub, '👋 Wave');
          bump('messages');
          sendPushToUser(peer.google_sub, {
            title: 'Vibzi', body: `${user.name} waved at you 👋`, url: '/',
          }).catch(() => {});
          wavePairLog.set(pairKey, now);
          waveLog.set(user.google_sub, [...myWaves, now]);
          return sendJson(res, 200, { ok: true, message: {
            id: m.id, mine: true, body: m.body, created_at: m.created_at,
            seen: false, seen_at: null } });
        }
        if (chatMatch[2] === 'messages' && req.method === 'GET') {
          if (blocked) return sendJson(res, 403, { error: 'blocked' });
          const msgs = await store.messagesBetween(user.google_sub, peer.google_sub);
          // Mark peer's messages seen (read_at). Graceful if the
          // column is missing: ticks just stay single.
          try { await store.markRead(user.google_sub, peer.google_sub); }
          catch { /* seen ticks degrade, chat still works */ }
          return sendJson(res, 200, {
            peer: { chat: chatToken(peer.google_sub), name: peer.name,
                    photo_url: peer.photo_url || null,
                    complete: isCompleteProfile(peer) },
            messages: msgs.map(m => ({
              id: m.id, mine: m.sender_sub === user.google_sub,
              body: m.body, created_at: m.created_at,
              seen: !!m.read_at, seen_at: m.read_at || null,
            })),
          });
        }
        if (chatMatch[2] === 'messages' && req.method === 'POST') {
          if (blocked) return sendJson(res, 403, { error: 'blocked' });
          const { body, radius } = await readBody(req);
          const text = typeof body === 'string' ? body.trim() : '';
          if (!text) return sendJson(res, 400, { error: 'empty-message' });
          if (text.length > 500) return sendJson(res, 400, { error: 'message-too-long' });
          if (rateLimited(user.google_sub)) {
            return sendJson(res, 429, { error: 'rate-limited' });
          }
          // First message: sender visible now; peer visible now OR
          // recently active (24h), within radius. Existing
          // conversations can continue even if someone hid.
          const existing = await store.messagesBetween(user.google_sub, peer.google_sub);
          if (!existing.length) {
            const r = [250, 500, 1000, 2000, 5000, 10000, 25000, 50000].includes(Number(radius)) ? Number(radius) : 500;
            if (!canContact(user, peer, r)) {
              return sendJson(res, 403, { error: 'not-nearby' });
            }
          }
          recordSend(user.google_sub);
          const m = await store.insertMessage(user.google_sub, peer.google_sub, text);
          bump('messages');
          sendPushToUser(peer.google_sub, {
            title: user.name, body: text.slice(0, 120), url: '/',
          }).catch(() => {});
          return sendJson(res, 200, { message: {
            id: m.id, mine: true, body: m.body, created_at: m.created_at,
            seen: false, seen_at: null } });
        }
        return sendJson(res, 404, { error: 'not-found' });
      } catch (err) {
        if (chatNotSetUp(err)) {
          return sendJson(res, 503, { error: chatMatch[2] === 'report'
            ? 'report-not-set-up' : 'chat-not-set-up' });
        }
        throw err;
      }
    }
    if (p === '/api/push/subscribe' && req.method === 'POST') {
      const user = await requireUser(req, res); if (!user) return;
      if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
        return sendJson(res, 503, { error: 'push-not-configured' });
      }
      const { subscription } = await readBody(req);
      const endpoint = subscription?.endpoint;
      const p256dh = subscription?.keys?.p256dh;
      const auth = subscription?.keys?.auth;
      let ok = typeof endpoint === 'string' && endpoint.length < 1000 &&
        typeof p256dh === 'string' && p256dh.length < 200 &&
        typeof auth === 'string' && auth.length < 100;
      if (ok) { try { ok = new URL(endpoint).protocol === 'https:'; } catch { ok = false; } }
      if (!ok) return sendJson(res, 400, { error: 'bad-subscription' });
      try {
        await store.upsertPushSub(user.google_sub, endpoint, p256dh, auth);
      } catch (err) {
        if (chatNotSetUp(err)) return sendJson(res, 503, { error: 'push-not-set-up' });
        throw err;
      }
      console.log('[vibzi] push subscription saved via',
        (() => { try { return new URL(endpoint).host; } catch { return '?'; } })());
      return sendJson(res, 200, { ok: true });
    }
    if (p === '/api/push/test' && req.method === 'POST') {
      const user = await requireUser(req, res); if (!user) return;
      const out = await sendPushToUser(user.google_sub, {
        title: 'Vibzi', body: 'Test notification 🔔 Alerts are working!',
        url: '/', tag: 'vibzi-test',
      });
      return sendJson(res, 200, { ok: true, ...out });
    }
    if (p === '/api/push/unsubscribe' && req.method === 'POST') {
      const user = await requireUser(req, res); if (!user) return;
      const { endpoint } = await readBody(req);
      if (typeof endpoint === 'string') {
        await store.deletePushSub(endpoint).catch(() => {});
      }
      return sendJson(res, 200, { ok: true });
    }
    if (p === '/api/stats' && req.method === 'GET') {
      const user = await requireUser(req, res); if (!user) return;
      if ((user.email || '').toLowerCase() !== ADMIN_EMAIL) {
        return sendJson(res, 403, { error: 'admin-only' });
      }
      try {
        return sendJson(res, 200, await getStats());
      } catch (err) {
        if (statsNotSetUp(err)) return sendJson(res, 503, { error: 'stats-not-set-up' });
        throw err;
      }
    }
    if (p.startsWith('/api/')) return sendJson(res, 404, { error: 'not-found' });
    if (p === '/' && req.method === 'GET') trackVisit(req); // fire-and-forget
    return serveStatic(req, res, p);
  } catch (err) {
    console.error('[vibzi]', err.message);
    return sendJson(res, 500, { error: 'server-error' });
  }
});

server.listen(PORT, () => console.log(`[vibzi] listening on http://localhost:${PORT} (supabase: ${USE_SUPABASE ? 'on' : 'off — in-memory'})`));
