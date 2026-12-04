export interface DailyActivityPoint {
  activity_date: string;
  tasks_completed: number;
  routines_completed: number;
  journal_entries: number;
  study_sessions: number;
}

export interface ProgressOverview {
  days: number;
  start_date: string;
  end_date: string;
  tasks_completed: number;
  tasks_total: number;
  routine_checkins: number;
  active_routines: number;
  journal_entries: number;
  bible_study_sessions: number;
  bible_study_minutes: number;
  milestones_count: number;
  sleep_schedules_configured: number;
  sleep_exceptions_in_window: number;
  daily_series: DailyActivityPoint[];
}

export interface WeeklyReview {
  id: string | null;
  week_start: string;
  went_well: string | null;
  struggled_with: string | null;
  learned: string | null;
  accomplished: string | null;
  neglected: string | null;
  next_week_focus: string | null;
  ai_summary: string | null;
  created_at: string | null;
  updated_at: string | null;
}
