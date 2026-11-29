import { useState } from 'react';
import { Camera, LogOut, ShieldCheck, BookOpen, Smartphone, Save, Award, RotateCcw } from 'lucide-react';
import { api, formatMoney, IS_STATIC_DEMO, uploadImageFile } from '../api';
import { resetStaticDemoDb } from '../staticDemoApi';
import type { LeagueSettings, RosterItem, User } from '../types';

interface Props {
  user: User;
  settings: LeagueSettings;
  roster: RosterItem[];
  canInstallPwa?: boolean;
  onInstallPwa?: () => Promise<void>;
  onUserUpdated: (user: User) => void;
  onLogout: () => void;
  onOpenAdmin: () => void;
}

export function ProfileView({
  user,
  settings,
  roster,
  canInstallPwa = false,
  onInstallPwa,
  onUserUpdated,
  onLogout,
  onOpenAdmin,
}: Props) {
  const [displayName, setDisplayName] = useState(user.display_name);
  const [teamName, setTeamName] = useState(user.team_name);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    setErr('');
    setSaving(true);
    try {
      const res = await api<{ user: User }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          display_name: displayName,
          team_name: teamName,
          current_password: currentPassword || undefined,
          new_password: newPassword || undefined,
        }),
      });
      onUserUpdated(res.user);
      setCurrentPassword('');
      setNewPassword('');
      setMsg('Perfil actualitzat correctament!');
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaving(true);
    try {
      const url = await uploadImageFile(file, 'avatar');
      const res = await api<{ user: User }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ avatar_url: url }),
      });
      onUserUpdated(res.user);
      setMsg('Foto de perfil actualitzada!');
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="px-1 flex items-center justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">El Teu Compte</p>
          <h2 className="font-display text-2xl font-extrabold uppercase text-slate-900 leading-none">Perfil i Regles</h2>
        </div>
        <button
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-xs font-extrabold text-red-700 hover:bg-red-100 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Sortir
        </button>
      </div>

      {user.role === 'admin' && (
        <button
          onClick={onOpenAdmin}
          className="w-full flex items-center justify-between rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 p-4 text-slate-950 shadow-md cursor-pointer"
        >
          <div className="flex items-center gap-3 text-left">
            <ShieldCheck className="h-7 w-7 shrink-0" />
            <div>
              <p className="font-display text-lg font-extrabold uppercase leading-tight">Panell d’Administrador</p>
              <p className="text-xs font-semibold">Editar jugadors, pujar fotos, lesions i puntuar jornades</p>
            </div>
          </div>
          <span className="rounded-xl bg-slate-950 text-white px-3 py-1.5 text-xs font-extrabold">Obrir</span>
        </button>
      )}

      {/* Profile Form */}
      <form onSubmit={handleSave} className="rounded-3xl bg-white p-4 shadow-xs border border-slate-200 space-y-3.5">
        <div className="flex items-center gap-3.5">
          <label className="relative cursor-pointer group">
            {user.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={user.display_name}
                className="h-16 w-16 rounded-full object-cover border-2 border-blue-700"
              />
            ) : (
              <div className="h-16 w-16 rounded-full sas-gradient text-white flex items-center justify-center font-extrabold text-xl">
                {user.display_name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-blue-700 text-white shadow ring-2 ring-white">
              <Camera className="h-3.5 w-3.5" />
            </span>
            <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
          </label>
          <div>
            <p className="font-extrabold text-base text-slate-900">{user.display_name}</p>
            <p className="text-xs text-slate-500">@{user.username} · {user.role === 'admin' ? 'Administrador' : 'Entrenador'}</p>
          </div>
        </div>

        {msg && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800">{msg}</div>}
        {err && <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-bold text-red-700">{err}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Nom visible</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Nom del teu equip</label>
            <input
              type="text"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Contrasenya actual (opcional)</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Per canviar contrasenya"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Nova contrasenya</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Mínim 4 caràcters"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-700 py-2.5 text-sm font-extrabold text-white hover:bg-blue-800 transition cursor-pointer"
        >
          <Save className="h-4 w-4" />
          Desar canvis
        </button>
      </form>

      {/* Manager Achievements / Badges */}
      <div className="rounded-3xl bg-white p-4 shadow-xs border border-slate-200 space-y-2.5">
        <h3 className="font-display text-lg font-extrabold uppercase text-blue-900 flex items-center gap-2">
          <Award className="h-5 w-5 text-amber-500" />
          Insígnies de Mànager
        </h3>
        <div className="grid grid-cols-2 gap-2 text-xs">
          {[
            {
              title: 'Quintet Complet',
              desc: '6/6 jugadors fitxats',
              earned: roster.length === 6,
            },
            {
              title: 'Capità Triat',
              desc: 'Has designat capità ×2',
              earned: Boolean(user.captain_player_id),
            },
            {
              title: 'Rei del Bròker',
              desc: 'Valor > 1.600.000 €',
              earned: user.budget_remaining + roster.reduce((s, r) => s + r.price, 0) > 1600000,
            },
            {
              title: 'Jornada Top (60+)',
              desc: '60+ pts en una jornada',
              earned: user.last_round_points >= 60 || user.total_points >= 60,
            },
          ].map((b) => (
            <div
              key={b.title}
              className={`rounded-2xl border p-2.5 transition ${
                b.earned ? 'bg-amber-50 border-amber-300 text-slate-900' : 'bg-slate-50 border-slate-200 text-slate-400 opacity-70'
              }`}
            >
              <p className="font-extrabold">{b.earned ? '🏆 ' : '🔒 '} {b.title}</p>
              <p className="text-[10px] mt-0.5">{b.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Rules Card */}
      <div className="rounded-3xl bg-white p-4 shadow-xs border border-slate-200 space-y-2.5">
        <h3 className="font-display text-lg font-extrabold uppercase text-blue-900 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-blue-700" />
          Regles SuperManager SA Súria
        </h3>
        <ul className="text-xs text-slate-600 space-y-1.5 leading-relaxed">
          <li>
            • <strong>Equip de 6 jugadors:</strong> 1 Base, 2 Alers, 2 Pivots i 1 Sisè Home (qualsevol posició). Has de tenir els 6 fitxats per puntuar!
          </li>
          <li>
            • <strong>Pressupost inicial:</strong> {formatMoney(settings.initial_budget)} per fitxar els jugadors de 1r i 2n ESO.
          </li>
          <li>
            • <strong>Capità (×2):</strong> Tria un capità cada jornada; els seus punts Fantasy es multipliquen per 2.
          </li>
          <li>
            • <strong>Puntuació del partit:</strong> Cada jugador suma la seva puntuació/valoració de la jornada (introduïda directament pel coordinador o calculada per estadístiques). Si el SAS guanya el partit, tots els jugadors amb puntuació positiva sumen un <strong>+{settings.victory_bonus_pct}%</strong>!
          </li>
          <li>
            • <strong>Bròker i Canvis:</strong> Quan acaba la jornada, els preus pugen o baixen (fins a ±15%) segons el rendiment. Tens <strong>{settings.max_changes_per_round} canvis</strong> per jornada.
          </li>
        </ul>
      </div>

      {/* PWA Install Tip */}
      <div className="rounded-2xl bg-blue-50 border border-blue-200 p-3.5 space-y-2.5 text-xs text-blue-900">
        <div className="flex items-start gap-2.5">
          <Smartphone className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-extrabold">Instal·la-la com una App al mòbil (PWA)</p>
            <p className="mt-0.5 text-blue-800">
              Al navegador del mòbil (Safari o Chrome), prem <strong>Compartir</strong> o el menú <strong>⋮</strong> i tria{' '}
              <strong>“Afegir a la pantalla d’inici”</strong>.
            </p>
          </div>
        </div>
        {canInstallPwa && onInstallPwa && (
          <button
            onClick={onInstallPwa}
            className="w-full rounded-xl bg-blue-700 py-2.5 text-xs font-extrabold text-white shadow hover:bg-blue-800 cursor-pointer"
          >
            Instal·lar App Lliga SAS ara
          </button>
        )}
      </div>

      {IS_STATIC_DEMO && (
        <button
          onClick={() => {
            if (confirm('Vols reiniciar totes les dades de demostració del teu navegador?')) {
              resetStaticDemoDb();
              window.location.reload();
            }
          }}
          className="w-full flex items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reiniciar dades de demostració (GitHub Pages)
        </button>
      )}
    </div>
  );
}
