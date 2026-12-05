export function historyEntry(record) {
  const keys = [
    "name",
    "age",
    "height",
    "initialWeight",
    "target",
    "objective",
    "amount",
    "status",
    "title",
    "steps",
    "deadline",
    "linkedTasks",
  ];
  return {
    date: new Date().toISOString(),
    fields: Object.fromEntries(
      keys.filter((k) => record[k] !== undefined).map((k) => [k, record[k]]),
    ),
  };
}
export function habitStats(rows, start, end) {
  const logs = rows.filter(
    (r) =>
      r.type === "task" &&
      r.kind === "habit" &&
      r.date >= start &&
      r.date <= end &&
      !r.skipped,
  );
  return {
    total: logs.length,
    done: logs.filter((r) => r.done).length,
    percent: logs.length
      ? Math.round((100 * logs.filter((r) => r.done).length) / logs.length)
      : null,
  };
}
