export interface UserPreferences {
  timezone: string;
  default_wake_time: string | null;
  default_bed_time: string | null;
  ai_enabled: boolean;
  ui_settings: Record<string, unknown>;
}

export interface User {
  id: string;
  email: string;
  display_name: string;
  is_active: boolean;
  created_at: string;
  preferences: UserPreferences | null;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}
