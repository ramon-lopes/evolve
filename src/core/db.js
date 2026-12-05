import { daily } from "./calendar.js";
import { validate, occurrences, validDate, shift } from "./model.js";
export function openDB(name = "evolve-local") {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, 2);
    req.onupgradeneeded = (e) => {
      const db = req.result;
      const s =
        e.oldVersion < 1
          ? db.createObjectStore("records", { keyPath: "id" })
          : req.transaction.objectStore("records");
      if (e.oldVersion < 2) {
        s.createIndex("type", "type");
        s.createIndex("date", "date");
      }
    };
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      req.result.onversionchange = () => req.result.close();
      resolve(req.result);
    };
  });
}
export function transact(db, fn, mode = "readwrite") {
  return new Promise((res, rej) => {
    const tx = db.transaction("records", mode);
    let result;
    try {
      result = fn(tx.objectStore("records"));
    } catch (e) {
      tx.abort();
      rej(e);
      return;
    }
    tx.oncomplete = () => res(result?.result);
    tx.onabort = tx.onerror = () =>
      rej(tx.error || Error("Operação interrompida."));
  });
}
export const all = (db) => transact(db, (s) => s.getAll(), "readonly");
export function save(db, record) {
  validate(record);
  const now = new Date().toISOString();
  return transact(db, (s) =>
    s.put({
      ...record,
      id: record.id || crypto.randomUUID(),
      created: record.created || now,
      updated: now,
    }),
  );
}
export const remove = (db, id) => transact(db, (s) => s.delete(id));
function syncDay(store, rows, date, period) {
  const existing = new Map(rows.map((r) => [r.id, r]));
  const expected = occurrences(rows, date, period);
  const ids = new Set(expected.map((r) => r.id));
  for (const old of rows)
    if (
      old.source &&
      old.originDate === date &&
      !ids.has(old.id) &&
      !old.touched
    )
      store.delete(old.id);
  for (const item of expected) {
    const old = existing.get(item.id);
    if (
      !old?.touched &&
      (!old || Object.keys(item).some((k) => old[k] !== item[k]))
    ) {
      const now = new Date().toISOString();
      store.put({
        ...item,
        rank: old?.rank,
        created: old?.created || now,
        updated: now,
      });
    }
  }
}
export function materialize(db, date, period) {
  return transact(db, (store) => {
    const request = store.getAll();
    request.onsuccess = () => syncDay(store, request.result, date, period);
  });
}
export function advanceCalendar(db, today, defaults) {
  return transact(db, (store) => {
    const req = store.getAll();
    req.onsuccess = () => {
      const rows = req.result;
      const profile = rows.find((r) => r.id === "profile") || defaults;
      let start = today;
      if (profile.lastDay && profile.lastDay < today) {
        const dates = rows
          .filter((r) => ["routine", "habit", "event"].includes(r.type))
          .map((r) => r.date)
          .sort();
        if (dates.length)
          start = [shift(profile.lastDay, 1), dates[0]].sort()[1];
      }
      for (let d = start; d <= today; d = shift(d, 1))
        syncDay(store, rows, d, profile.period);
      if (profile.lastDay !== today) {
        const now = new Date().toISOString();
        store.put({
          ...profile,
          lastDay: today,
          created: profile.created || now,
          updated: now,
        });
      }
    };
  });
}
export function parseBackup(raw) {
  const data = JSON.parse(raw);
  if (
    data?.format !== "evolve" ||
    data.version !== 1 ||
    !Array.isArray(data.records) ||
    data.records.length > 100000
  )
    throw Error("Arquivo de backup inválido.");
  const ids = new Set();
  for (const r of data.records) {
    if (
      !r ||
      typeof r.id !== "string" ||
      !r.id ||
      r.id.length > 300 ||
      ids.has(r.id) ||
      (r.type === "profile") !== (r.id === "profile") ||
      !/^[a-zA-Z0-9:_-]+$/.test(r.id)
    )
      throw Error("Identificador inválido ou duplicado.");
    ids.add(r.id);
    validate(r);
    for (const key of [
      "created",
      "updated",
      "unit",
      "source",
      "kind",
      "skipped",
      "end",
      "lastBackup",
    ])
      if (r[key] != null && typeof r[key] !== "string")
        throw Error("Metadado inválido.");
    for (const key of ["done", "touched"])
      if (r[key] != null && typeof r[key] !== "boolean")
        throw Error("Estado inválido.");
    if (
      (r.lastDay && !validDate(r.lastDay)) ||
      (r.originDate && !validDate(r.originDate))
    )
      throw Error("Data de origem inválida.");
    if (
      r.history &&
      (!Array.isArray(r.history) ||
        r.history.some(
          (h) =>
            !h ||
            typeof h.date !== "string" ||
            !h.fields ||
            typeof h.fields !== "object" ||
            Object.values(h.fields).some(
              (v) => typeof v !== "number" && typeof v !== "string",
            ),
        ))
    )
      throw Error("Histórico inválido.");
    if (r.type === "photo") {
      if (
        typeof r.blob !== "string" ||
        !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(r.blob)
      )
        throw Error("Imagem de backup inválida.");
      const bytes = Uint8Array.from(atob(r.blob.split(",")[1]), (c) =>
        c.charCodeAt(0),
      );
      r.blob = new Blob([bytes], { type: "image/jpeg" });
    }
  }
  return data.records;
}
export const restore = (db, raw) => {
  const rows = parseBackup(raw);
  return transact(db, (s) => {
    s.clear();
    for (const r of rows) s.add(r);
  });
};

export function moveTask(db, id, step) {
  return transact(db, (s) => {
    const request = s.getAll();
    request.onsuccess = () => {
      const rows = request.result;
      const task = rows.find((r) => r.id === id);
      if (!task) return;
      const ordered = daily(rows, task.date);
      const index = ordered.findIndex((r) => r.id === id),
        to = index + step;
      if (to < 0 || to >= ordered.length) return;
      ordered.splice(to, 0, ...ordered.splice(index, 1));
      ordered.forEach((r, rank) =>
        s.put({ ...r, rank, updated: new Date().toISOString() }),
      );
    };
  });
}
