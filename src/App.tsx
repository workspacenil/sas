import { useCallback, useEffect, useState } from 'react';
import { Users, Store, Trophy, CalendarDays, UserCircle2, ShieldCheck } from 'lucide-react';
import { api } from './api';
import type { BootstrapResponse, Player, RosterItem, SlotKey, User } from './types';
import { AuthScreen } from './components/AuthScreen';
import { SasHeader } from './components/SasHeader';
import { MatchBanner } from './components/MatchBanner';
import { CourtView } from './components/CourtView';
import { MarketView } from './components/MarketView';
import { LeaderboardView } from './components/LeaderboardView';
import { RoundsView } from './components/RoundsView';
import { ProfileView } from './components/ProfileView';
import { AdminPanel } from './components/AdminPanel';
import { PlayerModal } from './components/PlayerModal';

type Tab = 'team' | 'market' | 'leaderboard' | 'rounds' | 'profile' | 'admin';

export function App() {
  const [data, setData] = useState<BootstrapResponse | null>(null);
  const [tab, setTab] = useState<Tab>('team');
  const [inspectPlayerId, setInspectPlayerId] = useState<number | null>(null);
  const [errorBanner, setErrorBanner] = useState('');
  const [toastBanner, setToastBanner] = useState('');
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  const refresh = useCallback(async () => {
    const res = await api<BootstrapResponse>('/api/bootstrap');
    setData(res);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  function showError(err: any) {
    setErrorBanner(err?.message || 'Error inesperat');
    setTimeout(() => setErrorBanner(''), 3500);
  }

  function showToast(msg: string) {
    setToastBanner(msg);
    setTimeout(() => setToastBanner(''), 2600);
  }

  if (!data) {
    return (
      <div className="min-h-screen sas-gradient flex flex-col items-center justify-center text-white p-6">
        <img src={`${import.meta.env.BASE_URL}icons/sas-logo.jpg`} alt="SA Súria" className="h-24 w-24 rounded-3xl p-1 bg-white object-contain shadow-xl animate-pulse" />
        <p className="mt-4 font-display text-xl font-extrabold uppercase tracking-wider">Carregant SuperManager SAS...</p>
      </div>
    );
  }

  if (!data.user) {
    return (
      <AuthScreen
        settings={data.settings}
        onAuthenticated={async () => {
          await refresh();
          setTab('team');
        }}
      />
    );
  }

  const user = data.user;
  const ownedRosterItem = data.roster.find((r) => r.player_id === inspectPlayerId);

  async function handleSign(slot: SlotKey, playerId: number) {
    try {
      const res = await api<{ user: User; roster: RosterItem[] }>('/api/team/sign', {
        method: 'POST',
        body: JSON.stringify({ slot, playerId }),
      });
      setData((prev) => (prev ? { ...prev, user: res.user, roster: res.roster } : prev));
      const signed = res.roster.find((r) => r.player_id === playerId);
      showToast(signed ? `Fitxat ${signed.name} ${signed.surname}!` : 'Jugador fitxat!');
    } catch (err) {
      showError(err);
      throw err;
    }
  }

  async function handleSell(slot: SlotKey) {
    try {
      const res = await api<{ user: User; roster: RosterItem[] }>('/api/team/sell', {
        method: 'POST',
        body: JSON.stringify({ slot }),
      });
      setData((prev) => (prev ? { ...prev, user: res.user, roster: res.roster } : prev));
      showToast('Jugador venut!');
    } catch (err) {
      showError(err);
    }
  }

  async function handleMoveSlot(fromSlot: SlotKey, toSlot: SlotKey) {
    try {
      const res = await api<{ roster: RosterItem[] }>('/api/team/move', {
        method: 'POST',
        body: JSON.stringify({ fromSlot, toSlot }),
      });
      setData((prev) => (prev ? { ...prev, roster: res.roster } : prev));
      showToast('Posicions actualitzades!');
    } catch (err) {
      showError(err);
    }
  }

  async function handleMakeCaptain(playerId: number) {
    try {
      const res = await api<{ user: User }>('/api/team/captain', {
        method: 'POST',
        body: JSON.stringify({ playerId }),
      });
      setData((prev) => (prev ? { ...prev, user: res.user } : prev));
      showToast('Capità actualitzat (×2 punts)!');
    } catch (err) {
      showError(err);
    }
  }

  async function handleAutofill() {
    try {
      const res = await api<{ user: User; roster: RosterItem[] }>('/api/team/autofill', {
        method: 'POST',
      });
      setData((prev) => (prev ? { ...prev, user: res.user, roster: res.roster } : prev));
      showToast('Equip completat automàticament!');
    } catch (err) {
      showError(err);
    }
  }

  async function handleClearTeam() {
    try {
      const res = await api<{ user: User; roster: RosterItem[] }>('/api/team/clear', {
        method: 'POST',
      });
      setData((prev) => (prev ? { ...prev, user: res.user, roster: res.roster } : prev));
      showToast('Pista buidada!');
    } catch (err) {
      showError(err);
    }
  }

  async function handleLogout() {
    await api('/api/auth/logout', { method: 'POST' });
    await refresh();
  }

  const navItems: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'team', label: 'Equip', icon: <Users className="h-5 w-5" /> },
    { id: 'market', label: 'Mercat', icon: <Store className="h-5 w-5" /> },
    { id: 'leaderboard', label: 'Rànquing', icon: <Trophy className="h-5 w-5" /> },
    { id: 'rounds', label: 'Jornades', icon: <CalendarDays className="h-5 w-5" /> },
    { id: 'profile', label: 'Perfil', icon: <UserCircle2 className="h-5 w-5" /> },
  ];

  if (user.role === 'admin') {
    navItems.push({ id: 'admin', label: 'Admin', icon: <ShieldCheck className="h-5 w-5" /> });
  }

  return (
    <div className="min-h-screen bg-slate-100 pb-24">
      <SasHeader
        settings={data.settings}
        user={user}
        marketLocked={data.market_lock.locked}
        onOpenAdmin={user.role === 'admin' ? () => setTab('admin') : undefined}
      />

      {errorBanner && (
        <div className="mx-auto max-w-2xl px-4 pt-3">
          <div className="rounded-2xl bg-red-600 text-white px-4 py-2.5 text-xs font-extrabold shadow-lg">
            {errorBanner}
          </div>
        </div>
      )}

      {toastBanner && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 rounded-full bg-emerald-600 text-white px-4 py-2 text-xs font-extrabold shadow-xl">
          {toastBanner}
        </div>
      )}

      <main className="mx-auto max-w-2xl px-4 py-4">
        {tab === 'team' && (
          <div className="space-y-3">
            <MatchBanner rounds={data.rounds} onGoToRounds={() => setTab('rounds')} />
            <CourtView
              user={user}
              settings={data.settings}
              roster={data.roster}
              players={data.players}
              marketLocked={data.market_lock.locked}
              lockReason={data.market_lock.reason}
              onSign={handleSign}
              onSell={handleSell}
              onMakeCaptain={handleMakeCaptain}
              onMoveSlot={handleMoveSlot}
              onAutofill={handleAutofill}
              onClearTeam={handleClearTeam}
              onNotify={showToast}
              onInspectPlayer={setInspectPlayerId}
            />
          </div>
        )}

        {tab === 'market' && (
          <MarketView
            user={user}
            players={data.players}
            roster={data.roster}
            marketLocked={data.market_lock.locked}
            onSign={handleSign}
            onInspectPlayer={setInspectPlayerId}
          />
        )}

        {tab === 'leaderboard' && <LeaderboardView currentUser={user} />}

        {tab === 'rounds' && <RoundsView rounds={data.rounds} onInspectPlayer={setInspectPlayerId} />}

        {tab === 'profile' && (
          <ProfileView
            user={user}
            settings={data.settings}
            roster={data.roster}
            canInstallPwa={Boolean(installPrompt)}
            onInstallPwa={async () => {
              if (!installPrompt) return;
              installPrompt.prompt();
              await installPrompt.userChoice;
              setInstallPrompt(null);
            }}
            onUserUpdated={(updated) => setData((prev) => (prev ? { ...prev, user: updated } : prev))}
            onLogout={handleLogout}
            onOpenAdmin={() => setTab('admin')}
          />
        )}

        {tab === 'admin' && user.role === 'admin' && (
          <AdminPanel settings={data.settings} players={data.players} rounds={data.rounds} onRefresh={refresh} />
        )}
      </main>

      {/* Bottom Mobile Navigation Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(6,27,68,0.08)]">
        <div className="mx-auto max-w-2xl flex items-center justify-around px-1 py-1.5">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center justify-center rounded-xl px-2.5 py-1.5 min-w-[54px] transition cursor-pointer ${
                  active ? 'text-blue-700 bg-blue-50' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {item.icon}
                <span className="text-[10px] font-extrabold mt-0.5">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Global Player Bio Modal */}
      <PlayerModal
        playerId={inspectPlayerId}
        onClose={() => setInspectPlayerId(null)}
        isOwned={Boolean(ownedRosterItem)}
        isCaptain={Boolean(ownedRosterItem && user.captain_player_id === ownedRosterItem.player_id)}
        marketLocked={data.market_lock.locked}
        onMakeCaptain={async (id) => {
          await handleMakeCaptain(id);
          setInspectPlayerId(null);
        }}
        onSellPlayer={async () => {
          if (ownedRosterItem) {
            await handleSell(ownedRosterItem.slot);
            setInspectPlayerId(null);
          }
        }}
        onSignPlayer={async (player: Player) => {
          const emptySlot = (['BASE', 'ALER_1', 'ALER_2', 'PIVOT_1', 'PIVOT_2', 'SIXTH'] as SlotKey[]).find((s) => {
            if (data.roster.some((r) => r.slot === s)) return false;
            if (s === 'SIXTH') return true;
            if (s === 'BASE') return player.position === 'BASE';
            if (s.startsWith('ALER')) return player.position === 'ALER';
            return player.position === 'PIVOT';
          });
          if (emptySlot) {
            await handleSign(emptySlot, player.id);
            setInspectPlayerId(null);
          } else {
            setInspectPlayerId(null);
            setTab('market');
          }
        }}
      />
    </div>
  );
}

export default App;
