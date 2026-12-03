"use client";

import * as React from "react";
import { Check, Plus, Trash2, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { MealPlan, MealType } from "@/types/rhythm";

interface MealsCardProps {
  meals: MealPlan[];
  onCreateMeal: (payload: {
    meal_type: MealType;
    title: string;
    reminder_time?: string | null;
    notes?: string | null;
  }) => Promise<void>;
  onToggleMeal: (meal: MealPlan) => Promise<void>;
  onDeleteMeal: (mealId: string) => Promise<void>;
}

export function MealsCard({
  meals,
  onCreateMeal,
  onToggleMeal,
  onDeleteMeal,
}: MealsCardProps) {
  const [mealType, setMealType] = React.useState<MealType>("breakfast");
  const [title, setTitle] = React.useState("");
  const [reminderTime, setReminderTime] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    setSubmitting(true);
    try {
      await onCreateMeal({
        meal_type: mealType,
        title: trimmed,
        reminder_time: reminderTime ? `${reminderTime}:00` : null,
      });
      setTitle("");
      setReminderTime("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Utensils className="h-4 w-4 text-[var(--accent-forest)]" />
          <span>Meals &amp; Nourishment</span>
        </CardTitle>
        <CardDescription>Gentle meal planning and reminders for today.</CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit} className="mb-4 space-y-2">
        <div className="flex gap-2">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What are you planning to eat?"
            maxLength={200}
            disabled={submitting}
          />
          <Button type="submit" variant="secondary" disabled={!title.trim() || submitting}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex gap-2">
          <select
            aria-label="Meal type"
            value={mealType}
            onChange={(e) => setMealType(e.target.value as MealType)}
            className="h-8 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-secondary)]"
          >
            <option value="breakfast">Breakfast</option>
            <option value="lunch">Lunch</option>
            <option value="dinner">Dinner</option>
            <option value="custom">Custom</option>
          </select>
          <input
            type="time"
            aria-label="Meal reminder time"
            value={reminderTime}
            onChange={(e) => setReminderTime(e.target.value)}
            className="h-8 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-secondary)]"
          />
        </div>
      </form>

      {meals.length === 0 ? (
        <p className="rounded-lg bg-[var(--bg-subtle)]/70 px-3 py-3 text-center text-xs text-[var(--text-secondary)]">
          No meals planned for today yet.
        </p>
      ) : (
        <ul className="space-y-2">
          {meals.map((meal) => (
            <li
              key={meal.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-soft)] px-3 py-2"
            >
              <button
                type="button"
                onClick={() => void onToggleMeal(meal)}
                className="flex flex-1 items-center gap-2.5 text-left cursor-pointer"
              >
                <span
                  className={cn(
                    "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                    meal.is_completed
                      ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-white"
                      : "border-[var(--border-strong)]"
                  )}
                >
                  {meal.is_completed && <Check className="h-3 w-3" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "text-sm font-medium",
                      meal.is_completed && "text-[var(--text-muted)] line-through"
                    )}
                  >
                    {meal.title}
                  </p>
                  <p className="text-[11px] capitalize text-[var(--text-muted)]">
                    {meal.meal_type}
                    {meal.reminder_time ? ` · ${meal.reminder_time.slice(0, 5)}` : ""}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => void onDeleteMeal(meal.id)}
                aria-label={`Delete meal ${meal.title}`}
                className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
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
