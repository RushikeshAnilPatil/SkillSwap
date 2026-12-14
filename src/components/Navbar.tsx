import React from 'react';
import {
  Briefcase,
  CalendarCheck,
  Coins,
  Moon,
  RotateCcw,
  Sparkles,
  Store,
  Sun,
  UserCheck,
} from 'lucide-react';
import { Member } from '../types/skillswap';

export type ActiveTab = 'marketplace' | 'wallet' | 'sessions' | 'mentor';

interface NavbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  members: Member[];
  activeMember: Member;
  onMemberChange: (memberId: string) => void;
  activeBookingsCount: number;
  mentorPendingCount: number;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onResetDemo: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  members,
  activeMember,
  onMemberChange,
  activeBookingsCount,
  mentorPendingCount,
  darkMode,
  onToggleDarkMode,
  onResetDemo,
}) => {
  const navItems: {
    id: ActiveTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    { id: 'marketplace', label: 'Marketplace', icon: <Store className="h-4 w-4" /> },
    { id: 'wallet', label: 'Credit Wallet', icon: <Coins className="h-4 w-4" /> },
    {
      id: 'sessions',
      label: 'My Sessions',
      icon: <CalendarCheck className="h-4 w-4" />,
      badge: activeBookingsCount > 0 ? activeBookingsCount : undefined,
    },
    {
      id: 'mentor',
      label: 'Mentor Desk',
      icon: <Briefcase className="h-4 w-4" />,
      badge: mentorPendingCount > 0 ? mentorPendingCount : undefined,
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white leading-none">
                SkillSwap
              </h1>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                Teach 1h · Learn 1h
              </p>
            </div>
          </div>

          {/* Member Switcher + Balance + Theme + Reset */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
              <UserCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <label htmlFor="member-switcher" className="sr-only">
                Active Demo Member
              </label>
              <select
                id="member-switcher"
                value={activeMember.id}
                onChange={(e) => onMemberChange(e.target.value)}
                className="bg-transparent text-sm font-medium text-slate-800 focus:outline-none dark:text-slate-100 cursor-pointer pr-1"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id} className="dark:bg-slate-900">
                    {m.name} ({m.balance} cr)
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => onTabChange('wallet')}
              title="View Credit Wallet"
              className="flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors dark:bg-indigo-950/70 dark:text-indigo-300 dark:hover:bg-indigo-900/70"
            >
              <Coins className="h-4 w-4" />
              <span>{activeMember.balance} cr</span>
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Light mode' : 'Dark mode'}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 transition-colors dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onResetDemo}
              title="Reset Demo Data"
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav
          aria-label="Primary Navigation"
          className="-mb-px flex gap-1 overflow-x-auto pb-0.5"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                    : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none ${
                      isActive
                        ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/80 dark:text-indigo-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
