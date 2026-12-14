import { AppState, BookingSession, SkillOffer } from '../types/skillswap';
import { CreateOfferInput } from '../engine/skillswapEngine';

export interface ApiActionResponse {
  ok: boolean;
  message: string;
  state: AppState;
  session?: BookingSession;
  offer?: SkillOffer;
  refundAmount?: number;
  isFullRefund?: boolean;
}

export class ApiRequestError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  memberId?: string
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (memberId) {
    headers['X-Member-Id'] = memberId;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail =
      typeof data?.detail === 'string'
        ? data.detail
        : `Request failed with status ${res.status}`;
    throw new ApiRequestError(detail, res.status);
  }
  return data as T;
}

export function fetchState(): Promise<AppState> {
  return requestJson<AppState>('/api/state', { method: 'GET' });
}

export function apiBookSession(
  memberId: string,
  offerId: string,
  slotId: string
): Promise<ApiActionResponse> {
  return requestJson<ApiActionResponse>(
    '/api/bookings',
    {
      method: 'POST',
      body: JSON.stringify({ offerId, slotId, learnerId: memberId }),
    },
    memberId
  );
}

export function apiCancelSession(
  memberId: string,
  sessionId: string
): Promise<ApiActionResponse> {
  return requestJson<ApiActionResponse>(
    `/api/sessions/${encodeURIComponent(sessionId)}/cancel`,
    { method: 'POST' },
    memberId
  );
}

export function apiCompleteSession(
  memberId: string,
  sessionId: string
): Promise<ApiActionResponse> {
  return requestJson<ApiActionResponse>(
    `/api/sessions/${encodeURIComponent(sessionId)}/complete`,
    { method: 'POST' },
    memberId
  );
}

export function apiRateSession(
  memberId: string,
  sessionId: string,
  rating: number
): Promise<ApiActionResponse> {
  return requestJson<ApiActionResponse>(
    `/api/sessions/${encodeURIComponent(sessionId)}/rate`,
    {
      method: 'POST',
      body: JSON.stringify({ rating, learnerId: memberId }),
    },
    memberId
  );
}

export function apiCreateOffer(
  memberId: string,
  input: CreateOfferInput
): Promise<ApiActionResponse> {
  return requestJson<ApiActionResponse>(
    '/api/offers',
    {
      method: 'POST',
      body: JSON.stringify({ ...input, mentorId: memberId }),
    },
    memberId
  );
}

export function apiResetDemo(): Promise<ApiActionResponse> {
  return requestJson<ApiActionResponse>('/api/reset', { method: 'POST' });
}
