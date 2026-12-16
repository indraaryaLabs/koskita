"use client";

import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from "recharts";
import { useSyncExternalStore } from "react";
import { formatRupiah } from "@/lib/constants";

type Point = { month: string; income: number; expense: number };

const motionQuery = "(prefers-reduced-motion: reduce)";
const monthLabel = new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" });
function subscribeToMotion(callback: () => void) {
  const preference = window.matchMedia(motionQuery);
  preference.addEventListener("change", callback);
  return () => preference.removeEventListener("change", callback);
}
export function MonthlyChart({ data }: { data: Point[] }) {
  const reduceMotion = useSyncExternalStore(subscribeToMotion, () => window.matchMedia(motionQuery).matches, () => true);
  return (
    <div style={{ width: "100%", height: 260 }} role="img" aria-label="Grafik pemasukan dan pengeluaran 12 bulan terakhir">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 4 }}>
          <CartesianGrid stroke="var(--color-border)" vertical={false} />
          <XAxis
            dataKey="month"
            tickFormatter={(m: string) => monthLabel.format(new Date(`${m}-01`))}
            stroke="var(--color-ink-muted)"
            fontSize={12}
          />
          <YAxis
            tickFormatter={(v: number) => (v >= 1_000_000 ? `${Math.round(v / 1_000_000)} jt` : v.toLocaleString("id-ID"))}
            stroke="var(--color-ink-muted)"
            fontSize={12}
            width={56}
          />
          <Tooltip
            formatter={(value) => formatRupiah(Number(value))}
            contentStyle={{
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: 12,
              color: "var(--color-ink)",
            }}
          />
          <Legend />
          <Bar name="Pemasukan" dataKey="income" fill="var(--cash-in)" radius={[3, 3, 0, 0]} isAnimationActive={!reduceMotion} animationDuration={450} />
          <Bar name="Pengeluaran" dataKey="expense" fill="var(--cash-out)" radius={[3, 3, 0, 0]} isAnimationActive={!reduceMotion} animationDuration={450} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
