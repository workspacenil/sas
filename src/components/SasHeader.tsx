import { ShieldCheck, Sparkles } from 'lucide-react';
import type { LeagueSettings, User } from '../types';
import { formatMoney } from '../api';

interface Props {
  settings: LeagueSettings;
  user: User;
  marketLocked: boolean;
  onOpenAdmin?: () => void;
}

export function SasHeader({ settings, user, marketLocked, onOpenAdmin }: Props) {
  const logoSrc = settings.club_logo_url || `${import.meta.env.BASE_URL}icons/sas-logo.jpg`;

  return (
    <header className="sas-gradient text-white sticky top-0 z-30 shadow-lg border-b border-blue-400/20">
      <div className="mx-auto max-w-2xl px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={logoSrc}
            alt="Escut SA Súria"
            className="h-10 w-10 rounded-xl object-contain p-0.5 shadow ring-2 ring-white/40 bg-white shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="font-display text-lg font-extrabold tracking-wide uppercase truncate leading-tight">
                {settings.league_name}
              </h1>
              {marketLocked && (
                <span className="rounded bg-red-500/90 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider">
                  En joc
                </span>
              )}
            </div>
            <p className="text-[11px] text-blue-200 truncate font-medium">{settings.season}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {user.role === 'admin' && onOpenAdmin && (
            <button
              onClick={onOpenAdmin}
              className="flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-extrabold text-slate-950 shadow hover:bg-amber-300 transition cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </button>
          )}
          <div className="text-right rounded-xl bg-white/10 px-2.5 py-1 backdrop-blur-sm border border-white/15">
            <div className="flex items-center justify-end gap-1 text-[10px] text-blue-200 font-semibold">
              <Sparkles className="h-3 w-3 text-amber-300" />
              <span>{user.total_points.toFixed(1)} pts</span>
            </div>
            <div className="text-xs font-extrabold text-white">{formatMoney(user.budget_remaining)}</div>
          </div>
        </div>
      </div>
    </header>
  );
}
