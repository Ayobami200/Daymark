import { apiFetch } from "@/lib/api";
import type { BibleStudySession, PrayerCategory, PrayerEntry } from "@/types/faith";

export function listStudies(token: string, q?: string): Promise<BibleStudySession[]> {
  const qs = q ? `?q=${encodeURIComponent(q)}` : "";
  return apiFetch<BibleStudySession[]>(`/faith/studies${qs}`, {
    accessToken: token,
  });
}

export function createStudy(
  token: string,
  payload: {
    title: string;
    duration_minutes?: number | null;
    observations?: string | null;
    interpretation?: string | null;
    questions?: string | null;
    application?: string | null;
    key_lessons?: string | null;
    scriptures?: Array<{ reference_text: string; user_excerpt?: string | null }>;
  }
): Promise<BibleStudySession> {
  return apiFetch<BibleStudySession>("/faith/studies", {
    method: "POST",
    accessToken: token,
    body: JSON.stringify(payload),
  });
}

export function deleteStudy(token: string, sessionId: string): Promise<void> {
  return apiFetch<void>(`/faith/studies/${sessionId}`, {
    method: "DELETE",
    accessToken: token,
  });
}

export function listPrayers(
  token: string,
  params?: { category?: string; answered?: boolean }
): Promise<PrayerEntry[]> {
  const query = new URLSearchParams();
  if (params?.category) query.set("category", params.category);
  if (params?.answered !== undefined) query.set("answered", String(params.answered));
  const qs = query.toString();
  return apiFetch<PrayerEntry[]>(`/faith/prayers${qs ? `?${qs}` : ""}`, {
    accessToken: token,
  });
}

export function createPrayer(
  token: string,
  payload: {
    category?: PrayerCategory | null;
    title?: string | null;
    content: string;
    reflection_notes?: string | null;
    reminder_time?: string | null;
  }
): Promise<PrayerEntry> {
  return apiFetch<PrayerEntry>("/faith/prayers", {
    method: "POST",
    accessToken: token,
    body: JSON.stringify(payload),
  });
}

export function updatePrayer(
  token: string,
  prayerId: string,
  payload: Partial<{ is_answered: boolean; reflection_notes: string | null }>
): Promise<PrayerEntry> {
  return apiFetch<PrayerEntry>(`/faith/prayers/${prayerId}`, {
    method: "PATCH",
    accessToken: token,
    body: JSON.stringify(payload),
  });
}

export function deletePrayer(token: string, prayerId: string): Promise<void> {
  return apiFetch<void>(`/faith/prayers/${prayerId}`, {
    method: "DELETE",
    accessToken: token,
  });
}
