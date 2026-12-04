"use client";

import Link from "next/link";
import { ArrowRight, Check, Moon, Utensils } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { EffectiveSleep, MealPlan, Routine } from "@/types/rhythm";

interface TodayRhythmCardProps {
  todayIso: string;
  effectiveSleep: EffectiveSleep | null;
  routines: Routine[];
  meals: MealPlan[];
  onToggleRoutineToday: (routine: Routine, done: boolean) => Promise<void>;
  onToggleMeal: (meal: MealPlan) => Promise<void>;
}

export function TodayRhythmCard({
  todayIso,
  effectiveSleep,
  routines,
  meals,
  onToggleRoutineToday,
  onToggleMeal,
}: TodayRhythmCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle>Today&apos;s Rhythm</CardTitle>
          <CardDescription>Sleep, routines, and meal reminders.</CardDescription>
        </div>
        <Link
          href="/rhythm"
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-forest)] hover:underline"
        >
          <span>Manage</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </CardHeader>

      <div className="space-y-4 text-sm">
        {/* Sleep overview */}
        <div className="flex items-center gap-2.5 rounded-lg bg-[var(--bg-subtle)]/70 px-3 py-2 text-xs">
          <Moon className="h-3.5 w-3.5 text-[var(--accent-forest)]" />
          {effectiveSleep && effectiveSleep.source !== "unset" ? (
            <span>
              Wake <strong>{effectiveSleep.wake_time?.slice(0, 5) ?? "--:--"}</strong> · Bed{" "}
              <strong>{effectiveSleep.bed_time?.slice(0, 5) ?? "--:--"}</strong>
            </span>
          ) : (
            <span className="text-[var(--text-secondary)]">
              No sleep schedule set yet.
            </span>
          )}
        </div>

        {/* Routines */}
        {routines.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[var(--text-muted)]">Routines</p>
            <ul className="space-y-1.5">
              {routines.map((r) => {
                const done = r.recent_completions.some(
                  (c) => c.completed_date === todayIso && c.status === "completed"
                );
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => void onToggleRoutineToday(r, !done)}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                      <span
                        className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                          done
                            ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-white"
                            : "border-[var(--border-strong)]"
                        )}
                      >
                        {done && <Check className="h-3 w-3" />}
                      </span>
                      <span className={cn("flex-1 font-medium", done && "text-[var(--text-muted)] line-through")}>
                        {r.name}
                      </span>
                      {r.preferred_time && (
                        <span className="text-[var(--text-muted)]">
                          {r.preferred_time.slice(0, 5)}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Meals */}
        {meals.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[var(--text-muted)]">Meals</p>
            <ul className="space-y-1.5">
              {meals.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => void onToggleMeal(m)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    <Utensils className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                    <span
                      className={cn(
                        "flex-1 font-medium",
                        m.is_completed && "text-[var(--text-muted)] line-through"
                      )}
                    >
                      {m.title}
                    </span>
                    <span className="capitalize text-[var(--text-muted)]">{m.meal_type}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Card>
  );
}
