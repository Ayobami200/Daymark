"use client";

import * as React from "react";
import { Leaf } from "lucide-react";
import { QuickCaptureCard } from "@/components/daily/quick-capture-card";
import { TaskListCard } from "@/components/daily/task-list-card";
import { TodayRhythmCard } from "@/components/daily/today-rhythm-card";
import { TopPrioritiesCard } from "@/components/daily/top-priorities-card";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  createTask,
  deleteTask,
  getDailyPlan,
  getTodayIsoDate,
  listCategories,
  listTasks,
  updateTask,
  upsertDailyPlan,
} from "@/lib/daily-api";
import {
  getEffectiveSleep,
  listMeals,
  listRoutines,
  logRoutineCompletion,
  updateMeal,
} from "@/lib/rhythm-api";
import { cn } from "@/lib/utils";
import type { DailyPlan, PriorityItem, Task, TaskCategory } from "@/types/daily";
import type { EffectiveSleep, MealPlan, Routine } from "@/types/rhythm";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function MyDayPage() {
  const { user, accessToken } = useAuth();
  const todayIso = React.useMemo(() => getTodayIsoDate(), []);

  const [plan, setPlan] = React.useState<DailyPlan>({
    id: null,
    plan_date: todayIso,
    is_light_day: false,
    top_priorities: [],
    daily_note: null,
    created_at: null,
    updated_at: null,
  });
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [categories, setCategories] = React.useState<TaskCategory[]>([]);
  const [routines, setRoutines] = React.useState<Routine[]>([]);
  const [meals, setMeals] = React.useState<MealPlan[]>([]);
  const [effectiveSleep, setEffectiveSleep] = React.useState<EffectiveSleep | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [savingPlan, setSavingPlan] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;

    async function loadDay() {
      setLoading(true);
      setError(null);
      try {
        const [planData, taskData, categoryData, routineData, mealData, sleepData] =
          await Promise.all([
            getDailyPlan(accessToken!, todayIso),
            listTasks(accessToken!, { due_date: todayIso }),
            listCategories(accessToken!),
            listRoutines(accessToken!, { active_only: true, days: 1 }),
            listMeals(accessToken!, todayIso),
            getEffectiveSleep(accessToken!, todayIso),
          ]);
        if (!cancelled) {
          setPlan(planData);
          setTasks(taskData);
          setCategories(categoryData);
          setRoutines(routineData);
          setMeals(mealData);
          setEffectiveSleep(sleepData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError ? err.message : "Could not load today's plan."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadDay();
    return () => {
      cancelled = true;
    };
  }, [accessToken, todayIso]);

  const formattedDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  const handleToggleLightDay = async () => {
    if (!accessToken) return;
    setSavingPlan(true);
    setError(null);
    try {
      const updated = await upsertDailyPlan(accessToken, todayIso, {
        is_light_day: !plan.is_light_day,
      });
      setPlan(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update plan.");
    } finally {
      setSavingPlan(false);
    }
  };

  const handleSavePriorities = async (next: PriorityItem[]) => {
    if (!accessToken) return;
    setSavingPlan(true);
    setError(null);
    try {
      const updated = await upsertDailyPlan(accessToken, todayIso, {
        top_priorities: next,
      });
      setPlan(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save priorities.");
    } finally {
      setSavingPlan(false);
    }
  };

  const handleSaveNote = async (note: string) => {
    if (!accessToken) return;
    setError(null);
    const updated = await upsertDailyPlan(accessToken, todayIso, {
      daily_note: note,
    });
    setPlan(updated);
  };

  const handleCreateTask = async (payload: {
    title: string;
    priority: number;
    scheduled_time?: string | null;
    category_id?: string | null;
  }) => {
    if (!accessToken) return;
    setError(null);
    const created = await createTask(accessToken, {
      ...payload,
      due_date: todayIso,
    });
    setTasks((prev) => [created, ...prev]);
  };

  const handleToggleTask = async (task: Task) => {
    if (!accessToken) return;
    setError(null);
    const updated = await updateTask(accessToken, task.id, {
      is_completed: !task.is_completed,
    });
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!accessToken) return;
    setError(null);
    await deleteTask(accessToken, taskId);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  const handleToggleRoutineToday = async (routine: Routine, done: boolean) => {
    if (!accessToken) return;
    const comp = await logRoutineCompletion(accessToken, routine.id, {
      completed_date: todayIso,
      status: done ? "completed" : "partial",
    });
    setRoutines((prev) =>
      prev.map((r) => (r.id === routine.id ? { ...r, recent_completions: [comp] } : r))
    );
  };

  const handleToggleMeal = async (meal: MealPlan) => {
    if (!accessToken) return;
    const updated = await updateMeal(accessToken, meal.id, {
      is_completed: !meal.is_completed,
    });
    setMeals((prev) => prev.map((m) => (m.id === meal.id ? updated : m)));
  };

  const prioritiesDone = plan.top_priorities.filter((p) => p.completed).length;
  const tasksDone = tasks.filter((t) => t.is_completed).length;

  return (
    <div className="space-y-6">
      {/* Header & Light Day Toggle */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {formattedDate}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">
            {getGreeting()}, {user?.display_name}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {prioritiesDone}/{plan.top_priorities.length} priorities · {tasksDone}/{tasks.length}{" "}
            tasks completed
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleToggleLightDay()}
          disabled={savingPlan || loading}
          className={cn(
            "inline-flex items-center gap-2 self-start rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
            plan.is_light_day
              ? "border-[var(--accent-forest)] bg-[var(--accent-forest-soft)] text-[var(--accent-forest)]"
              : "border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          )}
        >
          <Leaf className="h-3.5 w-3.5" />
          <span>{plan.is_light_day ? "Light Day Active" : "Switch to Light Day"}</span>
        </button>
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
          <div className="h-56 animate-pulse rounded-xl bg-[var(--bg-subtle)] lg:col-span-2" />
          <div className="h-56 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <TopPrioritiesCard
              priorities={plan.top_priorities}
              isLightDay={plan.is_light_day}
              isSaving={savingPlan}
              onSave={handleSavePriorities}
            />

            <TaskListCard
              tasks={tasks}
              categories={categories}
              onCreateTask={handleCreateTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
            />
          </div>

          <div className="space-y-6">
            <QuickCaptureCard
              planDate={todayIso}
              initialNote={plan.daily_note}
              onSaveNote={handleSaveNote}
            />

            <TodayRhythmCard
              todayIso={todayIso}
              effectiveSleep={effectiveSleep}
              routines={routines}
              meals={meals}
              onToggleRoutineToday={handleToggleRoutineToday}
              onToggleMeal={handleToggleMeal}
            />
          </div>
        </div>
      )}
    </div>
  );
}
