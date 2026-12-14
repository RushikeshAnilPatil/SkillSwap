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
import { loadAppState, resetAppState, saveAppState } from './utils/storage';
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
    <div className="min-h-screen bg-[#0B0C0E] text-[#F4F5F7]">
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
        onResetDemo={handleResetDemo}
      />

      {/* Toast Notification Banner */}
      {toast && (
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
          <div
            role="status"
            className={`animate-toast-in flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-lg ${
              toast.type === 'success'
                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400'
                : 'animate-shake border-rose-500/25 bg-rose-500/10 text-rose-400'
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 opacity-70 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main
        key={`${activeTab}-${activeMember.id}`}
        className="animate-fade-slide-up mx-auto max-w-7xl px-4 py-6 pb-20 sm:px-6 lg:px-8"
      >
        {activeTab === 'marketplace' && (
          <MarketplaceView
            offers={state.offers}
            slots={state.slots}
            sessions={state.sessions}
            members={state.members}
            activeMember={activeMember}
            onConfirmBooking={handleConfirmBooking}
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
        className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg border border-white/[0.14] bg-[#121417]/90 px-3 py-1.5 font-mono text-xs text-[#8A8F98] shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md transition-all hover:border-[#5E6AD2]/50 hover:text-[#F4F5F7]"
        aria-label="PW IOI Roll Number"
      >
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#5E6AD2]" />
        PW IOI Roll No: 2601040038
      </div>
    </div>
  );
}

export default App;
