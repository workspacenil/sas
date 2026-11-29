import type {
  LeagueSettings,
  Player,
  Position,
  RosterItem,
  Round,
  SlotKey,
  User,
} from './types';

const STORAGE_KEY = 'lliga_sas_static_demo_v2';

export function resetStaticDemoDb() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem('lliga_sas_static_demo_v1');
}

interface StoredUser extends User {
  password: string;
}

interface StoredRosterEntry {
  user_id: number;
  slot: SlotKey;
  player_id: number;
  bought_price: number;
}

interface StoredRoundStat {
  round_id: number;
  player_id: number;
  played: number;
  points: number;
  rebounds: number;
  assists: number;
  steals: number;
  blocks: number;
  fouls_drawn: number;
  missed_shots: number;
  turnovers: number;
  fouls_committed: number;
  manual_valuation: number | null;
  base_valuation: number;
  fantasy_points: number;
  price_before: number;
  price_after: number;
}

interface StoredSnapshot {
  round_id: number;
  user_id: number;
  captain_player_id: number | null;
  lineup_json: string;
  round_points: number;
  team_value: number;
}

interface DemoDb {
  settings: LeagueSettings;
  users: StoredUser[];
  currentUserId: number | null;
  players: Player[];
  roster: StoredRosterEntry[];
  rounds: Round[];
  stats: StoredRoundStat[];
  snapshots: StoredSnapshot[];
  nextIds: { user: number; player: number; round: number };
}

function createInitialDb(): DemoDb {
  const initialBudget = 1500000;
  const players: Player[] = [
    { id: 1, name: 'Biel', surname: 'Casals', age: 14, category: '2n ESO', jersey_number: 4, position: 'BASE', height_cm: 168, photo_url: '', price: 320000, previous_price: 320000, initial_price: 320000, status: 'fit', injury_note: '', avg_points: 0, total_points: 0, games_played: 0, active: 1 },
    { id: 2, name: 'Jan', surname: 'Riera', age: 13, category: '1r ESO', jersey_number: 7, position: 'BASE', height_cm: 161, photo_url: '', price: 225000, previous_price: 225000, initial_price: 225000, status: 'fit', injury_note: '', avg_points: 0, total_points: 0, games_played: 0, active: 1 },
    { id: 3, name: 'Oriol', surname: 'Vidal', age: 14, category: '2n ESO', jersey_number: 10, position: 'BASE', height_cm: 166, photo_url: '', price: 265000, previous_price: 265000, initial_price: 265000, status: 'doubt', injury_note: 'Molèsties al genoll dret', avg_points: 0, total_points: 0, games_played: 0, active: 1 },
    { id: 4, name: 'Nil', surname: 'Torres', age: 14, category: '2n ESO', jersey_number: 8, position: 'ALER', height_cm: 173, photo_url: '', price: 345000, previous_price: 345000, initial_price: 345000, status: 'fit', injury_note: '', avg_points: 0, total_points: 0, games_played: 0, active: 1 },
    { id: 5, name: 'Pol', surname: 'Serra', age: 13, category: '1r ESO', jersey_number: 11, position: 'ALER', height_cm: 165, photo_url: '', price: 210000, previous_price: 210000, initial_price: 210000, status: 'fit', injury_note: '', avg_points: 0, total_points: 0, games_played: 0, active: 1 },
    { id: 6, name: 'Martí', surname: 'Sala', age: 14, category: '2n ESO', jersey_number: 14, position: 'ALER', height_cm: 175, photo_url: '', price: 290000, previous_price: 290000, initial_price: 290000, status: 'fit', injury_note: '', avg_points: 0, total_points: 0, games_played: 0, active: 1 },
    { id: 7, name: 'Àlex', surname: 'Gómez', age: 13, category: '1r ESO', jersey_number: 15, position: 'ALER', height_cm: 164, photo_url: '', price: 175000, previous_price: 175000, initial_price: 175000, status: 'injured', injury_note: 'Esquinç turmell esquerre (1 setmana)', avg_points: 0, total_points: 0, games_played: 0, active: 1 },
    { id: 8, name: 'Arnau', surname: 'Camps', age: 14, category: '2n ESO', jersey_number: 21, position: 'ALER', height_cm: 171, photo_url: '', price: 240000, previous_price: 240000, initial_price: 240000, status: 'fit', injury_note: '', avg_points: 0, total_points: 0, games_played: 0, active: 1 },
    { id: 9, name: 'Roc', surname: 'Ferrer', age: 14, category: '2n ESO', jersey_number: 12, position: 'PIVOT', height_cm: 181, photo_url: '', price: 360000, previous_price: 360000, initial_price: 360000, status: 'fit', injury_note: '', avg_points: 0, total_points: 0, games_played: 0, active: 1 },
    { id: 10, name: 'Hugo', surname: 'Prat', age: 13, category: '1r ESO', jersey_number: 23, position: 'PIVOT', height_cm: 174, photo_url: '', price: 205000, previous_price: 205000, initial_price: 205000, status: 'fit', injury_note: '', avg_points: 0, total_points: 0, games_played: 0, active: 1 },
    { id: 11, name: 'Eric', surname: 'Mas', age: 14, category: '2n ESO', jersey_number: 33, position: 'PIVOT', height_cm: 179, photo_url: '', price: 280000, previous_price: 280000, initial_price: 280000, status: 'fit', injury_note: '', avg_points: 0, total_points: 0, games_played: 0, active: 1 },
    { id: 12, name: 'Biel', surname: 'Valls', age: 13, category: '1r ESO', jersey_number: 35, position: 'PIVOT', height_cm: 172, photo_url: '', price: 165000, previous_price: 165000, initial_price: 165000, status: 'fit', injury_note: '', avg_points: 0, total_points: 0, games_played: 0, active: 1 },
  ];

  const users: StoredUser[] = [
    { id: 1, username: 'admin', display_name: 'Coordinador SAS', team_name: 'SA Súria Staff', password: 'sasadmin', role: 'admin', avatar_url: '', budget_remaining: initialBudget, total_points: 0, last_round_points: 0, changes_used_this_round: 0, squad_locked: 0, captain_player_id: null, created_at: new Date().toISOString() },
    { id: 2, username: 'marc', display_name: 'Marc Puig', team_name: 'Súria Blava BC', password: '123456', role: 'user', avatar_url: '', budget_remaining: 135000, total_points: 0, last_round_points: 0, changes_used_this_round: 0, squad_locked: 0, captain_player_id: 1, created_at: new Date().toISOString() },
    { id: 3, username: 'pau', display_name: 'Pau Soler', team_name: 'Bages Rockets', password: '123456', role: 'user', avatar_url: '', budget_remaining: 110000, total_points: 0, last_round_points: 0, changes_used_this_round: 0, squad_locked: 0, captain_player_id: 2, created_at: new Date().toISOString() },
  ];

  const roster: StoredRosterEntry[] = [
    { user_id: 2, slot: 'BASE', player_id: 1, bought_price: 320000 },
    { user_id: 2, slot: 'ALER_1', player_id: 5, bought_price: 210000 },
    { user_id: 2, slot: 'ALER_2', player_id: 8, bought_price: 240000 },
    { user_id: 2, slot: 'PIVOT_1', player_id: 10, bought_price: 205000 },
    { user_id: 2, slot: 'PIVOT_2', player_id: 12, bought_price: 165000 },
    { user_id: 2, slot: 'SIXTH', player_id: 2, bought_price: 225000 },
    { user_id: 3, slot: 'BASE', player_id: 2, bought_price: 225000 },
    { user_id: 3, slot: 'ALER_1', player_id: 5, bought_price: 210000 },
    { user_id: 3, slot: 'ALER_2', player_id: 8, bought_price: 240000 },
    { user_id: 3, slot: 'PIVOT_1', player_id: 9, bought_price: 360000 },
    { user_id: 3, slot: 'PIVOT_2', player_id: 12, bought_price: 165000 },
    { user_id: 3, slot: 'SIXTH', player_id: 10, bought_price: 205000 },
  ];

  return {
    settings: {
      id: 1,
      league_name: 'SuperManager SAS Súria',
      season: 'Temporada 2026-27 · 1r i 2n ESO (Infantil)',
      initial_budget: initialBudget,
      max_changes_per_round: 3,
      victory_bonus_pct: 20,
      market_open: 1,
      club_logo_url: '',
    },
    users,
    currentUserId: null,
    players,
    roster,
    rounds: [
      {
        id: 1,
        round_number: 1,
        title: 'Jornada 1 · Grup Arc S.A. Súria vs CB Artés',
        match_date: '2026-12-05',
        match_time: '11:30',
        match_location: 'Pavelló Josep Fàbrega i Tort (Súria)',
        sas_score: null,
        opponent_score: null,
        team_won: 0,
        status: 'open',
        closed_at: null,
      },
    ],
    stats: [],
    snapshots: [],
    nextIds: { user: 4, player: 13, round: 2 },
  };
}

function loadDb(): DemoDb {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as DemoDb;
  } catch {
    // ignore corrupted storage
  }
  const initial = createInitialDb();
  saveDb(initial);
  return initial;
}

function saveDb(db: DemoDb) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function sanitizeUser(u: StoredUser | null): User | null {
  if (!u) return null;
  const { password: _, ...rest } = u;
  return rest;
}

function getRosterItems(db: DemoDb, userId: number): RosterItem[] {
  return db.roster
    .filter((r) => r.user_id === userId)
    .map((r) => {
      const p = db.players.find((pl) => pl.id === r.player_id)!;
      return { ...p, slot: r.slot, player_id: r.player_id, bought_price: r.bought_price };
    })
    .filter((x) => Boolean(x.id));
}

function canSlotAccept(slot: SlotKey, pos: Position): boolean {
  if (slot === 'SIXTH') return true;
  if (slot === 'BASE') return pos === 'BASE';
  if (slot.startsWith('ALER')) return pos === 'ALER';
  return pos === 'PIVOT';
}

function getLock(db: DemoDb) {
  if (!db.settings.market_open) return { locked: true, reason: 'El mercat està tancat per l’administrador.' };
  const live = db.rounds.find((r) => r.status === 'live');
  if (live) return { locked: true, reason: `Partit en joc (${live.title}). Espera que tanqui la jornada.` };
  return { locked: false, reason: '' };
}

function computeBaseVal(s: any): number {
  if (!s.played) return 0;
  if (s.manual_valuation !== null && s.manual_valuation !== undefined && s.manual_valuation !== '') {
    return Number(s.manual_valuation);
  }
  return (
    Number(s.points || 0) +
    Number(s.rebounds || 0) +
    Number(s.assists || 0) +
    Number(s.steals || 0) +
    Number(s.blocks || 0) +
    Number(s.fouls_drawn || 0) -
    Number(s.missed_shots || 0) -
    Number(s.turnovers || 0) -
    Number(s.fouls_committed || 0)
  );
}

function computeFantasy(baseVal: number, played: number, won: boolean, pct: number): number {
  if (!played) return 0;
  const val = won && baseVal > 0 ? baseVal * (1 + pct / 100) : baseVal;
  return Math.round(val * 10) / 10;
}

function computeBroker(price: number, fantasy: number, played: number): number {
  if (!played) return price;
  const expected = price / 25000;
  const pct = Math.max(-0.15, Math.min(0.15, (fantasy - expected) * 0.018));
  const rounded = Math.round((price * (1 + pct)) / 1000) * 1000;
  return Math.max(75000, Math.min(900000, rounded));
}

export async function handleStaticDemoRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const db = loadDb();
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(String(options.body)) : {};
  const path = url.split('?')[0];
  const currentUser = db.users.find((u) => u.id === db.currentUserId) || null;

  if (path === '/api/bootstrap' && method === 'GET') {
    const activePlayers = db.players.filter((p) => p.active === 1).sort((a, b) => b.price - a.price);
    const rounds = [...db.rounds].sort((a, b) => b.round_number - a.round_number);
    return {
      settings: db.settings,
      market_lock: getLock(db),
      user: sanitizeUser(currentUser),
      roster: currentUser ? getRosterItems(db, currentUser.id) : [],
      players: activePlayers,
      rounds,
    } as T;
  }

  if (path === '/api/auth/login' && method === 'POST') {
    const uname = String(body.username || '').trim().toLowerCase();
    const u = db.users.find((x) => x.username === uname && x.password === String(body.password || ''));
    if (!u) throw new Error('Usuari o contrasenya incorrectes.');
    db.currentUserId = u.id;
    saveDb(db);
    return { user: sanitizeUser(u) } as T;
  }

  if (path === '/api/auth/register' && method === 'POST') {
    const uname = String(body.username || '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
    if (uname.length < 3) throw new Error("El nom d'usuari ha de tenir almenys 3 caràcters.");
    if (String(body.password || '').length < 4) throw new Error('La contrasenya ha de tenir almenys 4 caràcters.');
    if (db.users.some((x) => x.username === uname)) throw new Error("Aquest nom d'usuari ja existeix.");
    const u: StoredUser = {
      id: db.nextIds.user++,
      username: uname,
      display_name: String(body.display_name || uname).trim(),
      team_name: String(body.team_name || `Equip de ${uname}`).trim(),
      password: String(body.password),
      role: 'user',
      avatar_url: '',
      budget_remaining: db.settings.initial_budget,
      total_points: 0,
      last_round_points: 0,
      changes_used_this_round: 0,
      squad_locked: 0,
      captain_player_id: null,
      created_at: new Date().toISOString(),
    };
    db.users.push(u);
    db.currentUserId = u.id;
    saveDb(db);
    return { user: sanitizeUser(u) } as T;
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    db.currentUserId = null;
    saveDb(db);
    return { ok: true } as T;
  }

  if (path === '/api/auth/profile' && method === 'PATCH') {
    if (!currentUser) throw new Error('Sessió no iniciada');
    if (body.display_name !== undefined) currentUser.display_name = String(body.display_name).trim();
    if (body.team_name !== undefined) currentUser.team_name = String(body.team_name).trim();
    if (body.avatar_url !== undefined) currentUser.avatar_url = String(body.avatar_url);
    if (body.new_password) {
      if (currentUser.password !== String(body.current_password || '')) {
        throw new Error('La contrasenya actual no és correcta.');
      }
      currentUser.password = String(body.new_password);
    }
    saveDb(db);
    return { user: sanitizeUser(currentUser) } as T;
  }

  if (path === '/api/upload' && method === 'POST') {
    return { url: String(body.dataUrl || '') } as T;
  }

  if (path.startsWith('/api/players/') && method === 'GET') {
    const id = Number(path.split('/').pop());
    const player = db.players.find((p) => p.id === id);
    if (!player) throw new Error('Jugador no trobat.');
    const closedIds = new Set(db.rounds.filter((r) => r.status === 'closed').map((r) => r.id));
    const history = db.stats
      .filter((s) => s.player_id === id && closedIds.has(s.round_id))
      .map((s) => {
        const r = db.rounds.find((x) => x.id === s.round_id)!;
        return { ...s, round_number: r.round_number, title: r.title, match_date: r.match_date, sas_score: r.sas_score, opponent_score: r.opponent_score, team_won: r.team_won };
      })
      .sort((a, b) => b.round_number - a.round_number);
    return { player, history } as T;
  }

  if (path === '/api/team/sign' && method === 'POST') {
    if (!currentUser) throw new Error('Sessió no iniciada');
    const lock = getLock(db);
    if (lock.locked) throw new Error(lock.reason);
    const { slot, playerId } = body as { slot: SlotKey; playerId: number };
    const player = db.players.find((p) => p.id === playerId && p.active === 1);
    if (!player) throw new Error('Jugador no trobat.');
    if (!canSlotAccept(slot, player.position)) throw new Error('Posició incompatible.');
    if (db.roster.some((r) => r.user_id === currentUser.id && r.player_id === playerId)) {
      throw new Error('Aquest jugador ja és al teu equip.');
    }
    const existing = db.roster.find((r) => r.user_id === currentUser.id && r.slot === slot);
    const refund = existing ? db.players.find((p) => p.id === existing.player_id)?.price || 0 : 0;
    const nextBudget = currentUser.budget_remaining + refund - player.price;
    if (nextBudget < 0) throw new Error('Pressupost insuficient!');
    if (currentUser.squad_locked && currentUser.changes_used_this_round + 1 > db.settings.max_changes_per_round) {
      throw new Error(`Ja has gastat els ${db.settings.max_changes_per_round} canvis d'aquesta jornada.`);
    }
    if (existing) {
      db.roster = db.roster.filter((r) => !(r.user_id === currentUser.id && r.slot === slot));
      if (currentUser.captain_player_id === existing.player_id) currentUser.captain_player_id = player.id;
    }
    db.roster.push({ user_id: currentUser.id, slot, player_id: player.id, bought_price: player.price });
    currentUser.budget_remaining = nextBudget;
    if (currentUser.squad_locked) currentUser.changes_used_this_round += 1;
    if (!currentUser.captain_player_id) currentUser.captain_player_id = player.id;
    saveDb(db);
    return { user: sanitizeUser(currentUser), roster: getRosterItems(db, currentUser.id) } as T;
  }

  if (path === '/api/team/sell' && method === 'POST') {
    if (!currentUser) throw new Error('Sessió no iniciada');
    const lock = getLock(db);
    if (lock.locked) throw new Error(lock.reason);
    const entry = db.roster.find((r) => r.user_id === currentUser.id && r.slot === body.slot);
    if (!entry) throw new Error('Posició buida.');
    const player = db.players.find((p) => p.id === entry.player_id);
    db.roster = db.roster.filter((r) => !(r.user_id === currentUser.id && r.slot === body.slot));
    currentUser.budget_remaining += player?.price || 0;
    if (currentUser.captain_player_id === entry.player_id) {
      currentUser.captain_player_id = db.roster.find((r) => r.user_id === currentUser.id)?.player_id ?? null;
    }
    saveDb(db);
    return { user: sanitizeUser(currentUser), roster: getRosterItems(db, currentUser.id) } as T;
  }

  if (path === '/api/team/move' && method === 'POST') {
    if (!currentUser) throw new Error('Sessió no iniciada');
    const { fromSlot, toSlot } = body as { fromSlot: SlotKey; toSlot: SlotKey };
    const fromItem = db.roster.find((r) => r.user_id === currentUser.id && r.slot === fromSlot);
    const toItem = db.roster.find((r) => r.user_id === currentUser.id && r.slot === toSlot);
    if (!fromItem) throw new Error('Posició origen buida.');
    fromItem.slot = toSlot;
    if (toItem) toItem.slot = fromSlot;
    saveDb(db);
    return { roster: getRosterItems(db, currentUser.id) } as T;
  }

  if (path === '/api/team/captain' && method === 'POST') {
    if (!currentUser) throw new Error('Sessió no iniciada');
    currentUser.captain_player_id = Number(body.playerId);
    saveDb(db);
    return { user: sanitizeUser(currentUser) } as T;
  }

  if (path === '/api/team/autofill' && method === 'POST') {
    if (!currentUser) throw new Error('Sessió no iniciada');
    const lock = getLock(db);
    if (lock.locked) throw new Error(lock.reason);
    const slots: SlotKey[] = ['BASE', 'ALER_1', 'ALER_2', 'PIVOT_1', 'PIVOT_2', 'SIXTH'];
    const currentRoster = getRosterItems(db, currentUser.id);
    const occupied = new Set(currentRoster.map((r) => r.slot));
    const empty = slots.filter((s) => !occupied.has(s)).sort((a, b) => (a === 'SIXTH' ? 1 : b === 'SIXTH' ? -1 : 0));
    const ownedIds = new Set(currentRoster.map((r) => r.player_id));
    const active = db.players.filter((p) => p.active === 1 && !ownedIds.has(p.id));
    const healthy = active.filter((p) => p.status === 'fit' || p.status === 'doubt');

    const solve = (pool: Player[], idx: number, rem: number, used: Set<number>): { slot: SlotKey; player: Player }[] | null => {
      if (idx >= empty.length) return [];
      const slot = empty[idx];
      const candidates = pool.filter((p) => !used.has(p.id) && canSlotAccept(slot, p.position) && p.price <= rem);
      for (const p of candidates) {
        used.add(p.id);
        const rest = solve(pool, idx + 1, rem - p.price, used);
        if (rest) return [{ slot, player: p }, ...rest];
        used.delete(p.id);
      }
      return null;
    };

    const shuffledHealthy = [...healthy].sort(() => Math.random() - 0.5);
    const shuffledAll = [...active].sort(() => Math.random() - 0.5);
    const picks = solve(shuffledHealthy, 0, currentUser.budget_remaining, new Set()) || solve(shuffledAll, 0, currentUser.budget_remaining, new Set());
    if (!picks) throw new Error('No s’ha pogut completar l’equip amb el pressupost actual.');
    if (currentUser.squad_locked && currentUser.changes_used_this_round + picks.length > db.settings.max_changes_per_round) {
      throw new Error('No et queden prou canvis aquesta jornada.');
    }
    for (const pick of picks) {
      db.roster.push({ user_id: currentUser.id, slot: pick.slot, player_id: pick.player.id, bought_price: pick.player.price });
      currentUser.budget_remaining -= pick.player.price;
    }
    if (!currentUser.captain_player_id && picks[0]) currentUser.captain_player_id = picks[0].player.id;
    if (currentUser.squad_locked) currentUser.changes_used_this_round += picks.length;
    saveDb(db);
    return { user: sanitizeUser(currentUser), roster: getRosterItems(db, currentUser.id) } as T;
  }

  if (path === '/api/team/clear' && method === 'POST') {
    if (!currentUser) throw new Error('Sessió no iniciada');
    const lock = getLock(db);
    if (lock.locked) throw new Error(lock.reason);
    if (currentUser.squad_locked) {
      throw new Error('Un cop iniciada la lliga, ven els jugadors d’un en un segons els canvis disponibles.');
    }
    const items = getRosterItems(db, currentUser.id);
    currentUser.budget_remaining += items.reduce((s, r) => s + r.price, 0);
    currentUser.captain_player_id = null;
    db.roster = db.roster.filter((r) => r.user_id !== currentUser.id);
    saveDb(db);
    return { user: sanitizeUser(currentUser), roster: [] } as T;
  }

  if (path === '/api/team/history' && method === 'GET') {
    if (!currentUser) throw new Error('Sessió no iniciada');
    const history = db.snapshots
      .filter((s) => s.user_id === currentUser.id)
      .map((s) => {
        const r = db.rounds.find((x) => x.id === s.round_id);
        return {
          round_id: s.round_id,
          round_points: s.round_points,
          team_value: s.team_value,
          captain_player_id: s.captain_player_id,
          round_number: r?.round_number || 0,
          title: r?.title || '',
          match_date: r?.match_date || '',
        };
      })
      .sort((a, b) => b.round_number - a.round_number);
    return { history } as T;
  }

  if (path === '/api/leaderboard' && method === 'GET') {
    const managers = db.users
      .map((u) => {
        const items = getRosterItems(db, u.id);
        const squad_value = items.reduce((s, x) => s + x.price, 0);
        return {
          ...sanitizeUser(u)!,
          squad_value,
          team_value: u.budget_remaining + squad_value,
          squad_count: items.length,
        };
      })
      .sort((a, b) => b.total_points - a.total_points || b.last_round_points - a.last_round_points);
    return { managers } as T;
  }

  if (path.startsWith('/api/managers/') && path.endsWith('/roster')) {
    const id = Number(path.split('/')[3]);
    const manager = db.users.find((u) => u.id === id);
    if (!manager) throw new Error('Entrenador no trobat.');
    return { manager: sanitizeUser(manager), roster: getRosterItems(db, id), snapshot_points: null } as T;
  }

  if (path.startsWith('/api/rounds/') && !path.includes('/admin/') && method === 'GET') {
    const id = Number(path.split('/').pop());
    const round = db.rounds.find((r) => r.id === id);
    if (!round) throw new Error('Jornada no trobada.');
    const stats = db.players
      .filter((p) => p.active === 1)
      .map((p) => {
        const s = db.stats.find((x) => x.round_id === id && x.player_id === p.id);
        return {
          player_id: p.id,
          name: p.name,
          surname: p.surname,
          jersey_number: p.jersey_number,
          position: p.position,
          category: p.category,
          photo_url: p.photo_url,
          price: p.price,
          status: p.status,
          played: s ? s.played : null,
          points: s ? s.points : null,
          rebounds: s ? s.rebounds : null,
          assists: s ? s.assists : null,
          steals: s ? s.steals : null,
          blocks: s ? s.blocks : null,
          fouls_drawn: s ? s.fouls_drawn : null,
          missed_shots: s ? s.missed_shots : null,
          turnovers: s ? s.turnovers : null,
          fouls_committed: s ? s.fouls_committed : null,
          manual_valuation: s ? s.manual_valuation : null,
          base_valuation: s ? s.base_valuation : null,
          fantasy_points: s ? s.fantasy_points : null,
          price_before: s ? s.price_before : null,
          price_after: s ? s.price_after : null,
        };
      })
      .sort((a, b) => (b.fantasy_points ?? -999) - (a.fantasy_points ?? -999));
    return { round, stats } as T;
  }

  // Admin routes
  if (!currentUser || currentUser.role !== 'admin') throw new Error('Només per a administradors.');

  if (path === '/api/admin/settings' && method === 'PUT') {
    db.settings = {
      ...db.settings,
      ...body,
      market_open: body.market_open ? 1 : 0,
    };
    saveDb(db);
    return { settings: db.settings } as T;
  }

  if (path === '/api/admin/players' && method === 'POST') {
    const price = Math.max(50000, Number(body.price || 200000));
    const p: Player = {
      id: db.nextIds.player++,
      name: String(body.name).trim(),
      surname: String(body.surname).trim(),
      age: Number(body.age || 13),
      category: String(body.category || '1r ESO'),
      jersey_number: Number(body.jersey_number || 0),
      position: body.position,
      height_cm: Number(body.height_cm || 165),
      photo_url: String(body.photo_url || ''),
      price,
      previous_price: price,
      initial_price: price,
      status: body.status || 'fit',
      injury_note: String(body.injury_note || ''),
      avg_points: 0,
      total_points: 0,
      games_played: 0,
      active: 1,
    };
    db.players.push(p);
    saveDb(db);
    return { player: p } as T;
  }

  if (path === '/api/admin/players/bulk' && method === 'POST') {
    const list = Array.isArray(body.players) ? body.players : [];
    if (list.length === 0) throw new Error('No s’ha rebut cap jugador vàlid.');
    if (body.replaceExisting) {
      db.roster = [];
      for (const p of db.players) p.active = 0;
      for (const u of db.users) {
        u.budget_remaining = db.settings.initial_budget;
        u.captain_player_id = null;
        u.changes_used_this_round = 0;
        u.squad_locked = 0;
      }
    }
    let inserted = 0;
    for (const item of list) {
      if (!item.name || !['BASE', 'ALER', 'PIVOT'].includes(item.position)) continue;
      const price = Math.max(50000, Number(item.price || 220000));
      db.players.push({
        id: db.nextIds.player++,
        name: String(item.name).trim(),
        surname: String(item.surname || '').trim() || 'Súria',
        age: Number(item.age || 13),
        category: String(item.category || '1r ESO'),
        jersey_number: Number(item.jersey_number || 0),
        position: item.position,
        height_cm: Number(item.height_cm || 165),
        photo_url: '',
        price,
        previous_price: price,
        initial_price: price,
        status: 'fit',
        injury_note: '',
        avg_points: 0,
        total_points: 0,
        games_played: 0,
        active: 1,
      });
      inserted++;
    }
    saveDb(db);
    return { ok: true, inserted } as T;
  }

  if (path === '/api/admin/players/clear-all' && method === 'POST') {
    db.roster = [];
    for (const p of db.players) p.active = 0;
    for (const u of db.users) {
      u.budget_remaining = db.settings.initial_budget;
      u.captain_player_id = null;
      u.changes_used_this_round = 0;
      u.squad_locked = 0;
    }
    saveDb(db);
    return { ok: true } as T;
  }

  if (path.startsWith('/api/admin/players/') && method === 'PUT') {
    const id = Number(path.split('/').pop());
    const idx = db.players.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Jugador no trobat.');
    db.players[idx] = { ...db.players[idx], ...body };
    saveDb(db);
    return { player: db.players[idx] } as T;
  }

  if (path.startsWith('/api/admin/players/') && method === 'DELETE') {
    const id = Number(path.split('/').pop());
    const p = db.players.find((x) => x.id === id);
    if (p) {
      p.active = 0;
      for (const entry of db.roster.filter((r) => r.player_id === id)) {
        const u = db.users.find((x) => x.id === entry.user_id);
        if (u) u.budget_remaining += p.price;
      }
      db.roster = db.roster.filter((r) => r.player_id !== id);
      saveDb(db);
    }
    return { ok: true } as T;
  }

  if (path === '/api/admin/rounds' && method === 'POST') {
    const maxNum = db.rounds.reduce((m, r) => Math.max(m, r.round_number), 0);
    const round: Round = {
      id: db.nextIds.round++,
      round_number: maxNum + 1,
      title: String(body.title || `Jornada ${maxNum + 1}`),
      match_date: String(body.match_date || ''),
      match_time: String(body.match_time || ''),
      match_location: String(body.match_location || ''),
      sas_score: null,
      opponent_score: null,
      team_won: 0,
      status: 'open',
      closed_at: null,
    };
    db.rounds.push(round);
    saveDb(db);
    return { round } as T;
  }

  if (path.startsWith('/api/admin/rounds/') && path.endsWith('/stats') && method === 'PUT') {
    const id = Number(path.split('/')[4]);
    const round = db.rounds.find((r) => r.id === id);
    if (!round) throw new Error('Jornada no trobada.');
    round.team_won = body.team_won ? 1 : 0;
    round.sas_score = body.sas_score ?? round.sas_score;
    round.opponent_score = body.opponent_score ?? round.opponent_score;
    for (const row of body.stats || []) {
      const p = db.players.find((x) => x.id === row.player_id);
      if (!p) continue;
      const played = row.played ? 1 : 0;
      const base_valuation = computeBaseVal({ ...row, played });
      const fantasy_points = computeFantasy(base_valuation, played, Boolean(round.team_won), db.settings.victory_bonus_pct);
      db.stats = db.stats.filter((s) => !(s.round_id === id && s.player_id === row.player_id));
      db.stats.push({
        round_id: id,
        player_id: row.player_id,
        played,
        points: Number(row.points || 0),
        rebounds: Number(row.rebounds || 0),
        assists: Number(row.assists || 0),
        steals: Number(row.steals || 0),
        blocks: Number(row.blocks || 0),
        fouls_drawn: Number(row.fouls_drawn || 0),
        missed_shots: Number(row.missed_shots || 0),
        turnovers: Number(row.turnovers || 0),
        fouls_committed: Number(row.fouls_committed || 0),
        manual_valuation: row.manual_valuation ?? null,
        base_valuation,
        fantasy_points,
        price_before: p.price,
        price_after: p.price,
      });
    }
    saveDb(db);
    return { ok: true } as T;
  }

  if (path.startsWith('/api/admin/rounds/') && path.endsWith('/close') && method === 'POST') {
    const id = Number(path.split('/')[4]);
    const round = db.rounds.find((r) => r.id === id);
    if (!round) throw new Error('Jornada no trobada.');
    const ptsMap = new Map<number, number>();
    for (const p of db.players.filter((x) => x.active === 1)) {
      const s = db.stats.find((x) => x.round_id === id && x.player_id === p.id);
      const played = s ? s.played : 0;
      const fantasy = s ? computeFantasy(s.base_valuation, played, Boolean(round.team_won), db.settings.victory_bonus_pct) : 0;
      const nextPrice = computeBroker(p.price, fantasy, played);
      ptsMap.set(p.id, fantasy);
      if (s) {
        s.fantasy_points = fantasy;
        s.price_before = p.price;
        s.price_after = nextPrice;
      }
      p.previous_price = p.price;
      p.price = nextPrice;
      p.games_played += played ? 1 : 0;
      p.total_points = Math.round((p.total_points + fantasy) * 10) / 10;
      p.avg_points = p.games_played > 0 ? Math.round((p.total_points / p.games_played) * 10) / 10 : 0;
    }
    for (const u of db.users) {
      const items = getRosterItems(db, u.id);
      let roundPts = 0;
      if (items.length === 6) {
        for (const it of items) {
          roundPts += (ptsMap.get(it.player_id) || 0) * (u.captain_player_id === it.player_id ? 2 : 1);
        }
        roundPts = Math.round(roundPts * 10) / 10;
      }
      const refreshedSquadValue = items.reduce((sum, it) => {
        const up = db.players.find((x) => x.id === it.player_id);
        return sum + (up ? up.price : it.price);
      }, 0);
      db.snapshots = db.snapshots.filter((s) => !(s.round_id === id && s.user_id === u.id));
      db.snapshots.push({
        round_id: id,
        user_id: u.id,
        captain_player_id: u.captain_player_id,
        lineup_json: JSON.stringify(items),
        round_points: roundPts,
        team_value: u.budget_remaining + refreshedSquadValue,
      });
      u.total_points = Math.round((u.total_points + roundPts) * 10) / 10;
      u.last_round_points = roundPts;
      u.changes_used_this_round = 0;
      if (items.length === 6) u.squad_locked = 1;
    }
    round.status = 'closed';
    round.closed_at = new Date().toISOString();
    if (!db.rounds.some((r) => r.status === 'open')) {
      const nextNum = round.round_number + 1;
      db.rounds.push({
        id: db.nextIds.round++,
        round_number: nextNum,
        title: `Jornada ${nextNum} · SA Súria`,
        match_date: '',
        match_time: '',
        match_location: '',
        sas_score: null,
        opponent_score: null,
        team_won: 0,
        status: 'open',
        closed_at: null,
      });
    }
    saveDb(db);
    return { ok: true } as T;
  }

  if (path.startsWith('/api/admin/rounds/') && method === 'PUT') {
    const id = Number(path.split('/').pop());
    const r = db.rounds.find((x) => x.id === id);
    if (!r) throw new Error('Jornada no trobada.');
    Object.assign(r, body);
    saveDb(db);
    return { round: r } as T;
  }

  if (path === '/api/admin/users' && method === 'GET') {
    return { users: db.users.map(sanitizeUser) } as T;
  }

  if (path.endsWith('/reset-password') && method === 'POST') {
    const id = Number(path.split('/')[4]);
    const u = db.users.find((x) => x.id === id);
    if (u) u.password = String(body.new_password || '123456');
    saveDb(db);
    return { ok: true } as T;
  }

  if (path.endsWith('/reset-changes') && method === 'POST') {
    const id = Number(path.split('/')[4]);
    const u = db.users.find((x) => x.id === id);
    if (u) u.changes_used_this_round = 0;
    saveDb(db);
    return { ok: true } as T;
  }

  if (path.startsWith('/api/admin/users/') && method === 'DELETE') {
    const id = Number(path.split('/').pop());
    db.users = db.users.filter((u) => u.id !== id);
    saveDb(db);
    return { ok: true } as T;
  }

  throw new Error(`Endpoint no suportat en mode demo: ${path}`);
}
