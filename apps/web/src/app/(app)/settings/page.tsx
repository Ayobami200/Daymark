"use client";

import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth-context";

export default function SettingsPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Account details, preferences, and privacy controls.
        </p>
      </header>

      <Card>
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
