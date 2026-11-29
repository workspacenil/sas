import type { InjuryStatus, Position } from '../types';

interface Props {
  photoUrl?: string;
  name: string;
  surname: string;
  jerseyNumber: number;
  position: Position;
  status: InjuryStatus;
  isCaptain?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const SIZE_MAP = {
  sm: 'w-10 h-10 text-xs',
  md: 'w-12 h-12 text-sm',
  lg: 'w-16 h-16 text-base',
  xl: 'w-24 h-24 text-2xl',
};

export function PlayerAvatar({
  photoUrl,
  name,
  surname,
  jerseyNumber,
  status,
  isCaptain = false,
  size = 'md',
}: Props) {
  const sizeClass = SIZE_MAP[size];

  return (
    <div className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${sizeClass}`}>
      {photoUrl ? (
        <img
          src={photoUrl}
          alt={`${name} ${surname}`}
          className="h-full w-full rounded-full object-cover border-2 border-white shadow-md bg-blue-900"
        />
      ) : (
        <div className="h-full w-full rounded-full bg-gradient-to-br from-blue-600 via-blue-800 to-slate-900 border-2 border-white/90 shadow-md flex flex-col items-center justify-center text-white overflow-hidden">
          <span className="font-display font-extrabold leading-none tracking-tight">#{jerseyNumber}</span>
        </div>
      )}

      {isCaptain && (
        <span
          title="Capità (x2 punts)"
          className="absolute -top-1 -left-1 flex h-5 min-w-5 px-1 items-center justify-center rounded-full bg-amber-400 text-[10px] font-black text-slate-950 shadow ring-2 ring-white"
        >
          C×2
        </span>
      )}

      {status === 'injured' && (
        <span
          title="Lesionat"
          className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[12px] font-black text-white shadow ring-2 ring-white"
        >
          +
        </span>
      )}

      {status === 'doubt' && (
        <span
          title="Dubte"
          className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-[11px] font-black text-white shadow ring-2 ring-white"
        >
          !
        </span>
      )}

      {status === 'out' && (
        <span
          title="Baixa"
          className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-600 text-[10px] font-black text-white shadow ring-2 ring-white"
        >
          ✕
        </span>
      )}
    </div>
  );
}

export function StatusBadge({ status }: { status: InjuryStatus }) {
  if (status === 'fit') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Disponible
      </span>
    );
  }
  if (status === 'doubt') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Dubte
      </span>
    );
  }
  if (status === 'injured') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700">
        <span className="font-black leading-none">+</span>
        Lesionat
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-700">
      Baixa
    </span>
  );
}

export function PositionBadge({ position }: { position: Position }) {
  const styles: Record<Position, string> = {
    BASE: 'bg-sky-100 text-sky-800 border-sky-200',
    ALER: 'bg-blue-100 text-blue-900 border-blue-200',
    PIVOT: 'bg-indigo-100 text-indigo-900 border-indigo-200',
  };
  return (
    <span className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide ${styles[position]}`}>
      {position}
    </span>
  );
}
