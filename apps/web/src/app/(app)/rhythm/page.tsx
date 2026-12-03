"use client";

import * as React from "react";
import { MealsCard } from "@/components/rhythm/meals-card";
import { RoutinesCard } from "@/components/rhythm/routines-card";
import { SleepCard } from "@/components/rhythm/sleep-card";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { getTodayIsoDate } from "@/lib/daily-api";
import {
  createMeal,
  createRoutine,
  deleteMeal,
  deleteRoutine,
  deleteSleepException,
  getEffectiveSleep,
  listMeals,
  listRoutines,
  listSleepExceptions,
  listSleepSchedules,
  logRoutineCompletion,
  updateMeal,
  upsertSleepException,
  upsertSleepSchedule,
} from "@/lib/rhythm-api";
import type {
  CompletionStatus,
  EffectiveSleep,
  MealPlan,
  MealType,
  Routine,
  RoutineType,
  ScheduleException,
  SleepSchedule,
} from "@/types/rhythm";

export default function RhythmPage() {
  const { accessToken } = useAuth();
  const todayIso = React.useMemo(() => getTodayIsoDate(), []);

  const [routines, setRoutines] = React.useState<Routine[]>([]);
  const [schedules, setSchedules] = React.useState<SleepSchedule[]>([]);
  const [exceptions, setExceptions] = React.useState<ScheduleException[]>([]);
  const [effectiveSleep, setEffectiveSleep] = React.useState<EffectiveSleep | null>(null);
  const [meals, setMeals] = React.useState<MealPlan[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadAll = React.useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const [r, s, e, eff, m] = await Promise.all([
        listRoutines(accessToken, { days: 7 }),
        listSleepSchedules(accessToken),
        listSleepExceptions(accessToken, todayIso),
        getEffectiveSleep(accessToken, todayIso),
        listMeals(accessToken, todayIso),
      ]);
      setRoutines(r);
      setSchedules(s);
      setExceptions(e);
      setEffectiveSleep(eff);
      setMeals(m);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load rhythm data.");
    } finally {
      setLoading(false);
    }
  }, [accessToken, todayIso]);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateRoutine = async (payload: {
    name: string;
    routine_type: RoutineType;
    preferred_time?: string | null;
    items: string[];
  }) => {
    if (!accessToken) return;
    const created = await createRoutine(accessToken, payload);
    setRoutines((prev) => [...prev, created]);
  };

  const handleDeleteRoutine = async (routineId: string) => {
    if (!accessToken) return;
    await deleteRoutine(accessToken, routineId);
    setRoutines((prev) => prev.filter((r) => r.id !== routineId));
  };

  const handleLogCompletion = async (routineId: string, status: CompletionStatus) => {
    if (!accessToken) return;
    const comp = await logRoutineCompletion(accessToken, routineId, {
      completed_date: todayIso,
      status,
    });
    setRoutines((prev) =>
      prev.map((r) => {
        if (r.id !== routineId) return r;
        const filtered = r.recent_completions.filter(
          (c) => c.completed_date !== todayIso
        );
        return { ...r, recent_completions: [comp, ...filtered] };
      })
    );
  };

  const handleSaveSchedule = async (payload: {
    day_of_week: number | null;
    preferred_wake_time: string;
    preferred_bed_time: string;
  }) => {
    if (!accessToken) return;
    await upsertSleepSchedule(accessToken, payload);
    const [s, eff] = await Promise.all([
      listSleepSchedules(accessToken),
      getEffectiveSleep(accessToken, todayIso),
    ]);
    setSchedules(s);
    setEffectiveSleep(eff);
  };

  const handleSaveException = async (payload: {
    exception_date: string;
    wake_time: string | null;
    bed_time: string | null;
    reason: string | null;
  }) => {
    if (!accessToken) return;
    await upsertSleepException(accessToken, payload);
    const [e, eff] = await Promise.all([
      listSleepExceptions(accessToken, todayIso),
      getEffectiveSleep(accessToken, todayIso),
    ]);
    setExceptions(e);
    setEffectiveSleep(eff);
  };

  const handleDeleteException = async (exceptionId: string) => {
    if (!accessToken) return;
    await deleteSleepException(accessToken, exceptionId);
    const [e, eff] = await Promise.all([
      listSleepExceptions(accessToken, todayIso),
      getEffectiveSleep(accessToken, todayIso),
    ]);
    setExceptions(e);
    setEffectiveSleep(eff);
  };

  const handleCreateMeal = async (payload: {
    meal_type: MealType;
    title: string;
    reminder_time?: string | null;
    notes?: string | null;
  }) => {
    if (!accessToken) return;
    const created = await createMeal(accessToken, {
      ...payload,
      meal_date: todayIso,
    });
    setMeals((prev) => [...prev, created]);
  };

  const handleToggleMeal = async (meal: MealPlan) => {
    if (!accessToken) return;
    const updated = await updateMeal(accessToken, meal.id, {
      is_completed: !meal.is_completed,
    });
    setMeals((prev) => prev.map((m) => (m.id === meal.id ? updated : m)));
  };

  const handleDeleteMeal = async (mealId: string) => {
    if (!accessToken) return;
    await deleteMeal(accessToken, mealId);
    setMeals((prev) => prev.filter((m) => m.id !== mealId));
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">My Rhythm</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Sustainable routines, flexible sleep windows, meals, and intentional rest.
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-lg bg-[var(--status-danger-soft)] px-4 py-2.5 text-sm text-[var(--status-danger)]"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="h-64 animate-pulse rounded-xl bg-[var(--bg-subtle)] lg:col-span-2" />
          <div className="h-64 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <RoutinesCard
              todayIso={todayIso}
              routines={routines}
              onCreateRoutine={handleCreateRoutine}
              onDeleteRoutine={handleDeleteRoutine}
              onLogCompletion={handleLogCompletion}
            />
            <SleepCard
              todayIso={todayIso}
              effectiveSleep={effectiveSleep}
              schedules={schedules}
              exceptions={exceptions}
              onSaveSchedule={handleSaveSchedule}
              onSaveException={handleSaveException}
              onDeleteException={handleDeleteException}
            />
          </div>
          <div>
            <MealsCard
              meals={meals}
              onCreateMeal={handleCreateMeal}
              onToggleMeal={handleToggleMeal}
              onDeleteMeal={handleDeleteMeal}
            />
          </div>
        </div>
      )}
    </div>
  );
}
