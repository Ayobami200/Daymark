export interface PriorityItem {
  title: string;
  completed: boolean;
}

export interface DailyPlan {
  id: string | null;
  plan_date: string;
  is_light_day: boolean;
  top_priorities: PriorityItem[];
  daily_note: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface TaskCategory {
  id: string;
  name: string;
  color: string | null;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  priority: number;
  due_date: string | null;
  scheduled_time: string | null;
  category_id: string | null;
  category: TaskCategory | null;
  is_completed: boolean;
  completed_at: string | null;
  recurrence_rule: string | null;
  created_at: string;
  updated_at: string;
}
