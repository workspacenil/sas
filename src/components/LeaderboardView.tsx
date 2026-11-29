import { useEffect, useState } from 'react';
import { Trophy, Medal, X, Crown } from 'lucide-react';
import { api, formatCompactMoney } from '../api';
import type { ManagerRanking, RosterItem, User } from '../types';
import { PlayerAvatar, PositionBadge } from './PlayerAvatar';

interface Props {
  currentUser: User;
}

export function LeaderboardView({ currentUser }: Props) {
  const [managers, setManagers] = useState<ManagerRanking[]>([]);
  const [tab, setTab] = useState<'total' | 'round' | 'broker'>('total');
  const [loading, setLoading] = useState(true);
  const [inspecting, setInspecting] = useState<{
    manager: ManagerRanking;
    roster: RosterItem[];
    snapshotPoints: number | null;
  } | null>(null);

  useEffect(() => {
    setLoading(true);
    api<{ managers: ManagerRanking[] }>('/api/leaderboard')
      .then((res) => setManagers(res.managers))
      .finally(() => setLoading(false));
  }, []);

  const sorted = [...managers].sort((a, b) => {
    if (tab === 'total') return b.total_points - a.total_points;
    if (tab === 'round') return b.last_round_points - a.last_round_points;
    return b.team_value - a.team_value;
  });

  async function openRival(m: ManagerRanking) {
    const res = await api<{ roster: RosterItem[]; snapshot_points: number | null }>(`/api/managers/${m.id}/roster`);
    setInspecting({ manager: m, roster: res.roster, snapshotPoints: res.snapshot_points });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">Lliga Privada SAS</p>
          <h2 className="font-display text-2xl font-extrabold uppercase text-slate-900 leading-none">Classificació</h2>
        </div>

        <div className="flex rounded-xl bg-slate-200/80 p-1 text-xs font-extrabold">
          <button
            onClick={() => setTab('total')}
            className={`rounded-lg px-2.5 py-1.5 transition cursor-pointer ${
              tab === 'total' ? 'bg-blue-700 text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            General
          </button>
          <button
            onClick={() => setTab('round')}
            className={`rounded-lg px-2.5 py-1.5 transition cursor-pointer ${
              tab === 'round' ? 'bg-blue-700 text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            Jornada
          </button>
          <button
            onClick={() => setTab('broker')}
            className={`rounded-lg px-2.5 py-1.5 transition cursor-pointer ${
              tab === 'broker' ? 'bg-blue-700 text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            Bròker €
          </button>
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500 font-semibold">
          Carregant classificació...
        </div>
      ) : (
        <div className="space-y-2">
          {sorted.map((m, idx) => {
            const isMe = m.id === currentUser.id;
            const pts = tab === 'total' ? m.total_points : m.last_round_points;
            return (
              <button
                key={m.id}
                onClick={() => openRival(m)}
                className={`w-full text-left rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition cursor-pointer ${
                  isMe
                    ? 'bg-blue-50 border-blue-500 shadow-sm'
                    : 'bg-white border-slate-200/80 hover:border-blue-300'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-display text-lg font-extrabold ${
                      idx === 0
                        ? 'bg-amber-400 text-slate-950'
                        : idx === 1
                        ? 'bg-slate-300 text-slate-900'
                        : idx === 2
                        ? 'bg-amber-700/20 text-amber-900'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {idx === 0 ? <Trophy className="h-4 w-4" /> : idx < 3 ? <Medal className="h-4 w-4" /> : idx + 1}
                  </div>

                  {m.avatar_url ? (
                    <img
                      src={m.avatar_url}
                      alt={m.display_name}
                      className="h-10 w-10 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-full sas-gradient text-white flex items-center justify-center font-extrabold text-sm shrink-0">
                      {m.display_name.slice(0, 2).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-sm text-slate-900 truncate">{m.team_name}</span>
                      {isMe && (
                        <span className="rounded bg-blue-700 px-1.5 py-0.5 text-[9px] font-extrabold text-white uppercase">
                          Tu
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">
                      {m.display_name} · Valor {formatCompactMoney(m.team_value)} · {m.squad_count}/6 jug.
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  {tab === 'broker' ? (
                    <>
                      <div className="font-display text-xl font-extrabold text-emerald-700 leading-none">
                        {formatCompactMoney(m.team_value)}
                      </div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">valor</div>
                    </>
                  ) : (
                    <>
                      <div className="font-display text-2xl font-extrabold text-blue-900 leading-none">{pts.toFixed(1)}</div>
                      <div className="text-[10px] font-bold text-slate-400 mt-0.5">
                        {idx === 0
                          ? 'Líder'
                          : (() => {
                              const leaderPts = tab === 'total' ? sorted[0].total_points : sorted[0].last_round_points;
                              const diff = leaderPts - pts;
                              return diff > 0 ? `-${diff.toFixed(1)} pts` : 'Empat 1r';
                            })()}
                      </div>
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Rival Roster Modal */}
      {inspecting && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full max-w-md max-h-[86vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl">
            <div className="sas-gradient text-white p-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase text-blue-200">{inspecting.manager.display_name}</p>
                <h3 className="font-display text-xl font-extrabold uppercase">{inspecting.manager.team_name}</h3>
              </div>
              <button onClick={() => setInspecting(null)} className="rounded-full bg-white/15 p-2 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 space-y-2.5">
              {inspecting.roster.length === 0 ? (
                <p className="text-center text-sm text-slate-500 py-6">Aquest entrenador encara no ha fitxat jugadors.</p>
              ) : (
                inspecting.roster.map((p) => {
                  const isCap = inspecting.manager.captain_player_id === p.player_id;
                  return (
                    <div key={p.player_id} className="flex items-center justify-between rounded-2xl border border-slate-200 p-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PlayerAvatar
                          photoUrl={p.photo_url}
                          name={p.name}
                          surname={p.surname}
                          jerseyNumber={p.jersey_number}
                          position={p.position}
                          status={p.status}
                          isCaptain={isCap}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-sm text-slate-900 truncate">
                              {p.name} {p.surname}
                            </span>
                            <PositionBadge position={p.position} />
                          </div>
                          <p className="text-[11px] text-slate-500">
                            {p.slot === 'SIXTH' ? '6è Home' : p.position}
                            {isCap ? ' · Capità ×2' : ''}
                          </p>
                        </div>
                      </div>
                      {isCap && <Crown className="h-4 w-4 text-amber-500 shrink-0" />}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
