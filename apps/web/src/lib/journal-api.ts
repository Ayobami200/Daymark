import { apiFetch } from "@/lib/api";
import type {
  ArchiveExport,
  JournalCategory,
  JournalEntry,
  JournalRecording,
  JournalTag,
  Milestone,
} from "@/types/journal";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

export function getAIStatus(token: string): Promise<{ enabled: boolean; provider: string }> {
  return apiFetch<{ enabled: boolean; provider: string }>("/ai/status", {
    accessToken: token,
  });
}

export function listJournalEntries(
  token: string,
  params?: {
    q?: string;
    category?: string;
    tag?: string;
    favorites_only?: boolean;
    limit?: number;
  }
): Promise<JournalEntry[]> {
  const query = new URLSearchParams();
  if (params?.q) query.set("q", params.q);
  if (params?.category) query.set("category", params.category);
  if (params?.tag) query.set("tag", params.tag);
  if (params?.favorites_only) query.set("favorites_only", "true");
  if (params?.limit) query.set("limit", String(params.limit));
  const qs = query.toString();
  return apiFetch<JournalEntry[]>(`/journal${qs ? `?${qs}` : ""}`, {
    accessToken: token,
  });
}

export function createJournalEntry(
  token: string,
  payload: {
    title?: string | null;
    category?: JournalCategory | null;
    content: string;
    original_transcript?: string | null;
    tags?: string[];
    is_favorite?: boolean;
    recording_id?: string | null;
  }
): Promise<JournalEntry> {
  return apiFetch<JournalEntry>("/journal", {
    method: "POST",
    accessToken: token,
    body: JSON.stringify(payload),
  });
}

export function updateJournalEntry(
  token: string,
  entryId: string,
  payload: Partial<{
    title: string | null;
    category: JournalCategory;
    content: string;
    tags: string[];
    is_favorite: boolean;
    accept_ai_suggestion: boolean;
  }>
): Promise<JournalEntry> {
  return apiFetch<JournalEntry>(`/journal/${entryId}`, {
    method: "PATCH",
    accessToken: token,
    body: JSON.stringify(payload),
  });
}

export function deleteJournalEntry(token: string, entryId: string): Promise<void> {
  return apiFetch<void>(`/journal/${entryId}`, {
    method: "DELETE",
    accessToken: token,
  });
}

export function listJournalTags(token: string): Promise<JournalTag[]> {
  return apiFetch<JournalTag[]>("/journal/tags", { accessToken: token });
}

export async function uploadRecording(
  token: string,
  blob: Blob,
  durationSeconds: number,
  transcript?: string
): Promise<JournalRecording> {
  const formData = new FormData();
  formData.append("file", blob, "recording.webm");
  formData.append("duration_seconds", String(durationSeconds));
  if (transcript && transcript.trim()) {
    formData.append("transcript", transcript.trim());
  }

  const response = await fetch(`${API_BASE_URL}/journal/recordings`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    credentials: "include",
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Failed to upload voice recording.");
  }
  return (await response.json()) as JournalRecording;
}

export async function fetchRecordingBlobUrl(
  token: string,
  recordingId: string
): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/journal/recordings/${recordingId}/audio`, {
    headers: { Authorization: `Bearer ${token}` },
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error("Unable to load audio.");
  }
  const blob = await response.blob();
  return URL.createObjectURL(blob);
}

export function transcribeRecording(
  token: string,
  recordingId: string
): Promise<JournalRecording> {
  return apiFetch<JournalRecording>(`/journal/recordings/${recordingId}/transcribe`, {
    method: "POST",
    accessToken: token,
  });
}

export function organizeEntryWithAI(token: string, entryId: string): Promise<JournalEntry> {
  return apiFetch<JournalEntry>(`/journal/${entryId}/ai-organize`, {
    method: "POST",
    accessToken: token,
  });
}

export function listMilestones(token: string): Promise<Milestone[]> {
  return apiFetch<Milestone[]>("/milestones", { accessToken: token });
}

export function createMilestone(
  token: string,
  payload: {
    title: string;
    description?: string | null;
    milestone_date: string;
    category?: string | null;
  }
): Promise<Milestone> {
  return apiFetch<Milestone>("/milestones", {
    method: "POST",
    accessToken: token,
    body: JSON.stringify(payload),
  });
}

export function deleteMilestone(token: string, milestoneId: string): Promise<void> {
  return apiFetch<void>(`/milestones/${milestoneId}`, {
    method: "DELETE",
    accessToken: token,
  });
}

export function exportArchive(token: string): Promise<ArchiveExport> {
  return apiFetch<ArchiveExport>("/archive/export", { accessToken: token });
}
