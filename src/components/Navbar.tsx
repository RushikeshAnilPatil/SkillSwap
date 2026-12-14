import React from 'react';
import {
  Briefcase,
  CalendarCheck,
  Coins,
  RotateCcw,
  Sparkles,
  Store,
} from 'lucide-react';
import { Member } from '../types/skillswap';
import { AnimatedNumber } from './AnimatedNumber';
import { LiveClock } from './LiveClock';

export type ActiveTab = 'marketplace' | 'wallet' | 'sessions' | 'mentor';

interface NavbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  members: Member[];
  activeMember: Member;
  onMemberChange: (memberId: string) => void;
  activeBookingsCount: number;
  mentorPendingCount: number;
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
  onResetDemo,
}) => {
  const navItems: {
    id: ActiveTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    { id: 'marketplace', label: 'Marketplace', icon: <Store className="h-3.5 w-3.5" /> },
    { id: 'wallet', label: 'Credit Wallet', icon: <Coins className="h-3.5 w-3.5" /> },
    {
      id: 'sessions',
      label: 'My Sessions',
      icon: <CalendarCheck className="h-3.5 w-3.5" />,
      badge: activeBookingsCount > 0 ? activeBookingsCount : undefined,
    },
    {
      id: 'mentor',
      label: 'Mentor Desk',
      icon: <Briefcase className="h-3.5 w-3.5" />,
      badge: mentorPendingCount > 0 ? mentorPendingCount : undefined,
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0B0C0E]/85 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex min-h-[3.5rem] flex-wrap items-center justify-between gap-3 py-2">
          {/* Left: Brand Wordmark + Subtitle */}
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#5E6AD2] to-[#7B61FF] text-white shadow-[0_0_20px_rgba(94,106,210,0.45)] ring-1 ring-white/20">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-semibold tracking-tight text-[#F4F5F7]">
                SkillSwap
              </h1>
              <span className="hidden sm:inline-flex items-center rounded-full border border-white/[0.08] bg-[#121417] px-2.5 py-0.5 text-[11px] font-medium text-[#8A8F98]">
                Teach 1h · Learn 1h
              </span>
            </div>
          </div>

          {/* Center: Segmented Tab Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="order-3 flex w-full items-center gap-1 overflow-x-auto rounded-lg border border-white/[0.08] bg-[#121417]/90 p-1 lg:order-2 lg:w-auto"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.97] lg:flex-initial ${
                    isActive
                      ? 'border border-white/[0.12] bg-white/[0.09] text-white shadow-sm'
                      : 'border border-transparent text-[#8A8F98] hover:bg-[#181B20] hover:text-[#F4F5F7]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`tabular-nums rounded px-1.5 py-0.2 text-[10px] font-semibold leading-tight ${
                        isActive
                          ? 'bg-[#5E6AD2]/35 text-[#C7CEFF]'
                          : 'bg-white/[0.06] text-[#8A8F98]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Live Clock + Member Switcher + Credit Balance Pill + Reset Demo */}
          <div className="order-2 flex items-center gap-2 lg:order-3">
            <LiveClock />
            <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#121417] px-2.5 py-1 hover:border-white/[0.16] transition-colors">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-[#5E6AD2] to-purple-500 text-[10px] font-bold text-white">
                {activeMember.avatarInitials}
              </span>
              <label htmlFor="member-switcher" className="sr-only">
                Active Demo Member
              </label>
              <select
                id="member-switcher"
                value={activeMember.id}
                onChange={(e) => onMemberChange(e.target.value)}
                className="cursor-pointer bg-transparent pr-1 text-xs font-medium text-[#F4F5F7] focus:outline-none"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id} className="bg-[#121417] text-[#F4F5F7]">
                    {m.name} ({m.balance} cr)
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => onTabChange('wallet')}
              title="View Credit Wallet"
              className="tabular-nums flex items-center gap-1.5 rounded-lg border border-[#5E6AD2]/40 bg-[#5E6AD2]/15 px-2.5 py-1.5 text-xs font-semibold text-[#B8C0FF] hover:bg-[#5E6AD2]/25 hover:border-[#5E6AD2]/60 active:scale-95 transition-all"
            >
              <Coins className="h-3.5 w-3.5 text-[#8A94F8]" />
              <AnimatedNumber value={activeMember.balance} suffix=" cr" />
            </button>

            <button
              type="button"
              onClick={onResetDemo}
              title="Reset Demo Data"
              className="group flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#121417] px-2.5 py-1.5 text-xs font-medium text-[#8A8F98] hover:border-white/[0.16] hover:bg-[#181B20] hover:text-[#F4F5F7] active:scale-95 transition-all"
            >
              <RotateCcw className="h-3.5 w-3.5 transition-transform duration-500 group-hover:-rotate-180" />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
