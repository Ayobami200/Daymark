"use client";

import * as React from "react";
import { Sparkles, Star, Trash2, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { JOURNAL_CATEGORY_LABELS, type JournalEntry } from "@/types/journal";

interface JournalEntryCardProps {
  entry: JournalEntry;
  aiEnabled: boolean;
  onToggleFavorite: (entry: JournalEntry) => Promise<void>;
  onDelete: (entryId: string) => Promise<void>;
  onLoadAudio: (recordingId: string) => Promise<string>;
  onOrganizeWithAI?: (entryId: string) => Promise<void>;
  onAcceptAISuggestion?: (entryId: string) => Promise<void>;
}

export function JournalEntryCard({
  entry,
  aiEnabled,
  onToggleFavorite,
  onDelete,
  onLoadAudio,
  onOrganizeWithAI,
  onAcceptAISuggestion,
}: JournalEntryCardProps) {
  const [audioUrl, setAudioUrl] = React.useState<string | null>(null);
  const [loadingAudio, setLoadingAudio] = React.useState(false);
  const [showOriginal, setShowOriginal] = React.useState(false);

  React.useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const handlePlayAudio = async () => {
    if (!entry.recording || audioUrl) return;
    setLoadingAudio(true);
    try {
      const url = await onLoadAudio(entry.recording.id);
      setAudioUrl(url);
    } finally {
      setLoadingAudio(false);
    }
  };

  const formattedDate = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(entry.entry_date));

  return (
    <Card className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[var(--accent-forest-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-forest)]">
              {JOURNAL_CATEGORY_LABELS[entry.category] ?? entry.category}
            </span>
            <span className="text-xs text-[var(--text-muted)]">{formattedDate}</span>
          </div>
          {entry.title && (
            <h3 className="text-base font-semibold tracking-tight">{entry.title}</h3>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => void onToggleFavorite(entry)}
            aria-label={entry.is_favorite ? "Remove from favorites" : "Favorite entry"}
            className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <Star
              className={cn(
                "h-4 w-4",
                entry.is_favorite && "fill-[var(--accent-forest)] text-[var(--accent-forest)]"
              )}
            />
          </button>
          <button
            type="button"
            onClick={() => void onDelete(entry.id)}
            aria-label="Delete journal entry"
            className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger)] cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-primary)]">
        {entry.content}
      </p>

      {entry.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {entry.tags.map((tag) => (
            <span
              key={tag.id}
              className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
            >
              #{tag.name}
            </span>
          ))}
        </div>
      )}

      {entry.recording && (
        <div className="pt-1">
          {audioUrl ? (
            <audio controls src={audioUrl} className="w-full" />
          ) : (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => void handlePlayAudio()}
              disabled={loadingAudio}
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>{loadingAudio ? "Loading audio..." : "Play voice recording"}</span>
            </Button>
          )}
        </div>
      )}

      {entry.original_transcript && entry.original_transcript !== entry.content && (
        <div>
          <button
            type="button"
            onClick={() => setShowOriginal((prev) => !prev)}
            className="text-xs text-[var(--text-muted)] underline cursor-pointer"
          >
            {showOriginal ? "Hide original transcript" : "View original transcript"}
          </button>
          {showOriginal && (
            <p className="mt-1.5 rounded-lg bg-[var(--bg-subtle)]/70 p-2.5 text-xs text-[var(--text-secondary)]">
              {entry.original_transcript}
            </p>
          )}
        </div>
      )}

      {aiEnabled && onOrganizeWithAI && !entry.ai_suggested_content && (
        <div>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => void onOrganizeWithAI(entry.id)}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Organize with AI</span>
          </Button>
        </div>
      )}

      {entry.ai_suggested_content && onAcceptAISuggestion && (
        <div className="space-y-2 rounded-lg border border-[var(--accent-forest)]/30 bg-[var(--accent-forest-soft)]/50 p-3 text-xs">
          <p className="font-medium text-[var(--accent-forest)]">
            AI Suggested Organization (requires your approval):
          </p>
          <p className="whitespace-pre-wrap text-[var(--text-primary)]">
            {entry.ai_suggested_content}
          </p>
          <Button
            type="button"
            size="sm"
            onClick={() => void onAcceptAISuggestion(entry.id)}
          >
            Approve &amp; apply suggestion
          </Button>
        </div>
      )}
    </Card>
  );
}
