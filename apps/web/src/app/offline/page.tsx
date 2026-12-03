import Link from "next/link";
import { Compass, WifiOff } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-forest)] text-white">
            <Compass className="h-4 w-4" />
          </div>
          <span className="text-lg font-semibold tracking-tight">DAYMARK</span>
        </div>

        <Card>
          <CardHeader>
            <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
              <WifiOff className="h-4 w-4" />
            </div>
            <CardTitle>You&apos;re currently offline</CardTitle>
            <CardDescription>
              Essential navigation and locally saved drafts remain available. Server sync and
              AI features will resume once your connection returns.
            </CardDescription>
          </CardHeader>
          <Link
            href="/"
            className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-[var(--accent-forest)] px-4 text-sm font-medium text-white hover:bg-[var(--accent-forest-hover)]"
          >
            Try returning to My Day
          </Link>
        </Card>
      </div>
    </main>
  );
}
