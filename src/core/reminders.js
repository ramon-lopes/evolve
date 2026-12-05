export function dueReminders(rows, date, time) {
  return rows.filter(
    (r) =>
      r.type === "task" &&
      r.date === date &&
      r.time === time &&
      !r.done &&
      !r.skipped,
  );
}
