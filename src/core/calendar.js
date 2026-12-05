import { occurrences } from "./model.js";
export const daily = (rows, date) =>
  rows
    .filter((r) => r.type === "task" && r.date === date)
    .sort(
      (a, b) =>
        (a.rank ?? Infinity) - (b.rank ?? Infinity) ||
        (a.time || "99").localeCompare(b.time || "99") ||
        (a.order || 0) - (b.order || 0),
    );
export function getDay(s, d) {
  const old = daily(s.rows, d);
  if (d < s.today) return old;
  const stored = new Map(s.rows.map((r) => [r.id, r]));
  const expected = occurrences(s.rows, d, s.profile.period);
  const retained = old.filter((r) => !r.source || r.touched);
  const predicted = expected
    .filter((r) => !stored.get(r.id)?.touched)
    .map((r) => ({ ...r, rank: stored.get(r.id)?.rank }));
  return daily([...retained, ...predicted], d);
}
