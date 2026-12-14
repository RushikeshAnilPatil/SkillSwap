import { AppState } from '../types/skillswap';
import { createSeedState } from '../data/seedData';
import { reconcileMembers } from '../engine/skillswapEngine';

export const STORAGE_KEY = 'skillswap_state_v1';
export const THEME_STORAGE_KEY = 'skillswap_theme_v1';

function isValidAppState(data: unknown): data is AppState {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Record<string, unknown>;
  return (
    Array.isArray(candidate.members) &&
    candidate.members.length > 0 &&
    Array.isArray(candidate.offers) &&
    Array.isArray(candidate.slots) &&
    Array.isArray(candidate.sessions) &&
    Array.isArray(candidate.ledger) &&
    typeof candidate.nextBookingNumber === 'number'
  );
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState();
      saveAppState(seed);
      return seed;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isValidAppState(parsed)) {
      const seed = createSeedState();
      saveAppState(seed);
      return seed;
    }
    return {
      ...parsed,
      members: reconcileMembers(parsed.members, parsed.ledger),
    };
  } catch {
    const seed = createSeedState();
    saveAppState(seed);
    return seed;
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetAppState(): AppState {
  const seed = createSeedState();
  saveAppState(seed);
  return seed;
}
