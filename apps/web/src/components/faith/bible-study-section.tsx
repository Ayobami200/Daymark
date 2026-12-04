"use client";

import * as React from "react";
import { BookOpen, Clock, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { BibleStudySession } from "@/types/faith";

interface BibleStudySectionProps {
  studies: BibleStudySession[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onCreateStudy: (payload: {
    title: string;
    duration_minutes?: number | null;
    observations?: string | null;
    interpretation?: string | null;
    questions?: string | null;
    application?: string | null;
    key_lessons?: string | null;
    scriptures: Array<{ reference_text: string; user_excerpt?: string | null }>;
  }) => Promise<void>;
  onDeleteStudy: (sessionId: string) => Promise<void>;
}

export function BibleStudySection({
  studies,
  searchQuery,
  onSearchChange,
  onCreateStudy,
  onDeleteStudy,
}: BibleStudySectionProps) {
  const [title, setTitle] = React.useState("");
  const [referenceText, setReferenceText] = React.useState("");
  const [excerpt, setExcerpt] = React.useState("");
  const [duration, setDuration] = React.useState("");
  const [keyLessons, setKeyLessons] = React.useState("");
  const [observations, setObservations] = React.useState("");
  const [application, setApplication] = React.useState("");
  const [questions, setQuestions] = React.useState("");
  const [showMoreFields, setShowMoreFields] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      const scriptures = referenceText
        .split(",")
        .map((r) => r.trim())
        .filter(Boolean)
        .map((ref, idx) => ({
          reference_text: ref,
          user_excerpt: idx === 0 && excerpt.trim() ? excerpt.trim() : null,
        }));

      await onCreateStudy({
        title: title.trim(),
        duration_minutes: duration ? Number(duration) : null,
        key_lessons: keyLessons.trim() || null,
        observations: observations.trim() || null,
        application: application.trim() || null,
        questions: questions.trim() || null,
        scriptures,
      });

      setTitle("");
      setReferenceText("");
      setExcerpt("");
      setDuration("");
      setKeyLessons("");
      setObservations("");
      setApplication("");
      setQuestions("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[var(--accent-forest)]" />
            <span>Record Study Session</span>
          </CardTitle>
          <CardDescription>
            Capture what you read and learned. Every reflection field is optional.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Study title or theme (e.g. Peace in Psalm 23)"
              maxLength={200}
              required
            />
            <Input
              type="number"
              min={1}
              max={600}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="Minutes"
              className="sm:w-28"
            />
          </div>

          <Input
            value={referenceText}
            onChange={(e) => setReferenceText(e.target.value)}
            placeholder="Scripture reference(s), comma-separated (e.g. Psalm 23:1-6, John 14:27)"
          />

          <textarea
            value={keyLessons}
            onChange={(e) => setKeyLessons(e.target.value)}
            rows={3}
            placeholder="Key lessons or personal reflections..."
            className="w-full resize-y rounded-lg border border-[var(--border-soft)] bg-[var(--bg-canvas)]/50 px-3 py-2 text-sm placeholder:text-[var(--text-muted)] focus-visible:border-[var(--accent-forest)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--accent-forest)]"
          />

          <button
            type="button"
            onClick={() => setShowMoreFields((prev) => !prev)}
            className="text-xs font-medium text-[var(--accent-forest)] hover:underline cursor-pointer"
          >
            {showMoreFields
              ? "Hide optional study fields"
              : "+ Add observations, application, questions, or short passage excerpt"}
          </button>

          {showMoreFields && (
            <div className="space-y-2.5 pt-1">
              <textarea
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                rows={2}
                maxLength={500}
                placeholder="Short personal passage excerpt (max 500 chars, optional)"
                className="w-full resize-y rounded-lg border border-[var(--border-soft)] bg-[var(--bg-canvas)]/50 px-3 py-2 text-sm placeholder:text-[var(--text-muted)]"
              />
              <textarea
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                rows={2}
                placeholder="Observations (what stands out in the text?)"
                className="w-full resize-y rounded-lg border border-[var(--border-soft)] bg-[var(--bg-canvas)]/50 px-3 py-2 text-sm placeholder:text-[var(--text-muted)]"
              />
              <textarea
                value={application}
                onChange={(e) => setApplication(e.target.value)}
                rows={2}
                placeholder="Personal application (how does this shape my life?)"
                className="w-full resize-y rounded-lg border border-[var(--border-soft)] bg-[var(--bg-canvas)]/50 px-3 py-2 text-sm placeholder:text-[var(--text-muted)]"
              />
              <textarea
                value={questions}
                onChange={(e) => setQuestions(e.target.value)}
                rows={2}
                placeholder="Questions to revisit later..."
                className="w-full resize-y rounded-lg border border-[var(--border-soft)] bg-[var(--bg-canvas)]/50 px-3 py-2 text-sm placeholder:text-[var(--text-muted)]"
              />
            </div>
          )}

          <div className="flex justify-end">
            <Button type="submit" disabled={!title.trim() || submitting}>
              <Plus className="h-4 w-4" />
              <span>{submitting ? "Saving..." : "Save study session"}</span>
            </Button>
          </div>
        </form>
      </Card>

      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--text-muted)]" />
          <Input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search study history by scripture, title, or notes..."
            className="pl-9"
          />
        </div>

        {studies.length === 0 ? (
          <p className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-6 text-center text-sm text-[var(--text-secondary)]">
            No study sessions found yet.
          </p>
        ) : (
          <div className="space-y-3">
            {studies.map((s) => (
              <Card key={s.id} className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold">{s.title}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                      <span>{new Date(s.studied_at).toLocaleDateString()}</span>
                      {s.duration_minutes && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {s.duration_minutes} min
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteStudy(s.id)}
                    aria-label={`Delete study ${s.title}`}
                    className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {s.scriptures.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {s.scriptures.map((ref) => (
                      <span
                        key={ref.id}
                        className="rounded-md bg-[var(--accent-forest-soft)] px-2 py-0.5 text-xs font-medium text-[var(--accent-forest)]"
                      >
                        {ref.reference_text}
                      </span>
                    ))}
                  </div>
                )}

                {s.key_lessons && (
                  <p className="whitespace-pre-wrap text-sm text-[var(--text-primary)]">
                    {s.key_lessons}
                  </p>
                )}
                {s.observations && (
                  <p className="text-xs text-[var(--text-secondary)]">
                    <strong>Observations:</strong> {s.observations}
                  </p>
                )}
                {s.application && (
                  <p className="text-xs text-[var(--text-secondary)]">
                    <strong>Application:</strong> {s.application}
                  </p>
                )}
                {s.questions && (
                  <p className="text-xs text-[var(--text-secondary)]">
                    <strong>Questions:</strong> {s.questions}
                  </p>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
