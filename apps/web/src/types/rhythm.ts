export type RoutineType = "morning" | "evening" | "leisure" | "custom";
export type CompletionStatus = "completed" | "partial" | "skipped";
export type MealType = "breakfast" | "lunch" | "dinner" | "custom";

export interface RoutineCompletion {
  id: string;
  routine_id: string;
  completed_date: string;
  status: CompletionStatus;
  notes: string | null;
  created_at: string;
}

export interface Routine {
  id: string;
  name: string;
  routine_type: RoutineType;
  preferred_time: string | null;
  items: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
  recent_completions: RoutineCompletion[];
}

export interface SleepSchedule {
  id: string;
  day_of_week: number | null;
  preferred_wake_time: string;
  preferred_bed_time: string;
  is_active: boolean;
}

export interface ScheduleException {
  id: string;
  exception_date: string;
  wake_time: string | null;
  bed_time: string | null;
  reason: string | null;
}

export interface EffectiveSleep {
  target_date: string;
  wake_time: string | null;
  bed_time: string | null;
  source: "exception" | "weekday" | "default" | "unset";
  reason: string | null;
}

export interface MealPlan {
  id: string;
  meal_date: string;
  meal_type: MealType;
  title: string;
  reminder_time: string | null;
  notes: string | null;
  is_completed: boolean;
}
