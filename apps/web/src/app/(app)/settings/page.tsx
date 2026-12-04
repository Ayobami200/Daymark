"use client";

import { Check, Palette, Settings as SettingsIcon } from "lucide-react";
import { PageBanner } from "@/components/layout/page-banner";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth-context";
import { THEME_OPTIONS, useTheme } from "@/lib/theme-context";
import { cn } from "@/lib/utils";

export default function SettingsPage() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();

  return (
    <div className="space-y-6">
      <PageBanner
        icon={SettingsIcon}
        title="Settings"
        subtitle="Appearance, account details, and privacy preferences."
      />

      <Card className="animate-fade-in">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-[var(--accent-forest)]" />
            <span>Theme</span>
          </CardTitle>
          <CardDescription>
            Choose a visual tone that feels comfortable for the time of day.
          </CardDescription>
        </CardHeader>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {THEME_OPTIONS.map((option) => {
            const active = theme === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setTheme(option.id)}
                className={cn(
                  "flex items-center justify-between rounded-xl border p-3 text-left transition-all cursor-pointer",
                  active
                    ? "border-[var(--accent-forest)] bg-[var(--accent-forest-soft)]/60"
                    : "border-[var(--border-soft)] bg-[var(--bg-canvas)]/50 hover:border-[var(--border-strong)]"
                )}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-6 w-6 shrink-0 rounded-full border border-[var(--border-strong)]"
                    style={{ backgroundColor: option.swatch }}
                  />
                  <div>
                    <p className="text-sm font-medium">{option.name}</p>
                    <p className="text-xs text-[var(--text-muted)]">{option.description}</p>
                  </div>
                </div>
                {active && <Check className="h-4 w-4 text-[var(--accent-forest)]" />}
              </button>
            );
          })}
        </div>
      </Card>

      <Card className="animate-fade-in">
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Signed in as {user?.email}</CardDescription>
        </CardHeader>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-[var(--text-muted)]">Display name</dt>
            <dd className="font-medium">{user?.display_name}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">Timezone</dt>
            <dd className="font-medium">{user?.preferences?.timezone ?? "UTC"}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">AI Assistance</dt>
            <dd className="font-medium">
              {user?.preferences?.ai_enabled ? "Enabled (opt-in)" : "Disabled (default)"}
            </dd>
          </div>
        </dl>
      </Card>
    </div>
  );
}
