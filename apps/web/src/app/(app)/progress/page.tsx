"use client";

import * as React from "react";
import { TrendingUp } from "lucide-react";
import { PageBanner } from "@/components/layout/page-banner";
import { ActivityChart } from "@/components/progress/activity-chart";
import { WeeklyReviewCard } from "@/components/progress/weekly-review-card";
import { Card } from "@/components/ui/card";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  getCurrentWeekStartIso,
  getProgressOverview,
  getWeeklyReview,
  upsertWeeklyReview,
} from "@/lib/progress-api";
import { cn } from "@/lib/utils";
import type { ProgressOverview, WeeklyReview } from "@/types/progress";

export default function ProgressPage() {
  const { accessToken } = useAuth();
  const weekStart = React.useMemo(() => getCurrentWeekStartIso(), []);

  const [days, setDays] = React.useState<7 | 30>(7);
  const [overview, setOverview] = React.useState<ProgressOverview | null>(null);
  const [review, setReview] = React.useState<WeeklyReview>({
    id: null,
    week_start: weekStart,
    went_well: null,
    struggled_with: null,
    learned: null,
    accomplished: null,
    neglected: null,
    next_week_focus: null,
    ai_summary: null,
    created_at: null,
    updated_at: null,
  });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [ov, rev] = await Promise.all([
          getProgressOverview(accessToken!, days),
          getWeeklyReview(accessToken!, weekStart),
        ]);
        if (!cancelled) {
          setOverview(ov);
          setReview(rev);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Failed to load progress.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [accessToken, days, weekStart]);

  const handleSaveReview = async (payload: {
    went_well: string | null;
    struggled_with: string | null;
    learned: string | null;
    accomplished: string | null;
    neglected: string | null;
    next_week_focus: string | null;
  }) => {
    if (!accessToken) return;
    const saved = await upsertWeeklyReview(accessToken, weekStart, payload);
    setReview(saved);
  };

  return (
    <div className="space-y-6">
      <PageBanner
        icon={TrendingUp}
        title="My Progress"
        subtitle="Honest patterns and weekly reflection without productivity scores or streak pressure."
        action={
          <div className="inline-flex rounded-lg border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-1">
            <button
              type="button"
              onClick={() => setDays(7)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                days === 7
                  ? "bg-[var(--accent-forest)] text-white"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              Weekly (7d)
            </button>
            <button
              type="button"
              onClick={() => setDays(30)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                days === 30
                  ? "bg-[var(--accent-forest)] text-white"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              Monthly (30d)
            </button>
          </div>
        }
      />

      {error && (
        <div
          role="alert"
          className="rounded-lg bg-[var(--status-danger-soft)] px-4 py-2.5 text-sm text-[var(--status-danger)]"
        >
          {error}
        </div>
      )}

      {loading || !overview ? (
        <div className="h-64 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Card className="p-4">
              <p className="text-xs text-[var(--text-muted)]">Tasks completed</p>
              <p className="mt-1 text-xl font-semibold">
                {overview.tasks_completed}
                <span className="text-sm font-normal text-[var(--text-muted)]">
                  /{overview.tasks_total}
                </span>
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-[var(--text-muted)]">Routine check-ins</p>
              <p className="mt-1 text-xl font-semibold">{overview.routine_checkins}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-[var(--text-muted)]">Journal entries</p>
              <p className="mt-1 text-xl font-semibold">{overview.journal_entries}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-[var(--text-muted)]">Bible study</p>
              <p className="mt-1 text-xl font-semibold">
                {overview.bible_study_sessions}
                <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">
                  ({overview.bible_study_minutes}m)
                </span>
              </p>
            </Card>
          </div>

          <ActivityChart series={overview.daily_series} days={days} />

          <WeeklyReviewCard review={review} onSave={handleSaveReview} />
        </>
      )}
    </div>
  );
}
