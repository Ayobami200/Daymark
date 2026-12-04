import * as React from "react";
import { cn } from "@/lib/utils";

interface PageBannerProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  icon?: React.ComponentType<{ className?: string }>;
  action?: React.ReactNode;
  className?: string;
}

export function PageBanner({
  eyebrow,
  title,
  subtitle,
  icon: Icon,
  action,
  className,
}: PageBannerProps) {
  return (
    <header
      className={cn(
        "animate-fade-in relative overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-5 py-5 sm:px-6 sm:py-6",
        className
      )}
    >
      {/* Subtle geometric accent */}
      <svg
        aria-hidden="true"
        viewBox="0 0 240 160"
        className="pointer-events-none absolute -right-8 -top-10 h-44 w-64 text-[var(--accent-forest)] opacity-[0.07]"
        fill="none"
      >
        <circle cx="170" cy="80" r="64" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="170" cy="80" r="40" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="170" cy="80" r="14" fill="currentColor" />
      </svg>

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          {Icon && (
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-forest-soft)] text-[var(--accent-forest)]">
              <Icon className="h-5 w-5" />
            </div>
          )}
          <div className="space-y-1">
            {eyebrow && (
              <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                {eyebrow}
              </p>
            )}
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm text-[var(--text-secondary)]">{subtitle}</p>
            )}
          </div>
        </div>

        {action && <div className="shrink-0">{action}</div>}
      </div>
    </header>
  );
}
