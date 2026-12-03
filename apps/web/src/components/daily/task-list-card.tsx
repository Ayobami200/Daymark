"use client";

import * as React from "react";
import { Check, Clock, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Task, TaskCategory } from "@/types/daily";

interface TaskListCardProps {
  tasks: Task[];
  categories: TaskCategory[];
  onCreateTask: (payload: {
    title: string;
    priority: number;
    scheduled_time?: string | null;
    category_id?: string | null;
  }) => Promise<void>;
  onToggleTask: (task: Task) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
}

const PRIORITY_LABELS: Record<number, { label: string; className: string }> = {
  1: { label: "High", className: "bg-[var(--accent-forest-soft)] text-[var(--accent-forest)]" },
  2: { label: "Normal", className: "bg-[var(--bg-subtle)] text-[var(--text-secondary)]" },
  3: { label: "Low", className: "bg-[var(--bg-subtle)] text-[var(--text-muted)]" },
};

export function TaskListCard({
  tasks,
  categories,
  onCreateTask,
  onToggleTask,
  onDeleteTask,
}: TaskListCardProps) {
  const [title, setTitle] = React.useState("");
  const [priority, setPriority] = React.useState<number>(2);
  const [scheduledTime, setScheduledTime] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    setSubmitting(true);
    try {
      await onCreateTask({
        title: trimmed,
        priority,
        scheduled_time: scheduledTime ? `${scheduledTime}:00` : null,
        category_id: categoryId || null,
      });
      setTitle("");
      setScheduledTime("");
      setPriority(2);
    } finally {
      setSubmitting(false);
    }
  };

  const completedCount = tasks.filter((t) => t.is_completed).length;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle>Tasks</CardTitle>
          <CardDescription>Today&apos;s responsibilities, kept calm and clear.</CardDescription>
        </div>
        {tasks.length > 0 && (
          <span className="text-xs font-medium text-[var(--text-muted)]">
            {completedCount}/{tasks.length} done
          </span>
        )}
      </CardHeader>

      <form onSubmit={handleSubmit} className="mb-4 space-y-2.5">
        <div className="flex gap-2">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Quick add a task..."
            maxLength={200}
            disabled={submitting}
          />
          <Button type="submit" disabled={!title.trim() || submitting}>
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Add</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Task priority"
            value={priority}
            onChange={(e) => setPriority(Number(e.target.value))}
            className="h-8 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-secondary)]"
          >
            <option value={1}>High priority</option>
            <option value={2}>Normal priority</option>
            <option value={3}>Low priority</option>
          </select>

          <input
            type="time"
            aria-label="Scheduled time"
            value={scheduledTime}
            onChange={(e) => setScheduledTime(e.target.value)}
            className="h-8 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-secondary)]"
          />

          {categories.length > 0 && (
            <select
              aria-label="Task category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-8 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-secondary)]"
            >
              <option value="">No category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </form>

      {tasks.length === 0 ? (
        <p className="rounded-lg bg-[var(--bg-subtle)]/70 px-3 py-4 text-center text-sm text-[var(--text-secondary)]">
          No tasks for today yet. Add one above when you&apos;re ready.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--border-soft)]">
          {tasks.map((task) => {
            const badge = PRIORITY_LABELS[task.priority] ?? PRIORITY_LABELS[2];
            return (
              <li
                key={task.id}
                className="group flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
              >
                <button
                  type="button"
                  onClick={() => void onToggleTask(task)}
                  className="flex min-w-0 flex-1 items-start gap-3 text-left cursor-pointer"
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors",
                      task.is_completed
                        ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-white"
                        : "border-[var(--border-strong)] bg-[var(--bg-surface)]"
                    )}
                  >
                    {task.is_completed && <Check className="h-3.5 w-3.5" />}
                  </span>

                  <div className="min-w-0 flex-1 space-y-1">
                    <p
                      className={cn(
                        "text-sm font-medium break-words",
                        task.is_completed
                          ? "text-[var(--text-muted)] line-through"
                          : "text-[var(--text-primary)]"
                      )}
                    >
                      {task.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {task.priority !== 2 && (
                        <span className={cn("rounded-md px-1.5 py-0.5 font-medium", badge.className)}>
                          {badge.label}
                        </span>
                      )}
                      {task.scheduled_time && (
                        <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                          <Clock className="h-3 w-3" />
                          {task.scheduled_time.slice(0, 5)}
                        </span>
                      )}
                      {task.category && (
                        <span className="rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[var(--text-secondary)]">
                          {task.category.name}
                        </span>
                      )}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => void onDeleteTask(task.id)}
                  aria-label={`Delete task ${task.title}`}
                  className="rounded-md p-1.5 text-[var(--text-muted)] opacity-70 transition-opacity hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger)] md:opacity-0 md:group-hover:opacity-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
