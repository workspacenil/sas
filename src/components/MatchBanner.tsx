import { Calendar, Clock, MapPin, Radio } from 'lucide-react';
import type { Round } from '../types';

interface Props {
  rounds: Round[];
  onGoToRounds?: () => void;
}

function formatCatalanDate(dateStr: string): string {
  if (!dateStr) return 'Data per confirmar';
  const parsed = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('ca-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

function getCountdownLabel(dateStr: string): string | null {
  if (!dateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const match = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(match.getTime())) return null;
  const diffDays = Math.round((match.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Avui!';
  if (diffDays === 1) return 'Demà';
  if (diffDays > 1 && diffDays <= 14) return `D'aquí ${diffDays} dies`;
  return null;
}

export function MatchBanner({ rounds, onGoToRounds }: Props) {
  const liveRound = rounds.find((r) => r.status === 'live');
  const nextRound = rounds
    .filter((r) => r.status === 'open')
    .sort((a, b) => a.round_number - b.round_number)[0];

  const target = liveRound || nextRound;
  if (!target) return null;

  const isLive = target.status === 'live';
  const countdown = !isLive ? getCountdownLabel(target.match_date) : null;

  return (
    <button
      type="button"
      onClick={onGoToRounds}
      className={`w-full text-left rounded-2xl p-3.5 shadow-sm border transition cursor-pointer ${
        isLive
          ? 'bg-gradient-to-r from-red-600 via-red-600 to-blue-900 text-white border-red-400 shadow-md'
          : 'bg-white border-blue-200 hover:border-blue-400'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {isLive ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white text-red-700 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
              <span className="h-2 w-2 rounded-full bg-red-600 animate-ping" />
              Jugant ara mateix
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
              <Radio className="h-3 w-3" />
              Pròxim Partit
            </span>
          )}
          {countdown && (
            <span className="rounded-full bg-amber-100 text-amber-900 px-2 py-0.5 text-[10px] font-extrabold">
              {countdown}
            </span>
          )}
        </div>
        <span className={`text-[11px] font-bold ${isLive ? 'text-red-100' : 'text-emerald-700'}`}>
          {isLive ? 'Mercat bloquejat' : 'Mercat obert'}
        </span>
      </div>

      <p className={`font-display text-lg font-extrabold uppercase tracking-wide mt-1.5 ${isLive ? 'text-white' : 'text-slate-900'}`}>
        {target.title}
      </p>

      <div className={`mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold ${isLive ? 'text-blue-100' : 'text-slate-600'}`}>
        <span className="inline-flex items-center gap-1 capitalize">
          <Calendar className="h-3.5 w-3.5" />
          {formatCatalanDate(target.match_date)}
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          {target.match_time ? `${target.match_time} h` : 'Hora per confirmar'}
        </span>
        {target.match_location && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {target.match_location}
          </span>
        )}
      </div>
    </button>
  );
}
