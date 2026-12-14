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
  Programming:
    'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  Music:
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
  Design:
    'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950/60 dark:text-fuchsia-300 dark:border-fuchsia-800',
  Academics:
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  Languages:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  Productivity:
    'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
};

const CUSTOM_CATEGORY_COLOR =
  'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800';

export function getCategoryColor(category: SkillCategory): string {
  return CATEGORY_COLORS[category] ?? CUSTOM_CATEGORY_COLOR;
}

export const LEVEL_COLORS: Record<SkillLevel, string> = {
  Beginner:
    'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  Intermediate:
    'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  Advanced:
    'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
};
