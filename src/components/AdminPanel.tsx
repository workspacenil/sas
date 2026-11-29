import { useEffect, useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Camera,
  Save,
  CheckCircle2,
  Lock,
  Unlock,
  Users,
  Settings,
  ClipboardList,
  UserPlus,
  X,
  KeyRound,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { api, formatCompactMoney, formatMoney, uploadImageFile } from '../api';
import type { InjuryStatus, LeagueSettings, Player, Position, Round, RoundStatRow } from '../types';
import { PlayerAvatar, PositionBadge } from './PlayerAvatar';

interface Props {
  settings: LeagueSettings;
  players: Player[];
  rounds: Round[];
  onRefresh: () => Promise<void>;
}

interface AdminUser {
  id: number;
  username: string;
  display_name: string;
  team_name: string;
  role: string;
  total_points: number;
  budget_remaining: number;
  changes_used_this_round: number;
}

interface StatDraft {
  player_id: number;
  played: boolean;
  points: number;
  rebounds: number;
  assists: number;
  steals: number;
  blocks: number;
  fouls_drawn: number;
  missed_shots: number;
  turnovers: number;
  fouls_committed: number;
  manual_valuation: string;
}

export function AdminPanel({ settings, players, rounds, onRefresh }: Props) {
  const [subTab, setSubTab] = useState<'players' | 'rounds' | 'users' | 'league'>('players');
  const [toast, setToast] = useState('');
  const [err, setErr] = useState('');

  // Player form modal
  const [editingPlayer, setEditingPlayer] = useState<Partial<Player> | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkReplace, setBulkReplace] = useState(false);

  // Rounds & stats state
  const [selectedRoundId, setSelectedRoundId] = useState<number | null>(rounds[0]?.id ?? null);
  const [newRoundTitle, setNewRoundTitle] = useState('');
  const [newRoundDate, setNewRoundDate] = useState('');
  const [newRoundTime, setNewRoundTime] = useState('11:30');
  const [newRoundLocation, setNewRoundLocation] = useState('Pavelló Josep Fàbrega i Tort (Súria)');
  const [roundMeta, setRoundMeta] = useState<{
    title: string;
    match_date: string;
    match_time: string;
    match_location: string;
    sas_score: string;
    opponent_score: string;
    team_won: boolean;
    status: 'open' | 'live' | 'closed';
  } | null>(null);
  const [statDrafts, setStatDrafts] = useState<Record<number, StatDraft>>({});
  const [quickMode, setQuickMode] = useState(true);

  // Users state
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);

  // League settings state
  const [leagueForm, setLeagueForm] = useState({
    league_name: settings.league_name,
    season: settings.season,
    initial_budget: settings.initial_budget,
    max_changes_per_round: settings.max_changes_per_round,
    victory_bonus_pct: settings.victory_bonus_pct,
    market_open: Boolean(settings.market_open),
    club_logo_url: settings.club_logo_url || '',
  });

  function notify(msg: string) {
    setErr('');
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  }

  useEffect(() => {
    setLeagueForm({
      league_name: settings.league_name,
      season: settings.season,
      initial_budget: settings.initial_budget,
      max_changes_per_round: settings.max_changes_per_round,
      victory_bonus_pct: settings.victory_bonus_pct,
      market_open: Boolean(settings.market_open),
      club_logo_url: settings.club_logo_url || '',
    });
  }, [settings]);

  useEffect(() => {
    if (!selectedRoundId && rounds[0]) setSelectedRoundId(rounds[0].id);
  }, [rounds, selectedRoundId]);

  useEffect(() => {
    if (subTab === 'rounds' && selectedRoundId) {
      api<{ round: Round; stats: RoundStatRow[] }>(`/api/rounds/${selectedRoundId}`).then((res) => {
        setRoundMeta({
          title: res.round.title,
          match_date: res.round.match_date || '',
          match_time: res.round.match_time || '',
          match_location: res.round.match_location || '',
          sas_score: res.round.sas_score !== null ? String(res.round.sas_score) : '',
          opponent_score: res.round.opponent_score !== null ? String(res.round.opponent_score) : '',
          team_won: Boolean(res.round.team_won),
          status: res.round.status,
        });
        const drafts: Record<number, StatDraft> = {};
        for (const row of res.stats) {
          drafts[row.player_id] = {
            player_id: row.player_id,
            played: row.played === null ? true : Boolean(row.played),
            points: row.points ?? 0,
            rebounds: row.rebounds ?? 0,
            assists: row.assists ?? 0,
            steals: row.steals ?? 0,
            blocks: row.blocks ?? 0,
            fouls_drawn: row.fouls_drawn ?? 0,
            missed_shots: row.missed_shots ?? 0,
            turnovers: row.turnovers ?? 0,
            fouls_committed: row.fouls_committed ?? 0,
            manual_valuation: row.manual_valuation !== null && row.manual_valuation !== undefined ? String(row.manual_valuation) : '',
          };
        }
        setStatDrafts(drafts);
      });
    }
  }, [subTab, selectedRoundId]);

  useEffect(() => {
    if (subTab === 'users') {
      api<{ users: AdminUser[] }>('/api/admin/users').then((res) => setAdminUsers(res.users));
    }
  }, [subTab]);

  // --- PLAYER CRUD ---
  async function handleSavePlayer(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPlayer) return;
    try {
      if (editingPlayer.id) {
        await api(`/api/admin/players/${editingPlayer.id}`, {
          method: 'PUT',
          body: JSON.stringify(editingPlayer),
        });
        notify('Jugador actualitzat!');
      } else {
        await api('/api/admin/players', {
          method: 'POST',
          body: JSON.stringify(editingPlayer),
        });
        notify('Jugador afegit a la plantilla!');
      }
      setEditingPlayer(null);
      await onRefresh();
    } catch (e: any) {
      setErr(e.message);
    }
  }

  async function handleQuickStatus(player: Player, status: InjuryStatus) {
    try {
      await api(`/api/admin/players/${player.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      await onRefresh();
      notify(`Estat de ${player.name} canviat.`);
    } catch (e: any) {
      setErr(e.message);
    }
  }

  async function handleDeletePlayer(player: Player) {
    if (!confirm(`Segur que vols eliminar ${player.name} ${player.surname}? Es retornarà el preu als equips que el tinguin.`)) {
      return;
    }
    await api(`/api/admin/players/${player.id}`, { method: 'DELETE' });
    await onRefresh();
    notify('Jugador eliminat.');
  }

  async function handlePlayerPhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editingPlayer) return;
    setUploadingPhoto(true);
    try {
      const url = await uploadImageFile(file, 'player');
      setEditingPlayer({ ...editingPlayer, photo_url: url });
    } catch (err: any) {
      setErr(err.message);
    } finally {
      setUploadingPhoto(false);
    }
  }

  function parseBulkPlayers(raw: string) {
    return raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split(/[;,|\t]/).map((x) => x.trim());
        const fullName = parts[0] || '';
        const nameChunks = fullName.split(/\s+/);
        const name = nameChunks[0] || '';
        const surname = nameChunks.slice(1).join(' ') || 'Súria';
        const age = Number(parts[1]) || 13;
        const jersey_number = Number(parts[2]) || 0;
        const posRaw = (parts[3] || 'ALER').toUpperCase();
        const position: Position = posRaw.startsWith('B')
          ? 'BASE'
          : posRaw.startsWith('P')
          ? 'PIVOT'
          : 'ALER';
        const category = parts[4] || (age <= 13 ? '1r ESO' : '2n ESO');
        const price = Number(parts[5]) || 220000;
        return { name, surname, age, jersey_number, position, category, price };
      })
      .filter((p) => p.name.length > 0);
  }

  async function handleBulkImport(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parseBulkPlayers(bulkText);
    if (parsed.length === 0) {
      setErr('Escriu almenys un jugador vàlid.');
      return;
    }
    try {
      const res = await api<{ inserted: number }>('/api/admin/players/bulk', {
        method: 'POST',
        body: JSON.stringify({ players: parsed, replaceExisting: bulkReplace }),
      });
      setShowBulkModal(false);
      setBulkText('');
      await onRefresh();
      notify(`${res.inserted} jugadors importats correctament!`);
    } catch (e: any) {
      setErr(e.message);
    }
  }

  async function handleClearAllPlayers() {
    if (!confirm('Segur que vols buidar tots els jugadors actuals per carregar la plantilla real?')) return;
    try {
      await api('/api/admin/players/clear-all', { method: 'POST' });
      await onRefresh();
      notify('Plantilla buidada. Ja pots afegir els jugadors reals!');
    } catch (e: any) {
      setErr(e.message);
    }
  }

  // --- ROUNDS ---
  async function handleCreateRound(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await api<{ round: Round }>('/api/admin/rounds', {
        method: 'POST',
        body: JSON.stringify({
          title: newRoundTitle,
          match_date: newRoundDate,
          match_time: newRoundTime,
          match_location: newRoundLocation,
        }),
      });
      setNewRoundTitle('');
      setNewRoundDate('');
      await onRefresh();
      setSelectedRoundId(res.round.id);
      notify('Nova jornada creada!');
    } catch (e: any) {
      setErr(e.message);
    }
  }

  async function handleSaveRoundMeta(nextStatus?: 'open' | 'live') {
    if (!selectedRoundId || !roundMeta) return;
    try {
      await api(`/api/admin/rounds/${selectedRoundId}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...roundMeta,
          status: nextStatus || roundMeta.status,
          sas_score: roundMeta.sas_score === '' ? null : Number(roundMeta.sas_score),
          opponent_score: roundMeta.opponent_score === '' ? null : Number(roundMeta.opponent_score),
        }),
      });
      await onRefresh();
      if (nextStatus) setRoundMeta({ ...roundMeta, status: nextStatus });
      notify('Dades del partit desades!');
    } catch (e: any) {
      setErr(e.message);
    }
  }

  function calcPreviewVal(d: StatDraft): number {
    if (!d.played) return 0;
    if (d.manual_valuation !== '') return Number(d.manual_valuation) || 0;
    return (
      d.points +
      d.rebounds +
      d.assists +
      d.steals +
      d.blocks +
      d.fouls_drawn -
      d.missed_shots -
      d.turnovers -
      d.fouls_committed
    );
  }

  async function handleSaveStatsDraft() {
    if (!selectedRoundId || !roundMeta) return;
    try {
      const payload = Object.values(statDrafts).map((d) => ({
        ...d,
        manual_valuation: d.manual_valuation === '' ? null : Number(d.manual_valuation),
      }));
      await api(`/api/admin/rounds/${selectedRoundId}/stats`, {
        method: 'PUT',
        body: JSON.stringify({
          stats: payload,
          team_won: roundMeta.team_won,
          sas_score: roundMeta.sas_score === '' ? null : Number(roundMeta.sas_score),
          opponent_score: roundMeta.opponent_score === '' ? null : Number(roundMeta.opponent_score),
        }),
      });
      notify('Estadístiques desades com a esborrany!');
    } catch (e: any) {
      setErr(e.message);
    }
  }

  async function handleCloseRound() {
    if (!selectedRoundId || !roundMeta) return;
    if (
      !confirm(
        'Vols TANCAR aquesta jornada? Es sumaran els punts a tots els equips, es calcularà el Bròker de preus i s’obrirà la següent jornada.'
      )
    ) {
      return;
    }
    try {
      await handleSaveStatsDraft();
      await api(`/api/admin/rounds/${selectedRoundId}/close`, { method: 'POST' });
      await onRefresh();
      setRoundMeta({ ...roundMeta, status: 'closed' });
      notify('Jornada tancada! Punts i Bròker actualitzats.');
    } catch (e: any) {
      setErr(e.message);
    }
  }

  // --- LEAGUE SETTINGS ---
  async function handleSaveLeague(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(leagueForm),
      });
      await onRefresh();
      notify('Configuració de la lliga desada!');
    } catch (e: any) {
      setErr(e.message);
    }
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await uploadImageFile(file, 'club');
    setLeagueForm({ ...leagueForm, club_logo_url: url });
  }

  return (
    <div className="space-y-4">
      <div className="px-1">
        <p className="text-[11px] font-bold uppercase tracking-wider text-amber-600">Mode Coordinador SAS</p>
        <h2 className="font-display text-2xl font-extrabold uppercase text-slate-900 leading-none">
          Panell d’Administració
        </h2>
      </div>

      {/* Sub-navigation */}
      <div className="grid grid-cols-4 gap-1.5 rounded-2xl bg-slate-200/80 p-1 text-xs font-extrabold">
        <button
          onClick={() => setSubTab('players')}
          className={`flex items-center justify-center gap-1 rounded-xl py-2 transition cursor-pointer ${
            subTab === 'players' ? 'bg-blue-700 text-white shadow' : 'text-slate-600'
          }`}
        >
          <UserPlus className="h-3.5 w-3.5" />
          <span>Jugadors</span>
        </button>
        <button
          onClick={() => setSubTab('rounds')}
          className={`flex items-center justify-center gap-1 rounded-xl py-2 transition cursor-pointer ${
            subTab === 'rounds' ? 'bg-blue-700 text-white shadow' : 'text-slate-600'
          }`}
        >
          <ClipboardList className="h-3.5 w-3.5" />
          <span>Jornades</span>
        </button>
        <button
          onClick={() => setSubTab('users')}
          className={`flex items-center justify-center gap-1 rounded-xl py-2 transition cursor-pointer ${
            subTab === 'users' ? 'bg-blue-700 text-white shadow' : 'text-slate-600'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          <span>Usuaris</span>
        </button>
        <button
          onClick={() => setSubTab('league')}
          className={`flex items-center justify-center gap-1 rounded-xl py-2 transition cursor-pointer ${
            subTab === 'league' ? 'bg-blue-700 text-white shadow' : 'text-slate-600'
          }`}
        >
          <Settings className="h-3.5 w-3.5" />
          <span>Lliga</span>
        </button>
      </div>

      {toast && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-extrabold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}
      {err && (
        <div className="rounded-2xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-extrabold text-red-700">
          {err}
        </div>
      )}

      {/* SUBTAB 1: PLAYERS */}
      {subTab === 'players' && (
        <div className="space-y-3">
          <div className="flex gap-2">
            <button
              onClick={() =>
                setEditingPlayer({
                  name: '',
                  surname: '',
                  age: 13,
                  category: '1r ESO',
                  jersey_number: 1,
                  position: 'BASE',
                  height_cm: 165,
                  photo_url: '',
                  price: 200000,
                  status: 'fit',
                  injury_note: '',
                })
              }
              className="flex-1 flex items-center justify-center gap-1.5 rounded-2xl bg-blue-700 py-3 px-3 text-xs sm:text-sm font-extrabold text-white shadow-md hover:bg-blue-800 transition cursor-pointer"
            >
              <Plus className="h-4 w-4 shrink-0" />
              Afegir jugador
            </button>

            <button
              onClick={() => setShowBulkModal(true)}
              className="flex items-center justify-center gap-1.5 rounded-2xl bg-white border border-blue-700 py-3 px-3 text-xs font-extrabold text-blue-800 hover:bg-blue-50 transition cursor-pointer"
            >
              <Upload className="h-4 w-4 shrink-0" />
              Importar llista
            </button>

            {players.length > 0 && (
              <button
                onClick={handleClearAllPlayers}
                title="Buidar tots els jugadors (per treure els d'exemple)"
                className="flex items-center justify-center rounded-2xl bg-red-50 border border-red-200 px-3 text-xs font-extrabold text-red-700 hover:bg-red-100 transition cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="space-y-2">
            {players.map((p) => (
              <div key={p.id} className="rounded-2xl bg-white border border-slate-200 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PlayerAvatar
                      photoUrl={p.photo_url}
                      name={p.name}
                      surname={p.surname}
                      jerseyNumber={p.jersey_number}
                      position={p.position}
                      status={p.status}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-extrabold text-sm text-slate-900 truncate">
                          {p.name} {p.surname}
                        </span>
                        <PositionBadge position={p.position} />
                      </div>
                      <p className="text-[11px] text-slate-500">
                        #{p.jersey_number} · {p.age} anys · {p.category} · <strong>{formatMoney(p.price)}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => setEditingPlayer(p)}
                      className="rounded-xl bg-slate-100 p-2 text-slate-700 hover:bg-blue-100 hover:text-blue-800 cursor-pointer"
                      title="Editar"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeletePlayer(p)}
                      className="rounded-xl bg-red-50 p-2 text-red-600 hover:bg-red-100 cursor-pointer"
                      title="Eliminar"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* 1-click injury toggles */}
                <div className="flex items-center gap-1.5 text-[11px] font-bold">
                  <span className="text-slate-400 mr-1">Estat:</span>
                  {(
                    [
                      ['fit', 'Sa', 'bg-emerald-600 text-white'],
                      ['doubt', 'Dubte', 'bg-amber-500 text-white'],
                      ['injured', 'Lesionat', 'bg-red-600 text-white'],
                    ] as const
                  ).map(([val, label, activeCls]) => (
                    <button
                      key={val}
                      onClick={() => handleQuickStatus(p, val)}
                      className={`rounded-lg px-2.5 py-1 transition cursor-pointer ${
                        p.status === val ? activeCls : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 2: ROUNDS & STATS */}
      {subTab === 'rounds' && (
        <div className="space-y-4">
          <form onSubmit={handleCreateRound} className="rounded-2xl bg-white border border-slate-200 p-3 space-y-2">
            <p className="text-[11px] font-extrabold uppercase text-blue-800">Programar nou partit / jornada</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={newRoundTitle}
                onChange={(e) => setNewRoundTitle(e.target.value)}
                placeholder="Ex: Jornada 2 · SA Súria vs CB Navàs"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600"
              />
              <input
                type="text"
                value={newRoundLocation}
                onChange={(e) => setNewRoundLocation(e.target.value)}
                placeholder="Pavelló / Lloc"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="date"
                value={newRoundDate}
                onChange={(e) => setNewRoundDate(e.target.value)}
                className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs outline-none"
              />
              <input
                type="time"
                value={newRoundTime}
                onChange={(e) => setNewRoundTime(e.target.value)}
                className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs outline-none"
              />
              <button
                type="submit"
                className="ml-auto rounded-xl bg-blue-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-blue-800 cursor-pointer"
              >
                + Crear partit
              </button>
            </div>
          </form>

          {/* Select round */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {rounds.map((r) => (
              <button
                key={r.id}
                onClick={() => setSelectedRoundId(r.id)}
                className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-extrabold border cursor-pointer ${
                  selectedRoundId === r.id ? 'bg-blue-700 text-white border-blue-700' : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                J{r.round_number} ({r.status === 'closed' ? 'Tancada' : r.status === 'live' ? 'En Joc' : 'Oberta'})
              </button>
            ))}
          </div>

          {roundMeta && (
            <div className="rounded-3xl bg-white border border-slate-200 p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Títol del partit</label>
                  <input
                    type="text"
                    disabled={roundMeta.status === 'closed'}
                    value={roundMeta.title}
                    onChange={(e) => setRoundMeta({ ...roundMeta, title: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Pavelló / Lloc</label>
                  <input
                    type="text"
                    disabled={roundMeta.status === 'closed'}
                    value={roundMeta.match_location}
                    onChange={(e) => setRoundMeta({ ...roundMeta, match_location: e.target.value })}
                    placeholder="Pavelló Municipal de Súria"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Data</label>
                  <input
                    type="date"
                    disabled={roundMeta.status === 'closed'}
                    value={roundMeta.match_date}
                    onChange={(e) => setRoundMeta({ ...roundMeta, match_date: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Hora</label>
                  <input
                    type="time"
                    disabled={roundMeta.status === 'closed'}
                    value={roundMeta.match_time}
                    onChange={(e) => setRoundMeta({ ...roundMeta, match_time: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 items-end">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">SA Súria (opcional)</label>
                  <input
                    type="number"
                    disabled={roundMeta.status === 'closed'}
                    value={roundMeta.sas_score}
                    onChange={(e) => setRoundMeta({ ...roundMeta, sas_score: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Rival (opcional)</label>
                  <input
                    type="number"
                    disabled={roundMeta.status === 'closed'}
                    value={roundMeta.opponent_score}
                    onChange={(e) => setRoundMeta({ ...roundMeta, opponent_score: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold"
                  />
                </div>
                <label className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-extrabold text-emerald-900 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={roundMeta.status === 'closed'}
                    checked={roundMeta.team_won}
                    onChange={(e) => setRoundMeta({ ...roundMeta, team_won: e.target.checked })}
                    className="accent-emerald-600"
                  />
                  Victòria (+{settings.victory_bonus_pct}%)
                </label>
              </div>

              {roundMeta.status !== 'closed' && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    onClick={() => handleSaveRoundMeta()}
                    className="flex items-center gap-1.5 rounded-xl bg-blue-700 px-3 py-2 text-xs font-extrabold text-white cursor-pointer hover:bg-blue-800"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Desar data i hora
                  </button>

                  <button
                    onClick={() => handleSaveRoundMeta(roundMeta.status === 'open' ? 'live' : 'open')}
                    className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold cursor-pointer ${
                      roundMeta.status === 'live'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {roundMeta.status === 'live' ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                    {roundMeta.status === 'live' ? 'Partit acabat · Reobrir' : 'Marcar EN JOC ara'}
                  </button>

                  <button
                    onClick={() => setQuickMode(!quickMode)}
                    className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-extrabold text-slate-700 cursor-pointer"
                  >
                    {quickMode ? 'Avançat (rebots, assist...)' : 'Mode fàcil (1 sol número)'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Player stats input */}
          {roundMeta && (
            <div className="space-y-2.5">
              {players.map((p) => {
                const d = statDrafts[p.id];
                if (!d) return null;
                const val = calcPreviewVal(d);
                const fantasy = !d.played
                  ? 0
                  : roundMeta.team_won && val > 0
                  ? Math.round(val * (1 + settings.victory_bonus_pct / 100) * 10) / 10
                  : val;

                const expectedVal = p.price / 25000;
                const pct = d.played ? Math.max(-0.15, Math.min(0.15, (fantasy - expectedVal) * 0.018)) : 0;
                const previewNextPrice = d.played
                  ? Math.max(75000, Math.min(900000, Math.round((p.price * (1 + pct)) / 1000) * 1000))
                  : p.price;
                const priceDiff = previewNextPrice - p.price;

                const update = (patch: Partial<StatDraft>) =>
                  setStatDrafts((prev) => ({ ...prev, [p.id]: { ...prev[p.id], ...patch } }));

                const currentSimpleVal = d.manual_valuation !== '' ? Number(d.manual_valuation) || 0 : val;

                return (
                  <div key={p.id} className="rounded-2xl bg-white border border-slate-200 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-extrabold text-xs text-blue-800">#{p.jersey_number}</span>
                        <span className="font-extrabold text-sm text-slate-900 truncate">
                          {p.name} {p.surname}
                        </span>
                        <PositionBadge position={p.position} />
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <label className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            disabled={roundMeta.status === 'closed'}
                            checked={d.played}
                            onChange={(e) => update({ played: e.target.checked })}
                            className="accent-blue-700"
                          />
                          Juga
                        </label>
                        <div className="text-right">
                          <span className="inline-block rounded-lg bg-blue-50 px-2 py-0.5 text-xs font-extrabold text-blue-900">
                            {fantasy.toFixed(1)} pts
                          </span>
                          {roundMeta.status !== 'closed' && d.played && priceDiff !== 0 && (
                            <p className={`text-[10px] font-bold ${priceDiff > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                              {formatCompactMoney(p.price)} → {formatCompactMoney(previewNextPrice)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {d.played &&
                      (quickMode ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="flex items-center rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                            <button
                              type="button"
                              disabled={roundMeta.status === 'closed'}
                              onClick={() => update({ manual_valuation: String(currentSimpleVal - 1) })}
                              className="px-3 py-1.5 text-sm font-black text-slate-700 hover:bg-slate-200 cursor-pointer"
                            >
                              −
                            </button>
                            <input
                              type="number"
                              step="0.5"
                              disabled={roundMeta.status === 'closed'}
                              value={d.manual_valuation}
                              onChange={(e) => update({ manual_valuation: e.target.value })}
                              placeholder="0"
                              className="w-16 bg-white py-1.5 text-center text-sm font-extrabold text-slate-900 outline-none"
                            />
                            <button
                              type="button"
                              disabled={roundMeta.status === 'closed'}
                              onClick={() => update({ manual_valuation: String(currentSimpleVal + 1) })}
                              className="px-3 py-1.5 text-sm font-black text-slate-700 hover:bg-slate-200 cursor-pointer"
                            >
                              +
                            </button>
                          </div>

                          <div className="flex items-center gap-1 flex-wrap">
                            {[5, 10, 15, 20].map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                disabled={roundMeta.status === 'closed'}
                                onClick={() => update({ manual_valuation: String(preset) })}
                                className={`rounded-lg px-2.5 py-1 text-xs font-extrabold cursor-pointer transition ${
                                  d.manual_valuation === String(preset)
                                    ? 'bg-blue-700 text-white'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                }`}
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 text-[10px] font-bold text-slate-600">
                          {(
                            [
                              ['points', 'Punts (+)'],
                              ['rebounds', 'Rebots (+)'],
                              ['assists', 'Assist. (+)'],
                              ['steals', 'Recup. (+)'],
                              ['blocks', 'Taps (+)'],
                              ['fouls_drawn', 'F.Reb (+)'],
                              ['missed_shots', 'Fallats (-)'],
                              ['turnovers', 'Pèrdues (-)'],
                              ['fouls_committed', 'F.Com (-)'],
                            ] as const
                          ).map(([key, label]) => (
                            <label key={key} className="block">
                              <span className="block truncate mb-0.5">{label}</span>
                              <input
                                type="number"
                                min={0}
                                disabled={roundMeta.status === 'closed'}
                                value={d[key]}
                                onChange={(e) => update({ [key]: Number(e.target.value || 0), manual_valuation: '' })}
                                className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs font-extrabold text-slate-900 bg-slate-50"
                              />
                            </label>
                          ))}
                        </div>
                      ))}
                  </div>
                );
              })}

              {roundMeta.status !== 'closed' && (
                <div className="sticky bottom-20 z-20 flex gap-2 bg-slate-100/90 backdrop-blur-xs py-2">
                  <button
                    onClick={handleSaveStatsDraft}
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-2xl bg-white border border-blue-700 py-3 text-xs font-extrabold text-blue-800 shadow cursor-pointer"
                  >
                    <Save className="h-4 w-4" />
                    Desar esborrany
                  </button>
                  <button
                    onClick={handleCloseRound}
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 py-3 text-xs font-extrabold text-white shadow-lg hover:bg-emerald-700 cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Tancar i Puntuar
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 3: USERS */}
      {subTab === 'users' && (
        <div className="space-y-2">
          {adminUsers.map((u) => (
            <div key={u.id} className="rounded-2xl bg-white border border-slate-200 p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-extrabold text-sm text-slate-900 truncate">
                  {u.team_name} <span className="text-xs font-normal text-slate-500">(@{u.username})</span>
                </p>
                <p className="text-[11px] text-slate-500">
                  {u.display_name} · {u.total_points.toFixed(1)} pts · Canvis fets: {u.changes_used_this_round}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={async () => {
                    await api(`/api/admin/users/${u.id}/reset-changes`, { method: 'POST' });
                    const res = await api<{ users: AdminUser[] }>('/api/admin/users');
                    setAdminUsers(res.users);
                    notify(`Canvis reiniciats per ${u.display_name}`);
                  }}
                  title="Reiniciar canvis d'aquesta jornada"
                  className="rounded-xl bg-blue-50 p-2 text-blue-700 hover:bg-blue-100 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  onClick={async () => {
                    const pw = prompt(`Nova contrasenya per a ${u.username}:`);
                    if (!pw) return;
                    await api(`/api/admin/users/${u.id}/reset-password`, {
                      method: 'POST',
                      body: JSON.stringify({ new_password: pw }),
                    });
                    notify(`Contrasenya actualitzada per ${u.username}`);
                  }}
                  title="Canviar contrasenya"
                  className="rounded-xl bg-amber-50 p-2 text-amber-700 hover:bg-amber-100 cursor-pointer"
                >
                  <KeyRound className="h-4 w-4" />
                </button>
                {u.role !== 'admin' && (
                  <button
                    onClick={async () => {
                      if (!confirm(`Eliminar el compte ${u.username}?`)) return;
                      await api(`/api/admin/users/${u.id}`, { method: 'DELETE' });
                      setAdminUsers((prev) => prev.filter((x) => x.id !== u.id));
                    }}
                    className="rounded-xl bg-red-50 p-2 text-red-600 hover:bg-red-100 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SUBTAB 4: LEAGUE SETTINGS */}
      {subTab === 'league' && (
        <form onSubmit={handleSaveLeague} className="rounded-3xl bg-white border border-slate-200 p-4 space-y-3">
          <div className="flex items-center gap-3">
            <img
              src={leagueForm.club_logo_url || `${import.meta.env.BASE_URL}icons/sas-logo.jpg`}
              alt="Escut"
              className="h-14 w-14 rounded-2xl p-0.5 object-contain border border-slate-200 bg-white"
            />
            <label className="inline-flex items-center gap-2 rounded-xl bg-blue-50 px-3 py-2 text-xs font-extrabold text-blue-800 cursor-pointer hover:bg-blue-100">
              <Camera className="h-4 w-4" />
              Pujar escut oficial del SAS
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Nom de la Lliga</label>
            <input
              type="text"
              value={leagueForm.league_name}
              onChange={(e) => setLeagueForm({ ...leagueForm, league_name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Temporada / Categoria</label>
            <input
              type="text"
              value={leagueForm.season}
              onChange={(e) => setLeagueForm({ ...leagueForm, season: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Pressupost (€)</label>
              <input
                type="number"
                step={50000}
                value={leagueForm.initial_budget}
                onChange={(e) => setLeagueForm({ ...leagueForm, initial_budget: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Canvis / Jorn.</label>
              <input
                type="number"
                value={leagueForm.max_changes_per_round}
                onChange={(e) => setLeagueForm({ ...leagueForm, max_changes_per_round: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Bonus Vict. (%)</label>
              <input
                type="number"
                value={leagueForm.victory_bonus_pct}
                onChange={(e) => setLeagueForm({ ...leagueForm, victory_bonus_pct: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm font-bold"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2.5 text-xs font-extrabold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={leagueForm.market_open}
              onChange={(e) => setLeagueForm({ ...leagueForm, market_open: e.target.checked })}
              className="accent-blue-700"
            />
            Mercat obert per fer fitxatges
          </label>

          <button
            type="submit"
            className="w-full rounded-xl bg-blue-700 py-3 text-sm font-extrabold text-white hover:bg-blue-800 cursor-pointer"
          >
            Desar configuració
          </button>

          <button
            type="button"
            onClick={() => {
              const backup = {
                exported_at: new Date().toISOString(),
                settings,
                players,
                rounds,
              };
              const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `lliga-sas-copia-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              URL.revokeObjectURL(url);
              notify('Còpia de seguretat descarregada!');
            }}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Descarregar còpia de seguretat (JSON)
          </button>
        </form>
      )}

      {/* ADD / EDIT PLAYER MODAL */}
      {editingPlayer && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-xs p-0 sm:p-4">
          <form
            onSubmit={handleSavePlayer}
            className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl"
          >
            <div className="sas-gradient text-white p-4 flex items-center justify-between">
              <h3 className="font-display text-xl font-extrabold uppercase">
                {editingPlayer.id ? 'Editar Jugador' : 'Nou Jugador SA Súria'}
              </h3>
              <button type="button" onClick={() => setEditingPlayer(null)} className="rounded-full bg-white/15 p-1.5 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="flex items-center gap-3">
                <PlayerAvatar
                  photoUrl={editingPlayer.photo_url}
                  name={editingPlayer.name || 'S'}
                  surname={editingPlayer.surname || 'A'}
                  jerseyNumber={editingPlayer.jersey_number || 0}
                  position={(editingPlayer.position as Position) || 'BASE'}
                  status={(editingPlayer.status as InjuryStatus) || 'fit'}
                  size="lg"
                />
                <label className="inline-flex items-center gap-2 rounded-xl bg-blue-50 border border-blue-200 px-3 py-2 text-xs font-extrabold text-blue-800 cursor-pointer hover:bg-blue-100">
                  <Camera className="h-4 w-4" />
                  {uploadingPhoto ? 'Pujant foto...' : 'Pujar foto del jugador'}
                  <input type="file" accept="image/*" onChange={handlePlayerPhotoUpload} className="hidden" />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Nom</label>
                  <input
                    required
                    type="text"
                    value={editingPlayer.name || ''}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Cognoms</label>
                  <input
                    required
                    type="text"
                    value={editingPlayer.surname || ''}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, surname: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Edat</label>
                  <input
                    required
                    type="number"
                    min={8}
                    max={99}
                    value={editingPlayer.age ?? 13}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, age: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Dorsal</label>
                  <input
                    required
                    type="number"
                    min={0}
                    max={99}
                    value={editingPlayer.jersey_number ?? 1}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, jersey_number: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Alçada (cm)</label>
                  <input
                    type="number"
                    value={editingPlayer.height_cm ?? 165}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, height_cm: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Posició</label>
                  <select
                    value={editingPlayer.position || 'BASE'}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, position: e.target.value as Position })}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm font-bold"
                  >
                    <option value="BASE">BASE</option>
                    <option value="ALER">ALER</option>
                    <option value="PIVOT">PIVOT</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Categoria</label>
                  <select
                    value={editingPlayer.category || '1r ESO'}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, category: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm font-bold"
                  >
                    <option value="1r ESO">1r ESO</option>
                    <option value="2n ESO">2n ESO</option>
                    <option value="1r-2n ESO">1r-2n ESO</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Preu (€)</label>
                  <input
                    required
                    type="number"
                    step={5000}
                    min={50000}
                    value={editingPlayer.price ?? 200000}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, price: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Estat físic</label>
                  <select
                    value={editingPlayer.status || 'fit'}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, status: e.target.value as InjuryStatus })}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm font-bold"
                  >
                    <option value="fit">Disponible (Sa)</option>
                    <option value="doubt">Dubte (!)</option>
                    <option value="injured">Lesionat (+)</option>
                    <option value="out">Baixa / Sanció</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Nota de lesió (opcional)</label>
                  <input
                    type="text"
                    value={editingPlayer.injury_note || ''}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, injury_note: e.target.value })}
                    placeholder="ex: Esquinç turmell 2 setmanes"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={uploadingPhoto}
                className="w-full rounded-xl bg-blue-700 py-3 text-sm font-extrabold text-white hover:bg-blue-800 transition cursor-pointer"
              >
                {editingPlayer.id ? 'Desar canvis del jugador' : 'Crear jugador'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* BULK IMPORT MODAL */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-xs p-0 sm:p-4">
          <form
            onSubmit={handleBulkImport}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl"
          >
            <div className="sas-gradient text-white p-4 flex items-center justify-between">
              <div>
                <h3 className="font-display text-xl font-extrabold uppercase">Importar llista de jugadors</h3>
                <p className="text-[11px] text-blue-200">Enganxa els jugadors reals de 1r i 2n ESO de cop</p>
              </div>
              <button type="button" onClick={() => setShowBulkModal(false)} className="rounded-full bg-white/15 p-1.5 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="rounded-xl bg-blue-50 border border-blue-100 p-3 text-[11px] text-blue-900 space-y-1">
                <p className="font-extrabold">Format (1 jugador per línia, separat per comes):</p>
                <p className="font-mono text-[10px] bg-white rounded p-1.5 border border-blue-100">
                  Nom Cognom, Edat, Dorsal, Posició (BASE/ALER/PIVOT), Curs, Preu
                </p>
                <p className="text-[10px] text-blue-800">
                  Exemple: <code>Marc Vila, 13, 4, BASE, 1r ESO, 240000</code> (si només poses Nom i Cognom ja funciona!).
                </p>
              </div>

              <textarea
                rows={7}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={'Marc Vila, 13, 4, BASE, 1r ESO, 240000\nPol Garcia, 14, 11, ALER, 2n ESO, 280000'}
                className="w-full rounded-2xl border border-slate-200 p-3 text-xs font-mono outline-none focus:border-blue-600"
              />

              <label className="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-bold text-amber-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bulkReplace}
                  onChange={(e) => setBulkReplace(e.target.checked)}
                  className="accent-amber-600"
                />
                Substituir els jugadors actuals (esborra els d’exemple)
              </label>

              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Detectats: <strong>{parseBulkPlayers(bulkText).length}</strong> jugadors</span>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-blue-700 py-3 text-sm font-extrabold text-white hover:bg-blue-800 transition cursor-pointer"
              >
                Importar jugadors ara
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
