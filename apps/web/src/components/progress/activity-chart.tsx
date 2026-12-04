"use client";

import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { DailyActivityPoint } from "@/types/progress";

interface ActivityChartProps {
  series: DailyActivityPoint[];
  days: 7 | 30;
}

export function ActivityChart({ series, days }: ActivityChartProps) {
  const chartData = series.map((pt) => ({
    label: pt.activity_date.slice(5),
    Routines: pt.routines_completed,
    Tasks: pt.tasks_completed,
    Reflections: pt.journal_entries + pt.study_sessions,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daily Consistency ({days} days)</CardTitle>
        <CardDescription>
          Routines, completed tasks, and reflections shown without punitive scores.
        </CardDescription>
      </CardHeader>

      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: "#848f87" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: "#848f87" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#ffffff",
                borderColor: "#e4dfd5",
                borderRadius: "8px",
                fontSize: "12px",
              }}
            />
            <Bar dataKey="Routines" stackId="a" fill="#1f4d3a" radius={[0, 0, 0, 0]} />
            <Bar dataKey="Tasks" stackId="a" fill="#5e8c77" radius={[0, 0, 0, 0]} />
            <Bar dataKey="Reflections" stackId="a" fill="#a8c3b5" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
