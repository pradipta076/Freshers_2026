import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Download,
  Loader2,
  MessageSquareText,
  Search,
  Star,
  UserRound,
} from 'lucide-react';
import {
  computeFeedbackAnalytics,
  getRatingDescription,
  type FeedbackRecord,
} from '../utils/feedbackLogic';
import { downloadFeedbackExcel } from '../services/feedbackExcelExportService';
import { formatSubmittedAtForSheet } from '../utils/spreadsheetSchema';

interface OrganiserFeedbackTabProps {
  records: FeedbackRecord[];
  loading: boolean;
  error: string | null;
}

type RatingFilter = 'all' | '5' | '4' | '3' | '2' | '1';
type DateSort = 'newest' | 'oldest';

const RATING_FILTER_OPTIONS: { id: RatingFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: '5', label: '5★' },
  { id: '4', label: '4★' },
  { id: '3', label: '3★' },
  { id: '2', label: '2★' },
  { id: '1', label: '1★' },
];

export function OrganiserFeedbackTab({
  records,
  loading,
  error,
}: OrganiserFeedbackTabProps) {
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateSort, setDateSort] = useState<DateSort>('newest');

  const analytics = useMemo(() => computeFeedbackAnalytics(records), [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = records.filter((item) => {
      if (ratingFilter !== 'all' && item.overallRating !== Number(ratingFilter)) return false;
      if (!q) return true;
      return (
        item.comment.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        getRatingDescription(item.overallRating).toLowerCase().includes(q)
      );
    });

    if (dateSort === 'oldest') {
      return [...matched].sort((a, b) => a.createdAtIso.localeCompare(b.createdAtIso));
    }
    return [...matched].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  }, [records, ratingFilter, searchQuery, dateSort]);

  const roundedAvgStars =
    analytics.averageOverallRating !== null ? Math.round(analytics.averageOverallRating) : 0;

  return (
    <div className="space-y-6">
      {/* Executive Rating Overview: Average Score Card + Interactive Star Breakdown */}
      <section
        aria-label="Ratings overview"
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        {/* Left: Average Rating Showcase */}
        <div className="surface-card rounded-2xl p-6 lg:col-span-5 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                Overall Score
              </p>
              <div className="flex items-baseline gap-2">
                <span className="font-display font-mono-tabular text-4xl sm:text-5xl font-bold text-[var(--text-primary)]">
                  {analytics.averageOverallRating !== null
                    ? analytics.averageOverallRating.toFixed(1)
                    : '—'}
                </span>
                <span className="font-mono-tabular text-sm text-[var(--text-muted)]">/ 5.0</span>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1.5">
              <div
                className="inline-flex items-center gap-0.5"
                aria-label={
                  analytics.averageOverallRating !== null
                    ? `Average rating ${analytics.averageOverallRating.toFixed(1)} out of 5 stars`
                    : 'No ratings yet'
                }
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    aria-hidden="true"
                    className={`h-4.5 w-4.5 ${
                      star <= roundedAvgStars
                        ? 'fill-[var(--accent-gold)] text-[var(--accent-gold)]'
                        : 'fill-transparent text-[var(--border-strong)]'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs text-[var(--text-muted)] font-mono-tabular">
                {analytics.totalResponses} {analytics.totalResponses === 1 ? 'rating' : 'ratings'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 border-t border-[var(--border-subtle)] pt-4">
            <div>
              <p className="text-[11px] text-[var(--text-muted)]">Responses</p>
              <p className="font-mono-tabular text-lg font-bold text-[var(--text-primary)]">
                {analytics.totalResponses}
              </p>
            </div>
            <div className="border-l border-[var(--border-subtle)] pl-3">
              <p className="text-[11px] text-[var(--text-muted)]">5-Star Share</p>
              <p className="font-mono-tabular text-lg font-bold text-[var(--accent-gold)]">
                {analytics.totalResponses > 0 ? `${analytics.fiveStarSharePercent}%` : '—'}
              </p>
            </div>
            <div className="border-l border-[var(--border-subtle)] pl-3">
              <p className="text-[11px] text-[var(--text-muted)]">With Notes</p>
              <p className="font-mono-tabular text-lg font-bold text-[var(--accent-cyan)]">
                {analytics.writtenCommentsCount}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Interactive Star Distribution Bars */}
        <div className="surface-card rounded-2xl p-6 lg:col-span-7 flex flex-col justify-between gap-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Rating Breakdown
            </h2>
            <span className="text-xs text-[var(--text-muted)]">
              Click any row to filter
            </span>
          </div>

          <div className="space-y-2">
            {analytics.starDistribution.map((row) => {
              const starId = String(row.star) as RatingFilter;
              const isSelected = ratingFilter === starId;
              return (
                <button
                  key={row.star}
                  type="button"
                  onClick={() => setRatingFilter((prev) => (prev === starId ? 'all' : starId))}
                  aria-pressed={isSelected}
                  className={`grid w-full grid-cols-[54px_1fr_80px] items-center gap-3 rounded-lg px-2 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--accent-gold-soft)]'
                      : 'hover:bg-[var(--bg-surface-alt)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1 font-mono-tabular font-semibold text-[var(--text-primary)]">
                    <span>{row.star}</span>
                    <Star
                      className="h-3.5 w-3.5 fill-[var(--accent-gold)] text-[var(--accent-gold)]"
                      aria-hidden="true"
                    />
                  </span>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-alt)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent-gold)] transition-[width] duration-300 motion-reduce:transition-none"
                      style={{ width: `${row.percent}%` }}
                    />
                  </div>
                  <span className="text-right font-mono-tabular text-[var(--text-secondary)]">
                    {row.count} ({row.percent}%)
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Compact Filter, Search, Sort & Export Toolbar */}
      <section className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Filter feedback by star rating"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
          >
            {RATING_FILTER_OPTIONS.map((opt) => {
              const active = ratingFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setRatingFilter(opt.id)}
                  className={`inline-flex min-h-[34px] items-center rounded-lg px-3 py-1 font-mono-tabular text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <select
            aria-label="Sort feedback by submission date"
            value={dateSort}
            onChange={(e) => setDateSort(e.target.value as DateSort)}
            className="min-h-[40px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none cursor-pointer"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search feedback or names..."
              aria-label="Search feedback responses"
              className="min-h-[40px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-9 pr-3.5 py-1.5 text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => downloadFeedbackExcel(records)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface-alt)] cursor-pointer"
          >
            <Download className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
            <span>Export Excel (.xlsx)</span>
          </button>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[var(--status-error)]/30 bg-[var(--status-error-bg)] px-4 py-3 text-sm text-[var(--status-error)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Responses Cards Grid */}
      {loading ? (
        <div className="surface-card rounded-2xl flex items-center justify-center gap-3 py-16 text-sm text-[var(--text-secondary)]">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--accent-primary)]" aria-hidden="true" />
          <span>Loading feedback responses...</span>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="surface-card rounded-2xl px-6 py-16 text-center space-y-2">
          <MessageSquareText
            className="mx-auto h-7 w-7 text-[var(--text-muted)] opacity-70"
            aria-hidden="true"
          />
          <p className="font-display text-lg font-semibold text-[var(--text-primary)]">
            {records.length === 0 ? 'No feedback submitted yet' : 'No matching feedback'}
          </p>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            {records.length === 0
              ? 'Visitor ratings and comments submitted on the Homepage will appear here in real time.'
              : 'Try clearing your search query or switching the star rating filter.'}
          </p>
        </div>
      ) : (
        <section
          aria-label="Submitted visitor feedback"
          className="grid grid-cols-1 gap-4 md:grid-cols-2"
        >
          {filteredRecords.map((item) => (
            <article
              key={item.id}
              className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="inline-flex items-center gap-0.5"
                      aria-label={`Rated ${item.overallRating} out of 5 stars`}
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          aria-hidden="true"
                          className={`h-4 w-4 ${
                            star <= item.overallRating
                              ? 'fill-[var(--accent-gold)] text-[var(--accent-gold)]'
                              : 'fill-transparent text-[var(--border-strong)]'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-semibold text-[var(--accent-gold)]">
                      {getRatingDescription(item.overallRating)}
                    </span>
                  </div>

                  <time className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                    {formatSubmittedAtForSheet(item.createdAtIso) || 'Pending'}
                  </time>
                </div>

                {item.comment ? (
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap break-words">
                    {item.comment}
                  </p>
                ) : (
                  <p className="text-xs italic text-[var(--text-muted)]">
                    Star rating submitted without a written note.
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
                <UserRound className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="font-semibold text-[var(--text-primary)] truncate">
                  {item.name || 'Anonymous Visitor'}
                </span>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
