"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { JournalComposer } from "@/components/journal/journal-composer";
import { JournalEntryCard } from "@/components/journal/journal-entry-card";
import { VoiceRecorder } from "@/components/journal/voice-recorder";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  createJournalEntry,
  deleteJournalEntry,
  fetchRecordingBlobUrl,
  getAIStatus,
  listJournalEntries,
  organizeEntryWithAI,
  updateJournalEntry,
  uploadRecording,
} from "@/lib/journal-api";
import type { JournalCategory, JournalEntry } from "@/types/journal";

export default function JournalPage() {
  const { accessToken } = useAuth();
  const [entries, setEntries] = React.useState<JournalEntry[]>([]);
  const [aiEnabled, setAiEnabled] = React.useState(false);
  const [attachedRecordingId, setAttachedRecordingId] = React.useState<string | null>(null);
  const [draftTranscript, setDraftTranscript] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [entryList, aiStatus] = await Promise.all([
          listJournalEntries(accessToken!, { limit: 20 }),
          getAIStatus(accessToken!),
        ]);
        if (!cancelled) {
          setEntries(entryList);
          setAiEnabled(aiStatus.enabled);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Failed to load journal entries.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  const handleUploadAudio = async (
    blob: Blob,
    durationSeconds: number,
    transcript: string
  ) => {
    if (!accessToken) throw new Error("Not authenticated");
    const rec = await uploadRecording(accessToken, blob, durationSeconds, transcript);
    return { id: rec.id, transcript: rec.transcript };
  };

  const handleSaveEntry = async (payload: {
    title: string | null;
    category: JournalCategory | null;
    content: string;
    original_transcript: string | null;
    tags: string[];
    recording_id: string | null;
  }) => {
    if (!accessToken) return;
    setError(null);
    const created = await createJournalEntry(accessToken, payload);
    setEntries((prev) => [created, ...prev]);
    setAttachedRecordingId(null);
    setDraftTranscript(null);
  };

  const handleToggleFavorite = async (entry: JournalEntry) => {
    if (!accessToken) return;
    const updated = await updateJournalEntry(accessToken, entry.id, {
      is_favorite: !entry.is_favorite,
    });
    setEntries((prev) => prev.map((e) => (e.id === entry.id ? updated : e)));
  };

  const handleDeleteEntry = async (entryId: string) => {
    if (!accessToken) return;
    await deleteJournalEntry(accessToken, entryId);
    setEntries((prev) => prev.filter((e) => e.id !== entryId));
  };

  const handleLoadAudio = async (recordingId: string) => {
    if (!accessToken) throw new Error("Not authenticated");
    return fetchRecordingBlobUrl(accessToken, recordingId);
  };

  const handleOrganizeWithAI = async (entryId: string) => {
    if (!accessToken) return;
    const updated = await organizeEntryWithAI(accessToken, entryId);
    setEntries((prev) => prev.map((e) => (e.id === entryId ? updated : e)));
  };

  const handleAcceptAISuggestion = async (entryId: string) => {
    if (!accessToken) return;
    const updated = await updateJournalEntry(accessToken, entryId, {
      accept_ai_suggestion: true,
    });
    setEntries((prev) => prev.map((e) => (e.id === entryId ? updated : e)));
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">My Journal</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Voice-first, low-friction documentation of your thoughts and experiences.
          </p>
        </div>
        <Link
          href="/archive"
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-forest)] hover:underline"
        >
          <span>Explore full archive</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-lg bg-[var(--status-danger-soft)] px-4 py-2.5 text-sm text-[var(--status-danger)]"
        >
          {error}
        </div>
      )}

      <VoiceRecorder
        uploadAudio={handleUploadAudio}
        onRecordingUploaded={({ recordingId, transcript }) => {
          setAttachedRecordingId(recordingId);
          setDraftTranscript(transcript || null);
        }}
      />

      <JournalComposer
        attachedRecordingId={attachedRecordingId}
        draftTranscript={draftTranscript}
        onClearRecording={() => {
          setAttachedRecordingId(null);
          setDraftTranscript(null);
        }}
        onSaveEntry={handleSaveEntry}
      />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-secondary)]">Recent Entries</h2>
        {loading ? (
          <div className="h-36 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
        ) : entries.length === 0 ? (
          <p className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-6 text-center text-sm text-[var(--text-secondary)]">
            No journal entries yet. Record a voice note or write a quick thought above.
          </p>
        ) : (
          <div className="space-y-4">
            {entries.map((entry) => (
              <JournalEntryCard
                key={entry.id}
                entry={entry}
                aiEnabled={aiEnabled}
                onToggleFavorite={handleToggleFavorite}
                onDelete={handleDeleteEntry}
                onLoadAudio={handleLoadAudio}
                onOrganizeWithAI={handleOrganizeWithAI}
                onAcceptAISuggestion={handleAcceptAISuggestion}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
