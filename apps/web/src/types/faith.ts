export type PrayerCategory =
  | "thanksgiving"
  | "petition"
  | "intercession"
  | "confession"
  | "guidance"
  | "praise";

export const PRAYER_CATEGORY_LABELS: Record<PrayerCategory, string> = {
  thanksgiving: "Thanksgiving",
  petition: "Petition",
  intercession: "Intercession",
  confession: "Confession",
  guidance: "Guidance",
  praise: "Praise",
};

export interface ScriptureReference {
  id: string;
  reference_text: string;
  user_excerpt: string | null;
}

export interface BibleStudySession {
  id: string;
  title: string;
  duration_minutes: number | null;
  observations: string | null;
  interpretation: string | null;
  questions: string | null;
  application: string | null;
  key_lessons: string | null;
  studied_at: string;
  created_at: string;
  updated_at: string;
  scriptures: ScriptureReference[];
}

export interface PrayerEntry {
  id: string;
  category: PrayerCategory | null;
  title: string | null;
  content: string;
  reflection_notes: string | null;
  is_answered: boolean;
  answered_at: string | null;
  reminder_time: string | null;
  created_at: string;
  updated_at: string;
}
