import { useEffect, useState } from 'react';
import { Calendar, Clock, MapPin, Sparkles, TrendingUp, TrendingDown } from 'lucide-react';
import { api, formatCompactMoney } from '../api';
import type { Round, RoundStatRow } from '../types';
import { PlayerAvatar, PositionBadge } from './PlayerAvatar';

interface Props {
  rounds: Round[];
  onInspectPlayer: (playerId: number) => void;
}

function formatCatalanDate(dateStr: string): string {
  if (!dateStr) return 'Data per confirmar';
  const parsed = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('ca-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function RoundsView({ rounds, onInspectPlayer }: Props) {
  const [selectedId, setSelectedId] = useState<number | null>(rounds[0]?.id ?? null);
  const [roundDetail, setRoundDetail] = useState<{ round: Round; stats: RoundStatRow[] } | null>(null);
  const [viewMode, setViewMode] = useState<'detail' | 'calendar'>('detail');

  useEffect(() => {
    if (!selectedId && rounds[0]) setSelectedId(rounds[0].id);
  }, [rounds, selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    api<{ round: Round; stats: RoundStatRow[] }>(`/api/rounds/${selectedId}`).then(setRoundDetail);
  }, [selectedId]);

  const currentRound = roundDetail?.round;
  const stats = roundDetail?.stats || [];
  const playedStats = stats.filter((s) => s.played === 1);
  const mvp = playedStats[0];

  const idealFive =
    currentRound?.status === 'closed'
      ? [
          ...playedStats.filter((s) => s.position === 'BASE').slice(0, 1),
          ...playedStats.filter((s) => s.position === 'ALER').slice(0, 2),
          ...playedStats.filter((s) => s.position === 'PIVOT').slice(0, 2),
        ]
      : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 px-1">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">Horaris, Estat i Punts</p>
          <h2 className="font-display text-2xl font-extrabold uppercase text-slate-900 leading-none">Partits i Jornades</h2>
        </div>

        <div className="flex rounded-xl bg-slate-200/80 p-1 text-xs font-extrabold">
          <button
            onClick={() => setViewMode('detail')}
            className={`rounded-lg px-2.5 py-1.5 transition cursor-pointer ${
              viewMode === 'detail' ? 'bg-blue-700 text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            Jornada
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            className={`rounded-lg px-2.5 py-1.5 transition cursor-pointer ${
              viewMode === 'calendar' ? 'bg-blue-700 text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            Calendari
          </button>
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <div className="space-y-2.5">
          {[...rounds]
            .sort((a, b) => a.round_number - b.round_number)
            .map((r) => (
              <button
                key={r.id}
                onClick={() => {
                  setSelectedId(r.id);
                  setViewMode('detail');
                }}
                className={`w-full text-left rounded-2xl border p-3.5 transition cursor-pointer ${
                  r.status === 'live'
                    ? 'bg-red-50 border-red-400'
                    : 'bg-white border-slate-200 hover:border-blue-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase text-blue-800">
                    Jornada {r.round_number}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                      r.status === 'live'
                        ? 'bg-red-600 text-white'
                        : r.status === 'closed'
                        ? 'bg-slate-200 text-slate-700'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {r.status === 'live' ? 'EN JOC ARA' : r.status === 'closed' ? 'Finalitzada' : 'Pròxima'}
                  </span>
                </div>
                <p className="font-display text-lg font-extrabold uppercase text-slate-900 mt-1">{r.title}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 font-semibold">
                  <span className="inline-flex items-center gap-1 capitalize">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatCatalanDate(r.match_date)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {r.match_time ? `${r.match_time} h` : 'Hora pendent'}
                  </span>
                  {r.match_location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {r.match_location}
                    </span>
                  )}
                </div>
                {r.sas_score !== null && r.opponent_score !== null && (
                  <p className="mt-1.5 text-xs font-black text-blue-900">
                    Marcador: SA Súria {r.sas_score} - {r.opponent_score} Rival
                  </p>
                )}
              </button>
            ))}
        </div>
      ) : (
        <>

      {/* Round pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {rounds.map((r) => (
          <button
            key={r.id}
            onClick={() => setSelectedId(r.id)}
            className={`shrink-0 rounded-2xl px-3.5 py-2 text-xs font-extrabold transition cursor-pointer border flex items-center gap-1.5 ${
              selectedId === r.id
                ? 'bg-blue-700 text-white border-blue-700 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
            }`}
          >
            {r.status === 'live' && <span className="h-2 w-2 rounded-full bg-red-500 animate-ping" />}
            J{r.round_number} · {r.status === 'closed' ? 'Tancada' : r.status === 'live' ? 'En Joc' : 'Pròxima'}
          </button>
        ))}
      </div>

      {currentRound && (
        <div
          className={`text-white rounded-3xl p-4 shadow-lg space-y-2.5 ${
            currentRound.status === 'live'
              ? 'bg-gradient-to-br from-red-600 via-red-700 to-blue-950'
              : 'sas-gradient'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-blue-100 font-semibold gap-2">
            <span className="inline-flex items-center gap-1.5 capitalize">
              <Calendar className="h-3.5 w-3.5" />
              {formatCatalanDate(currentRound.match_date)}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase inline-flex items-center gap-1.5 ${
                currentRound.status === 'live' ? 'bg-white text-red-700' : 'bg-white/15 text-white'
              }`}
            >
              {currentRound.status === 'live' && <span className="h-1.5 w-1.5 rounded-full bg-red-600 animate-ping" />}
              {currentRound.status === 'closed'
                ? 'Finalitzada'
                : currentRound.status === 'live'
                ? 'Jugant ara mateix'
                : 'Mercat obert'}
            </span>
          </div>

          <h3 className="font-display text-2xl font-extrabold uppercase tracking-wide">{currentRound.title}</h3>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-blue-100">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {currentRound.match_time ? `${currentRound.match_time} h` : 'Hora per confirmar'}
            </span>
            {currentRound.match_location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {currentRound.match_location}
              </span>
            )}
          </div>

          {currentRound.sas_score !== null && currentRound.opponent_score !== null && (
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <div className="rounded-xl bg-white/15 px-3 py-1.5 font-display text-xl font-extrabold">
                SA SÚRIA {currentRound.sas_score} - {currentRound.opponent_score} RIVAL
              </div>
              {currentRound.team_won ? (
                <span className="rounded-xl bg-emerald-400/25 border border-emerald-300/40 px-2.5 py-1 text-xs font-extrabold text-emerald-200">
                  Victòria (+20% bonus)
                </span>
              ) : null}
            </div>
          )}
        </div>
      )}

      {currentRound?.status === 'closed' && mvp && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-50 to-white border border-amber-300 p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <PlayerAvatar
              photoUrl={mvp.photo_url}
              name={mvp.name}
              surname={mvp.surname}
              jerseyNumber={mvp.jersey_number}
              position={mvp.position}
              status={mvp.status}
              size="md"
            />
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase text-amber-700">
                <Sparkles className="h-3 w-3" /> MVP de la Jornada
              </span>
              <p className="font-extrabold text-sm text-slate-900 truncate">
                {mvp.name} {mvp.surname}
              </p>
              <p className="text-[11px] text-slate-500">
                {mvp.manual_valuation !== null
                  ? `Valoració: ${mvp.base_valuation}`
                  : `${mvp.points} PTS · ${mvp.rebounds} REB · ${mvp.assists} ASS`}
              </p>
            </div>
          </div>
          <div className="rounded-2xl bg-amber-400 px-3 py-1.5 text-center shrink-0">
            <div className="font-display text-2xl font-extrabold text-slate-950 leading-none">
              {(mvp.fantasy_points ?? 0).toFixed(1)}
            </div>
            <div className="text-[9px] font-extrabold uppercase text-slate-900">Fantasy</div>
          </div>
        </div>
      )}

      {idealFive.length > 0 && (
        <div className="rounded-2xl bg-white border border-blue-200 p-3.5 space-y-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-800">
            Quintet Ideal de la Jornada
          </p>
          <div className="grid grid-cols-5 gap-1.5">
            {idealFive.map((s) => (
              <button
                key={s.player_id}
                onClick={() => onInspectPlayer(s.player_id)}
                className="flex flex-col items-center rounded-xl bg-blue-50/70 p-1.5 text-center hover:bg-blue-100 transition cursor-pointer"
              >
                <PlayerAvatar
                  photoUrl={s.photo_url}
                  name={s.name}
                  surname={s.surname}
                  jerseyNumber={s.jersey_number}
                  position={s.position}
                  status={s.status}
                  size="sm"
                />
                <span className="mt-1 text-[10px] font-extrabold text-slate-900 truncate max-w-full">
                  {s.name}
                </span>
                <span className="text-[9px] font-black text-blue-800">{(s.fantasy_points ?? 0).toFixed(0)}p</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Boxscore List */}
      <div className="space-y-2">
        {stats.map((s) => {
          const brokerDiff =
            s.price_after !== null && s.price_before !== null ? s.price_after - s.price_before : 0;

          return (
            <button
              key={s.player_id}
              onClick={() => onInspectPlayer(s.player_id)}
              className="w-full text-left rounded-2xl border border-slate-200 bg-white p-3 flex items-center justify-between gap-3 hover:border-blue-300 transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <PlayerAvatar
                  photoUrl={s.photo_url}
                  name={s.name}
                  surname={s.surname}
                  jerseyNumber={s.jersey_number}
                  position={s.position}
                  status={s.status}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-sm text-slate-900 truncate">
                      {s.name} {s.surname}
                    </span>
                    <PositionBadge position={s.position} />
                  </div>
                  {s.played ? (
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {s.manual_valuation !== null
                        ? `Puntuació base: ${s.base_valuation ?? 0}`
                        : `${s.points ?? 0}p · ${s.rebounds ?? 0}r · ${s.assists ?? 0}a · Val. ${s.base_valuation ?? 0}`}
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {currentRound?.status === 'closed'
                        ? 'No va jugar'
                        : currentRound?.status === 'live'
                        ? 'Partit en joc'
                        : 'Pendent de jugar'}
                    </p>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-sm font-extrabold text-blue-900">
                  {s.fantasy_points !== null ? `${s.fantasy_points.toFixed(1)} pts` : '—'}
                </div>
                {brokerDiff !== 0 && (
                  <div
                    className={`inline-flex items-center gap-0.5 text-[10px] font-bold ${
                      brokerDiff > 0 ? 'text-emerald-600' : 'text-red-600'
                    }`}
                  >
                    {brokerDiff > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                    {brokerDiff > 0 ? '+' : ''}
                    {formatCompactMoney(brokerDiff)}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
        </>
      )}
    </div>
  );
}
