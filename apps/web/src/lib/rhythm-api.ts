import { apiFetch } from "@/lib/api";
import type {
  CompletionStatus,
  EffectiveSleep,
  MealPlan,
  MealType,
  Routine,
  RoutineCompletion,
  RoutineType,
  ScheduleException,
  SleepSchedule,
} from "@/types/rhythm";

export function listRoutines(
  token: string,
  params?: { active_only?: boolean; days?: number }
): Promise<Routine[]> {
  const query = new URLSearchParams();
  if (params?.active_only !== undefined) {
    query.set("active_only", String(params.active_only));
  }
  if (params?.days !== undefined) {
    query.set("days", String(params.days));
  }
  const qs = query.toString();
  return apiFetch<Routine[]>(`/routines${qs ? `?${qs}` : ""}`, {
    accessToken: token,
  });
}

export function createRoutine(
  token: string,
  payload: {
    name: string;
    routine_type: RoutineType;
    preferred_time?: string | null;
    items?: string[];
  }
): Promise<Routine> {
  return apiFetch<Routine>("/routines", {
    method: "POST",
    accessToken: token,
    body: JSON.stringify(payload),
  });
}

export function deleteRoutine(token: string, routineId: string): Promise<void> {
  return apiFetch<void>(`/routines/${routineId}`, {
    method: "DELETE",
    accessToken: token,
  });
}

export function logRoutineCompletion(
  token: string,
  routineId: string,
  payload: { completed_date: string; status: CompletionStatus; notes?: string | null }
): Promise<RoutineCompletion> {
  return apiFetch<RoutineCompletion>(`/routines/${routineId}/completions`, {
    method: "POST",
    accessToken: token,
    body: JSON.stringify(payload),
  });
}

export function listSleepSchedules(token: string): Promise<SleepSchedule[]> {
  return apiFetch<SleepSchedule[]>("/sleep/schedules", { accessToken: token });
}

export function upsertSleepSchedule(
  token: string,
  payload: {
    day_of_week: number | null;
    preferred_wake_time: string;
    preferred_bed_time: string;
    is_active?: boolean;
  }
): Promise<SleepSchedule> {
  return apiFetch<SleepSchedule>("/sleep/schedules", {
    method: "PUT",
    accessToken: token,
    body: JSON.stringify(payload),
  });
}

export function listSleepExceptions(
  token: string,
  fromDate?: string
): Promise<ScheduleException[]> {
  const qs = fromDate ? `?from_date=${fromDate}` : "";
  return apiFetch<ScheduleException[]>(`/sleep/exceptions${qs}`, {
    accessToken: token,
  });
}

export function upsertSleepException(
  token: string,
  payload: {
    exception_date: string;
    wake_time?: string | null;
    bed_time?: string | null;
    reason?: string | null;
  }
): Promise<ScheduleException> {
  return apiFetch<ScheduleException>("/sleep/exceptions", {
    method: "PUT",
    accessToken: token,
    body: JSON.stringify(payload),
  });
}

export function deleteSleepException(token: string, exceptionId: string): Promise<void> {
  return apiFetch<void>(`/sleep/exceptions/${exceptionId}`, {
    method: "DELETE",
    accessToken: token,
  });
}

export function getEffectiveSleep(
  token: string,
  targetDate: string
): Promise<EffectiveSleep> {
  return apiFetch<EffectiveSleep>(`/sleep/effective/${targetDate}`, {
    accessToken: token,
  });
}

export function listMeals(token: string, mealDate: string): Promise<MealPlan[]> {
  return apiFetch<MealPlan[]>(`/meals?meal_date=${mealDate}`, {
    accessToken: token,
  });
}

export function createMeal(
  token: string,
  payload: {
    meal_date: string;
    meal_type: MealType;
    title: string;
    reminder_time?: string | null;
    notes?: string | null;
  }
): Promise<MealPlan> {
  return apiFetch<MealPlan>("/meals", {
    method: "POST",
    accessToken: token,
    body: JSON.stringify(payload),
  });
}

export function updateMeal(
  token: string,
  mealId: string,
  payload: Partial<{ is_completed: boolean; title: string; notes: string | null }>
): Promise<MealPlan> {
  return apiFetch<MealPlan>(`/meals/${mealId}`, {
    method: "PATCH",
    accessToken: token,
    body: JSON.stringify(payload),
  });
}

export function deleteMeal(token: string, mealId: string): Promise<void> {
  return apiFetch<void>(`/meals/${mealId}`, {
    method: "DELETE",
    accessToken: token,
  });
}
