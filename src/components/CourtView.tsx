import { useEffect, useMemo, useState } from 'react';
import { Plus, Crown, ArrowLeftRight, AlertTriangle, CheckCircle2, X, Search, Sparkles, RotateCcw, History, Share2 } from 'lucide-react';
import type { LeagueSettings, Player, RosterItem, SlotKey, User } from '../types';
import { api, formatCompactMoney, formatMoney } from '../api';
import { PlayerAvatar, PositionBadge, StatusBadge } from './PlayerAvatar';

interface Props {
  user: User;
  settings: LeagueSettings;
  roster: RosterItem[];
  players: Player[];
  marketLocked: boolean;
  lockReason: string;
  onSign: (slot: SlotKey, playerId: number) => Promise<void>;
  onSell: (slot: SlotKey) => Promise<void>;
  onMakeCaptain: (playerId: number) => Promise<void>;
  onMoveSlot: (fromSlot: SlotKey, toSlot: SlotKey) => Promise<void>;
  onAutofill: () => Promise<void>;
  onClearTeam: () => Promise<void>;
  onNotify: (msg: string) => void;
  onInspectPlayer: (playerId: number) => void;
}

interface TeamHistoryItem {
  round_id: number;
  round_number: number;
  title: string;
  round_points: number;
  team_value: number;
}

const SLOT_LABELS: Record<SlotKey, { short: string; req: string }> = {
  BASE: { short: 'BASE', req: 'BASE' },
  ALER_1: { short: 'ALER 1', req: 'ALER' },
  ALER_2: { short: 'ALER 2', req: 'ALER' },
  PIVOT_1: { short: 'PIVOT 1', req: 'PIVOT' },
  PIVOT_2: { short: 'PIVOT 2', req: 'PIVOT' },
  SIXTH: { short: '6È HOME', req: 'QUALSEVOL' },
};

export function CourtView({
  user,
  settings,
  roster,
  players,
  marketLocked,
  lockReason,
  onSign,
  onSell,
  onMakeCaptain,
  onMoveSlot,
  onAutofill,
  onClearTeam,
  onNotify,
  onInspectPlayer,
}: Props) {
  const [pickingSlot, setPickingSlot] = useState<SlotKey | null>(null);
  const [actionSlot, setActionSlot] = useState<RosterItem | null>(null);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [teamHistory, setTeamHistory] = useState<TeamHistoryItem[]>([]);

  useEffect(() => {
    api<{ history: TeamHistoryItem[] }>('/api/team/history')
      .then((res) => setTeamHistory(res.history))
      .catch(() => {});
  }, [user.total_points, user.last_round_points]);

  const rosterBySlot = useMemo(() => {
    const map = new Map<SlotKey, RosterItem>();
    for (const item of roster) map.set(item.slot, item);
    return map;
  }, [roster]);

  const squadValue = roster.reduce((s, r) => s + r.price, 0);
  const totalTeamValue = user.budget_remaining + squadValue;
  const injuredCount = roster.filter((r) => r.status === 'injured' || r.status === 'out').length;
  const changesLeft = Math.max(0, settings.max_changes_per_round - user.changes_used_this_round);

  const eligiblePlayers = useMemo(() => {
    if (!pickingSlot) return [];
    const req = SLOT_LABELS[pickingSlot].req;
    const ownedIds = new Set(roster.map((r) => r.player_id));
    const currentInSlot = rosterBySlot.get(pickingSlot);
    const availableBudget = user.budget_remaining + (currentInSlot ? currentInSlot.price : 0);

    return players
      .filter((p) => !ownedIds.has(p.id))
      .filter((p) => req === 'QUALSEVOL' || p.position === req)
      .filter((p) => `${p.name} ${p.surname} ${p.category}`.toLowerCase().includes(search.toLowerCase()))
      .map((p) => ({
        ...p,
        affordable: p.price <= availableBudget,
      }));
  }, [pickingSlot, players, roster, rosterBySlot, user.budget_remaining, search]);

  async function handleSign(playerId: number) {
    if (!pickingSlot) return;
    setBusy(true);
    try {
      await onSign(pickingSlot, playerId);
      setPickingSlot(null);
      setSearch('');
    } finally {
      setBusy(false);
    }
  }

  async function handleShareTeam() {
    const order: SlotKey[] = ['BASE', 'ALER_1', 'ALER_2', 'PIVOT_1', 'PIVOT_2', 'SIXTH'];
    const lines = order.map((s) => {
      const p = rosterBySlot.get(s);
      if (!p) return `• ${SLOT_LABELS[s].short}: (buit)`;
      const cap = user.captain_player_id === p.player_id ? ' (Capità ×2)' : '';
      return `• ${SLOT_LABELS[s].short}: ${p.name} ${p.surname}${cap}`;
    });
    const text = `🏀 ${user.team_name} · SuperManager SAS Súria\n${lines.join('\n')}\n💰 Valor: ${formatMoney(totalTeamValue)} · 🏆 ${user.total_points.toFixed(1)} pts`;
    if (navigator.share) {
      try {
        await navigator.share({ title: user.team_name, text });
        return;
      } catch {
        // user cancelled or unsupported -> fallback copy
      }
    }
    await navigator.clipboard.writeText(text);
    onNotify('Equip copiat per compartir al WhatsApp!');
  }

  function renderCourtCard(slot: SlotKey) {
    const item = rosterBySlot.get(slot);
    const meta = SLOT_LABELS[slot];

    if (!item) {
      return (
        <button
          key={slot}
          onClick={() => !marketLocked && setPickingSlot(slot)}
          disabled={marketLocked}
          className="group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-sky-300/60 bg-blue-950/35 px-2 py-2.5 text-center backdrop-blur-xs transition hover:border-white hover:bg-blue-900/50 disabled:opacity-60 cursor-pointer min-h-[106px]"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white group-hover:scale-105 transition">
            <Plus className="h-5 w-5" />
          </div>
          <span className="mt-1.5 text-[10px] font-extrabold tracking-wider text-sky-200 uppercase">{meta.short}</span>
          <span className="text-[10px] text-white/75 font-semibold">Fitxar</span>
        </button>
      );
    }

    const isCap = user.captain_player_id === item.player_id;
    const marketMatch = players.find((p) => p.id === item.player_id);
    const lastPts = marketMatch?.last_stats?.fantasy_points;
    return (
      <button
        key={slot}
        onClick={() => setActionSlot(item)}
        className={`relative flex flex-col items-center rounded-2xl px-2 py-2 text-center transition shadow-lg cursor-pointer min-h-[106px] ${
          isCap
            ? 'bg-gradient-to-b from-amber-50 to-white ring-2 ring-amber-400'
            : 'bg-white/95 hover:bg-white'
        }`}
      >
        <div className="w-full flex items-center justify-between px-0.5 mb-1">
          <span className="text-[9px] font-extrabold tracking-wider text-blue-700 uppercase">{meta.short}</span>
          {lastPts !== undefined && (
            <span className="rounded bg-blue-100 px-1 py-0.5 text-[9px] font-black text-blue-900 leading-none">
              {lastPts.toFixed(0)}p
            </span>
          )}
        </div>
        <PlayerAvatar
          photoUrl={item.photo_url}
          name={item.name}
          surname={item.surname}
          jerseyNumber={item.jersey_number}
          position={item.position}
          status={item.status}
          isCaptain={isCap}
          size="md"
        />
        <span className="mt-1 text-xs font-extrabold text-slate-900 leading-tight truncate max-w-full">
          {item.name} {item.surname.charAt(0)}.
        </span>
        <span className="text-[10px] font-bold text-blue-800">{formatCompactMoney(item.price)}</span>
      </button>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top KPI strip */}
      <div className="grid grid-cols-4 gap-2">
        <div className="rounded-2xl bg-white p-2.5 shadow-xs border border-slate-200/80 text-center">
          <p className="text-[10px] font-bold uppercase text-slate-400">Caixa</p>
          <p className="text-xs sm:text-sm font-extrabold text-blue-900 mt-0.5 truncate">
            {formatCompactMoney(user.budget_remaining)}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-2.5 shadow-xs border border-slate-200/80 text-center">
          <p className="text-[10px] font-bold uppercase text-slate-400">Valor</p>
          <p className="text-xs sm:text-sm font-extrabold text-slate-900 mt-0.5 truncate">
            {formatCompactMoney(totalTeamValue)}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-2.5 shadow-xs border border-slate-200/80 text-center">
          <p className="text-[10px] font-bold uppercase text-slate-400">Canvis</p>
          <p className="text-xs sm:text-sm font-extrabold text-emerald-700 mt-0.5">
            {user.squad_locked ? `${changesLeft}/${settings.max_changes_per_round}` : 'Lliures'}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-2.5 shadow-xs border border-slate-200/80 text-center">
          <p className="text-[10px] font-bold uppercase text-slate-400">Últ. Jorn.</p>
          <p className="text-xs sm:text-sm font-extrabold text-blue-700 mt-0.5">{user.last_round_points.toFixed(1)}</p>
        </div>
      </div>

      {/* Team Name + Status Banner */}
      <div className="flex items-center justify-between px-1">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">El Meu Quintet + 6è Home</p>
          <h2 className="font-display text-2xl font-extrabold uppercase text-slate-900 leading-none">{user.team_name}</h2>
        </div>
        <div className="text-right flex items-center gap-1.5">
          {roster.length > 0 && (
            <button
              onClick={handleShareTeam}
              title="Compartir equip per WhatsApp"
              className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-1.5 text-[11px] font-extrabold text-blue-800 hover:bg-blue-100 transition cursor-pointer"
            >
              <Share2 className="h-3 w-3" />
              Compartir
            </button>
          )}
          {!user.squad_locked && roster.length > 0 && !marketLocked && (
            <button
              onClick={async () => {
                setBusy(true);
                try {
                  await onClearTeam();
                } finally {
                  setBusy(false);
                }
              }}
              disabled={busy}
              title="Buidar pista per tornar a començar"
              className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-1.5 text-[11px] font-extrabold text-slate-700 hover:bg-slate-300 disabled:opacity-60 transition cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Buidar
            </button>
          )}
          {roster.length < 6 && !marketLocked && (
            <button
              onClick={async () => {
                setBusy(true);
                try {
                  await onAutofill();
                } finally {
                  setBusy(false);
                }
              }}
              disabled={busy}
              className="inline-flex items-center gap-1 rounded-full bg-blue-700 px-3 py-1.5 text-[11px] font-extrabold text-white shadow hover:bg-blue-800 disabled:opacity-60 transition cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Autocompletar
            </button>
          )}
          {roster.length === 6 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" />
              6/6
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-900">
              <AlertTriangle className="h-3.5 w-3.5" />
              Falten {6 - roster.length}
            </span>
          )}
        </div>
      </div>

      {marketLocked && (
        <div className="rounded-2xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-800 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{lockReason}</span>
        </div>
      )}

      {injuredCount > 0 && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs font-semibold text-amber-900 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
          <span>Tens {injuredCount} jugador(s) lesionat(s) o de baixa al teu equip. Toca’ls per revisar o canviar!</span>
        </div>
      )}

      {/* SAS Súria Basketball Court */}
      <div className="sas-court-bg relative overflow-hidden rounded-3xl p-4 shadow-xl border-2 border-blue-900/60">
        {/* Court SVG Lines */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
          viewBox="0 0 400 460"
          preserveAspectRatio="none"
        >
          <rect x="14" y="14" width="372" height="432" rx="16" fill="none" stroke="#93C5FD" strokeWidth="3" />
          <path d="M 54 14 A 146 146 0 0 0 346 14" fill="none" stroke="#93C5FD" strokeWidth="3" />
          <rect x="135" y="14" width="130" height="140" fill="none" stroke="#93C5FD" strokeWidth="2.5" />
          <circle cx="200" cy="154" r="46" fill="none" stroke="#93C5FD" strokeWidth="2.5" />
          <circle cx="200" cy="360" r="56" fill="none" stroke="#93C5FD" strokeWidth="2.5" />
          <line x1="14" y1="360" x2="386" y2="360" stroke="#93C5FD" strokeWidth="2.5" />
        </svg>

        {/* Center Court SAS Watermark */}
        <img
          src={`${import.meta.env.BASE_URL}icons/sas-logo.jpg`}
          alt=""
          className="pointer-events-none absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 h-24 w-24 rounded-2xl object-contain opacity-15 mix-blend-screen"
        />

        <div className="relative z-10 space-y-3">
          {/* Row 1: 2 Pivots near the hoop */}
          <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
            {renderCourtCard('PIVOT_1')}
            {renderCourtCard('PIVOT_2')}
          </div>

          {/* Row 2: 2 Alers on the wings */}
          <div className="grid grid-cols-2 gap-6">
            {renderCourtCard('ALER_1')}
            {renderCourtCard('ALER_2')}
          </div>

          {/* Row 3: 1 Base at top of the key */}
          <div className="max-w-[155px] mx-auto">{renderCourtCard('BASE')}</div>

          {/* Bench: 6è Home */}
          <div className="pt-2 border-t border-white/15">
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-200">
                Banqueta · 6è Home (Qualsevol posició)
              </span>
              <span className="text-[10px] text-blue-200 flex items-center gap-1">
                <Crown className="h-3 w-3 text-amber-300" /> Capità puntua ×2
              </span>
            </div>
            <div className="max-w-[175px] mx-auto">{renderCourtCard('SIXTH')}</div>
          </div>
        </div>
      </div>

      {/* Last Round Squad Breakdown */}
      {roster.some((r) => players.find((p) => p.id === r.player_id)?.last_stats) && (
        <div className="rounded-3xl bg-white border border-slate-200 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-extrabold uppercase text-blue-900">
              Desglossament Última Jornada
            </h3>
            <span className="text-xs font-extrabold text-blue-800">{user.last_round_points.toFixed(1)} pts</span>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {(['BASE', 'ALER_1', 'ALER_2', 'PIVOT_1', 'PIVOT_2', 'SIXTH'] as SlotKey[]).map((s) => {
              const item = rosterBySlot.get(s);
              if (!item) return null;
              const match = players.find((p) => p.id === item.player_id);
              const basePts = match?.last_stats?.fantasy_points ?? 0;
              const isCap = user.captain_player_id === item.player_id;
              const finalPts = isCap ? basePts * 2 : basePts;
              return (
                <div key={s} className="py-1.5 flex items-center justify-between">
                  <span className="font-semibold text-slate-700">
                    {item.name} {item.surname}
                    {isCap && <span className="ml-1.5 rounded bg-amber-300 px-1 py-0.5 text-[9px] font-black text-slate-950">C×2</span>}
                  </span>
                  <span className="font-extrabold text-blue-900">{finalPts.toFixed(1)} pts</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Team Round History */}
      {teamHistory.length > 0 && (
        <div className="rounded-3xl bg-white border border-slate-200 p-4 space-y-2.5">
          <h3 className="font-display text-lg font-extrabold uppercase text-blue-900 flex items-center gap-2">
            <History className="h-4 w-4 text-blue-700" />
            Les Meves Jornades
          </h3>
          <div className="space-y-1.5">
            {teamHistory.map((h) => (
              <div key={h.round_id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                <div>
                  <span className="font-extrabold text-slate-900">{h.title}</span>
                  <span className="ml-2 text-[11px] text-slate-500">Valor: {formatCompactMoney(h.team_value)}</span>
                </div>
                <span className="rounded-lg bg-blue-700 px-2.5 py-0.5 font-extrabold text-white">
                  {h.round_points.toFixed(1)} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Slot Picker Modal */}
      {pickingSlot && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl overflow-hidden">
            <div className="sas-gradient text-white p-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase text-blue-200">Fitxar per a {SLOT_LABELS[pickingSlot].short}</p>
                <h3 className="font-display text-xl font-extrabold uppercase">
                  Pressupost disponible:{' '}
                  {formatMoney(user.budget_remaining + (rosterBySlot.get(pickingSlot)?.price || 0))}
                </h3>
              </div>
              <button
                onClick={() => {
                  setPickingSlot(null);
                  setSearch('');
                }}
                className="rounded-full bg-white/15 p-2 hover:bg-white/25 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-3 border-b border-slate-100">
              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar jugador del SAS..."
                  className="w-full rounded-xl bg-slate-100 pl-9 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="overflow-y-auto p-3 space-y-2 flex-1">
              {eligiblePlayers.length === 0 ? (
                <p className="text-center text-sm text-slate-500 py-8">No hi ha més jugadors disponibles en aquesta posició.</p>
              ) : (
                eligiblePlayers.map((p) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-2.5 ${
                      p.affordable ? 'border-slate-200 bg-white' : 'border-slate-100 bg-slate-50 opacity-60'
                    }`}
                  >
                    <button
                      onClick={() => onInspectPlayer(p.id)}
                      className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                    >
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
                          <span className="font-bold text-sm text-slate-900 truncate">
                            {p.name} {p.surname}
                          </span>
                          <PositionBadge position={p.position} />
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                          <span>{p.age} anys · {p.category}</span>
                          <span>· Mitj. {p.avg_points.toFixed(1)}</span>
                        </div>
                      </div>
                    </button>

                    <button
                      disabled={!p.affordable || busy}
                      onClick={() => handleSign(p.id)}
                      className="shrink-0 rounded-xl bg-blue-700 px-3 py-2 text-xs font-extrabold text-white hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-600 transition cursor-pointer"
                    >
                      {formatCompactMoney(p.price)}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Action Sheet for Owned Player */}
      {actionSlot && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <PlayerAvatar
                  photoUrl={actionSlot.photo_url}
                  name={actionSlot.name}
                  surname={actionSlot.surname}
                  jerseyNumber={actionSlot.jersey_number}
                  position={actionSlot.position}
                  status={actionSlot.status}
                  isCaptain={user.captain_player_id === actionSlot.player_id}
                  size="lg"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <PositionBadge position={actionSlot.position} />
                    <StatusBadge status={actionSlot.status} />
                  </div>
                  <h3 className="font-display text-xl font-extrabold uppercase text-slate-900 mt-0.5">
                    {actionSlot.name} {actionSlot.surname}
                  </h3>
                  <p className="text-xs text-slate-500 font-semibold">
                    {actionSlot.age} anys · {actionSlot.category} · {formatMoney(actionSlot.price)}
                  </p>
                </div>
              </div>
              <button onClick={() => setActionSlot(null)} className="rounded-full bg-slate-100 p-2 cursor-pointer">
                <X className="h-5 w-5 text-slate-600" />
              </button>
            </div>

            {actionSlot.injury_note && (
              <p className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-900 font-medium">
                {actionSlot.injury_note}
              </p>
            )}

            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={() => {
                  const id = actionSlot.player_id;
                  setActionSlot(null);
                  onInspectPlayer(id);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                Veure fitxa i historial complet
              </button>

              {!marketLocked && (
                <>
                  {user.captain_player_id !== actionSlot.player_id && (
                    <button
                      onClick={async () => {
                        await onMakeCaptain(actionSlot.player_id);
                        setActionSlot(null);
                      }}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-amber-400 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
                    >
                      <Crown className="h-4 w-4" />
                      Fer Capità (puntua ×2)
                    </button>
                  )}

                  {actionSlot.slot !== 'SIXTH' && (
                    <button
                      onClick={async () => {
                        await onMoveSlot(actionSlot.slot, 'SIXTH');
                        setActionSlot(null);
                      }}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-50 py-2.5 text-sm font-bold text-blue-800 hover:bg-blue-100 cursor-pointer"
                    >
                      <ArrowLeftRight className="h-4 w-4" />
                      Intercanviar amb el 6è Home (sense gastar canvi)
                    </button>
                  )}

                  <button
                    onClick={() => {
                      const s = actionSlot.slot;
                      setActionSlot(null);
                      setPickingSlot(s);
                    }}
                    className="w-full rounded-xl bg-blue-700 py-2.5 text-sm font-extrabold text-white hover:bg-blue-800 cursor-pointer"
                  >
                    Substituir per un altre jugador
                  </button>

                  <button
                    onClick={async () => {
                      await onSell(actionSlot.slot);
                      setActionSlot(null);
                    }}
                    className="w-full rounded-xl bg-red-50 py-2.5 text-sm font-extrabold text-red-700 hover:bg-red-100 cursor-pointer"
                  >
                    Vendre i recuperar {formatMoney(actionSlot.price)}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
