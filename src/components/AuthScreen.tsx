import { useState } from 'react';
import { LogIn, UserPlus, Shield } from 'lucide-react';
import { api, IS_STATIC_DEMO } from '../api';
import type { LeagueSettings, User } from '../types';

interface Props {
  settings: LeagueSettings;
  onAuthenticated: (user: User) => void;
}

export function AuthScreen({ settings, onAuthenticated }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [teamName, setTeamName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await api<{ user: User }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ username, password }),
        });
        onAuthenticated(res.user);
      } else {
        const res = await api<{ user: User }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ username, display_name: displayName, team_name: teamName, password }),
        });
        onAuthenticated(res.user);
      }
    } catch (err: any) {
      setError(err.message || 'Error en iniciar sessió');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen sas-gradient flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center text-white space-y-2">
          <img
            src={settings.club_logo_url || `${import.meta.env.BASE_URL}icons/sas-logo.jpg`}
            alt="SA Súria"
            className="mx-auto h-24 w-24 rounded-3xl p-1 shadow-xl ring-4 ring-white/30 bg-white object-contain"
          />
          <h1 className="font-display text-3xl font-extrabold uppercase tracking-wide">{settings.league_name}</h1>
          <p className="text-xs font-semibold text-blue-200">{settings.season}</p>
        </div>

        <div className="rounded-3xl bg-white p-5 shadow-2xl space-y-4">
          <div className="grid grid-cols-2 rounded-2xl bg-slate-100 p-1 text-xs font-extrabold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`rounded-xl py-2.5 flex items-center justify-center gap-1.5 transition cursor-pointer ${
                mode === 'login' ? 'bg-blue-700 text-white shadow' : 'text-slate-600'
              }`}
            >
              <LogIn className="h-4 w-4" />
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`rounded-xl py-2.5 flex items-center justify-center gap-1.5 transition cursor-pointer ${
                mode === 'register' ? 'bg-blue-700 text-white shadow' : 'text-slate-600'
              }`}
            >
              <UserPlus className="h-4 w-4" />
              Crear Compte
            </button>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-bold text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Nom d’usuari</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ex: marc_suria"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">El teu nom</label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="ex: Marc Puig"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Nom del teu equip Fantasy</label>
                  <input
                    type="text"
                    required
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="ex: Súria Warriors"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Contrasenya</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínim 4 caràcters"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-700 py-3 text-sm font-extrabold text-white shadow-md hover:bg-blue-800 disabled:opacity-60 transition cursor-pointer"
            >
              {loading ? 'Un moment...' : mode === 'login' ? 'Entrar a la Lliga SAS' : 'Crear Compte i Fitxar!'}
            </button>
          </form>

          <div className="rounded-2xl bg-blue-50 border border-blue-100 p-3 text-[11px] text-blue-900 space-y-1">
            <p className="font-extrabold flex items-center gap-1">
              <Shield className="h-3.5 w-3.5 text-blue-700" />
              Accés Administrador inicial:
            </p>
            <p>
              Usuari: <code className="font-bold bg-white px-1 rounded">admin</code> · Contrasenya:{' '}
              <code className="font-bold bg-white px-1 rounded">sasadmin</code> (pots canviar-la dins de Perfil).
            </p>
            {IS_STATIC_DEMO && (
              <p className="pt-1 border-t border-blue-200/70 text-[10px] text-blue-800">
                <strong>Mode Previsualització (GitHub Pages):</strong> les dades es guarden al teu navegador. Per jugar tots junts des de mòbils diferents caldrà publicar el servidor Node.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
