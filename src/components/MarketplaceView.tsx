import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  CalendarClock,
  Coins,
  Layers,
  Search,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import {
  BookingSession,
  DEFAULT_SKILL_CATEGORIES,
  Member,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  TimeSlot,
} from '../types/skillswap';
import { getAverageRating, getOpenSlotsForOffer } from '../engine/skillswapEngine';
import {
  formatShortSlot,
  getCategoryColor,
  LEVEL_COLORS,
} from '../utils/format';
import { AnimatedNumber } from './AnimatedNumber';

interface MarketplaceViewProps {
  offers: SkillOffer[];
  slots: TimeSlot[];
  sessions: BookingSession[];
  members: Member[];
  activeMember: Member;
  onConfirmBooking: (
    offerId: string,
    slotId: string
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onSelectOfferToBook: (offer: SkillOffer) => void;
  onSelfBookingAttempt: () => void;
}

const LEVELS: ('All' | SkillLevel)[] = ['All', 'Beginner', 'Intermediate', 'Advanced'];

type SortOption = 'default' | 'cost_asc' | 'cost_desc' | 'rating_desc';

const AVATAR_GRADIENTS = [
  'from-[#5E6AD2] to-indigo-400',
  'from-fuchsia-500 to-rose-400',
  'from-emerald-500 to-teal-400',
  'from-amber-500 to-orange-400',
  'from-sky-500 to-cyan-400',
];

export const MarketplaceView: React.FC<MarketplaceViewProps> = ({
  offers,
  slots,
  sessions,
  members,
  activeMember,
  onConfirmBooking,
  onSelectOfferToBook,
  onSelfBookingAttempt,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | SkillCategory>('All');
  const [selectedLevel, setSelectedLevel] = useState<'All' | SkillLevel>('All');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [selectedSlotByOffer, setSelectedSlotByOffer] = useState<Record<string, string>>({});
  const [cardErrors, setCardErrors] = useState<Record<string, string>>({});
  const [submittingOfferId, setSubmittingOfferId] = useState<string | null>(null);

  const now = Date.now();

  const categories = useMemo(() => {
    const set = new Set<string>(DEFAULT_SKILL_CATEGORIES);
    for (const o of offers) {
      if (o.category) set.add(o.category);
    }
    return ['All', ...Array.from(set)];
  }, [offers]);

  const memberMetaMap = useMemo(() => {
    const map: Record<string, { initials: string; gradient: string }> = {};
    members.forEach((m, idx) => {
      map[m.id] = {
        initials: m.avatarInitials,
        gradient: AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length],
      };
    });
    return map;
  }, [members]);

  const totalOpenSlots = useMemo(
    () => slots.filter((s) => !s.isBooked && s.startTime > now).length,
    [slots, now]
  );

  const recommendedOffers = useMemo(() => {
    const bookedCategories = new Set(
      sessions
        .filter((s) => s.learnerId === activeMember.id)
        .map((s) => s.offerCategory)
    );

    const eligible = offers.filter(
      (o) =>
        o.mentorId !== activeMember.id &&
        getOpenSlotsForOffer(o.id, slots, now).length > 0
    );

    if (bookedCategories.size === 0) {
      return [...eligible]
        .sort((a, b) => getAverageRating(b.ratings) - getAverageRating(a.ratings))
        .slice(0, 3);
    }

    const matching = eligible.filter((o) => bookedCategories.has(o.category));
    if (matching.length >= 2) return matching.slice(0, 3);
    return eligible.slice(0, 3);
  }, [offers, slots, sessions, activeMember.id, now]);

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = offers.filter((offer) => {
      const matchesSearch =
        q === '' ||
        offer.title.toLowerCase().includes(q) ||
        offer.mentorName.toLowerCase().includes(q);
      const matchesCategory =
        selectedCategory === 'All' || offer.category === selectedCategory;
      const matchesLevel = selectedLevel === 'All' || offer.level === selectedLevel;
      return matchesSearch && matchesCategory && matchesLevel;
    });

    if (sortBy === 'cost_asc') {
      return [...filtered].sort((a, b) => a.creditCost - b.creditCost);
    }
    if (sortBy === 'cost_desc') {
      return [...filtered].sort((a, b) => b.creditCost - a.creditCost);
    }
    if (sortBy === 'rating_desc') {
      return [...filtered].sort(
        (a, b) => getAverageRating(b.ratings) - getAverageRating(a.ratings)
      );
    }
    return filtered;
  }, [offers, searchQuery, selectedCategory, selectedLevel, sortBy]);

  const handleDirectBook = async (offer: SkillOffer, slotId: string) => {
    if (!slotId) return;
    setSubmittingOfferId(offer.id);
    setCardErrors((prev) => {
      const next = { ...prev };
      delete next[offer.id];
      return next;
    });
    try {
      const res = await onConfirmBooking(offer.id, slotId);
      if (!res.ok && res.error) {
        setCardErrors((prev) => ({ ...prev, [offer.id]: res.error! }));
      }
    } finally {
      setSubmittingOfferId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-gradient-to-b from-[#161822] to-[#121417] p-6 sm:p-7">
        <div className="animate-aurora pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#5E6AD2]/20 blur-3xl" />
        <div className="animate-aurora pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-purple-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#5E6AD2]/35 bg-[#5E6AD2]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#B8C0FF]">
                <Sparkles className="h-3 w-3" />
                Zero-Fee Peer Exchange
              </span>
              <span className="inline-flex items-center rounded-full border border-white/[0.1] bg-[#0B0C0E]/80 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#8A8F98]">
                PW IOI Roll No: 2601040038
              </span>
            </div>

            <h2 className="mt-3 bg-gradient-to-r from-white via-[#F4F5F7] to-[#9AA4F8] bg-clip-text text-2xl font-bold tracking-tight text-transparent sm:text-3xl">
              Learn what you need. Teach what you know.
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#8A8F98] sm:text-sm">
              Book 1-on-1 peer sessions using time credits. Every credit is tracked in a reconciled ledger with instant slot conflict checks and a fair 2-hour cancellation policy.
            </p>
          </div>

          {/* Live Platform Stats Strip */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2 lg:min-w-[290px]">
            <div className="rounded-xl border border-white/[0.08] bg-[#0B0C0E]/80 p-3">
              <div className="flex items-center gap-1.5 text-[11px] text-[#8A8F98]">
                <Layers className="h-3.5 w-3.5 text-[#7B86E8]" />
                Offers
              </div>
              <div className="tabular-nums mt-1 text-lg font-semibold text-[#F4F5F7]">
                <AnimatedNumber value={offers.length} />
              </div>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#0B0C0E]/80 p-3 transition-colors hover:border-white/[0.16]">
              <div className="flex items-center gap-1.5 text-[11px] text-[#8A8F98]">
                <CalendarClock className="h-3.5 w-3.5 text-emerald-400" />
                Open Slots
              </div>
              <div className="tabular-nums mt-1 text-lg font-semibold text-emerald-400">
                <AnimatedNumber value={totalOpenSlots} />
              </div>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#0B0C0E]/80 p-3 transition-colors hover:border-white/[0.16]">
              <div className="flex items-center gap-1.5 text-[11px] text-[#8A8F98]">
                <Users className="h-3.5 w-3.5 text-amber-400" />
                Mentors
              </div>
              <div className="tabular-nums mt-1 text-lg font-semibold text-[#F4F5F7]">
                <AnimatedNumber value={members.length} />
              </div>
            </div>
            <div className="rounded-xl border border-[#5E6AD2]/30 bg-[#5E6AD2]/10 p-3 transition-colors hover:border-[#5E6AD2]/60">
              <div className="flex items-center gap-1.5 text-[11px] text-[#B8C0FF]">
                <Coins className="h-3.5 w-3.5 text-[#8A94F8]" />
                Your Balance
              </div>
              <div className="tabular-nums mt-1 text-lg font-semibold text-white">
                <AnimatedNumber value={activeMember.balance} suffix=" cr" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Filter Toolbar */}
      <section className="rounded-xl border border-white/[0.08] bg-[#121417] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.06]">
          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat as 'All' | SkillCategory)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-all ${
                    active
                      ? 'border-[#5E6AD2]/60 bg-[#5E6AD2]/20 text-[#C7CEFF] shadow-[0_0_12px_rgba(94,106,210,0.25)]'
                      : 'border-white/[0.08] bg-[#0B0C0E] text-[#8A8F98] hover:border-white/[0.16] hover:text-[#F4F5F7]'
                  }`}
                >
                  {cat === 'All' ? 'All Categories' : cat}
                </button>
              );
            })}
          </div>
          <div className="tabular-nums text-xs text-[#8A8F98]">
            Showing <span className="font-semibold text-[#F4F5F7]">{filteredOffers.length}</span> of{' '}
            <span className="font-semibold text-[#F4F5F7]">{offers.length}</span> offers
          </div>
        </div>

        {/* Search, Category Select, Level & Sort */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5E626A]" />
            <label htmlFor="marketplace-search" className="sr-only">
              Search by skill title or mentor
            </label>
            <input
              id="marketplace-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skill or mentor..."
              className="w-full rounded-lg border border-white/[0.08] bg-[#0B0C0E] py-2 pl-8 pr-3 text-xs text-[#F4F5F7] placeholder:text-[#5E626A] focus:border-[#5E6AD2] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="category-filter" className="sr-only">
              Filter by category
            </label>
            <select
              id="category-filter"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as 'All' | SkillCategory)}
              className="w-full rounded-lg border border-white/[0.08] bg-[#0B0C0E] px-3 py-2 text-xs text-[#F4F5F7] focus:border-[#5E6AD2] focus:outline-none"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat} className="bg-[#121417]">
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="level-filter" className="sr-only">
              Filter by level
            </label>
            <select
              id="level-filter"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value as 'All' | SkillLevel)}
              className="w-full rounded-lg border border-white/[0.08] bg-[#0B0C0E] px-3 py-2 text-xs text-[#F4F5F7] focus:border-[#5E6AD2] focus:outline-none"
            >
              {LEVELS.map((lvl) => (
                <option key={lvl} value={lvl} className="bg-[#121417]">
                  {lvl === 'All' ? 'All Levels' : lvl}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sort-select" className="sr-only">
              Sort offers
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full rounded-lg border border-white/[0.08] bg-[#0B0C0E] px-3 py-2 text-xs text-[#F4F5F7] focus:border-[#5E6AD2] focus:outline-none"
            >
              <option value="default" className="bg-[#121417]">Sort: Featured</option>
              <option value="cost_asc" className="bg-[#121417]">Credits: Low to High</option>
              <option value="cost_desc" className="bg-[#121417]">Credits: High to Low</option>
              <option value="rating_desc" className="bg-[#121417]">Rating: High to Low</option>
            </select>
          </div>
        </div>
      </section>

      {/* Recommended for You */}
      {recommendedOffers.length > 0 &&
        searchQuery === '' &&
        selectedCategory === 'All' &&
        selectedLevel === 'All' && (
          <section className="rounded-xl border border-[#5E6AD2]/25 bg-gradient-to-r from-[#5E6AD2]/[0.07] via-[#121417] to-[#121417] p-4">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-[#8A94F8]" />
              <h3 className="text-xs font-semibold tracking-tight text-[#F4F5F7]">
                Recommended for {activeMember.name}
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
              {recommendedOffers.map((offer) => {
                const openCount = getOpenSlotsForOffer(offer.id, slots, now).length;
                const avg = getAverageRating(offer.ratings);
                return (
                  <div
                    key={`rec-${offer.id}`}
                    className="group flex items-center justify-between gap-3 rounded-lg border border-white/[0.08] bg-[#0B0C0E]/90 p-3 hover:border-[#5E6AD2]/40 transition-all"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#F4F5F7]">
                        {offer.title}
                      </p>
                      <p className="tabular-nums mt-0.5 text-[11px] text-[#8A8F98]">
                        {offer.mentorName} · {offer.creditCost} cr ·{' '}
                        {avg > 0 ? `${avg} ★` : 'New'} · {openCount} open
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectOfferToBook(offer)}
                      className="flex shrink-0 items-center gap-1 rounded-md bg-[#5E6AD2] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#6E7AE2] transition-colors"
                    >
                      Book
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

      {/* Offer Grid */}
      {filteredOffers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#121417] p-12 text-center">
          <p className="text-sm font-semibold text-[#F4F5F7]">
            No matching skill offers found
          </p>
          <p className="mt-1 text-xs text-[#8A8F98]">
            Try clearing your search query or switching category and level filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
              setSelectedLevel('All');
              setSortBy('default');
            }}
            className="mt-4 rounded-lg bg-[#5E6AD2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#6E7AE2] transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredOffers.map((offer, idx) => {
            const openSlots = getOpenSlotsForOffer(offer.id, slots, now);
            const isFullyBooked = openSlots.length === 0;
            const isOwnOffer = offer.mentorId === activeMember.id;
            const avgRating = getAverageRating(offer.ratings);
            const activeSlotId =
              selectedSlotByOffer[offer.id] &&
              openSlots.some((s) => s.id === selectedSlotByOffer[offer.id])
                ? selectedSlotByOffer[offer.id]
                : openSlots[0]?.id ?? '';
            const cardError = cardErrors[offer.id];
            const meta = memberMetaMap[offer.mentorId] ?? {
              initials: offer.mentorName
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2),
              gradient: AVATAR_GRADIENTS[0],
            };

            return (
              <article
                key={offer.id}
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
                  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.setProperty('--mx', '-500px');
                  e.currentTarget.style.setProperty('--my', '-500px');
                }}
                style={{ animationDelay: `${Math.min(idx * 35, 350)}ms` }}
                className="spotlight-card animate-fade-slide-up group relative flex flex-col justify-between overflow-hidden rounded-xl border border-white/[0.08] bg-[#121417] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-white/[0.2] hover:shadow-[0_12px_32px_-12px_rgba(94,106,210,0.32)]"
              >
                {/* Subtle top hover glow line */}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#5E6AD2]/60 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />

                <div>
                  {/* Top Meta Row: Category + Level + Credit Rate */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${getCategoryColor(offer.category)}`}
                      >
                        {offer.category}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${LEVEL_COLORS[offer.level]}`}
                      >
                        {offer.level}
                      </span>
                    </div>

                    <div className="tabular-nums flex items-center gap-1 rounded-md border border-[#5E6AD2]/25 bg-[#5E6AD2]/10 px-2 py-0.5 text-[11px] font-semibold text-[#C7CEFF]">
                      <Coins className="h-3 w-3 text-[#8A94F8]" />
                      <span>{offer.creditCost} cr</span>
                      <span className="text-[#5E626A]">·</span>
                      <span className="text-[#8A8F98]">{offer.durationMinutes}m</span>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <h3 className="mt-3.5 text-base font-semibold tracking-tight text-[#F4F5F7] leading-snug">
                    {offer.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#8A8F98]">
                    {offer.description}
                  </p>

                  {/* Mentor Row + Rating */}
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br ${meta.gradient} text-[10px] font-bold text-white ring-1 ring-white/15`}
                      >
                        {meta.initials}
                      </span>
                      <span className="text-xs font-medium text-[#F4F5F7]">
                        {offer.mentorName}
                      </span>
                      {isOwnOffer && (
                        <span className="rounded border border-white/[0.1] bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-[#8A8F98]">
                          You
                        </span>
                      )}
                    </div>

                    <div className="tabular-nums flex items-center gap-1 text-xs font-medium">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {offer.ratings.length > 0 ? (
                        <span className="text-[#F4F5F7]">
                          {avgRating.toFixed(1)}{' '}
                          <span className="text-[#5E626A]">({offer.ratings.length})</span>
                        </span>
                      ) : (
                        <span className="text-[#5E626A]">New</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Slot Chips + Action Footer */}
                <div className="mt-4 space-y-3 border-t border-white/[0.06] pt-3.5">
                  <div className="flex items-center justify-between text-[11px]">
                    {isFullyBooked ? (
                      <span className="inline-flex items-center rounded-md border border-rose-500/20 bg-rose-500/10 px-2 py-0.5 font-medium text-rose-400">
                        Fully Booked
                      </span>
                    ) : (
                      <span className="tabular-nums inline-flex items-center gap-1 font-medium text-emerald-400">
                        <CalendarClock className="h-3 w-3" />
                        {openSlots.length} open slot{openSlots.length === 1 ? '' : 's'}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onSelectOfferToBook(offer)}
                      className="text-[#8A8F98] hover:text-[#F4F5F7] transition-colors"
                    >
                      All slots →
                    </button>
                  </div>

                  {/* Selectable Slot Chips */}
                  {!isFullyBooked && (
                    <div className="flex flex-wrap gap-1.5">
                      {openSlots.slice(0, 3).map((slot) => {
                        const isSelected = activeSlotId === slot.id;
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            onClick={() => {
                              setSelectedSlotByOffer((prev) => ({
                                ...prev,
                                [offer.id]: slot.id,
                              }));
                              setCardErrors((prev) => {
                                const next = { ...prev };
                                delete next[offer.id];
                                return next;
                              });
                            }}
                            className={`tabular-nums rounded-md border px-2 py-1 text-[11px] font-medium transition-all ${
                              isSelected
                                ? 'border-[#5E6AD2] bg-[#5E6AD2] text-white shadow-[0_0_12px_rgba(94,106,210,0.4)]'
                                : 'border-white/[0.1] bg-[#0B0C0E] text-[#8A8F98] hover:border-white/[0.22] hover:text-[#F4F5F7]'
                            }`}
                          >
                            {formatShortSlot(slot.startTime)}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Inline Validation Banner */}
                  {cardError && (
                    <div className="animate-shake flex items-start gap-1.5 rounded-lg border border-rose-500/20 bg-rose-500/10 px-2.5 py-2 text-[11px] text-rose-400">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{cardError}</span>
                    </div>
                  )}

                  {/* Full-width Primary CTA */}
                  {isFullyBooked ? (
                    <button
                      type="button"
                      disabled
                      className="w-full rounded-lg border border-white/[0.06] bg-[#181B20] py-2 text-xs font-medium text-[#5E626A] cursor-not-allowed"
                    >
                      Fully Booked
                    </button>
                  ) : isOwnOffer ? (
                    <button
                      type="button"
                      onClick={() => {
                        setCardErrors((prev) => ({
                          ...prev,
                          [offer.id]: 'You cannot book your own skill offer.',
                        }));
                        onSelfBookingAttempt();
                      }}
                      className="w-full rounded-lg border border-white/[0.1] bg-[#181B20] py-2 text-xs font-medium text-[#8A8F98] hover:border-white/[0.18] hover:text-[#F4F5F7] active:scale-[0.98] transition-all"
                    >
                      Your Offer
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submittingOfferId === offer.id}
                      onClick={() => handleDirectBook(offer, activeSlotId)}
                      className="btn-shimmer w-full rounded-lg bg-[#5E6AD2] py-2 text-xs font-semibold text-white shadow-[0_0_20px_-6px_rgba(94,106,210,0.65)] hover:bg-[#6E7AE2] active:scale-[0.98] disabled:opacity-50 transition-all"
                    >
                      {submittingOfferId === offer.id ? 'Booking...' : 'Book Session'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
