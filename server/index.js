import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { db, initDatabase, UPLOAD_ROOT } from './db.js';
import { hashPassword, verifyPassword, createSessionToken } from './auth.js';
import {
  SLOTS,
  canSlotAcceptPosition,
  computeBaseValuation,
  computeFantasyPoints,
  computeBrokerNewPrice,
  findAutofillPicks,
} from './gameLogic.js';

initDatabase();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json({ limit: '8mb' }));
app.use('/uploads', express.static(UPLOAD_ROOT));

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const result = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      result[k] = v;
    }
  }
  return result;
}

function getAuthToken(req) {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) return auth.slice(7).trim();
  const cookies = parseCookies(req);
  return cookies.sas_token || null;
}

function getCurrentUser(req) {
  const token = getAuthToken(req);
  if (!token) return null;
  const session = db
    .prepare("SELECT user_id, expires_at FROM sessions WHERE token = ? AND expires_at > datetime('now')")
    .get(token);
  if (!session) return null;
  return db.prepare('SELECT * FROM users WHERE id = ?').get(session.user_id) || null;
}

function requireAuth(req, res, next) {
  const user = getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Sessió no iniciada' });
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  const user = getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Sessió no iniciada' });
  if (user.role !== 'admin') return res.status(403).json({ error: 'Només per a administradors' });
  req.user = user;
  next();
}

function sanitizeUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    username: u.username,
    display_name: u.display_name,
    team_name: u.team_name,
    role: u.role,
    avatar_url: u.avatar_url || '',
    budget_remaining: u.budget_remaining,
    total_points: u.total_points,
    last_round_points: u.last_round_points,
    changes_used_this_round: u.changes_used_this_round,
    squad_locked: u.squad_locked,
    captain_player_id: u.captain_player_id,
    created_at: u.created_at,
  };
}

function getUserRoster(userId) {
  return db
    .prepare(`
      SELECT ur.slot, ur.bought_price, p.*
      FROM user_roster ur
      JOIN players p ON p.id = ur.player_id
      WHERE ur.user_id = ?
    `)
    .all(userId);
}

function getSettings() {
  return db.prepare('SELECT * FROM league_settings WHERE id = 1').get();
}

function isMarketLocked() {
  const settings = getSettings();
  if (!settings.market_open) return { locked: true, reason: 'El mercat està tancat per l’administrador.' };
  const liveRound = db.prepare("SELECT id, title FROM rounds WHERE status = 'live' LIMIT 1").get();
  if (liveRound) return { locked: true, reason: `Partit en joc (${liveRound.title}). Espera que tanqui la jornada.` };
  return { locked: false, reason: '' };
}

// --- AUTH ---
app.post('/api/auth/register', (req, res) => {
  const { username, display_name, team_name, password } = req.body || {};
  const cleanUser = String(username || '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
  if (!cleanUser || cleanUser.length < 3) {
    return res.status(400).json({ error: "El nom d'usuari ha de tenir almenys 3 caràcters (lletres o números)." });
  }
  if (!password || String(password).length < 4) {
    return res.status(400).json({ error: 'La contrasenya ha de tenir almenys 4 caràcters.' });
  }
  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(cleanUser);
  if (existing) {
    return res.status(409).json({ error: "Aquest nom d'usuari ja existeix." });
  }

  const settings = getSettings();
  const displayName = String(display_name || cleanUser).trim().slice(0, 40);
  const teamName = String(team_name || `Equip de ${displayName}`).trim().slice(0, 40);

  const info = db
    .prepare(`
      INSERT INTO users (username, display_name, team_name, password_hash, role, budget_remaining)
      VALUES (?, ?, ?, ?, 'user', ?)
    `)
    .run(cleanUser, displayName, teamName, hashPassword(String(password)), settings.initial_budget);

  const token = createSessionToken();
  db.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(
    token,
    info.lastInsertRowid
  );

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
  res.cookie('sas_token', token, { httpOnly: true, sameSite: 'lax', maxAge: 30 * 24 * 3600 * 1000 });
  res.json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  const cleanUser = String(username || '').trim().toLowerCase();
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(cleanUser);
  if (!user || !verifyPassword(String(password || ''), user.password_hash)) {
    return res.status(401).json({ error: "Usuari o contrasenya incorrectes." });
  }
  const token = createSessionToken();
  db.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(
    token,
    user.id
  );
  res.cookie('sas_token', token, { httpOnly: true, sameSite: 'lax', maxAge: 30 * 24 * 3600 * 1000 });
  res.json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/logout', (req, res) => {
  const token = getAuthToken(req);
  if (token) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  }
  res.clearCookie('sas_token');
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) return res.json({ user: null });
  res.json({ user: sanitizeUser(user) });
});

app.patch('/api/auth/profile', requireAuth, (req, res) => {
  const { display_name, team_name, avatar_url, current_password, new_password } = req.body || {};
  const updates = [];
  const params = [];

  if (display_name !== undefined) {
    const val = String(display_name).trim().slice(0, 40);
    if (!val) return res.status(400).json({ error: 'El nom no pot estar buit.' });
    updates.push('display_name = ?');
    params.push(val);
  }
  if (team_name !== undefined) {
    const val = String(team_name).trim().slice(0, 40);
    if (!val) return res.status(400).json({ error: "El nom de l'equip no pot estar buit." });
    updates.push('team_name = ?');
    params.push(val);
  }
  if (avatar_url !== undefined) {
    updates.push('avatar_url = ?');
    params.push(String(avatar_url));
  }
  if (new_password) {
    if (!verifyPassword(String(current_password || ''), req.user.password_hash)) {
      return res.status(400).json({ error: 'La contrasenya actual no és correcta.' });
    }
    if (String(new_password).length < 4) {
      return res.status(400).json({ error: 'La nova contrasenya ha de tenir almenys 4 caràcters.' });
    }
    updates.push('password_hash = ?');
    params.push(hashPassword(String(new_password)));
  }

  if (updates.length > 0) {
    params.push(req.user.id);
    db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params);
  }
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: sanitizeUser(updated) });
});

// --- IMAGE UPLOAD (Base64 data URL -> /uploads/<id>.ext) ---
app.post('/api/upload', requireAuth, (req, res) => {
  const { dataUrl, prefix } = req.body || {};
  if (!dataUrl || typeof dataUrl !== 'string') {
    return res.status(400).json({ error: 'Imatge no vàlida.' });
  }
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,(.+)$/);
  if (!match) {
    return res.status(400).json({ error: 'Format d’imatge no suportat (usa JPG, PNG o WebP).' });
  }
  const ext = match[1] === 'jpeg' ? 'jpg' : match[1] === 'svg+xml' ? 'svg' : match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 5 * 1024 * 1024) {
    return res.status(400).json({ error: 'La imatge supera els 5 MB.' });
  }
  const safePrefix = String(prefix || 'img').replace(/[^a-z0-9_-]/gi, '').slice(0, 16);
  const filename = `${safePrefix}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(UPLOAD_ROOT, filename), buffer);
  res.json({ url: `/uploads/${filename}` });
});

// --- BOOTSTRAP ---
app.get('/api/bootstrap', (req, res) => {
  const settings = getSettings();
  const user = getCurrentUser(req);
  const players = db.prepare('SELECT * FROM players WHERE active = 1 ORDER BY price DESC, id ASC').all();
  const rounds = db.prepare('SELECT * FROM rounds ORDER BY round_number DESC').all();
  const lockInfo = isMarketLocked();

  // Last closed round stats per player
  const lastClosed = rounds.find((r) => r.status === 'closed');
  let lastRoundStatsMap = {};
  if (lastClosed) {
    const rows = db
      .prepare('SELECT player_id, fantasy_points, points, rebounds, assists, played FROM player_round_stats WHERE round_id = ?')
      .all(lastClosed.id);
    for (const r of rows) {
      lastRoundStatsMap[r.player_id] = r;
    }
  }

  const enrichedPlayers = players.map((p) => ({
    ...p,
    last_stats: lastRoundStatsMap[p.id] || null,
  }));

  res.json({
    settings,
    market_lock: lockInfo,
    user: sanitizeUser(user),
    roster: user ? getUserRoster(user.id) : [],
    players: enrichedPlayers,
    rounds,
  });
});

// --- PLAYER DETAIL ---
app.get('/api/players/:id', (req, res) => {
  const player = db.prepare('SELECT * FROM players WHERE id = ?').get(req.params.id);
  if (!player) return res.status(404).json({ error: 'Jugador no trobat.' });

  const history = db
    .prepare(`
      SELECT prs.*, r.round_number, r.title, r.match_date, r.sas_score, r.opponent_score, r.team_won
      FROM player_round_stats prs
      JOIN rounds r ON r.id = prs.round_id
      WHERE prs.player_id = ? AND r.status = 'closed'
      ORDER BY r.round_number DESC
    `)
    .all(player.id);

  res.json({ player, history });
});

// --- TEAM MANAGEMENT ---
app.post('/api/team/sign', requireAuth, (req, res) => {
  const { slot, playerId } = req.body || {};
  if (!SLOTS.includes(slot)) return res.status(400).json({ error: 'Posició de pista no vàlida.' });

  const lock = isMarketLocked();
  if (lock.locked) return res.status(403).json({ error: lock.reason });

  const player = db.prepare('SELECT * FROM players WHERE id = ? AND active = 1').get(playerId);
  if (!player) return res.status(404).json({ error: 'Jugador no trobat.' });

  if (!canSlotAcceptPosition(slot, player.position)) {
    return res.status(400).json({ error: `${player.name} (${player.position}) no encaixa a la posició ${slot}.` });
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const roster = getUserRoster(user.id);

  if (roster.some((r) => r.player_id === player.id)) {
    return res.status(400).json({ error: 'Aquest jugador ja és al teu equip.' });
  }

  const existingSlot = roster.find((r) => r.slot === slot);
  const refund = existingSlot ? existingSlot.price : 0;
  const newBudget = user.budget_remaining + refund - player.price;

  if (newBudget < 0) {
    return res.status(400).json({ error: `Pressupost insuficient! Et falten ${Math.abs(newBudget).toLocaleString('ca-ES')} €.` });
  }

  const settings = getSettings();
  const isReplacementOrLocked = Boolean(user.squad_locked);
  const nextChangesUsed = isReplacementOrLocked ? user.changes_used_this_round + 1 : user.changes_used_this_round;

  if (isReplacementOrLocked && nextChangesUsed > settings.max_changes_per_round) {
    return res.status(400).json({
      error: `Ja has gastat els ${settings.max_changes_per_round} canvis d'aquesta jornada.`,
    });
  }

  db.exec('BEGIN');
  try {
    if (existingSlot) {
      db.prepare('DELETE FROM user_roster WHERE user_id = ? AND slot = ?').run(user.id, slot);
      if (user.captain_player_id === existingSlot.player_id) {
        db.prepare('UPDATE users SET captain_player_id = ? WHERE id = ?').run(player.id, user.id);
      }
    }
    db.prepare('INSERT INTO user_roster (user_id, slot, player_id, bought_price) VALUES (?, ?, ?, ?)').run(
      user.id,
      slot,
      player.id,
      player.price
    );

    const updatedRosterCount = db.prepare('SELECT COUNT(*) AS c FROM user_roster WHERE user_id = ?').get(user.id).c;
    let captainId = db.prepare('SELECT captain_player_id FROM users WHERE id = ?').get(user.id).captain_player_id;
    if (!captainId && updatedRosterCount > 0) {
      captainId = player.id;
    }

    db.prepare(`
      UPDATE users
      SET budget_remaining = ?, changes_used_this_round = ?, captain_player_id = ?
      WHERE id = ?
    `).run(newBudget, nextChangesUsed, captainId, user.id);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
  res.json({ user: sanitizeUser(updatedUser), roster: getUserRoster(user.id) });
});

app.post('/api/team/sell', requireAuth, (req, res) => {
  const { slot } = req.body || {};
  if (!SLOTS.includes(slot)) return res.status(400).json({ error: 'Posició no vàlida.' });

  const lock = isMarketLocked();
  if (lock.locked) return res.status(403).json({ error: lock.reason });

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const entry = db
    .prepare(`
      SELECT ur.player_id, p.price
      FROM user_roster ur JOIN players p ON p.id = ur.player_id
      WHERE ur.user_id = ? AND ur.slot = ?
    `)
    .get(user.id, slot);

  if (!entry) return res.status(404).json({ error: 'No hi ha cap jugador en aquesta posició.' });

  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM user_roster WHERE user_id = ? AND slot = ?').run(user.id, slot);
    const remaining = db.prepare('SELECT player_id FROM user_roster WHERE user_id = ?').all(user.id);
    const nextCaptain =
      user.captain_player_id === entry.player_id ? (remaining[0]?.player_id || null) : user.captain_player_id;

    db.prepare('UPDATE users SET budget_remaining = ?, captain_player_id = ? WHERE id = ?').run(
      user.budget_remaining + entry.price,
      nextCaptain,
      user.id
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
  res.json({ user: sanitizeUser(updatedUser), roster: getUserRoster(user.id) });
});

app.post('/api/team/move', requireAuth, (req, res) => {
  const { fromSlot, toSlot } = req.body || {};
  if (!SLOTS.includes(fromSlot) || !SLOTS.includes(toSlot) || fromSlot === toSlot) {
    return res.status(400).json({ error: 'Posicions no vàlides.' });
  }
  const lock = isMarketLocked();
  if (lock.locked) return res.status(403).json({ error: lock.reason });

  const roster = getUserRoster(req.user.id);
  const fromItem = roster.find((r) => r.slot === fromSlot);
  const toItem = roster.find((r) => r.slot === toSlot);
  if (!fromItem) return res.status(400).json({ error: 'Posició origen buida.' });
  if (!canSlotAcceptPosition(toSlot, fromItem.position)) {
    return res.status(400).json({ error: 'Aquest jugador no pot jugar en aquella posició.' });
  }
  if (toItem && !canSlotAcceptPosition(fromSlot, toItem.position)) {
    return res.status(400).json({ error: 'L’altre jugador no pot passar a la posició origen.' });
  }

  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM user_roster WHERE user_id = ? AND slot IN (?, ?)').run(req.user.id, fromSlot, toSlot);
    db.prepare('INSERT INTO user_roster (user_id, slot, player_id, bought_price) VALUES (?, ?, ?, ?)').run(
      req.user.id,
      toSlot,
      fromItem.player_id,
      fromItem.bought_price
    );
    if (toItem) {
      db.prepare('INSERT INTO user_roster (user_id, slot, player_id, bought_price) VALUES (?, ?, ?, ?)').run(
        req.user.id,
        fromSlot,
        toItem.player_id,
        toItem.bought_price
      );
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.json({ roster: getUserRoster(req.user.id) });
});

app.post('/api/team/captain', requireAuth, (req, res) => {
  const { playerId } = req.body || {};
  const lock = isMarketLocked();
  if (lock.locked) return res.status(403).json({ error: lock.reason });

  const inRoster = db
    .prepare('SELECT 1 FROM user_roster WHERE user_id = ? AND player_id = ?')
    .get(req.user.id, playerId);
  if (!inRoster) return res.status(400).json({ error: 'El capità ha de ser al teu equip.' });

  db.prepare('UPDATE users SET captain_player_id = ? WHERE id = ?').run(playerId, req.user.id);
  const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: sanitizeUser(updatedUser) });
});

app.post('/api/team/autofill', requireAuth, (req, res) => {
  const lock = isMarketLocked();
  if (lock.locked) return res.status(403).json({ error: lock.reason });

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const roster = getUserRoster(user.id);
  const occupiedSlots = new Set(roster.map((r) => r.slot));
  const emptySlots = SLOTS.filter((s) => !occupiedSlots.has(s));

  if (emptySlots.length === 0) {
    return res.json({ user: sanitizeUser(user), roster });
  }

  const ownedIds = new Set(roster.map((r) => r.player_id));
  const allActive = db.prepare('SELECT * FROM players WHERE active = 1').all().filter((p) => !ownedIds.has(p.id));
  const healthy = allActive.filter((p) => p.status === 'fit' || p.status === 'doubt');

  let picks = findAutofillPicks(emptySlots, healthy, user.budget_remaining);
  if (!picks) {
    picks = findAutofillPicks(emptySlots, allActive, user.budget_remaining);
  }
  if (!picks) {
    return res.status(400).json({ error: 'No s’ha pogut completar l’equip amb el pressupost actual. Ven algun jugador car per fer caixa!' });
  }

  const settings = getSettings();
  if (user.squad_locked && user.changes_used_this_round + picks.length > settings.max_changes_per_round) {
    return res.status(400).json({ error: `No et queden prou canvis (${settings.max_changes_per_round - user.changes_used_this_round} disponibles).` });
  }

  db.exec('BEGIN');
  try {
    let spent = 0;
    const ins = db.prepare('INSERT INTO user_roster (user_id, slot, player_id, bought_price) VALUES (?, ?, ?, ?)');
    for (const pick of picks) {
      ins.run(user.id, pick.slot, pick.player.id, pick.player.price);
      spent += pick.player.price;
    }
    const captainId = user.captain_player_id || picks[0]?.player.id || null;
    const nextChanges = user.squad_locked ? user.changes_used_this_round + picks.length : user.changes_used_this_round;
    db.prepare('UPDATE users SET budget_remaining = ?, captain_player_id = ?, changes_used_this_round = ? WHERE id = ?').run(
      user.budget_remaining - spent,
      captainId,
      nextChanges,
      user.id
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
  res.json({ user: sanitizeUser(updatedUser), roster: getUserRoster(user.id) });
});

app.post('/api/team/clear', requireAuth, (req, res) => {
  const lock = isMarketLocked();
  if (lock.locked) return res.status(403).json({ error: lock.reason });

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (user.squad_locked) {
    return res.status(400).json({ error: 'Un cop iniciada la lliga, ven els jugadors d’un en un segons els canvis disponibles.' });
  }

  const roster = getUserRoster(user.id);
  const refund = roster.reduce((s, r) => s + r.price, 0);

  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM user_roster WHERE user_id = ?').run(user.id);
    db.prepare('UPDATE users SET budget_remaining = ?, captain_player_id = NULL WHERE id = ?').run(
      user.budget_remaining + refund,
      user.id
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
  res.json({ user: sanitizeUser(updatedUser), roster: [] });
});

app.get('/api/team/history', requireAuth, (req, res) => {
  const rows = db
    .prepare(`
      SELECT urs.round_id, urs.round_points, urs.team_value, urs.captain_player_id,
             r.round_number, r.title, r.match_date
      FROM user_round_snapshots urs
      JOIN rounds r ON r.id = urs.round_id
      WHERE urs.user_id = ?
      ORDER BY r.round_number DESC
    `)
    .all(req.user.id);
  res.json({ history: rows });
});

// --- LEADERBOARD & ROUNDS ---
app.get('/api/leaderboard', (req, res) => {
  const users = db
    .prepare(`
      SELECT u.id, u.username, u.display_name, u.team_name, u.avatar_url, u.role,
             u.total_points, u.last_round_points, u.budget_remaining, u.captain_player_id,
             COALESCE(SUM(p.price), 0) AS squad_value,
             COUNT(ur.player_id) AS squad_count
      FROM users u
      LEFT JOIN user_roster ur ON ur.user_id = u.id
      LEFT JOIN players p ON p.id = ur.player_id
      GROUP BY u.id
      ORDER BY u.total_points DESC, u.last_round_points DESC, (u.budget_remaining + squad_value) DESC
    `)
    .all();

  const list = users.map((u) => ({
    ...u,
    team_value: u.budget_remaining + u.squad_value,
  }));

  res.json({ managers: list });
});

app.get('/api/managers/:id/roster', (req, res) => {
  const target = db
    .prepare('SELECT id, username, display_name, team_name, avatar_url, total_points, last_round_points, captain_player_id FROM users WHERE id = ?')
    .get(req.params.id);
  if (!target) return res.status(404).json({ error: 'Entrenador no trobat.' });

  // Only reveal live current roster if it's the user themselves or a round is closed/live;
  // for closed rounds we can also return the latest snapshot!
  const lastClosed = db.prepare("SELECT * FROM rounds WHERE status = 'closed' ORDER BY round_number DESC LIMIT 1").get();
  let snapshot = null;
  if (lastClosed) {
    snapshot = db
      .prepare('SELECT * FROM user_round_snapshots WHERE round_id = ? AND user_id = ?')
      .get(lastClosed.id, target.id);
  }

  const currentUser = getCurrentUser(req);
  const canViewLive = currentUser && (currentUser.id === target.id || currentUser.role === 'admin');
  const roster = canViewLive || !snapshot ? getUserRoster(target.id) : JSON.parse(snapshot.lineup_json);

  res.json({
    manager: target,
    roster,
    last_round: lastClosed || null,
    snapshot_points: snapshot?.round_points ?? null,
  });
});

app.get('/api/rounds/:id', (req, res) => {
  const round = db.prepare('SELECT * FROM rounds WHERE id = ?').get(req.params.id);
  if (!round) return res.status(404).json({ error: 'Jornada no trobada.' });

  const stats = db
    .prepare(`
      SELECT p.id AS player_id, p.name, p.surname, p.jersey_number, p.position, p.category, p.photo_url, p.price, p.status,
             prs.played, prs.points, prs.rebounds, prs.assists, prs.steals, prs.blocks, prs.fouls_drawn,
             prs.missed_shots, prs.turnovers, prs.fouls_committed, prs.manual_valuation,
             prs.base_valuation, prs.fantasy_points, prs.price_before, prs.price_after
      FROM players p
      LEFT JOIN player_round_stats prs ON prs.player_id = p.id AND prs.round_id = ?
      WHERE p.active = 1 OR prs.player_id IS NOT NULL
      ORDER BY COALESCE(prs.fantasy_points, -999) DESC, p.price DESC
    `)
    .all(round.id);

  res.json({ round, stats });
});

// --- ADMIN ROUTES ---
app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const { league_name, season, initial_budget, max_changes_per_round, victory_bonus_pct, market_open, club_logo_url } =
    req.body || {};

  const current = getSettings();
  db.prepare(`
    UPDATE league_settings
    SET league_name = ?, season = ?, initial_budget = ?, max_changes_per_round = ?,
        victory_bonus_pct = ?, market_open = ?, club_logo_url = ?
    WHERE id = 1
  `).run(
    league_name ?? current.league_name,
    season ?? current.season,
    Number(initial_budget ?? current.initial_budget),
    Number(max_changes_per_round ?? current.max_changes_per_round),
    Number(victory_bonus_pct ?? current.victory_bonus_pct),
    market_open !== undefined ? (market_open ? 1 : 0) : current.market_open,
    club_logo_url ?? current.club_logo_url
  );

  res.json({ settings: getSettings() });
});

app.post('/api/admin/players', requireAdmin, (req, res) => {
  const { name, surname, age, category, jersey_number, position, height_cm, photo_url, price, status, injury_note } =
    req.body || {};

  if (!name || !surname || !['BASE', 'ALER', 'PIVOT'].includes(position)) {
    return res.status(400).json({ error: 'Nom, cognoms i posició (BASE, ALER, PIVOT) són obligatoris.' });
  }
  const cleanPrice = Math.max(50000, Number(price || 200000));
  const info = db
    .prepare(`
      INSERT INTO players (name, surname, age, category, jersey_number, position, height_cm, photo_url, price, previous_price, initial_price, status, injury_note)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      String(name).trim(),
      String(surname).trim(),
      Number(age || 13),
      String(category || '1r ESO'),
      Number(jersey_number || 0),
      position,
      Number(height_cm || 165),
      String(photo_url || ''),
      cleanPrice,
      cleanPrice,
      cleanPrice,
      ['fit', 'doubt', 'injured', 'out'].includes(status) ? status : 'fit',
      String(injury_note || '')
    );

  const player = db.prepare('SELECT * FROM players WHERE id = ?').get(info.lastInsertRowid);
  res.json({ player });
});

app.put('/api/admin/players/:id', requireAdmin, (req, res) => {
  const existing = db.prepare('SELECT * FROM players WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Jugador no trobat.' });

  const b = req.body || {};
  const newPrice = b.price !== undefined ? Math.max(50000, Number(b.price)) : existing.price;

  db.prepare(`
    UPDATE players
    SET name = ?, surname = ?, age = ?, category = ?, jersey_number = ?, position = ?,
        height_cm = ?, photo_url = ?, price = ?, status = ?, injury_note = ?, active = ?
    WHERE id = ?
  `).run(
    b.name !== undefined ? String(b.name).trim() : existing.name,
    b.surname !== undefined ? String(b.surname).trim() : existing.surname,
    b.age !== undefined ? Number(b.age) : existing.age,
    b.category !== undefined ? String(b.category) : existing.category,
    b.jersey_number !== undefined ? Number(b.jersey_number) : existing.jersey_number,
    ['BASE', 'ALER', 'PIVOT'].includes(b.position) ? b.position : existing.position,
    b.height_cm !== undefined ? Number(b.height_cm) : existing.height_cm,
    b.photo_url !== undefined ? String(b.photo_url) : existing.photo_url,
    newPrice,
    ['fit', 'doubt', 'injured', 'out'].includes(b.status) ? b.status : existing.status,
    b.injury_note !== undefined ? String(b.injury_note) : existing.injury_note,
    b.active !== undefined ? (b.active ? 1 : 0) : existing.active,
    existing.id
  );

  res.json({ player: db.prepare('SELECT * FROM players WHERE id = ?').get(existing.id) });
});

app.post('/api/admin/players/bulk', requireAdmin, (req, res) => {
  const { players: list, replaceExisting } = req.body || {};
  if (!Array.isArray(list) || list.length === 0) {
    return res.status(400).json({ error: 'No s’ha rebut cap jugador vàlid per importar.' });
  }

  db.exec('BEGIN');
  try {
    if (replaceExisting) {
      const settings = getSettings();
      db.prepare('DELETE FROM user_roster').run();
      db.prepare('UPDATE users SET budget_remaining = ?, captain_player_id = NULL, changes_used_this_round = 0, squad_locked = 0').run(
        settings.initial_budget
      );
      db.prepare('UPDATE players SET active = 0').run();
    }

    const insertPlayer = db.prepare(`
      INSERT INTO players (name, surname, age, category, jersey_number, position, height_cm, photo_url, price, previous_price, initial_price, status, injury_note)
      VALUES (?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, 'fit', '')
    `);

    let inserted = 0;
    for (const item of list) {
      if (!item.name || !['BASE', 'ALER', 'PIVOT'].includes(item.position)) continue;
      const price = Math.max(50000, Number(item.price || 220000));
      insertPlayer.run(
        String(item.name).trim(),
        String(item.surname || '').trim() || 'Súria',
        Number(item.age || 13),
        String(item.category || '1r ESO'),
        Number(item.jersey_number || 0),
        item.position,
        Number(item.height_cm || 165),
        price,
        price,
        price
      );
      inserted++;
    }
    db.exec('COMMIT');
    res.json({ ok: true, inserted });
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
});

app.post('/api/admin/players/clear-all', requireAdmin, (req, res) => {
  const settings = getSettings();
  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM user_roster').run();
    db.prepare('UPDATE users SET budget_remaining = ?, captain_player_id = NULL, changes_used_this_round = 0, squad_locked = 0').run(
      settings.initial_budget
    );
    db.prepare('UPDATE players SET active = 0').run();
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  res.json({ ok: true });
});

app.delete('/api/admin/players/:id', requireAdmin, (req, res) => {
  const existing = db.prepare('SELECT * FROM players WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Jugador no trobat.' });

  // Refund users who own this player before archiving/deleting
  db.exec('BEGIN');
  try {
    const owners = db.prepare('SELECT user_id FROM user_roster WHERE player_id = ?').all(existing.id);
    for (const o of owners) {
      db.prepare('UPDATE users SET budget_remaining = budget_remaining + ?, captain_player_id = CASE WHEN captain_player_id = ? THEN NULL ELSE captain_player_id END WHERE id = ?')
        .run(existing.price, existing.id, o.user_id);
    }
    db.prepare('DELETE FROM user_roster WHERE player_id = ?').run(existing.id);
    db.prepare('UPDATE players SET active = 0 WHERE id = ?').run(existing.id);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.json({ ok: true });
});

app.post('/api/admin/rounds', requireAdmin, (req, res) => {
  const { title, match_date, match_time, match_location } = req.body || {};
  const maxNum = db.prepare('SELECT COALESCE(MAX(round_number), 0) AS m FROM rounds').get().m;
  const nextNum = maxNum + 1;
  const info = db
    .prepare('INSERT INTO rounds (round_number, title, match_date, match_time, match_location, status) VALUES (?, ?, ?, ?, ?, ?)')
    .run(
      nextNum,
      String(title || `Jornada ${nextNum} · SA Súria`),
      String(match_date || ''),
      String(match_time || ''),
      String(match_location || ''),
      'open'
    );
  res.json({ round: db.prepare('SELECT * FROM rounds WHERE id = ?').get(info.lastInsertRowid) });
});

app.put('/api/admin/rounds/:id', requireAdmin, (req, res) => {
  const round = db.prepare('SELECT * FROM rounds WHERE id = ?').get(req.params.id);
  if (!round) return res.status(404).json({ error: 'Jornada no trobada.' });

  const { title, match_date, match_time, match_location, sas_score, opponent_score, team_won, status } = req.body || {};
  const nextStatus = round.status === 'closed' ? 'closed' : ['open', 'live'].includes(status) ? status : round.status;

  db.prepare(`
    UPDATE rounds
    SET title = ?, match_date = ?, match_time = ?, match_location = ?, sas_score = ?, opponent_score = ?, team_won = ?, status = ?
    WHERE id = ?
  `).run(
    title ?? round.title,
    match_date ?? round.match_date,
    match_time ?? round.match_time,
    match_location ?? round.match_location,
    sas_score !== undefined && sas_score !== '' && sas_score !== null ? Number(sas_score) : round.sas_score,
    opponent_score !== undefined && opponent_score !== '' && opponent_score !== null
      ? Number(opponent_score)
      : round.opponent_score,
    team_won !== undefined ? (team_won ? 1 : 0) : round.team_won,
    nextStatus,
    round.id
  );

  res.json({ round: db.prepare('SELECT * FROM rounds WHERE id = ?').get(round.id) });
});

app.put('/api/admin/rounds/:id/stats', requireAdmin, (req, res) => {
  const round = db.prepare('SELECT * FROM rounds WHERE id = ?').get(req.params.id);
  if (!round) return res.status(404).json({ error: 'Jornada no trobada.' });
  if (round.status === 'closed') return res.status(400).json({ error: 'Aquesta jornada ja està tancada.' });

  const { stats, team_won, sas_score, opponent_score } = req.body || {};
  const settings = getSettings();
  const won = team_won !== undefined ? (team_won ? 1 : 0) : round.team_won;

  db.exec('BEGIN');
  try {
    if (team_won !== undefined || sas_score !== undefined || opponent_score !== undefined) {
      db.prepare('UPDATE rounds SET team_won = ?, sas_score = ?, opponent_score = ? WHERE id = ?').run(
        won,
        sas_score !== '' && sas_score !== null && sas_score !== undefined ? Number(sas_score) : round.sas_score,
        opponent_score !== '' && opponent_score !== null && opponent_score !== undefined
          ? Number(opponent_score)
          : round.opponent_score,
        round.id
      );
    }

    const upsert = db.prepare(`
      INSERT INTO player_round_stats (
        round_id, player_id, played, points, rebounds, assists, steals, blocks,
        fouls_drawn, missed_shots, turnovers, fouls_committed, manual_valuation,
        base_valuation, fantasy_points, price_before, price_after
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(round_id, player_id) DO UPDATE SET
        played = excluded.played,
        points = excluded.points,
        rebounds = excluded.rebounds,
        assists = excluded.assists,
        steals = excluded.steals,
        blocks = excluded.blocks,
        fouls_drawn = excluded.fouls_drawn,
        missed_shots = excluded.missed_shots,
        turnovers = excluded.turnovers,
        fouls_committed = excluded.fouls_committed,
        manual_valuation = excluded.manual_valuation,
        base_valuation = excluded.base_valuation,
        fantasy_points = excluded.fantasy_points,
        price_before = excluded.price_before,
        price_after = excluded.price_after
    `);

    for (const row of stats || []) {
      const player = db.prepare('SELECT price FROM players WHERE id = ?').get(row.player_id);
      if (!player) continue;
      const played = row.played ? 1 : 0;
      const manualVal =
        row.manual_valuation !== '' && row.manual_valuation !== null && row.manual_valuation !== undefined
          ? Number(row.manual_valuation)
          : null;
      const baseVal = computeBaseValuation({ ...row, played, manual_valuation: manualVal });
      const fantasyPts = computeFantasyPoints(baseVal, played, won, settings.victory_bonus_pct);

      upsert.run(
        round.id,
        row.player_id,
        played,
        Number(row.points || 0),
        Number(row.rebounds || 0),
        Number(row.assists || 0),
        Number(row.steals || 0),
        Number(row.blocks || 0),
        Number(row.fouls_drawn || 0),
        Number(row.missed_shots || 0),
        Number(row.turnovers || 0),
        Number(row.fouls_committed || 0),
        manualVal,
        baseVal,
        fantasyPts,
        player.price,
        player.price
      );
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.json({ ok: true });
});

app.post('/api/admin/rounds/:id/close', requireAdmin, (req, res) => {
  const round = db.prepare('SELECT * FROM rounds WHERE id = ?').get(req.params.id);
  if (!round) return res.status(404).json({ error: 'Jornada no trobada.' });
  if (round.status === 'closed') return res.status(400).json({ error: 'La jornada ja estava tancada.' });

  const settings = getSettings();
  const activePlayers = db.prepare('SELECT * FROM players WHERE active = 1').all();
  const roundStatsRows = db.prepare('SELECT * FROM player_round_stats WHERE round_id = ?').all(round.id);
  const statsByPlayer = new Map(roundStatsRows.map((s) => [s.player_id, s]));

  db.exec('BEGIN');
  try {
    // 1. Update each player's final round stats, broker price, and season averages
    const fantasyPointsByPlayer = new Map();

    for (const p of activePlayers) {
      const s = statsByPlayer.get(p.id);
      const played = s ? s.played : 0;
      const baseVal = s ? s.base_valuation : 0;
      const fantasyPts = s ? computeFantasyPoints(baseVal, played, round.team_won, settings.victory_bonus_pct) : 0;
      const newPrice = computeBrokerNewPrice(p.price, fantasyPts, played);

      fantasyPointsByPlayer.set(p.id, fantasyPts);

      if (s) {
        db.prepare(`
          UPDATE player_round_stats
          SET fantasy_points = ?, price_before = ?, price_after = ?
          WHERE round_id = ? AND player_id = ?
        `).run(fantasyPts, p.price, newPrice, round.id, p.id);
      } else {
        db.prepare(`
          INSERT INTO player_round_stats (round_id, player_id, played, base_valuation, fantasy_points, price_before, price_after)
          VALUES (?, ?, 0, 0, 0, ?, ?)
        `).run(round.id, p.id, p.price, p.price);
      }

      const nextGames = p.games_played + (played ? 1 : 0);
      const nextTotal = Math.round((p.total_points + fantasyPts) * 10) / 10;
      const nextAvg = nextGames > 0 ? Math.round((nextTotal / nextGames) * 10) / 10 : 0;

      db.prepare(`
        UPDATE players
        SET previous_price = price, price = ?, total_points = ?, games_played = ?, avg_points = ?
        WHERE id = ?
      `).run(newPrice, nextTotal, nextGames, nextAvg, p.id);
    }

    // 2. Score every user with a complete 6-player roster (or partial roster if > 0? SuperManager requires complete 6-player squad to score! Let's score complete 6-player squads, or partial? Scoring complete 6-player squads prevents cheating with 1 expensive player; let's check: what if a user only picked 4? Wait—requiring 6 players is standard ACB, let's check and show clearly in UI "Falten X jugadors per puntuar").
    const users = db.prepare('SELECT * FROM users').all();
    for (const u of users) {
      const roster = getUserRoster(u.id);
      let roundPts = 0;

      // Only full 6-player teams score points (just like SuperManager ACB!)
      if (roster.length === 6) {
        for (const item of roster) {
          const pts = fantasyPointsByPlayer.get(item.player_id) || 0;
          const mult = u.captain_player_id === item.player_id ? 2 : 1;
          roundPts += pts * mult;
        }
        roundPts = Math.round(roundPts * 10) / 10;
      }

      const refreshedSquadValue = roster.reduce((sum, item) => {
        const updatedP = db.prepare('SELECT price FROM players WHERE id = ?').get(item.player_id);
        return sum + (updatedP ? updatedP.price : item.price);
      }, 0);

      db.prepare(`
        INSERT INTO user_round_snapshots (round_id, user_id, captain_player_id, lineup_json, round_points, team_value)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(round.id, u.id, u.captain_player_id, JSON.stringify(roster), roundPts, u.budget_remaining + refreshedSquadValue);

      db.prepare(`
        UPDATE users
        SET total_points = ROUND(total_points + ?, 1),
            last_round_points = ?,
            changes_used_this_round = 0,
            squad_locked = CASE WHEN ? = 6 THEN 1 ELSE squad_locked END
        WHERE id = ?
      `).run(roundPts, roundPts, roster.length, u.id);
    }

    // 3. Close round and auto-create next open round if none is open
    db.prepare("UPDATE rounds SET status = 'closed', closed_at = datetime('now') WHERE id = ?").run(round.id);

    const nextOpen = db.prepare("SELECT id FROM rounds WHERE status = 'open'").get();
    if (!nextOpen) {
      const nextNum = round.round_number + 1;
      db.prepare('INSERT INTO rounds (round_number, title, status) VALUES (?, ?, ?)').run(
        nextNum,
        `Jornada ${nextNum} · SA Súria`,
        'open'
      );
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.json({ ok: true });
});

app.get('/api/admin/users', requireAdmin, (req, res) => {
  const users = db
    .prepare('SELECT id, username, display_name, team_name, role, total_points, budget_remaining, changes_used_this_round, squad_locked, created_at FROM users ORDER BY created_at DESC')
    .all();
  res.json({ users });
});

app.post('/api/admin/users/:id/reset-password', requireAdmin, (req, res) => {
  const { new_password } = req.body || {};
  if (!new_password || String(new_password).length < 4) {
    return res.status(400).json({ error: 'Mínim 4 caràcters.' });
  }
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(String(new_password)), req.params.id);
  res.json({ ok: true });
});

app.post('/api/admin/users/:id/reset-changes', requireAdmin, (req, res) => {
  db.prepare('UPDATE users SET changes_used_this_round = 0 WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
  if (Number(req.params.id) === req.user.id) {
    return res.status(400).json({ error: 'No et pots eliminar a tu mateix.' });
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Serve built frontend in production if dist/ exists
const DIST_DIR = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (req, res) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SuperManager SAS Súria API escoltant a http://localhost:${PORT}`);
});
