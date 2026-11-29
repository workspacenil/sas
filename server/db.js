import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './auth.js';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const DB_PATH = path.join(DATA_DIR, 'lliga_sas.db');
export const UPLOAD_ROOT = UPLOADS_DIR;

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS league_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      league_name TEXT NOT NULL DEFAULT 'SuperManager SAS Súria',
      season TEXT NOT NULL DEFAULT 'Temporada 2026-27 · 1r i 2n ESO (Infantil)',
      initial_budget INTEGER NOT NULL DEFAULT 1500000,
      max_changes_per_round INTEGER NOT NULL DEFAULT 3,
      victory_bonus_pct INTEGER NOT NULL DEFAULT 20,
      market_open INTEGER NOT NULL DEFAULT 1,
      club_logo_url TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL,
      team_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      avatar_url TEXT DEFAULT '',
      budget_remaining INTEGER NOT NULL,
      total_points REAL NOT NULL DEFAULT 0,
      last_round_points REAL NOT NULL DEFAULT 0,
      changes_used_this_round INTEGER NOT NULL DEFAULT 0,
      squad_locked INTEGER NOT NULL DEFAULT 0,
      captain_player_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS players (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      surname TEXT NOT NULL,
      age INTEGER NOT NULL,
      category TEXT NOT NULL DEFAULT '1r ESO',
      jersey_number INTEGER NOT NULL,
      position TEXT NOT NULL CHECK (position IN ('BASE', 'ALER', 'PIVOT')),
      height_cm INTEGER DEFAULT 165,
      photo_url TEXT DEFAULT '',
      price INTEGER NOT NULL,
      previous_price INTEGER NOT NULL,
      initial_price INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'fit' CHECK (status IN ('fit', 'doubt', 'injured', 'out')),
      injury_note TEXT DEFAULT '',
      avg_points REAL NOT NULL DEFAULT 0,
      total_points REAL NOT NULL DEFAULT 0,
      games_played INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_roster (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      slot TEXT NOT NULL CHECK (slot IN ('BASE', 'ALER_1', 'ALER_2', 'PIVOT_1', 'PIVOT_2', 'SIXTH')),
      player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      bought_price INTEGER NOT NULL,
      PRIMARY KEY (user_id, slot),
      UNIQUE (user_id, player_id)
    );

    CREATE TABLE IF NOT EXISTS rounds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      round_number INTEGER UNIQUE NOT NULL,
      title TEXT NOT NULL,
      match_date TEXT DEFAULT '',
      match_time TEXT DEFAULT '',
      match_location TEXT DEFAULT '',
      sas_score INTEGER,
      opponent_score INTEGER,
      team_won INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'live', 'closed')),
      closed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS player_round_stats (
      round_id INTEGER NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
      player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      played INTEGER NOT NULL DEFAULT 1,
      points INTEGER NOT NULL DEFAULT 0,
      rebounds INTEGER NOT NULL DEFAULT 0,
      assists INTEGER NOT NULL DEFAULT 0,
      steals INTEGER NOT NULL DEFAULT 0,
      blocks INTEGER NOT NULL DEFAULT 0,
      fouls_drawn INTEGER NOT NULL DEFAULT 0,
      missed_shots INTEGER NOT NULL DEFAULT 0,
      turnovers INTEGER NOT NULL DEFAULT 0,
      fouls_committed INTEGER NOT NULL DEFAULT 0,
      manual_valuation REAL,
      base_valuation REAL NOT NULL DEFAULT 0,
      fantasy_points REAL NOT NULL DEFAULT 0,
      price_before INTEGER NOT NULL DEFAULT 0,
      price_after INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (round_id, player_id)
    );

    CREATE TABLE IF NOT EXISTS user_round_snapshots (
      round_id INTEGER NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      captain_player_id INTEGER,
      lineup_json TEXT NOT NULL,
      round_points REAL NOT NULL DEFAULT 0,
      team_value INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (round_id, user_id)
    );
  `);

  const roundCols = db.prepare('PRAGMA table_info(rounds)').all().map((c) => c.name);
  if (!roundCols.includes('match_time')) {
    db.exec("ALTER TABLE rounds ADD COLUMN match_time TEXT DEFAULT '';");
  }
  if (!roundCols.includes('match_location')) {
    db.exec("ALTER TABLE rounds ADD COLUMN match_location TEXT DEFAULT '';");
  }

  const settings = db.prepare('SELECT id FROM league_settings WHERE id = 1').get();
  if (!settings) {
    db.prepare('INSERT INTO league_settings (id) VALUES (1)').run();
  }

  seedInitialData();
}

function seedInitialData() {
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (userCount === 0) {
    const initialBudget = 1500000;
    const insertUser = db.prepare(`
      INSERT INTO users (username, display_name, team_name, password_hash, role, budget_remaining)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertUser.run('admin', 'Coordinador SAS', 'SA Súria Staff', hashPassword('sasadmin'), 'admin', initialBudget);
    insertUser.run('marc', 'Marc Puig', 'Súria Blava BC', hashPassword('123456'), 'user', initialBudget);
    insertUser.run('pau', 'Pau Soler', 'Bages Rockets', hashPassword('123456'), 'user', initialBudget);
  }

  const playerCount = db.prepare('SELECT COUNT(*) AS c FROM players').get().c;
  if (playerCount === 0) {
    const samplePlayers = [
      { name: 'Biel', surname: 'Casals', age: 14, category: '2n ESO', jersey: 4, pos: 'BASE', height: 168, price: 320000, status: 'fit', note: '' },
      { name: 'Jan', surname: 'Riera', age: 13, category: '1r ESO', jersey: 7, pos: 'BASE', height: 161, price: 225000, status: 'fit', note: '' },
      { name: 'Oriol', surname: 'Vidal', age: 14, category: '2n ESO', jersey: 10, pos: 'BASE', height: 166, price: 265000, status: 'doubt', note: 'Molèsties al genoll dret' },
      { name: 'Nil', surname: 'Torres', age: 14, category: '2n ESO', jersey: 8, pos: 'ALER', height: 173, price: 345000, status: 'fit', note: '' },
      { name: 'Pol', surname: 'Serra', age: 13, category: '1r ESO', jersey: 11, pos: 'ALER', height: 165, price: 210000, status: 'fit', note: '' },
      { name: 'Martí', surname: 'Sala', age: 14, category: '2n ESO', jersey: 14, pos: 'ALER', height: 175, price: 290000, status: 'fit', note: '' },
      { name: 'Àlex', surname: 'Gómez', age: 13, category: '1r ESO', jersey: 15, pos: 'ALER', height: 164, price: 175000, status: 'injured', note: 'Esquinç turmell esquerre (1 setmana)' },
      { name: 'Arnau', surname: 'Camps', age: 14, category: '2n ESO', jersey: 21, pos: 'ALER', height: 171, price: 240000, status: 'fit', note: '' },
      { name: 'Roc', surname: 'Ferrer', age: 14, category: '2n ESO', jersey: 12, pos: 'PIVOT', height: 181, price: 360000, status: 'fit', note: '' },
      { name: 'Hugo', surname: 'Prat', age: 13, category: '1r ESO', jersey: 23, pos: 'PIVOT', height: 174, price: 205000, status: 'fit', note: '' },
      { name: 'Eric', surname: 'Mas', age: 14, category: '2n ESO', jersey: 33, pos: 'PIVOT', height: 179, price: 280000, status: 'fit', note: '' },
      { name: 'Biel', surname: 'Valls', age: 13, category: '1r ESO', jersey: 35, pos: 'PIVOT', height: 172, price: 165000, status: 'fit', note: '' },
    ];

    const insertPlayer = db.prepare(`
      INSERT INTO players (name, surname, age, category, jersey_number, position, height_cm, price, previous_price, initial_price, status, injury_note)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const p of samplePlayers) {
      insertPlayer.run(p.name, p.surname, p.age, p.category, p.jersey, p.pos, p.height, p.price, p.price, p.price, p.status, p.note);
    }

    // Give the two demo users an initial sample roster so the leaderboard is alive on day 1
    const allPlayers = db.prepare('SELECT id, position, price FROM players ORDER BY id ASC').all();
    const marc = db.prepare("SELECT id FROM users WHERE username = 'marc'").get();
    const pau = db.prepare("SELECT id FROM users WHERE username = 'pau'").get();

    const assignDemoSquad = (userId, ids) => {
      const slots = ['BASE', 'ALER_1', 'ALER_2', 'PIVOT_1', 'PIVOT_2', 'SIXTH'];
      let spent = 0;
      const ins = db.prepare('INSERT INTO user_roster (user_id, slot, player_id, bought_price) VALUES (?, ?, ?, ?)');
      slots.forEach((slot, idx) => {
        const pl = allPlayers.find((x) => x.id === ids[idx]);
        if (pl) {
          spent += pl.price;
          ins.run(userId, slot, pl.id, pl.price);
        }
      });
      db.prepare('UPDATE users SET budget_remaining = ?, captain_player_id = ? WHERE id = ?')
        .run(1500000 - spent, ids[0], userId);
    };

    if (marc && allPlayers.length >= 12) {
      // Marc picks: Biel Casals (1, 320k), Pol Serra (5, 210k), Arnau Camps (8, 240k), Hugo Prat (10, 205k), Biel Valls (12, 165k), Jan Riera (2, 225k) = 1.365M
      assignDemoSquad(marc.id, [1, 5, 8, 10, 12, 2]);
    }
    if (pau && allPlayers.length >= 12) {
      // Pau picks: Jan Riera (2, 225k), Nil Torres (4, 345k), Pol Serra (5, 210k), Roc Ferrer (9, 360k), Biel Valls (12, 165k), Hugo Prat (10, 205k) = 1.51M -> use 175k or 165k -> let's use [2, 5, 8, 9, 12, 10] = 1.39M
      assignDemoSquad(pau.id, [2, 5, 8, 9, 12, 10]);
    }
  }

  const roundCount = db.prepare('SELECT COUNT(*) AS c FROM rounds').get().c;
  if (roundCount === 0) {
    db.prepare(`
      INSERT INTO rounds (round_number, title, match_date, match_time, match_location, status)
      VALUES (1, 'Jornada 1 · Grup Arc S.A. Súria vs CB Artés', '2026-12-05', '11:30', 'Pavelló Josep Fàbrega i Tort (Súria)', 'open')
    `).run();
  } else {
    db.prepare(`
      UPDATE rounds
      SET match_time = CASE WHEN match_time = '' THEN '11:30' ELSE match_time END,
          match_location = CASE WHEN match_location = '' OR match_location = 'Pavelló Municipal de Súria' THEN 'Pavelló Josep Fàbrega i Tort (Súria)' ELSE match_location END
      WHERE round_number = 1
    `).run();
  }
}
