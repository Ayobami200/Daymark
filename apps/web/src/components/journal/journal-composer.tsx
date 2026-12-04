"use client";

import * as React from "react";
import { Feather, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { JOURNAL_CATEGORY_LABELS, type JournalCategory } from "@/types/journal";

const PROMPTS = [
  "What stood out most today?",
  "What am I grateful for right now?",
  "What did I learn or notice about myself?",
  "What is weighing on my mind that I can set down?",
];

interface JournalComposerProps {
  attachedRecordingId: string | null;
  draftTranscript: string | null;
  onClearRecording: () => void;
  onSaveEntry: (payload: {
    title: string | null;
    category: JournalCategory | null;
    content: string;
    original_transcript: string | null;
    tags: string[];
    recording_id: string | null;
  }) => Promise<void>;
}

const DRAFT_STORAGE_KEY = "daymark_journal_draft";

export function JournalComposer({
  attachedRecordingId,
  draftTranscript,
  onClearRecording,
  onSaveEntry,
}: JournalComposerProps) {
  const [title, setTitle] = React.useState("");
  const [category, setCategory] = React.useState<string>("auto");
  const [content, setContent] = React.useState("");
  const [tagsText, setTagsText] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    const saved = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (saved && !content) {
      setContent(saved);
    }
  }, []);

  React.useEffect(() => {
    if (draftTranscript) {
      setContent((prev) => (prev ? `${prev}\n\n${draftTranscript}` : draftTranscript));
    }
  }, [draftTranscript]);

  const handleContentChange = (val: string) => {
    setContent(val);
    window.localStorage.setItem(DRAFT_STORAGE_KEY, val);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      await onSaveEntry({
        title: title.trim() || null,
        category: category === "auto" ? null : (category as JournalCategory),
        content: trimmed,
        original_transcript: draftTranscript,
        tags,
        recording_id: attachedRecordingId,
      });
      setTitle("");
      setCategory("auto");
      setContent("");
      setTagsText("");
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Feather className="h-4 w-4 text-[var(--accent-forest)]" />
          <span>Write or Edit Entry</span>
        </CardTitle>
        <CardDescription>
          Quick thoughts, voice transcripts, or longer reflections, with no pressure to write perfectly.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit} className="space-y-3">
        {attachedRecordingId && (
          <div className="flex items-center justify-between rounded-lg bg-[var(--accent-forest-soft)] px-3 py-2 text-xs text-[var(--accent-forest)]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Mic className="h-3.5 w-3.5" />
              Voice recording attached
            </span>
            <button
              type="button"
              onClick={onClearRecording}
              className="underline cursor-pointer"
            >
              Detach
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() =>
                handleContentChange(content ? `${content}\n\n${prompt}\n` : `${prompt}\n`)
              }
              className="rounded-full border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              + {prompt}
            </button>
          ))}
        </div>

        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Optional title..."
          maxLength={200}
        />

        <textarea
          value={content}
          onChange={(e) => handleContentChange(e.target.value)}
          rows={6}
          placeholder="Capture your thoughts..."
          className="w-full resize-y rounded-lg border border-[var(--border-soft)] bg-[var(--bg-canvas)]/50 px-3 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-[var(--accent-forest)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--accent-forest)]"
          required
        />

        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            aria-label="Journal category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-10 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-secondary)]"
          >
            <option value="auto">Category: Auto-detect</option>
            {(Object.keys(JOURNAL_CATEGORY_LABELS) as JournalCategory[]).map((key) => (
              <option key={key} value={key}>
                {JOURNAL_CATEGORY_LABELS[key]}
              </option>
            ))}
          </select>

          <Input
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="Tags (comma-separated, optional)"
            className="flex-1"
          />

          <Button type="submit" disabled={!content.trim() || saving}>
            {saving ? "Saving..." : "Save entry"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
