export type Rates = { day?: number; week?: number; month?: number };

export function daysBetween(start: string, end: string) {
  const a = new Date(start + "T00:00:00");
  const b = new Date(end + "T00:00:00");
  return Math.round((b.getTime() - a.getTime()) / 86400000) + 1; // inclusive
}

/** Cheapest combination of monthly (30d), weekly (7d) and daily rates. */
export function estimateRental(rates: Rates, days: number) {
  if (days <= 0) return { total: 0, breakdown: [] as string[] };
  const INF = Number.MAX_SAFE_INTEGER;
  const best: number[] = new Array(days + 1).fill(INF);
  const how: string[] = new Array(days + 1).fill("");
  best[0] = 0;
  for (let d = 1; d <= days; d++) {
    const opts: [number, number, string][] = [];
    if (rates.day != null) opts.push([1, rates.day, "day"]);
    if (rates.week != null) opts.push([7, rates.week, "week"]);
    if (rates.month != null) opts.push([30, rates.month, "month"]);
    for (const [len, price, label] of opts) {
      const prev = Math.max(0, d - len); // allow rounding up a partial period
      if (best[prev] !== INF && best[prev] + price < best[d]) {
        best[d] = best[prev] + price;
        how[d] = label;
      }
    }
  }
  const counts: Record<string, number> = {};
  let d = days;
  while (d > 0 && how[d]) {
    const label = how[d];
    counts[label] = (counts[label] || 0) + 1;
    d = Math.max(0, d - (label === "day" ? 1 : label === "week" ? 7 : 30));
  }
  const breakdown = Object.entries(counts).map(([k, v]) => `${v} × ${k}${v > 1 ? "s" : ""}`);
  return { total: best[days] === INF ? 0 : best[days], breakdown };
}

export function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return aStart <= bEnd && bStart <= aEnd;
}
