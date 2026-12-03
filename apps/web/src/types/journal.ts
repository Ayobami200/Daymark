export type JournalCategory =
  | "daily_experience"
  | "personal_reflection"
  | "idea"
  | "lesson_learned"
  | "achievement"
  | "challenge"
  | "memorable_moment"
  | "gratitude"
  | "random_thought";

export const JOURNAL_CATEGORY_LABELS: Record<JournalCategory, string> = {
  daily_experience: "Daily Experience",
  personal_reflection: "Personal Reflection",
  idea: "Idea",
  lesson_learned: "Lesson Learned",
  achievement: "Achievement",
  challenge: "Challenge",
  memorable_moment: "Memorable Moment",
  gratitude: "Gratitude",
  random_thought: "Random Thought",
};

export interface JournalTag {
  id: string;
  name: string;
}

export interface JournalRecording {
  id: string;
  mime_type: string;
  duration_seconds: number | null;
  file_size_bytes: number;
  transcript: string | null;
  transcript_status: string;
  created_at: string;
}

export interface JournalEntry {
  id: string;
  title: string | null;
  category: JournalCategory;
  content: string;
  original_transcript: string | null;
  ai_suggested_title: string | null;
  ai_suggested_content: string | null;
  ai_summary: string | null;
  is_favorite: boolean;
  entry_date: string;
  created_at: string;
  updated_at: string;
  tags: JournalTag[];
  recording: JournalRecording | null;
}

export interface Milestone {
  id: string;
  title: string;
  description: string | null;
  milestone_date: string;
  category: string | null;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

export interface ArchiveExport {
  exported_at: string;
  journal_entries: JournalEntry[];
  milestones: Milestone[];
}
