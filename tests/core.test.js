import "fake-indexeddb/auto";
import { beforeEach, afterEach, it, expect } from "vitest";
import {
  openDB,
  save,
  all,
  remove,
  restore,
  parseBackup,
  materialize,
} from "../src/core/db.js";
import {
  validate,
  sleepHours,
  shift,
  day,
  progress,
  validDate,
  occurrences,
} from "../src/core/model.js";
import { series } from "../src/features/pages.js";
import { report } from "../src/core/report.js";
let db, name;
const date = "2030-01-02";
beforeEach(async () => {
  name = crypto.randomUUID();
  db = await openDB(name);
});
afterEach(() => db.close());
it("preserva cadastro e edição após reabertura e permite excluir", async () => {
  await save(db, { type: "weight", date, amount: 60 });
  const [r] = await all(db);
  await save(db, { ...r, amount: 61 });
  db.close();
  db = await openDB(name);
  expect((await all(db))[0].amount).toBe(61);
  await remove(db, r.id);
  expect(await all(db)).toEqual([]);
});
it("migra registros v1 e cria índices sem perda", async () => {
  const key = crypto.randomUUID();
  await new Promise((res) => {
    const req = indexedDB.open(key, 1);
    req.onupgradeneeded = () =>
      req.result
        .createObjectStore("records", { keyPath: "id" })
        .add({ id: "old", type: "water", date, amount: 250 });
    req.onsuccess = () => {
      req.result.close();
      res();
    };
  });
  const migrated = await openDB(key);
  expect((await all(migrated))[0].id).toBe("old");
  expect([
    ...migrated.transaction("records").objectStore("records").indexNames,
  ]).toEqual(["date", "type"]);
  migrated.close();
});
it("gera rotina idempotente e preserva conclusão e reagendamento", async () => {
  const template = {
    id: "routine1",
    type: "routine",
    date,
    days: "0,1,2,3,4,5,6",
    period: "Todos",
    title: "Início",
    items: "07:00 Ler\nAndar",
  };
  await save(db, template);
  await Promise.all([
    materialize(db, date, "Todos"),
    materialize(db, date, "Todos"),
  ]);
  const tasks = (await all(db)).filter((r) => r.type === "task");
  expect(tasks).toHaveLength(2);
  await save(db, {
    ...tasks[0],
    touched: true,
    done: true,
    date: shift(date, 1),
  });
  await save(db, { ...template, items: "Dormir\nPreparar café" });
  await materialize(db, date, "Todos");
  const current = await all(db);
  expect(current.find((r) => r.id === tasks[0].id)).toMatchObject({
    done: true,
    title: "Ler",
    date: shift(date, 1),
  });
  expect(current.find((r) => r.id === tasks[1].id).title).toBe("Preparar café");
});
it("respeita hábitos pausados, início e dias previstos", () => {
  const r = {
    id: "h",
    type: "habit",
    title: "Ler",
    date,
    days: "3",
    status: "Ativo",
  };
  expect(occurrences([r], date, "Todos")).toHaveLength(1);
  expect(
    occurrences([{ ...r, status: "Pausado" }], date, "Todos"),
  ).toHaveLength(0);
  expect(occurrences([r], shift(date, -1), "Todos")).toHaveLength(0);
});
it("trata datas civis, virada de mês e fuso", () => {
  expect(shift("2032-02-28", 1)).toBe("2032-02-29");
  expect(validDate("2030-02-30")).toBe(false);
  expect(day(new Date("2030-01-02T02:00Z"))).toBe("2030-01-01");
});
it("calcula sono cruzando meia-noite e rejeita duração ambígua", () => {
  expect(sleepHours({ bed: "22:30", wake: "06:00" })).toBe(7.5);
  expect(() =>
    validate({
      type: "sleep",
      date,
      quality: "Boa",
      bed: "06:00",
      wake: "06:00",
    }),
  ).toThrow();
});
it("distingue ausência, progresso zero e progresso parcial", () => {
  expect(progress([])).toBeNull();
  expect(progress([{}])).toBe(0);
  expect(progress([{}, { done: true }])).toBe(50);
});
it("soma água real por dia e rejeita volume inválido", async () => {
  for (const amount of [150, 250])
    await save(db, { type: "water", date, amount });
  expect(series(await all(db), "water", date, 2).map((d) => d.v)).toEqual([
    null,
    400,
  ]);
  expect(() => save(db, { type: "water", date, amount: -1 })).toThrow();
});
it.each([
  [
    "goal",
    {
      title: "Meta",
      date,
      term: "Curto prazo",
      status: "Em andamento",
      amount: 75,
    },
  ],
  [
    "finance",
    {
      title: "Compra",
      date,
      category: "Despesa",
      amount: 25.5,
      status: "Pago",
    },
  ],
  ["measure", { title: "Medida", date, amount: 20 }],
])("valida e persiste %s", async (type, fields) => {
  await save(db, { type, ...fields });
  expect(await all(db)).toHaveLength(1);
  expect(() => validate({ type, ...fields, amount: -1 })).toThrow();
});
it("restaura backup e rejeita duplicatas antes de substituir dados", async () => {
  const record = { id: "abc", type: "water", date, amount: 150 };
  const file = (records) =>
    JSON.stringify({ format: "evolve", version: 1, records });
  await restore(db, file([record]));
  expect(await all(db)).toEqual([record]);
  expect(() => restore(db, file([record, record]))).toThrow();
  expect(() => parseBackup("{")).toThrow();
  expect(() => restore(db, file([{ ...record, amount: -1 }]))).toThrow();
  expect(await all(db)).toEqual([record]);
});
it("limita relatório ao período e aos tipos selecionados", () => {
  const result = report(
    [
      { type: "journal", date, note: "Privado" },
      { type: "water", date, amount: 150 },
    ],
    date,
    date,
    ["water"],
    "JSON",
    false,
  );
  expect(result).not.toContain("Privado");
  expect(JSON.parse(result).registros).toHaveLength(1);
});
import { conflicts, installments } from "../src/core/schedule.js";
it("detecta sobreposição de compromisso recorrente atravessando meia-noite", () => {
  const a = {
    type: "event",
    id: "a",
    date,
    time: "23:30",
    end: "01:00",
    repeat: "Semanal",
  };
  expect(
    conflicts(
      {
        ...a,
        id: "b",
        date: shift(date, 8),
        time: "00:45",
        end: "02:00",
        repeat: "Uma vez",
      },
      [a],
    ),
  ).toBe(true);
});
it("distribui centavos e preserva o dia original após fevereiro", () => {
  const rows = installments(
    { date: "2030-01-31", title: "Compra", amount: 10 },
    3,
  );
  expect(rows.map((r) => r.date)).toEqual([
    "2030-01-31",
    "2030-02-28",
    "2030-03-31",
  ]);
  expect(rows.map((r) => r.amount)).toEqual([3.34, 3.33, 3.33]);
});
import { encrypt, decrypt } from "../src/core/encryption.js";
it("protege o backup e rejeita senha incorreta", async () => {
  const raw = await encrypt("registro sintético", "senha de teste");
  expect(raw).not.toContain("sintético");
  const file = JSON.parse(raw);
  expect(await decrypt(file, "senha de teste")).toBe("registro sintético");
  await expect(decrypt(file, "outra")).rejects.toThrow();
});
import { advanceCalendar } from "../src/core/db.js";
import { baseProfile } from "../src/app/state.js";
it("recupera os dias entre acessos e preserva o histórico", async () => {
  const template = {
    type: "habit",
    date,
    id: "h",
    days: "0,1,2,3,4,5,6",
    status: "Ativo",
    title: "Ler",
  };
  await save(db, template);
  await advanceCalendar(db, date, baseProfile);
  await advanceCalendar(db, shift(date, 3), baseProfile);
  await save(db, { ...template, status: "Pausado" });
  await advanceCalendar(db, shift(date, 3), baseProfile);
  expect((await all(db)).filter((r) => r.kind === "habit")).toHaveLength(3);
});
import { moveTask } from "../src/core/db.js";
import { daily } from "../src/core/calendar.js";
import { calendarFile } from "../src/core/report.js";
it("reorganiza atividades sem trocar datas ou horários", async () => {
  for (const [id, time] of [
    ["a", "07:00"],
    ["b", "08:00"],
  ])
    await save(db, {
      id,
      type: "task",
      title: id,
      date,
      time,
      priority: "Normal",
    });
  await moveTask(db, "b", -1);
  expect(daily(await all(db), date).map((t) => t.id)).toEqual(["b", "a"]);
});
it("exporta um evento noturno com fim no dia seguinte e título escapado", () => {
  const rows = [
    {
      id: "event1",
      type: "event",
      date,
      title: "A, B",
      time: "23:00",
      end: "01:00",
      repeat: "Uma vez",
    },
  ];
  const file = calendarFile(
    { rows, today: date, profile: baseProfile },
    date,
    date,
  );
  expect(file).toContain("DTEND;TZID=America/Sao_Paulo:20300103T010000");
  expect(file).toContain("SUMMARY:A\\, B");
});
