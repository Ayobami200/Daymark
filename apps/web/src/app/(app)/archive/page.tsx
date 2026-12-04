"use client";

import * as React from "react";
import { Archive, Download, Search, Star } from "lucide-react";
import { MilestonesCard } from "@/components/archive/milestones-card";
import { JournalEntryCard } from "@/components/journal/journal-entry-card";
import { PageBanner } from "@/components/layout/page-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { getTodayIsoDate } from "@/lib/daily-api";
import {
  createMilestone,
  deleteJournalEntry,
  deleteMilestone,
  exportArchive,
  fetchRecordingBlobUrl,
  getAIStatus,
  listJournalEntries,
  listJournalTags,
  listMilestones,
  updateJournalEntry,
} from "@/lib/journal-api";
import { cn } from "@/lib/utils";
import {
  JOURNAL_CATEGORY_LABELS,
  type JournalCategory,
  type JournalEntry,
  type JournalTag,
  type Milestone,
} from "@/types/journal";

export default function ArchivePage() {
  const { accessToken } = useAuth();
  const [entries, setEntries] = React.useState<JournalEntry[]>([]);
  const [milestones, setMilestones] = React.useState<Milestone[]>([]);
  const [tags, setTags] = React.useState<JournalTag[]>([]);
  const [aiEnabled, setAiEnabled] = React.useState(false);

  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState("");
  const [selectedTag, setSelectedTag] = React.useState("");
  const [favoritesOnly, setFavoritesOnly] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [exporting, setExporting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const fetchEntries = React.useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const list = await listJournalEntries(accessToken, {
        q: query.trim() || undefined,
        category: category || undefined,
        tag: selectedTag || undefined,
        favorites_only: favoritesOnly,
        limit: 100,
      });
      setEntries(list);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load archive.");
    } finally {
      setLoading(false);
    }
  }, [accessToken, query, category, selectedTag, favoritesOnly]);

  React.useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;

    async function loadMeta() {
      try {
        const [mList, tList, aiStatus] = await Promise.all([
          listMilestones(accessToken!),
          listJournalTags(accessToken!),
          getAIStatus(accessToken!),
        ]);
        if (!cancelled) {
          setMilestones(mList);
          setTags(tList);
          setAiEnabled(aiStatus.enabled);
        }
      } catch {
        // Non-blocking
      }
    }

    void loadMeta();
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  React.useEffect(() => {
    void fetchEntries();
  }, [fetchEntries]);

  const handleExport = async () => {
    if (!accessToken) return;
    setExporting(true);
    try {
      const data = await exportArchive(accessToken);
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `daymark-archive-${getTodayIsoDate()}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  const handleToggleFavorite = async (entry: JournalEntry) => {
    if (!accessToken) return;
    const updated = await updateJournalEntry(accessToken, entry.id, {
      is_favorite: !entry.is_favorite,
    });
    setEntries((prev) => prev.map((e) => (e.id === entry.id ? updated : e)));
  };

  const handleDeleteEntry = async (entryId: string) => {
    if (!accessToken) return;
    await deleteJournalEntry(accessToken, entryId);
    setEntries((prev) => prev.filter((e) => e.id !== entryId));
  };

  const handleCreateMilestone = async (payload: {
    title: string;
    milestone_date: string;
    description?: string | null;
    category?: string | null;
  }) => {
    if (!accessToken) return;
    const created = await createMilestone(accessToken, payload);
    setMilestones((prev) => [created, ...prev]);
  };

  const handleDeleteMilestone = async (milestoneId: string) => {
    if (!accessToken) return;
    await deleteMilestone(accessToken, milestoneId);
    setMilestones((prev) => prev.filter((m) => m.id !== milestoneId));
  };

  return (
    <div className="space-y-6">
      <PageBanner
        icon={Archive}
        title="My Archive"
        subtitle="Search your personal timeline, milestones, and export your data anytime."
        action={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void handleExport()}
            disabled={exporting}
          >
            <Download className="h-3.5 w-3.5" />
            <span>{exporting ? "Exporting..." : "Export JSON"}</span>
          </Button>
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

      <MilestonesCard
        milestones={milestones}
        onCreateMilestone={handleCreateMilestone}
        onDeleteMilestone={handleDeleteMilestone}
      />

      {/* Search & Filters */}
      <section className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--text-muted)]" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search journal entries..."
              className="pl-9"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-10 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-secondary)]"
          >
            <option value="">All categories</option>
            {(Object.keys(JOURNAL_CATEGORY_LABELS) as JournalCategory[]).map((key) => (
              <option key={key} value={key}>
                {JOURNAL_CATEGORY_LABELS[key]}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setFavoritesOnly((prev) => !prev)}
            className={cn(
              "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors cursor-pointer",
              favoritesOnly
                ? "border-[var(--accent-forest)] bg-[var(--accent-forest-soft)] text-[var(--accent-forest)]"
                : "border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            )}
          >
            <Star className={cn("h-4 w-4", favoritesOnly && "fill-[var(--accent-forest)]")} />
            <span>Favorites</span>
          </button>
        </div>

        {tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedTag("")}
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-medium cursor-pointer",
                selectedTag === ""
                  ? "bg-[var(--accent-forest)] text-white"
                  : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
              )}
            >
              All tags
            </button>
            {tags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => setSelectedTag(selectedTag === tag.name ? "" : tag.name)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-xs font-medium cursor-pointer",
                  selectedTag === tag.name
                    ? "bg-[var(--accent-forest)] text-white"
                    : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--border-soft)]"
                )}
              >
                #{tag.name}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Chronological Entries */}
      <section className="space-y-4">
        {loading ? (
          <div className="h-40 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
        ) : entries.length === 0 ? (
          <p className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-8 text-center text-sm text-[var(--text-secondary)]">
            No matching entries found in your archive.
          </p>
        ) : (
          entries.map((entry) => (
            <JournalEntryCard
              key={entry.id}
              entry={entry}
              aiEnabled={aiEnabled}
              onToggleFavorite={handleToggleFavorite}
              onDelete={handleDeleteEntry}
              onLoadAudio={(recId) => fetchRecordingBlobUrl(accessToken!, recId)}
            />
          ))
        )}
      </section>
    </div>
  );
}
