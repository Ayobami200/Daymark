"use client";

import * as React from "react";
import { BookOpen } from "lucide-react";
import { BibleStudySection } from "@/components/faith/bible-study-section";
import { PrayerJournalSection } from "@/components/faith/prayer-journal-section";
import { PageBanner } from "@/components/layout/page-banner";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  createPrayer,
  createStudy,
  deletePrayer,
  deleteStudy,
  listPrayers,
  listStudies,
  updatePrayer,
} from "@/lib/faith-api";
import { cn } from "@/lib/utils";
import type { BibleStudySession, PrayerCategory, PrayerEntry } from "@/types/faith";

export default function FaithPage() {
  const { accessToken } = useAuth();
  const [tab, setTab] = React.useState<"study" | "prayer">("study");
  const [studies, setStudies] = React.useState<BibleStudySession[]>([]);
  const [prayers, setPrayers] = React.useState<PrayerEntry[]>([]);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [studyList, prayerList] = await Promise.all([
          listStudies(accessToken!, searchQuery.trim() || undefined),
          listPrayers(accessToken!),
        ]);
        if (!cancelled) {
          setStudies(studyList);
          setPrayers(prayerList);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Failed to load My Faith.");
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
  }, [accessToken, searchQuery]);

  const handleCreateStudy = async (payload: {
    title: string;
    duration_minutes?: number | null;
    observations?: string | null;
    interpretation?: string | null;
    questions?: string | null;
    application?: string | null;
    key_lessons?: string | null;
    scriptures: Array<{ reference_text: string; user_excerpt?: string | null }>;
  }) => {
    if (!accessToken) return;
    const created = await createStudy(accessToken, payload);
    setStudies((prev) => [created, ...prev]);
  };

  const handleDeleteStudy = async (sessionId: string) => {
    if (!accessToken) return;
    await deleteStudy(accessToken, sessionId);
    setStudies((prev) => prev.filter((s) => s.id !== sessionId));
  };

  const handleCreatePrayer = async (payload: {
    category?: PrayerCategory | null;
    title?: string | null;
    content: string;
    reminder_time?: string | null;
  }) => {
    if (!accessToken) return;
    const created = await createPrayer(accessToken, payload);
    setPrayers((prev) => [created, ...prev]);
  };

  const handleToggleAnswered = async (prayer: PrayerEntry) => {
    if (!accessToken) return;
    const updated = await updatePrayer(accessToken, prayer.id, {
      is_answered: !prayer.is_answered,
    });
    setPrayers((prev) => prev.map((p) => (p.id === prayer.id ? updated : p)));
  };

  const handleDeletePrayer = async (prayerId: string) => {
    if (!accessToken) return;
    await deletePrayer(accessToken, prayerId);
    setPrayers((prev) => prev.filter((p) => p.id !== prayerId));
  };

  return (
    <div className="space-y-6">
      <PageBanner
        icon={BookOpen}
        title="My Faith"
        subtitle="Intentional Bible study, scripture reflections, and personal prayer."
        action={
          <div className="inline-flex rounded-lg border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-1">
            <button
              type="button"
              onClick={() => setTab("study")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                tab === "study"
                  ? "bg-[var(--accent-forest)] text-white"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              Bible Study
            </button>
            <button
              type="button"
              onClick={() => setTab("prayer")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                tab === "prayer"
                  ? "bg-[var(--accent-forest)] text-white"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              Prayer Journal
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

      {loading ? (
        <div className="h-48 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
      ) : tab === "study" ? (
        <BibleStudySection
          studies={studies}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onCreateStudy={handleCreateStudy}
          onDeleteStudy={handleDeleteStudy}
        />
      ) : (
        <PrayerJournalSection
          prayers={prayers}
          onCreatePrayer={handleCreatePrayer}
          onToggleAnswered={handleToggleAnswered}
          onDeletePrayer={handleDeletePrayer}
        />
      )}
    </div>
  );
}
