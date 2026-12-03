import { apiFetch } from "@/lib/api";
import type { DailyPlan, PriorityItem, Task, TaskCategory } from "@/types/daily";

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getDailyPlan(token: string, planDate: string): Promise<DailyPlan> {
  return apiFetch<DailyPlan>(`/daily-plans/${planDate}`, {
    accessToken: token,
  });
}

export function upsertDailyPlan(
  token: string,
  planDate: string,
  payload: {
    is_light_day?: boolean;
    top_priorities?: PriorityItem[];
    daily_note?: string | null;
  }
): Promise<DailyPlan> {
  return apiFetch<DailyPlan>(`/daily-plans/${planDate}`, {
    method: "PUT",
    accessToken: token,
    body: JSON.stringify(payload),
  });
}

export function listTasks(
  token: string,
  params?: { due_date?: string; include_completed?: boolean }
): Promise<Task[]> {
  const query = new URLSearchParams();
  if (params?.due_date) query.set("due_date", params.due_date);
  if (params?.include_completed !== undefined) {
    query.set("include_completed", String(params.include_completed));
  }
  const qs = query.toString();
  return apiFetch<Task[]>(`/tasks${qs ? `?${qs}` : ""}`, {
    accessToken: token,
  });
}

export function createTask(
  token: string,
  payload: {
    title: string;
    priority?: number;
    due_date?: string | null;
    scheduled_time?: string | null;
    category_id?: string | null;
  }
): Promise<Task> {
  return apiFetch<Task>("/tasks", {
    method: "POST",
    accessToken: token,
    body: JSON.stringify(payload),
  });
}

export function updateTask(
  token: string,
  taskId: string,
  payload: Partial<{
    title: string;
    priority: number;
    is_completed: boolean;
    due_date: string | null;
    scheduled_time: string | null;
    category_id: string | null;
  }>
): Promise<Task> {
  return apiFetch<Task>(`/tasks/${taskId}`, {
    method: "PATCH",
    accessToken: token,
    body: JSON.stringify(payload),
  });
}

export function deleteTask(token: string, taskId: string): Promise<void> {
  return apiFetch<void>(`/tasks/${taskId}`, {
    method: "DELETE",
    accessToken: token,
  });
}

export function listCategories(token: string): Promise<TaskCategory[]> {
  return apiFetch<TaskCategory[]>("/task-categories", {
    accessToken: token,
  });
}

export function createCategory(
  token: string,
  payload: { name: string; color?: string }
): Promise<TaskCategory> {
  return apiFetch<TaskCategory>("/task-categories", {
    method: "POST",
    accessToken: token,
    body: JSON.stringify(payload),
  });
}
