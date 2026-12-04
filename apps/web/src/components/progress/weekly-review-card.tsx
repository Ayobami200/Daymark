"use client";

import * as React from "react";
import { BookCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { WeeklyReview } from "@/types/progress";

interface WeeklyReviewCardProps {
  review: WeeklyReview;
  onSave: (payload: {
    went_well: string | null;
    struggled_with: string | null;
    learned: string | null;
    accomplished: string | null;
    neglected: string | null;
    next_week_focus: string | null;
  }) => Promise<void>;
}

const QUESTIONS: Array<{
  key: keyof Pick<
    WeeklyReview,
    | "went_well"
    | "struggled_with"
    | "learned"
    | "accomplished"
    | "neglected"
    | "next_week_focus"
  >;
  label: string;
  placeholder: string;
}> = [
  {
    key: "went_well",
    label: "What went well?",
    placeholder: "Moments, habits, or decisions that served you well...",
  },
  {
    key: "struggled_with",
    label: "What did I struggle with?",
    placeholder: "Friction points, fatigue, or unexpected challenges...",
  },
  {
    key: "learned",
    label: "What did I learn?",
    placeholder: "Insights from life, work, or spiritual study...",
  },
  {
    key: "accomplished",
    label: "What did I accomplish?",
    placeholder: "Meaningful progress, big or small...",
  },
  {
    key: "neglected",
    label: "What did I neglect?",
    placeholder: "Rest, relationships, health, or priorities that slipped...",
  },
  {
    key: "next_week_focus",
    label: "What should I change next week?",
    placeholder: "One or two gentle adjustments for the coming week...",
  },
];

export function WeeklyReviewCard({ review, onSave }: WeeklyReviewCardProps) {
  const [form, setForm] = React.useState({
    went_well: review.went_well ?? "",
    struggled_with: review.struggled_with ?? "",
    learned: review.learned ?? "",
    accomplished: review.accomplished ?? "",
    neglected: review.neglected ?? "",
    next_week_focus: review.next_week_focus ?? "",
  });
  const [saving, setSaving] = React.useState(false);
  const [savedNotice, setSavedNotice] = React.useState(false);

  React.useEffect(() => {
    setForm({
      went_well: review.went_well ?? "",
      struggled_with: review.struggled_with ?? "",
      learned: review.learned ?? "",
      accomplished: review.accomplished ?? "",
      neglected: review.neglected ?? "",
      next_week_focus: review.next_week_focus ?? "",
    });
  }, [review]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSave({
        went_well: form.went_well.trim() || null,
        struggled_with: form.struggled_with.trim() || null,
        learned: form.learned.trim() || null,
        accomplished: form.accomplished.trim() || null,
        neglected: form.neglected.trim() || null,
        next_week_focus: form.next_week_focus.trim() || null,
      });
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BookCheck className="h-4 w-4 text-[var(--accent-forest)]" />
          <span>Weekly Reflection (Week of {review.week_start})</span>
        </CardTitle>
        <CardDescription>
          Take a few quiet minutes to review your week honestly, without judgment.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          {QUESTIONS.map((q) => (
            <div key={q.key} className="space-y-1.5">
              <label
                htmlFor={q.key}
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                {q.label}
              </label>
              <textarea
                id={q.key}
                rows={3}
                value={form[q.key]}
                onChange={(e) => {
                  setSavedNotice(false);
                  setForm((prev) => ({ ...prev, [q.key]: e.target.value }));
                }}
                placeholder={q.placeholder}
                className="w-full resize-y rounded-lg border border-[var(--border-soft)] bg-[var(--bg-canvas)]/50 px-3 py-2 text-sm placeholder:text-[var(--text-muted)] focus-visible:border-[var(--accent-forest)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--accent-forest)]"
              />
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-[var(--accent-forest)]">
            {savedNotice ? "Weekly reflection saved." : ""}
          </span>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save weekly reflection"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
