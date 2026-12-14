import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Coins,
  Filter,
  Search,
  Sparkles,
  Star,
  User,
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
import { getCategoryColor, LEVEL_COLORS } from '../utils/format';

interface MarketplaceViewProps {
  offers: SkillOffer[];
  slots: TimeSlot[];
  sessions: BookingSession[];
  activeMember: Member;
  onSelectOfferToBook: (offer: SkillOffer) => void;
  onSelfBookingAttempt: () => void;
}

const LEVELS: ('All' | SkillLevel)[] = ['All', 'Beginner', 'Intermediate', 'Advanced'];

type SortOption = 'default' | 'cost_asc' | 'cost_desc' | 'rating_desc';

export const MarketplaceView: React.FC<MarketplaceViewProps> = ({
  offers,
  slots,
  sessions,
  activeMember,
  onSelectOfferToBook,
  onSelfBookingAttempt,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | SkillCategory>('All');
  const [selectedLevel, setSelectedLevel] = useState<'All' | SkillLevel>('All');
  const [sortBy, setSortBy] = useState<SortOption>('default');

  const now = Date.now();

  const categories = useMemo(() => {
    const set = new Set<string>(DEFAULT_SKILL_CATEGORIES);
    for (const o of offers) {
      if (o.category) set.add(o.category);
    }
    return ['All', ...Array.from(set)];
  }, [offers]);

  // Recommendations based on categories the active member has booked before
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

  return (
    <div className="space-y-6">
      {/* Hero / Search + Filters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Skill Marketplace
              </h2>
              <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300">
                PW IOI Roll No: 2601040038
              </span>
            </div>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Browse {offers.length} peer-taught sessions. Spend time credits to learn something new.
            </p>
          </div>
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Showing <span className="font-bold text-slate-900 dark:text-white">{filteredOffers.length}</span> of {offers.length} offers
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <label htmlFor="marketplace-search" className="sr-only">
              Search by skill title or mentor
            </label>
            <input
              id="marketplace-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skill or mentor..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
            />
          </div>

          <div className="relative">
            <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <label htmlFor="category-filter" className="sr-only">
              Filter by category
            </label>
            <select
              id="category-filter"
              value={selectedCategory}
              onChange={(e) =>
                setSelectedCategory(e.target.value as 'All' | SkillCategory)
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="default">Sort: Featured</option>
              <option value="cost_asc">Credits: Low to High</option>
              <option value="cost_desc">Credits: High to Low</option>
              <option value="rating_desc">Rating: High to Low</option>
            </select>
          </div>
        </div>
      </section>

      {/* Recommended for You */}
      {recommendedOffers.length > 0 &&
        searchQuery === '' &&
        selectedCategory === 'All' &&
        selectedLevel === 'All' && (
          <section className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/20">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-semibold text-indigo-950 dark:text-indigo-200">
                Recommended for {activeMember.name}
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {recommendedOffers.map((offer) => {
                const openCount = getOpenSlotsForOffer(offer.id, slots, now).length;
                const avg = getAverageRating(offer.ratings);
                return (
                  <div
                    key={`rec-${offer.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-indigo-100 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {offer.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {offer.mentorName} · {offer.creditCost} cr ·{' '}
                        {avg > 0 ? `${avg} ★` : 'New'} · {openCount} open
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectOfferToBook(offer)}
                      className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      Book
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

      {/* Offer Grid */}
      {filteredOffers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
            No matching skill offers found
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Try clearing your search query or switching category/level filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
              setSelectedLevel('All');
              setSortBy('default');
            }}
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredOffers.map((offer) => {
            const openSlots = getOpenSlotsForOffer(offer.id, slots, now);
            const isFullyBooked = openSlots.length === 0;
            const isOwnOffer = offer.mentorId === activeMember.id;
            const avgRating = getAverageRating(offer.ratings);

            return (
              <article
                key={offer.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${getCategoryColor(offer.category)}`}
                    >
                      {offer.category}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${LEVEL_COLORS[offer.level]}`}
                    >
                      {offer.level}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white leading-snug">
                    {offer.title}
                  </h3>

                  <p className="mt-1.5 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
                    {offer.description}
                  </p>

                  <div className="mt-3 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {offer.mentorName}
                    </span>
                    {isOwnOffer && (
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        You
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                        <Coins className="h-3.5 w-3.5" />
                        {offer.creditCost} cr
                      </span>
                      <span className="flex items-center gap-1">
                        <CalendarClock className="h-3.5 w-3.5" />
                        {offer.durationMinutes}m
                      </span>
                    </div>

                    <div className="flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {offer.ratings.length > 0 ? (
                        <span>
                          {avgRating.toFixed(1)} ({offer.ratings.length})
                        </span>
                      ) : (
                        <span className="text-slate-400">No ratings</span>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    {isFullyBooked ? (
                      <span className="inline-flex items-center rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950/80 dark:text-rose-300">
                        Fully Booked
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        {openSlots.length} open slot{openSlots.length === 1 ? '' : 's'}
                      </span>
                    )}

                    {isFullyBooked ? (
                      <button
                        type="button"
                        disabled
                        className="rounded-xl bg-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-500 cursor-not-allowed dark:bg-slate-800 dark:text-slate-500"
                      >
                        Fully Booked
                      </button>
                    ) : isOwnOffer ? (
                      <button
                        type="button"
                        onClick={onSelfBookingAttempt}
                        className="rounded-xl border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        Your Offer
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectOfferToBook(offer)}
                        className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
                      >
                        Book Session
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
