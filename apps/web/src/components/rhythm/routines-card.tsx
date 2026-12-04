"use client";

import * as React from "react";
import { Check, Coffee, Moon, Plus, Sun, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { CompletionStatus, Routine, RoutineType } from "@/types/rhythm";

interface RoutinesCardProps {
  todayIso: string;
  routines: Routine[];
  onCreateRoutine: (payload: {
    name: string;
    routine_type: RoutineType;
    preferred_time?: string | null;
    items: string[];
  }) => Promise<void>;
  onDeleteRoutine: (routineId: string) => Promise<void>;
  onLogCompletion: (routineId: string, status: CompletionStatus) => Promise<void>;
}

const TYPE_META: Record<RoutineType, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  morning: { label: "Morning", icon: Sun },
  evening: { label: "Evening", icon: Moon },
  leisure: { label: "Leisure & Rest", icon: Coffee },
  custom: { label: "Custom", icon: Sun },
};

function getLast7Days(todayIso: string): string[] {
  const [y, m, d] = todayIso.split("-").map(Number);
  const base = new Date(y, m - 1, d);
  const days: string[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const dt = new Date(base);
    dt.setDate(base.getDate() - offset);
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, "0");
    const dd = String(dt.getDate()).padStart(2, "0");
    days.push(`${yy}-${mm}-${dd}`);
  }
  return days;
}

export function RoutinesCard({
  todayIso,
  routines,
  onCreateRoutine,
  onDeleteRoutine,
  onLogCompletion,
}: RoutinesCardProps) {
  const [name, setName] = React.useState("");
  const [routineType, setRoutineType] = React.useState<RoutineType>("morning");
  const [preferredTime, setPreferredTime] = React.useState("");
  const [itemsText, setItemsText] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const last7 = React.useMemo(() => getLast7Days(todayIso), [todayIso]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setSubmitting(true);
    try {
      const items = itemsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      await onCreateRoutine({
        name: trimmed,
        routine_type: routineType,
        preferred_time: preferredTime ? `${preferredTime}:00` : null,
        items,
      });
      setName("");
      setPreferredTime("");
      setItemsText("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daily Routines &amp; Rest</CardTitle>
        <CardDescription>
          Consistency over perfection. Missed days never reset your progress; just resume when ready.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit} className="mb-5 space-y-2.5">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Routine name (e.g. Morning Reset, Evening Reading)..."
            maxLength={120}
            disabled={submitting}
          />
          <Button type="submit" disabled={!name.trim() || submitting}>
            <Plus className="h-4 w-4" />
            <span>Add</span>
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Routine type"
            value={routineType}
            onChange={(e) => setRoutineType(e.target.value as RoutineType)}
            className="h-9 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-secondary)]"
          >
            <option value="morning">Morning</option>
            <option value="evening">Evening</option>
            <option value="leisure">Leisure &amp; Rest</option>
            <option value="custom">Custom</option>
          </select>

          <input
            type="time"
            aria-label="Preferred time"
            value={preferredTime}
            onChange={(e) => setPreferredTime(e.target.value)}
            className="h-9 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-secondary)]"
          />

          <Input
            value={itemsText}
            onChange={(e) => setItemsText(e.target.value)}
            placeholder="Steps (comma-separated, optional)"
            className="h-9 flex-1 min-w-[200px] text-xs"
          />
        </div>
      </form>

      {routines.length === 0 ? (
        <p className="rounded-lg bg-[var(--bg-subtle)]/70 px-3 py-4 text-center text-sm text-[var(--text-secondary)]">
          No routines yet. Add a morning, evening, or intentional rest rhythm above.
        </p>
      ) : (
        <ul className="space-y-3">
          {routines.map((routine) => {
            const meta = TYPE_META[routine.routine_type] ?? TYPE_META.custom;
            const Icon = meta.icon;
            const compByDate = new Map(
              routine.recent_completions.map((c) => [c.completed_date, c.status])
            );
            const todayStatus = compByDate.get(todayIso);

            return (
              <li
                key={routine.id}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)]/50 p-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Icon className="h-4 w-4 text-[var(--accent-forest)]" />
                      <span className="text-sm font-semibold">{routine.name}</span>
                      <span className="rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)]">
                        {meta.label}
                      </span>
                      {routine.preferred_time && (
                        <span className="text-xs text-[var(--text-muted)]">
                          {routine.preferred_time.slice(0, 5)}
                        </span>
                      )}
                    </div>
                    {routine.items.length > 0 && (
                      <p className="text-xs text-[var(--text-secondary)]">
                        {routine.items.join(" · ")}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant={todayStatus === "completed" ? "primary" : "secondary"}
                      onClick={() =>
                        void onLogCompletion(
                          routine.id,
                          todayStatus === "completed" ? "partial" : "completed"
                        )
                      }
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{todayStatus === "completed" ? "Done" : "Mark done"}</span>
                    </Button>
                    <button
                      type="button"
                      onClick={() => void onDeleteRoutine(routine.id)}
                      aria-label={`Delete routine ${routine.name}`}
                      className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Calm 7-day completion pattern */}
                <div className="mt-3 flex items-center gap-1.5">
                  <span className="mr-1 text-[11px] text-[var(--text-muted)]">Last 7 days:</span>
                  {last7.map((d) => {
                    const st = compByDate.get(d);
                    return (
                      <span
                        key={d}
                        title={`${d}: ${st ?? "rest / unlogged"}`}
                        className={cn(
                          "h-2.5 w-2.5 rounded-full border",
                          st === "completed" &&
                            "border-[var(--accent-forest)] bg-[var(--accent-forest)]",
                          st === "partial" &&
                            "border-[var(--accent-forest)] bg-[var(--accent-forest-soft)]",
                          (!st || st === "skipped") &&
                            "border-[var(--border-strong)] bg-[var(--bg-surface)]"
                        )}
                      />
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
