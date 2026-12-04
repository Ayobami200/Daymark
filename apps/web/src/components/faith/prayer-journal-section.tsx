"use client";

import * as React from "react";
import { Check, Heart, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  PRAYER_CATEGORY_LABELS,
  type PrayerCategory,
  type PrayerEntry,
} from "@/types/faith";

interface PrayerJournalSectionProps {
  prayers: PrayerEntry[];
  onCreatePrayer: (payload: {
    category?: PrayerCategory | null;
    title?: string | null;
    content: string;
    reminder_time?: string | null;
  }) => Promise<void>;
  onToggleAnswered: (prayer: PrayerEntry) => Promise<void>;
  onDeletePrayer: (prayerId: string) => Promise<void>;
}

export function PrayerJournalSection({
  prayers,
  onCreatePrayer,
  onToggleAnswered,
  onDeletePrayer,
}: PrayerJournalSectionProps) {
  const [title, setTitle] = React.useState("");
  const [category, setCategory] = React.useState<string>("");
  const [content, setContent] = React.useState("");
  const [reminderTime, setReminderTime] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSubmitting(true);
    try {
      await onCreatePrayer({
        title: title.trim() || null,
        category: category ? (category as PrayerCategory) : null,
        content: content.trim(),
        reminder_time: reminderTime ? `${reminderTime}:00` : null,
      });
      setTitle("");
      setCategory("");
      setContent("");
      setReminderTime("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-4 w-4 text-[var(--accent-forest)]" />
            <span>Prayer Journal</span>
          </CardTitle>
          <CardDescription>
            A quiet place for personal prayers, gratitude, and reflection.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Optional title..."
              maxLength={200}
              className="flex-1"
            />
            <select
              aria-label="Prayer category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-10 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-secondary)]"
            >
              <option value="">Category (optional)</option>
              {(Object.keys(PRAYER_CATEGORY_LABELS) as PrayerCategory[]).map((key) => (
                <option key={key} value={key}>
                  {PRAYER_CATEGORY_LABELS[key]}
                </option>
              ))}
            </select>
            <input
              type="time"
              aria-label="Prayer reminder time"
              value={reminderTime}
              onChange={(e) => setReminderTime(e.target.value)}
              className="h-10 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-secondary)]"
            />
          </div>

          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={4}
            placeholder="Write your prayer..."
            className="w-full resize-y rounded-lg border border-[var(--border-soft)] bg-[var(--bg-canvas)]/50 px-3 py-2 text-sm placeholder:text-[var(--text-muted)] focus-visible:border-[var(--accent-forest)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--accent-forest)]"
            required
          />

          <div className="flex justify-end">
            <Button type="submit" disabled={!content.trim() || submitting}>
              <Plus className="h-4 w-4" />
              <span>{submitting ? "Saving..." : "Save prayer"}</span>
            </Button>
          </div>
        </form>
      </Card>

      {prayers.length === 0 ? (
        <p className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-6 text-center text-sm text-[var(--text-secondary)]">
          No prayer entries yet.
        </p>
      ) : (
        <div className="space-y-3">
          {prayers.map((p) => (
            <Card key={p.id} className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {p.category && (
                      <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-medium text-[var(--text-secondary)]">
                        {PRAYER_CATEGORY_LABELS[p.category] ?? p.category}
                      </span>
                    )}
                    <span className="text-[var(--text-muted)]">
                      {new Date(p.created_at).toLocaleDateString()}
                    </span>
                    {p.reminder_time && (
                      <span className="text-[var(--text-muted)]">
                        · Reminder {p.reminder_time.slice(0, 5)}
                      </span>
                    )}
                  </div>
                  {p.title && <h3 className="text-base font-semibold">{p.title}</h3>}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void onToggleAnswered(p)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer",
                      p.is_answered
                        ? "border-[var(--accent-forest)] bg-[var(--accent-forest-soft)] text-[var(--accent-forest)]"
                        : "border-[var(--border-soft)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    )}
                  >
                    <Check className="h-3 w-3" />
                    <span>{p.is_answered ? "Answered" : "Mark answered"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeletePrayer(p.id)}
                    aria-label="Delete prayer"
                    className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <p className="whitespace-pre-wrap text-sm text-[var(--text-primary)]">{p.content}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
