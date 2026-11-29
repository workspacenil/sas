import { useMemo, useState } from 'react';
import { Search, TrendingUp, TrendingDown, Check, PlusCircle, X } from 'lucide-react';
import type { Player, Position, RosterItem, SlotKey, User } from '../types';
import { formatCompactMoney, formatMoney } from '../api';
import { PlayerAvatar, PositionBadge, StatusBadge } from './PlayerAvatar';

interface Props {
  user: User;
  players: Player[];
  roster: RosterItem[];
  marketLocked: boolean;
  onSign: (slot: SlotKey, playerId: number) => Promise<void>;
  onInspectPlayer: (playerId: number) => void;
}

type SortKey = 'price_desc' | 'price_asc' | 'avg_desc' | 'broker_desc';

export function MarketView({ user, players, roster, marketLocked, onSign, onInspectPlayer }: Props) {
  const [search, setSearch] = useState('');
  const [posFilter, setPosFilter] = useState<'ALL' | Position>('ALL');
  const [catFilter, setCatFilter] = useState<'ALL' | '1r ESO' | '2n ESO'>('ALL');
  const [onlyFit, setOnlyFit] = useState(false);
  const [onlyBargains, setOnlyBargains] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('price_desc');
  const [signingPlayer, setSigningPlayer] = useState<Player | null>(null);
  const [busy, setBusy] = useState(false);

  const ownedSet = useMemo(() => new Set(roster.map((r) => r.player_id)), [roster]);
  const rosterBySlot = useMemo(() => new Map(roster.map((r) => [r.slot, r])), [roster]);

  const highlights = useMemo(() => {
    if (players.length === 0) return [];
    const mostValuable = [...players].sort((a, b) => b.price - a.price)[0];
    const bestAvg = [...players].sort((a, b) => b.avg_points - a.avg_points || b.price - a.price)[0];
    const topRiser = [...players].sort((a, b) => (b.price - b.previous_price) - (a.price - a.previous_price))[0];
    return [
      { label: 'Estrella (€)', player: mostValuable, value: formatCompactMoney(mostValuable.price) },
      { label: 'Millor Mitj.', player: bestAvg, value: `${bestAvg.avg_points.toFixed(1)} pts` },
      {
        label: 'Bròker Top',
        player: topRiser,
        value:
          topRiser.price - topRiser.previous_price !== 0
            ? `${topRiser.price - topRiser.previous_price > 0 ? '+' : ''}${formatCompactMoney(topRiser.price - topRiser.previous_price)}`
            : formatCompactMoney(topRiser.price),
      },
    ];
  }, [players]);

  const filtered = useMemo(() => {
    const list = players
      .filter((p) => (posFilter === 'ALL' ? true : p.position === posFilter))
      .filter((p) => (catFilter === 'ALL' ? true : p.category === catFilter))
      .filter((p) => (onlyFit ? p.status === 'fit' : true))
      .filter((p) => (onlyBargains ? p.price <= 220000 : true))
      .filter((p) => `${p.name} ${p.surname} #${p.jersey_number}`.toLowerCase().includes(search.toLowerCase()));

    return [...list].sort((a, b) => {
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'avg_desc') return b.avg_points - a.avg_points;
      return b.price - b.previous_price - (a.price - a.previous_price);
    });
  }, [players, posFilter, catFilter, onlyFit, onlyBargains, search, sortBy]);

  function getCompatibleSlots(pos: Position): SlotKey[] {
    if (pos === 'BASE') return ['BASE', 'SIXTH'];
    if (pos === 'ALER') return ['ALER_1', 'ALER_2', 'SIXTH'];
    return ['PIVOT_1', 'PIVOT_2', 'SIXTH'];
  }

  async function handleChooseSlot(slot: SlotKey) {
    if (!signingPlayer) return;
    setBusy(true);
    try {
      await onSign(slot, signingPlayer.id);
      setSigningPlayer(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">Jugadors SA Súria</p>
          <h2 className="font-display text-2xl font-extrabold uppercase text-slate-900 leading-none">
            Mercat i Bròker ({filtered.length})
          </h2>
        </div>
        <div className="rounded-xl bg-blue-900 px-3 py-1.5 text-white text-right">
          <p className="text-[9px] uppercase font-bold text-blue-200">Disponible</p>
          <p className="text-xs font-extrabold">{formatMoney(user.budget_remaining)}</p>
        </div>
      </div>

      {/* Market Highlights */}
      {highlights.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {highlights.map((h) => (
            <button
              key={h.label}
              onClick={() => onInspectPlayer(h.player.id)}
              className="rounded-2xl bg-white border border-slate-200 p-2.5 text-left hover:border-blue-400 transition cursor-pointer"
            >
              <p className="text-[9px] font-extrabold uppercase tracking-wider text-blue-700 truncate">{h.label}</p>
              <p className="text-xs font-extrabold text-slate-900 truncate mt-0.5">
                {h.player.name} {h.player.surname.charAt(0)}.
              </p>
              <p className="text-[11px] font-black text-blue-900 mt-0.5">{h.value}</p>
            </button>
          ))}
        </div>
      )}

      {/* Search + Filters */}
      <div className="rounded-2xl bg-white p-3 shadow-xs border border-slate-200/80 space-y-2.5">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cercar per nom, cognom o dorsal..."
            className="w-full rounded-xl bg-slate-100 pl-9 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(['ALL', 'BASE', 'ALER', 'PIVOT'] as const).map((pos) => (
            <button
              key={pos}
              onClick={() => setPosFilter(pos)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-extrabold transition cursor-pointer ${
                posFilter === pos ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {pos === 'ALL' ? 'Tots' : pos}
            </button>
          ))}
          <span className="h-4 w-px bg-slate-200 mx-0.5 shrink-0" />
          {(['ALL', '1r ESO', '2n ESO'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setCatFilter(cat)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                catFilter === cat ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat === 'ALL' ? '1r i 2n ESO' : cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyFit}
                onChange={(e) => setOnlyFit(e.target.checked)}
                className="rounded accent-blue-700"
              />
              Disponibles
            </label>
            <label className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyBargains}
                onChange={(e) => setOnlyBargains(e.target.checked)}
                className="rounded accent-emerald-600"
              />
              Oportunitats (&le;220K)
            </label>
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 outline-none"
          >
            <option value="price_desc">Més cars primer</option>
            <option value="price_asc">Més barats primer</option>
            <option value="avg_desc">Millor mitjana</option>
            <option value="broker_desc">Pujada Bròker</option>
          </select>
        </div>
      </div>

      {/* Player List */}
      <div className="space-y-2">
        {filtered.map((p) => {
          const isOwned = ownedSet.has(p.id);
          const diff = p.price - p.previous_price;

          return (
            <div
              key={p.id}
              className={`rounded-2xl border p-3 bg-white shadow-xs flex items-center justify-between gap-3 transition ${
                isOwned ? 'border-blue-400 bg-blue-50/40' : 'border-slate-200/80'
              }`}
            >
              <button
                onClick={() => onInspectPlayer(p.id)}
                className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
              >
                <PlayerAvatar
                  photoUrl={p.photo_url}
                  name={p.name}
                  surname={p.surname}
                  jerseyNumber={p.jersey_number}
                  position={p.position}
                  status={p.status}
                  isCaptain={user.captain_player_id === p.id}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-extrabold text-sm text-slate-900 truncate">
                      {p.name} {p.surname}
                    </span>
                    <PositionBadge position={p.position} />
                    <span className="text-[10px] font-bold text-slate-500">{p.category}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-500">
                    <span>{p.age} anys · #{p.jersey_number}</span>
                    <span>· Mitj: <strong className="text-slate-800">{p.avg_points.toFixed(1)}</strong></span>
                    {p.status !== 'fit' && <StatusBadge status={p.status} />}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-2.5 shrink-0">
                <div className="text-right">
                  <div className="text-xs font-extrabold text-blue-900">{formatCompactMoney(p.price)}</div>
                  {diff !== 0 ? (
                    <div
                      className={`inline-flex items-center gap-0.5 text-[10px] font-bold ${
                        diff > 0 ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {diff > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                      {diff > 0 ? '+' : ''}
                      {formatCompactMoney(diff)}
                    </div>
                  ) : (
                    <div className="text-[10px] text-slate-400 font-semibold">—</div>
                  )}
                </div>

                {isOwned ? (
                  <span className="inline-flex items-center gap-1 rounded-xl bg-blue-100 px-2.5 py-2 text-[11px] font-extrabold text-blue-800">
                    <Check className="h-3.5 w-3.5" />
                    Fitxat
                  </span>
                ) : (
                  <button
                    disabled={marketLocked}
                    onClick={() => setSigningPlayer(p)}
                    className="inline-flex items-center gap-1 rounded-xl bg-blue-700 px-3 py-2 text-xs font-extrabold text-white hover:bg-blue-800 disabled:bg-slate-300 transition cursor-pointer"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    Fitxar
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Choose Slot Modal when clicking Fitxar from Market */}
      {signingPlayer && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase text-blue-700">Tria posició a la pista</p>
                <h3 className="font-display text-xl font-extrabold uppercase text-slate-900">
                  Fitxar {signingPlayer.name} {signingPlayer.surname}
                </h3>
                <p className="text-xs text-slate-500 font-semibold">Preu: {formatMoney(signingPlayer.price)}</p>
              </div>
              <button onClick={() => setSigningPlayer(null)} className="rounded-full bg-slate-100 p-2 cursor-pointer">
                <X className="h-5 w-5 text-slate-600" />
              </button>
            </div>

            <div className="space-y-2">
              {getCompatibleSlots(signingPlayer.position).map((slot) => {
                const current = rosterBySlot.get(slot);
                const budgetAfter = user.budget_remaining + (current ? current.price : 0) - signingPlayer.price;
                const canAfford = budgetAfter >= 0;

                return (
                  <button
                    key={slot}
                    disabled={!canAfford || busy}
                    onClick={() => handleChooseSlot(slot)}
                    className="w-full flex items-center justify-between rounded-2xl border border-slate-200 p-3 text-left hover:border-blue-600 hover:bg-blue-50/50 disabled:opacity-50 transition cursor-pointer"
                  >
                    <div>
                      <p className="text-xs font-extrabold uppercase text-blue-800">
                        {slot === 'SIXTH' ? '6è Home (Comodí)' : slot.replace('_', ' ')}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {current ? `Substitueix ${current.name} ${current.surname} (${formatCompactMoney(current.price)})` : 'Posició buida'}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-extrabold px-2.5 py-1 rounded-lg ${
                        canAfford ? 'bg-blue-700 text-white' : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {canAfford ? `Caixa: ${formatCompactMoney(budgetAfter)}` : 'Sense caixa'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
