"use client";

import * as React from "react";
import { Award, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getTodayIsoDate } from "@/lib/daily-api";
import type { Milestone } from "@/types/journal";

interface MilestonesCardProps {
  milestones: Milestone[];
  onCreateMilestone: (payload: {
    title: string;
    milestone_date: string;
    description?: string | null;
    category?: string | null;
  }) => Promise<void>;
  onDeleteMilestone: (milestoneId: string) => Promise<void>;
}

export function MilestonesCard({
  milestones,
  onCreateMilestone,
  onDeleteMilestone,
}: MilestonesCardProps) {
  const [title, setTitle] = React.useState("");
  const [milestoneDate, setMilestoneDate] = React.useState(() => getTodayIsoDate());
  const [description, setDescription] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || !milestoneDate) return;
    setSubmitting(true);
    try {
      await onCreateMilestone({
        title: trimmed,
        milestone_date: milestoneDate,
        description: description.trim() || null,
      });
      setTitle("");
      setDescription("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Award className="h-4 w-4 text-[var(--accent-forest)]" />
          <span>Personal Milestones</span>
        </CardTitle>
        <CardDescription>
          Significant moments, turning points, and chapters worth remembering.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit} className="mb-4 space-y-2.5">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Milestone title..."
            maxLength={200}
            disabled={submitting}
          />
          <input
            type="date"
            aria-label="Milestone date"
            value={milestoneDate}
            onChange={(e) => setMilestoneDate(e.target.value)}
            className="h-10 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
            required
          />
          <Button type="submit" disabled={!title.trim() || submitting}>
            <Plus className="h-4 w-4" />
            <span>Add</span>
          </Button>
        </div>

        <Input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional note or context..."
          maxLength={4000}
        />
      </form>

      {milestones.length === 0 ? (
        <p className="rounded-lg bg-[var(--bg-subtle)]/70 px-3 py-4 text-center text-sm text-[var(--text-secondary)]">
          No milestones recorded yet.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--border-soft)]">
          {milestones.map((m) => (
            <li key={m.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="space-y-0.5">
                <p className="text-xs font-medium text-[var(--accent-forest)]">
                  {m.milestone_date}
                </p>
                <p className="text-sm font-semibold">{m.title}</p>
                {m.description && (
                  <p className="text-xs text-[var(--text-secondary)]">{m.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => void onDeleteMilestone(m.id)}
                aria-label={`Delete milestone ${m.title}`}
                className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger)] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
