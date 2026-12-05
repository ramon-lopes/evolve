import { sleepHours, shift } from "./model.js";
import { getDay } from "./calendar.js";
export const promptText =
  "Atue como meu orientador de desenvolvimento pessoal. Analise os registros abaixo, identifique padrões, reconheça avanços, aponte dificuldades e proponha ajustes realistas para minha próxima semana. Considere minha rotina profissional, acadêmica, espiritual e pessoal. Evite cobranças excessivas e priorize mudanças sustentáveis.";
export function report(rows, start, end, types, format, prompt) {
  const data = rows
    .filter((r) => r.date >= start && r.date <= end && types.includes(r.type))
    .map((r) => ({
      data: r.date,
      tipo: r.kind === "habit" ? "habit" : r.type,
      titulo: r.title || "",
      valor: r.type === "sleep" ? sleepHours(r) : (r.amount ?? ""),
      dificuldade: r.skipped || "",
      estado:
        r.type === "task"
          ? r.done
            ? "Concluído"
            : r.skipped
              ? "Pulado"
              : "Pendente"
          : r.status || "",
      observacao: r.note || "",
    }));
  const sleeps = data.filter((d) => d.tipo === "sleep"),
    summary = { registros: data.length };
  if (types.includes("task")) {
    summary.habitosRealizados = data.filter(
      (r) => r.tipo === "habit" && r.estado === "Concluído",
    ).length;
    summary.habitosPendentes = data.filter(
      (r) => r.tipo === "habit" && r.estado === "Pendente",
    ).length;
    summary.atividadesPuladas = data.filter(
      (r) => r.estado === "Pulado",
    ).length;
  }
  if (types.includes("sleep"))
    summary.mediaSonoHoras = sleeps.length
      ? sleeps.reduce((a, d) => a + d.valor, 0) / sleeps.length
      : null;
  if (types.includes("workout"))
    summary.treinosRealizados = data.filter(
      (d) => d.tipo === "workout" && d.estado === "Realizado",
    ).length;
  if (types.includes("study"))
    summary.minutosDeEstudo = data
      .filter((d) => d.tipo === "study")
      .reduce((a, d) => a + Number(d.valor), 0);
  const heading = "Evolve · " + start + " a " + end;
  const obj = {
    periodo: [start, end],
    resumo: summary,
    registros: data,
    ...(prompt ? { prompt: promptText } : {}),
  };
  if (format === "JSON") return JSON.stringify(obj, null, 2);
  if (format === "CSV") {
    const quote = (v) =>
      '"' +
      String(v)
        .replace(/^[=+@-]/, "'$&")
        .replaceAll('"', '""') +
      '"';
    return [
      ["Período", start, end],
      ...Object.entries(summary),
      ...(prompt ? [[promptText]] : []),
      [
        "Data",
        "Tipo",
        "Título",
        "Valor",
        "Dificuldade",
        "Estado",
        "Observação",
      ],
      ...data.map((d) => Object.values(d)),
    ]
      .map((r) => r.map(quote).join(","))
      .join("\r\n");
  }
  return [
    (format === "Markdown" ? "# " : "") + heading,
    ...Object.entries(summary).map(
      ([k, v]) => k + " · " + (v ?? "Sem registros"),
    ),
    ...data.map(
      (d) =>
        (format === "Markdown" ? "- " : "") +
        Object.values(d)
          .filter((v) => v !== "")
          .join(" · "),
    ),
    prompt ? promptText : "",
  ].join("\n");
}
const clean = (v) =>
  String(v)
    .replaceAll("\\", "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replaceAll(",", "\\,")
    .replaceAll(";", "\\;");
export function calendarFile(s, start, end) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Evolve//Agenda//PT",
  ];
  for (let d = start; d <= end; d = shift(d, 1))
    for (const r of getDay(s, d).filter(
      (r) => r.kind === "event" && !r.skipped,
    )) {
      const stamp = (date, time) =>
        date.replaceAll("-", "") + "T" + time.replace(":", "") + "00";
      lines.push(
        "BEGIN:VEVENT",
        "UID:" + clean(r.id) + "@evolve.local",
        "DTSTAMP:" +
          new Date()
            .toISOString()
            .replace(/[-:]/g, "")
            .replace(/\.\d+Z/, "Z"),
        "DTSTART;TZID=" + s.profile.zone + ":" + stamp(d, r.time),
        "DTEND;TZID=" +
          s.profile.zone +
          ":" +
          stamp(r.end <= r.time ? shift(d, 1) : d, r.end),
        "SUMMARY:" + clean(r.title),
        "END:VEVENT",
      );
    }
  return [...lines, "END:VCALENDAR", ""].join("\r\n");
}
