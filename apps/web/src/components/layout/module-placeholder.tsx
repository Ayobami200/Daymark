import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface ModulePlaceholderProps {
  title: string;
  subtitle: string;
  phaseNote: string;
}

export function ModulePlaceholder({ title, subtitle, phaseNote }: ModulePlaceholderProps) {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-[var(--text-secondary)]">{subtitle}</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Coming in {phaseNote}</CardTitle>
          <CardDescription>
            This module is wired into DAYMARK&apos;s navigation and will be built incrementally.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
