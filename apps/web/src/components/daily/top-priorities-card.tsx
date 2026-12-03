"use client";

import * as React from "react";
import { Check, Plus, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { PriorityItem } from "@/types/daily";

interface TopPrioritiesCardProps {
  priorities: PriorityItem[];
  isLightDay: boolean;
  isSaving: boolean;
  onSave: (next: PriorityItem[]) => Promise<void>;
}

export function TopPrioritiesCard({
  priorities,
  isLightDay,
  isSaving,
  onSave,
}: TopPrioritiesCardProps) {
  const [draft, setDraft] = React.useState("");
  const maxPriorities = isLightDay ? 2 : 3;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || priorities.length >= 3) return;
    setDraft("");
    await onSave([...priorities, { title: trimmed, completed: false }]);
  };

  const handleToggle = async (index: number) => {
    const next = priorities.map((item, idx) =>
      idx === index ? { ...item, completed: !item.completed } : item
    );
    await onSave(next);
  };

  const handleRemove = async (index: number) => {
    const next = priorities.filter((_, idx) => idx !== index);
    await onSave(next);
  };

  return (
    <Card className="border-[var(--accent-forest)]/25 bg-[var(--bg-surface)]">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--accent-forest)]" />
            <span>Top Priorities</span>
          </CardTitle>
          <CardDescription>
            {isLightDay
              ? "Light day mode: focus on 1 or 2 essentials and let the rest wait."
              : "Up to three things that matter most today."}
          </CardDescription>
        </div>
        <span className="text-xs font-medium text-[var(--text-muted)]">
          {priorities.filter((p) => p.completed).length}/{priorities.length || maxPriorities}
        </span>
      </CardHeader>

      <div className="space-y-2">
        {priorities.length === 0 ? (
          <p className="rounded-lg bg-[var(--bg-subtle)]/70 px-3 py-3 text-sm text-[var(--text-secondary)]">
            What would make today feel intentional? Add your first priority below.
          </p>
        ) : (
          <ul className="space-y-2">
            {priorities.map((item, idx) => (
              <li
                key={`${idx}-${item.title}`}
                className="group flex items-center justify-between gap-3 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-canvas)]/60 px-3 py-2.5"
              >
                <button
                  type="button"
                  onClick={() => void handleToggle(idx)}
                  disabled={isSaving}
                  className="flex flex-1 items-center gap-3 text-left cursor-pointer"
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors",
                      item.completed
                        ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-white"
                        : "border-[var(--border-strong)] bg-[var(--bg-surface)]"
                    )}
                  >
                    {item.completed && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <span
                    className={cn(
                      "text-sm font-medium transition-colors",
                      item.completed
                        ? "text-[var(--text-muted)] line-through"
                        : "text-[var(--text-primary)]"
                    )}
                  >
                    {item.title}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleRemove(idx)}
                  disabled={isSaving}
                  aria-label={`Remove priority ${item.title}`}
                  className="rounded-md p-1 text-[var(--text-muted)] opacity-70 transition-opacity hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] md:opacity-0 md:group-hover:opacity-100 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {priorities.length < 3 && (
          <form onSubmit={handleAdd} className="mt-3 flex gap-2">
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Add priority ${priorities.length + 1} of ${maxPriorities}...`}
              maxLength={160}
              disabled={isSaving}
            />
            <Button
              type="submit"
              variant="secondary"
              size="md"
              disabled={!draft.trim() || isSaving}
              aria-label="Add priority"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Add</span>
            </Button>
          </form>
        )}
      </div>
    </Card>
  );
}
