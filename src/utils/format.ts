import { SkillCategory, SkillLevel } from '../types/skillswap';

export function formatDateTime(ts: number): string {
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ts));
}

export function formatTimeRange(startTime: number, endTime: number): string {
  const datePart = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date(startTime));

  const startStr = new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(startTime));

  const endStr = new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(endTime));

  return `${datePart} · ${startStr} – ${endStr}`;
}

export function formatShortSlot(startTime: number): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(startTime));
}

export function formatRelativeToNow(ts: number, now: number = Date.now()): string {
  const diffMs = ts - now;
  const absMins = Math.round(Math.abs(diffMs) / 60_000);

  if (absMins < 60) {
    return diffMs >= 0 ? `in ${absMins}m` : `${absMins}m ago`;
  }
  const hours = Math.floor(absMins / 60);
  const mins = absMins % 60;
  if (hours < 24) {
    const label = mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    return diffMs >= 0 ? `in ${label}` : `${label} ago`;
  }
  const days = Math.floor(hours / 24);
  return diffMs >= 0 ? `in ${days}d` : `${days}d ago`;
}

export const CATEGORY_COLORS: Record<string, string> = {
  Programming: 'bg-[#5E6AD2]/15 text-[#9AA4F8] border-[#5E6AD2]/30',
  Music: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  Design: 'bg-fuchsia-500/10 text-fuchsia-400 border-fuchsia-500/20',
  Academics: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  Languages: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  Productivity: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
};

const CUSTOM_CATEGORY_COLOR = 'bg-teal-500/10 text-teal-400 border-teal-500/20';

export function getCategoryColor(category: SkillCategory): string {
  return CATEGORY_COLORS[category] ?? CUSTOM_CATEGORY_COLOR;
}

export const LEVEL_COLORS: Record<SkillLevel, string> = {
  Beginner: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
  Intermediate: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
  Advanced: 'bg-purple-500/10 text-purple-400 border border-purple-500/20',
};
