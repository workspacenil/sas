import { useEffect, useState } from 'react';
import { X, TrendingUp, TrendingDown, Crown, AlertTriangle, Calendar, Ruler, UserCheck } from 'lucide-react';
import { api, formatMoney } from '../api';
import type { Player, PlayerHistoryItem } from '../types';
import { PlayerAvatar, PositionBadge, StatusBadge } from './PlayerAvatar';

interface Props {
  playerId: number | null;
  onClose: () => void;
  isOwned?: boolean;
  isCaptain?: boolean;
  onMakeCaptain?: (playerId: number) => void;
  onSignPlayer?: (player: Player) => void;
  onSellPlayer?: (player: Player) => void;
  marketLocked?: boolean;
}

export function PlayerModal({
  playerId,
  onClose,
  isOwned = false,
  isCaptain = false,
  onMakeCaptain,
  onSignPlayer,
  onSellPlayer,
  marketLocked = false,
}: Props) {
  const [player, setPlayer] = useState<Player | null>(null);
  const [history, setHistory] = useState<PlayerHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!playerId) return;
    setLoading(true);
    api<{ player: Player; history: PlayerHistoryItem[] }>(`/api/players/${playerId}`)
      .then((res) => {
        setPlayer(res.player);
        setHistory(res.history);
      })
      .finally(() => setLoading(false));
  }, [playerId]);

  if (!playerId) return null;

  const priceDiff = player ? player.price - player.previous_price : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl">
        {loading || !player ? (
          <div className="p-10 text-center text-slate-500 font-semibold">Carregant fitxa del jugador...</div>
        ) : (
          <>
            {/* Top SAS Blue Hero */}
            <div className="sas-gradient text-white p-5 pb-6 relative rounded-t-3xl">
              <button
                onClick={onClose}
                aria-label="Tancar"
                className="absolute top-4 right-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex items-center gap-4">
                <PlayerAvatar
                  photoUrl={player.photo_url}
                  name={player.name}
                  surname={player.surname}
                  jerseyNumber={player.jersey_number}
                  position={player.position}
                  status={player.status}
                  isCaptain={isCaptain}
                  size="xl"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <PositionBadge position={player.position} />
                    <span className="rounded-md bg-white/15 px-2 py-0.5 text-[11px] font-bold text-blue-100">
                      {player.category}
                    </span>
                    <span className="rounded-md bg-white/15 px-2 py-0.5 text-[11px] font-bold text-white">
                      #{player.jersey_number}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide leading-tight">
                    {player.name} {player.surname}
                  </h2>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-blue-100">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" /> {player.age} anys
                    </span>
                    {player.height_cm > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Ruler className="h-3.5 w-3.5" /> {player.height_cm} cm
                      </span>
                    )}
                    <StatusBadge status={player.status} />
                  </div>
                </div>
              </div>
            </div>

            <div className="p-5 space-y-5">
              {/* Injury banner */}
              {(player.status === 'injured' || player.status === 'doubt' || player.status === 'out') && (
                <div
                  className={`flex items-start gap-2.5 rounded-2xl p-3.5 border ${
                    player.status === 'injured'
                      ? 'bg-red-50 border-red-200 text-red-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wide">
                      Informe mèdic · {player.status === 'injured' ? 'Lesionat' : player.status === 'doubt' ? 'Dubte' : 'Baixa'}
                    </p>
                    <p className="text-sm mt-0.5">
                      {player.injury_note || 'Sense observacions addicionals del cos tècnic.'}
                    </p>
                  </div>
                </div>
              )}

              {/* Key SuperManager metrics */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 text-center">
                  <p className="text-[11px] font-semibold text-slate-500">Preu actual</p>
                  <p className="text-base font-extrabold text-blue-900 mt-0.5">{formatMoney(player.price)}</p>
                  {priceDiff !== 0 && (
                    <p
                      className={`inline-flex items-center gap-0.5 text-[11px] font-bold mt-0.5 ${
                        priceDiff > 0 ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {priceDiff > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                      {priceDiff > 0 ? '+' : ''}
                      {formatMoney(priceDiff)}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 text-center">
                  <p className="text-[11px] font-semibold text-slate-500">Mitjana</p>
                  <p className="text-xl font-extrabold text-slate-900 mt-0.5">{player.avg_points.toFixed(1)}</p>
                  <p className="text-[11px] text-slate-500">{player.games_played} partits</p>
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 text-center">
                  <p className="text-[11px] font-semibold text-slate-500">Total punts</p>
                  <p className="text-xl font-extrabold text-blue-700 mt-0.5">{player.total_points.toFixed(1)}</p>
                  <p className="text-[11px] text-slate-500">Bròker: {formatMoney(player.price - player.initial_price)}</p>
                </div>
              </div>

              {/* SuperManager Broker Target Calculator */}
              <div className="rounded-2xl bg-blue-50/80 border border-blue-200 p-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-extrabold text-blue-950 uppercase tracking-wide text-[10px]">
                    Calculadora Bròker · Pròxima Jornada
                  </p>
                  <p className="text-blue-900 mt-0.5">
                    Puja de preu amb <strong>&gt; {(player.price / 25000).toFixed(1)} pts</strong> · Màxim (+15%) amb{' '}
                    <strong>{(player.price / 25000 + 8.3).toFixed(1)} pts</strong>
                  </p>
                </div>
              </div>

              {/* Action buttons */}
              {!marketLocked && (
                <div className="flex flex-wrap gap-2">
                  {isOwned ? (
                    <>
                      {onMakeCaptain && !isCaptain && (
                        <button
                          onClick={() => onMakeCaptain(player.id)}
                          className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-300 transition cursor-pointer"
                        >
                          <Crown className="h-4 w-4" />
                          Fer Capità (×2)
                        </button>
                      )}
                      {onSellPlayer && (
                        <button
                          onClick={() => onSellPlayer(player)}
                          className="flex-1 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-red-700 transition cursor-pointer"
                        >
                          Vendre ({formatMoney(player.price)})
                        </button>
                      )}
                    </>
                  ) : (
                    onSignPlayer && (
                      <button
                        onClick={() => onSignPlayer(player)}
                        className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-extrabold text-white shadow-md hover:bg-blue-800 transition cursor-pointer"
                      >
                        <UserCheck className="h-4 w-4" />
                        Fitxar per {formatMoney(player.price)}
                      </button>
                    )
                  )}
                </div>
              )}

              {/* History */}
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                  Historial per Jornades
                </h3>
                {history.length === 0 ? (
                  <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                    Encara no s’ha disputat cap jornada puntuada per a aquest jugador.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Mini Bar Chart */}
                    <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3">
                      <div className="flex items-end gap-2 h-20 pt-2">
                        {[...history].reverse().map((h) => {
                          const maxAbs = Math.max(20, ...history.map((x) => Math.abs(x.fantasy_points)));
                          const pct = Math.max(8, Math.round((Math.max(0, h.fantasy_points) / maxAbs) * 100));
                          return (
                            <div key={h.round_id} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                              <span className="text-[10px] font-extrabold text-blue-900">
                                {h.fantasy_points.toFixed(0)}
                              </span>
                              <div className="w-full max-w-[30px] h-11 flex items-end justify-center">
                                <div
                                  style={{ height: `${pct}%` }}
                                  className={`w-full rounded-t-md ${
                                    h.fantasy_points >= 15
                                      ? 'bg-blue-700'
                                      : h.fantasy_points > 0
                                      ? 'bg-sky-500'
                                      : 'bg-red-400'
                                  }`}
                                />
                              </div>
                              <span className="text-[10px] font-bold text-slate-500">J{h.round_number}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2">
                    {history.map((h) => (
                      <div
                        key={h.round_id}
                        className="rounded-2xl border border-slate-200 p-3 flex items-center justify-between gap-3 bg-white"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold text-blue-900 truncate">{h.title}</span>
                            {h.team_won ? (
                              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                +20% Victòria
                              </span>
                            ) : null}
                          </div>
                          {h.played ? (
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {h.manual_valuation !== null
                                ? `Puntuació base: ${h.base_valuation}`
                                : `${h.points} PTS · ${h.rebounds} REB · ${h.assists} ASS · ${h.steals} REC · Val. base ${h.base_valuation}`}
                            </p>
                          ) : (
                            <p className="text-[11px] text-red-500 font-semibold mt-0.5">No va jugar</p>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <span
                            className={`inline-block rounded-xl px-2.5 py-1 text-sm font-black ${
                              h.fantasy_points >= 15
                                ? 'bg-blue-700 text-white'
                                : h.fantasy_points > 0
                                ? 'bg-blue-50 text-blue-900'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {h.fantasy_points.toFixed(1)}
                          </span>
                        </div>
                      </div>
                    ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
