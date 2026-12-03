"use client";

import * as React from "react";
import { Feather } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface QuickCaptureCardProps {
  planDate: string;
  initialNote: string | null;
  onSaveNote: (note: string) => Promise<void>;
}

export function QuickCaptureCard({
  planDate,
  initialNote,
  onSaveNote,
}: QuickCaptureCardProps) {
  const draftKey = `daymark_note_draft_${planDate}`;
  const [note, setNote] = React.useState(initialNote ?? "");
  const [status, setStatus] = React.useState<"idle" | "saving" | "saved">("idle");

  React.useEffect(() => {
    const localDraft = window.localStorage.getItem(draftKey);
    if (localDraft !== null && !initialNote) {
      setNote(localDraft);
    } else {
      setNote(initialNote ?? "");
    }
  }, [draftKey, initialNote]);

  const handleChange = (value: string) => {
    setNote(value);
    setStatus("idle");
    window.localStorage.setItem(draftKey, value);
  };

  const handleSave = async () => {
    setStatus("saving");
    try {
      await onSaveNote(note);
      window.localStorage.removeItem(draftKey);
      setStatus("saved");
    } catch {
      setStatus("idle");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Feather className="h-4 w-4 text-[var(--accent-forest)]" />
          <span>Quick Capture</span>
        </CardTitle>
        <CardDescription>
          Jot down random thoughts, reminders, or a brief reflection.
        </CardDescription>
      </CardHeader>

      <div className="space-y-3">
        <textarea
          value={note}
          onChange={(e) => handleChange(e.target.value)}
          rows={5}
          placeholder="What's on your mind right now?"
          className="w-full resize-y rounded-lg border border-[var(--border-soft)] bg-[var(--bg-canvas)]/50 px-3 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-[var(--accent-forest)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--accent-forest)]"
        />
        <div className="flex items-center justify-between">
          <span className="text-xs text-[var(--text-muted)]">
            {status === "saving" && "Saving..."}
            {status === "saved" && "Saved to today's plan"}
            {status === "idle" && "Draft kept locally until saved"}
          </span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void handleSave()}
            disabled={status === "saving"}
          >
            Save note
          </Button>
        </div>
      </div>
    </Card>
  );
}
