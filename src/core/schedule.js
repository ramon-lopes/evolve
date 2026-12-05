import { minutes, shift, weekday } from "./model.js";
function datesFor(template, reference) {
  if (template.repeat === "Uma vez") return [template.date];
  const start = reference > template.date ? reference : template.date;
  const first =
    template.repeat === "Semanal"
      ? shift(start, (weekday(template.date) - weekday(start) + 7) % 7)
      : start;
  return [
    shift(first, -7),
    shift(first, -1),
    first,
    shift(first, 1),
    shift(first, 7),
  ].filter(
    (d) =>
      d >= template.date &&
      (template.repeat !== "Semanal" || weekday(d) === weekday(template.date)),
  );
}
export function conflicts(event, templates) {
  return templates
    .filter((r) => r.type === "event" && r.id !== event.id)
    .some((other) => {
      const ref = other.date > event.date ? other.date : event.date;
      const intervals = (r) =>
        datesFor(r, ref).map((d) => {
          const base = Date.parse(d + "T00:00:00Z") / 60000,
            start = minutes(r.time),
            end = minutes(r.end);
          return [base + start, base + end + (end <= start ? 1440 : 0)];
        });
      return intervals(event).some(([a, b]) =>
        intervals(other).some(([c, d]) => a < d && c < b),
      );
    });
}
export function installmentDate(date, offset) {
  const d = new Date(date + "T12:00Z");
  const original = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + offset);
  const end = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
  ).getUTCDate();
  d.setUTCDate(Math.min(original, end));
  return d.toISOString().slice(0, 10);
}
export function installments(r, count, repeat = false) {
  if (!Number.isInteger(count) || count < 1 || count > 120)
    throw Error("Informe entre 1 e 120 lançamentos.");
  const cents = Math.round(Number(r.amount) * 100);
  if (!repeat && cents < count)
    throw Error("O valor é insuficiente para o número de parcelas.");
  const groupId = crypto.randomUUID();
  return Array.from({ length: count }, (_, i) => ({
    ...r,
    id: crypto.randomUUID(),
    groupId,
    title: r.title + " (" + (i + 1) + "/" + count + ")",
    date: installmentDate(r.date, i),
    amount:
      (repeat
        ? cents
        : Math.floor(cents / count) + (i < cents % count ? 1 : 0)) / 100,
  }));
}
