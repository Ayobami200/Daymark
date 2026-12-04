import { apiFetch } from "@/lib/api";
import type { ProgressOverview, WeeklyReview } from "@/types/progress";

export function getCurrentWeekStartIso(): string {
  const now = new Date();
  const day = now.getDay(); // 0=Sun, 1=Mon
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diff);
  const y = monday.getFullYear();
  const m = String(monday.getMonth() + 1).padStart(2, "0");
  const d = String(monday.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getProgressOverview(
  token: string,
  days: 7 | 30 = 7
): Promise<ProgressOverview> {
  return apiFetch<ProgressOverview>(`/progress/overview?days=${days}`, {
    accessToken: token,
  });
}

export function getWeeklyReview(
  token: string,
  weekStart: string
): Promise<WeeklyReview> {
  return apiFetch<WeeklyReview>(`/progress/reviews/${weekStart}`, {
    accessToken: token,
  });
}

export function upsertWeeklyReview(
  token: string,
  weekStart: string,
  payload: {
    went_well: string | null;
    struggled_with: string | null;
    learned: string | null;
    accomplished: string | null;
    neglected: string | null;
    next_week_focus: string | null;
  }
): Promise<WeeklyReview> {
  return apiFetch<WeeklyReview>(`/progress/reviews/${weekStart}`, {
    method: "PUT",
    accessToken: token,
    body: JSON.stringify(payload),
  });
}
