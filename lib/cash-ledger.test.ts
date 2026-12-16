import { describe, expect, it } from "vitest";
import { recentDays, summarizeCash } from "./cash-ledger";

describe("cash ledger", () => {
  it("includes the previous month in the chart while keeping the monthly total separate", () => {
    const days = recentDays("2026-01-02");
    const result = summarizeCash([
      { day: "2025-12-31", amount: 125_000 },
      { day: "2026-01-01", amount: 20_000 },
      { day: "2026-01-01", amount: 30_000 },
    ], days, "2026-01-01");

    expect(days).toEqual(["2025-12-27", "2025-12-28", "2025-12-29", "2025-12-30", "2025-12-31", "2026-01-01", "2026-01-02"]);
    expect(result.month).toBe(50_000);
    expect(result.daily.get("2025-12-31")).toBe(125_000);
    expect(result.daily.get("2026-01-01")).toBe(50_000);
    expect(result.daily.get("2026-01-02")).toBe(0);
  });

  it("distinguishes a query failure from an empty ledger", () => {
    const days = recentDays("2026-12-16");
    expect(summarizeCash(null, days, "2026-12-01").month).toBeNull();
    expect(summarizeCash([], days, "2026-12-01").month).toBe(0);
  });
});
