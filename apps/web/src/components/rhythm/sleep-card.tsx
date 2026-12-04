"use client";

import * as React from "react";
import { Moon, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { EffectiveSleep, ScheduleException, SleepSchedule } from "@/types/rhythm";

interface SleepCardProps {
  todayIso: string;
  effectiveSleep: EffectiveSleep | null;
  schedules: SleepSchedule[];
  exceptions: ScheduleException[];
  onSaveSchedule: (payload: {
    day_of_week: number | null;
    preferred_wake_time: string;
    preferred_bed_time: string;
  }) => Promise<void>;
  onSaveException: (payload: {
    exception_date: string;
    wake_time: string | null;
    bed_time: string | null;
    reason: string | null;
  }) => Promise<void>;
  onDeleteException: (exceptionId: string) => Promise<void>;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function SleepCard({
  todayIso,
  effectiveSleep,
  schedules,
  exceptions,
  onSaveSchedule,
  onSaveException,
  onDeleteException,
}: SleepCardProps) {
  const defaultSched = schedules.find((s) => s.day_of_week === null);
  const [dayOfWeek, setDayOfWeek] = React.useState<string>("default");
  const [wakeTime, setWakeTime] = React.useState(
    defaultSched?.preferred_wake_time.slice(0, 5) ?? "06:30"
  );
  const [bedTime, setBedTime] = React.useState(
    defaultSched?.preferred_bed_time.slice(0, 5) ?? "22:30"
  );
  const [savingSched, setSavingSched] = React.useState(false);

  const [excDate, setExcDate] = React.useState(todayIso);
  const [excWake, setExcWake] = React.useState("");
  const [excBed, setExcBed] = React.useState("");
  const [excReason, setExcReason] = React.useState("");
  const [savingExc, setSavingExc] = React.useState(false);

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSched(true);
    try {
      await onSaveSchedule({
        day_of_week: dayOfWeek === "default" ? null : Number(dayOfWeek),
        preferred_wake_time: `${wakeTime}:00`,
        preferred_bed_time: `${bedTime}:00`,
      });
    } finally {
      setSavingSched(false);
    }
  };

  const handleExceptionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!excDate) return;
    setSavingExc(true);
    try {
      await onSaveException({
        exception_date: excDate,
        wake_time: excWake ? `${excWake}:00` : null,
        bed_time: excBed ? `${excBed}:00` : null,
        reason: excReason.trim() || null,
      });
      setExcReason("");
      setExcWake("");
      setExcBed("");
    } finally {
      setSavingExc(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Moon className="h-4 w-4 text-[var(--accent-forest)]" />
          <span>Sleep Schedule</span>
        </CardTitle>
        <CardDescription>
          Flexible wake and rest windows, with exceptions for unusual commitments.
        </CardDescription>
      </CardHeader>

      {effectiveSleep && effectiveSleep.source !== "unset" && (
        <div className="mb-4 rounded-lg bg-[var(--accent-forest-soft)]/70 px-3.5 py-2.5 text-sm">
          <div className="flex items-center justify-between">
            <span className="font-medium text-[var(--accent-forest)]">
              Today: Wake {effectiveSleep.wake_time?.slice(0, 5) ?? "--:--"} · Bed{" "}
              {effectiveSleep.bed_time?.slice(0, 5) ?? "--:--"}
            </span>
            <span className="text-xs uppercase tracking-wide text-[var(--accent-forest)]/80">
              {effectiveSleep.source}
            </span>
          </div>
          {effectiveSleep.reason && (
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Note: {effectiveSleep.reason}
            </p>
          )}
        </div>
      )}

      <form onSubmit={handleScheduleSubmit} className="space-y-3 border-b border-[var(--border-soft)] pb-4">
        <p className="text-xs font-medium text-[var(--text-secondary)]">Set baseline schedule</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <select
            aria-label="Schedule day"
            value={dayOfWeek}
            onChange={(e) => setDayOfWeek(e.target.value)}
            className="h-9 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
          >
            <option value="default">Default (All days)</option>
            {WEEKDAYS.map((day, idx) => (
              <option key={day} value={idx}>
                {day}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span>Wake</span>
            <input
              type="time"
              value={wakeTime}
              onChange={(e) => setWakeTime(e.target.value)}
              className="h-9 flex-1 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)]"
              required
            />
          </label>

          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span>Bed</span>
            <input
              type="time"
              value={bedTime}
              onChange={(e) => setBedTime(e.target.value)}
              className="h-9 flex-1 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)]"
              required
            />
          </label>
        </div>

        <Button type="submit" size="sm" variant="secondary" disabled={savingSched}>
          {savingSched ? "Saving..." : "Save schedule"}
        </Button>
      </form>

      <form onSubmit={handleExceptionSubmit} className="mt-4 space-y-2.5">
        <p className="text-xs font-medium text-[var(--text-secondary)]">
          Add exception for a specific date
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input
            type="date"
            aria-label="Exception date"
            value={excDate}
            onChange={(e) => setExcDate(e.target.value)}
            className="h-9 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
            required
          />
          <input
            type="time"
            aria-label="Exception wake time"
            value={excWake}
            onChange={(e) => setExcWake(e.target.value)}
            placeholder="Wake"
            className="h-9 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
          />
          <input
            type="time"
            aria-label="Exception bed time"
            value={excBed}
            onChange={(e) => setExcBed(e.target.value)}
            placeholder="Bed"
            className="h-9 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
          />
        </div>
        <div className="flex gap-2">
          <Input
            value={excReason}
            onChange={(e) => setExcReason(e.target.value)}
            placeholder="Reason (e.g. Early flight, night shift)"
            className="h-9 text-xs"
          />
          <Button type="submit" size="sm" variant="secondary" disabled={savingExc}>
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </Button>
        </div>
      </form>

      {exceptions.length > 0 && (
        <ul className="mt-4 space-y-1.5">
          {exceptions.map((exc) => (
            <li
              key={exc.id}
              className="flex items-center justify-between rounded-lg bg-[var(--bg-subtle)]/70 px-3 py-2 text-xs"
            >
              <div>
                <span className="font-medium">{exc.exception_date}</span>
                <span className="mx-1.5 text-[var(--text-muted)]">·</span>
                <span className="text-[var(--text-secondary)]">
                  Wake {exc.wake_time?.slice(0, 5) ?? "default"} / Bed{" "}
                  {exc.bed_time?.slice(0, 5) ?? "default"}
                </span>
                {exc.reason && (
                  <span className="ml-1.5 text-[var(--text-muted)]">({exc.reason})</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => void onDeleteException(exc.id)}
                aria-label="Delete exception"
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
