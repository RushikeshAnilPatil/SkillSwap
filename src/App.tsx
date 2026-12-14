import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { AppState, SkillOffer } from './types/skillswap';
import {
  bookSession,
  cancelSession,
  completeSession,
  CreateOfferInput,
  createOffer,
  rateSession,
} from './engine/skillswapEngine';
import {
  apiBookSession,
  apiCancelSession,
  apiCompleteSession,
  apiCreateOffer,
  apiRateSession,
  apiResetDemo,
  ApiRequestError,
  fetchState,
} from './api/client';
import {
  loadAppState,
  resetAppState,
  saveAppState,
  THEME_STORAGE_KEY,
} from './utils/storage';
import { ActiveTab, Navbar } from './components/Navbar';
import { MarketplaceView } from './components/MarketplaceView';
import { BookingModal } from './components/BookingModal';
import { WalletView } from './components/WalletView';
import { MySessionsView } from './components/MySessionsView';
import { MentorDeskView } from './components/MentorDeskView';

interface ToastState {
  type: 'success' | 'error';
  message: string;
}

export function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeMemberId, setActiveMemberId] = useState<string>(
    () => loadAppState().members[0]?.id ?? 'mem-1'
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('marketplace');
  const [bookingOffer, setBookingOffer] = useState<SkillOffer | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    let cancelled = false;
    fetchState()
      .then((remoteState) => {
        if (cancelled) return;
        setState(remoteState);
        saveAppState(remoteState);
      })
      .catch(() => {
        // Fallback to localStorage state when backend is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const activeMember = useMemo(
    () => state.members.find((m) => m.id === activeMemberId) ?? state.members[0],
    [state.members, activeMemberId]
  );

  const activeBookingsCount = useMemo(
    () =>
      state.sessions.filter(
        (s) => s.learnerId === activeMember.id && s.status === 'Booked'
      ).length,
    [state.sessions, activeMember.id]
  );

  const mentorPendingCount = useMemo(
    () =>
      state.sessions.filter(
        (s) => s.mentorId === activeMember.id && s.status === 'Booked'
      ).length,
    [state.sessions, activeMember.id]
  );

  const commitState = (nextState: AppState) => {
    setState(nextState);
    saveAppState(nextState);
  };

  const handleConfirmBooking = async (
    offerId: string,
    slotId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await apiBookSession(activeMember.id, offerId, slotId);
      commitState(res.state);
      setToast({ type: 'success', message: res.message });
      return { ok: true };
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setToast({ type: 'error', message: err.message });
        return { ok: false, error: err.message };
      }
      // Fallback to local engine if backend unreachable
      const res = bookSession(state, activeMember.id, offerId, slotId);
      if (!res.ok) {
        setToast({ type: 'error', message: res.error });
        return { ok: false, error: res.error };
      }
      commitState(res.state);
      setToast({ type: 'success', message: res.message });
      return { ok: true };
    }
  };

  const handleSelfBookingAttempt = () => {
    setToast({
      type: 'error',
      message: 'You cannot book your own skill offer.',
    });
  };

  const handleCancelSession = async (sessionId: string) => {
    try {
      const res = await apiCancelSession(activeMember.id, sessionId);
      commitState(res.state);
      setToast({ type: 'success', message: res.message });
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setToast({ type: 'error', message: err.message });
        return;
      }
      const res = cancelSession(state, sessionId, activeMember.id);
      if (!res.ok) {
        setToast({ type: 'error', message: res.error });
        return;
      }
      commitState(res.state);
      setToast({ type: 'success', message: res.message });
    }
  };

  const handleCompleteSession = async (sessionId: string) => {
    try {
      const res = await apiCompleteSession(activeMember.id, sessionId);
      commitState(res.state);
      setToast({ type: 'success', message: res.message });
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setToast({ type: 'error', message: err.message });
        return;
      }
      const res = completeSession(state, sessionId, activeMember.id);
      if (!res.ok) {
        setToast({ type: 'error', message: res.error });
        return;
      }
      commitState(res.state);
      setToast({ type: 'success', message: res.message });
    }
  };

  const handleRateSession = async (sessionId: string, rating: number) => {
    try {
      const res = await apiRateSession(activeMember.id, sessionId, rating);
      commitState(res.state);
      setToast({ type: 'success', message: res.message });
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setToast({ type: 'error', message: err.message });
        return;
      }
      const res = rateSession(state, sessionId, activeMember.id, rating);
      if (!res.ok) {
        setToast({ type: 'error', message: res.error });
        return;
      }
      commitState(res.state);
      setToast({ type: 'success', message: res.message });
    }
  };

  const handleCreateOffer = async (
    input: CreateOfferInput
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await apiCreateOffer(activeMember.id, input);
      commitState(res.state);
      setToast({ type: 'success', message: res.message });
      return { ok: true };
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setToast({ type: 'error', message: err.message });
        return { ok: false, error: err.message };
      }
      const res = createOffer(state, activeMember.id, input);
      if (!res.ok) {
        setToast({ type: 'error', message: res.error });
        return { ok: false, error: res.error };
      }
      commitState(res.state);
      setToast({ type: 'success', message: res.message });
      return { ok: true };
    }
  };

  const handleResetDemo = async () => {
    try {
      const res = await apiResetDemo();
      commitState(res.state);
      setActiveMemberId(res.state.members[0]?.id ?? 'mem-1');
      setBookingOffer(null);
      setToast({ type: 'success', message: res.message });
    } catch {
      const fresh = resetAppState();
      setState(fresh);
      setActiveMemberId(fresh.members[0].id);
      setBookingOffer(null);
      setToast({
        type: 'success',
        message: 'Demo data restored to initial state (10 starting credits per member).',
      });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        members={state.members}
        activeMember={activeMember}
        onMemberChange={(id) => {
          setActiveMemberId(id);
          setBookingOffer(null);
        }}
        activeBookingsCount={activeBookingsCount}
        mentorPendingCount={mentorPendingCount}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onResetDemo={handleResetDemo}
      />

      {/* Toast Notification Banner */}
      {toast && (
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-sm ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/70 dark:text-emerald-200'
                : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/70 dark:text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {toast.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              )}
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 pb-20 sm:px-6 lg:px-8">
        {activeTab === 'marketplace' && (
          <MarketplaceView
            offers={state.offers}
            slots={state.slots}
            sessions={state.sessions}
            activeMember={activeMember}
            onSelectOfferToBook={(offer) => setBookingOffer(offer)}
            onSelfBookingAttempt={handleSelfBookingAttempt}
          />
        )}

        {activeTab === 'wallet' && (
          <WalletView state={state} activeMember={activeMember} />
        )}

        {activeTab === 'sessions' && (
          <MySessionsView
            sessions={state.sessions}
            activeMember={activeMember}
            onCancelSession={handleCancelSession}
            onRateSession={handleRateSession}
          />
        )}

        {activeTab === 'mentor' && (
          <MentorDeskView
            offers={state.offers}
            sessions={state.sessions}
            activeMember={activeMember}
            onCreateOffer={handleCreateOffer}
            onCompleteSession={handleCompleteSession}
          />
        )}
      </main>

      {/* Booking Modal */}
      {bookingOffer && (
        <BookingModal
          offer={bookingOffer}
          slots={state.slots.filter((s) => s.offerId === bookingOffer.id)}
          activeMember={activeMember}
          activeBookingsCount={activeBookingsCount}
          onClose={() => setBookingOffer(null)}
          onConfirmBooking={handleConfirmBooking}
        />
      )}

      {/* PW IOI Roll Number Fixed Corner Badge */}
      <div
        className="fixed bottom-4 right-4 z-50 rounded-full border border-indigo-200 bg-white/95 px-3.5 py-1.5 text-xs font-bold tracking-wide text-indigo-700 shadow-lg backdrop-blur-md dark:border-indigo-700 dark:bg-slate-900/95 dark:text-indigo-300"
        aria-label="PW IOI Roll Number"
      >
        PW IOI Roll No: 2601040038
      </div>
    </div>
  );
}

export default App;
