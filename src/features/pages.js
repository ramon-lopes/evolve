import { habitStats } from "../core/history.js";
import {
  schemas,
  pretty,
  shift,
  weekday,
  sum,
  sleepHours,
} from "../core/model.js";
import { esc, ico, iconBtn, button, empty } from "../components/ui.js";
import { week, pageHeading, heading } from "./dashboard.js";
export const modules = {
  reading: "BookOpen",
  plan: "ClipboardList",
  exercise: "Dumbbell",
  loadLog: "Activity",
  screen: "Clock3",
  financialGoal: "Wallet",
  medical: "HeartPulse",
  task: "ListChecks",
  event: "CalendarDays",
  routine: "Layers",
  habit: "Repeat2",
  water: "Droplets",
  sleep: "Moon",
  weight: "Scale",
  measure: "Activity",
  workout: "Dumbbell",
  meal: "Utensils",
  spirit: "Flower2",
  goal: "Target",
  study: "GraduationCap",
  book: "BookOpen",
  journal: "NotebookPen",
  skill: "Mountain",
  finance: "Wallet",
  photo: "Layers",
};
export const moduleName = (t) => schemas[t]?.[0] || "Fotos de evolução";
export function links(types) {
  return (
    '<div class="menu">' +
    types
      .map(
        (t) =>
          `<a href="#mais/${t}"><span class="tile sage">${ico(modules[t])}</span>${moduleName(t)}${ico("ChevronRight", 16)}</a>`,
      )
      .join("") +
    "</div>"
  );
}
import { getDay } from "../core/calendar.js";
export function agenda(s) {
  const d = s.selected;
  const first =
    s.mode === "Mês"
      ? d.slice(0, 8) + "01"
      : s.mode === "Semana"
        ? shift(d, -((weekday(d) + 6) % 7))
        : d;
  const n =
    s.mode === "Mês"
      ? new Date(Number(d.slice(0, 4)), Number(d.slice(5, 7)), 0).getDate()
      : s.mode === "Semana"
        ? 7
        : 1;
  return (
    pageHeading(
      "Agenda",
      "Compromissos, tarefas e rotinas.",
      "newday|event",
      "Compromisso",
    ) +
    `<section class="card"><div class="toolbar"><div class="seg">${["Dia", "Semana", "Mês"].map((m) => button("mode|" + m, m, "", m === s.mode ? "active" : "")).join("")}</div><input aria-label="Data da agenda" type="date" id="agendaDate" value="${d}"></div>${week(d, d, "pickday")}${Array.from(
      { length: n },
      (_, i) => {
        const dt = shift(first, i),
          items = getDay(s, dt);
        return `<div class="agday"><h3>${pretty(dt, { weekday: "short", day: "numeric", month: "short" })}</h3>${items.length ? items.map((t) => `<button class="agitem" data-action="openocc|${esc(dt)}|${esc(t.id)}"><b>${esc(t.time || "Livre")}</b>${esc(t.title)}${t.done ? ico("Check", 16) : ""}</button>`).join("") : empty("Nenhuma atividade.")}</div>`;
      },
    ).join(
      "",
    )}<footer>${button("ics", "Exportar período em ICS", "Download", "secondary")}</footer></section>` +
    links(["routine", "habit", "task", "event"])
  );
}
export function health(s) {
  return (
    pageHeading(
      "Saúde",
      "Seus cuidados e registros físicos.",
      "water",
      "Registrar água",
    ) +
    links([
      "water",
      "weight",
      "sleep",
      "measure",
      "plan",
      "exercise",
      "loadLog",
      "workout",
      "meal",
      "photo",
      "medical",
    ]) +
    heading("Clock3", "Registros recentes") +
    list(
      s,
      s.rows
        .filter((r) =>
          ["water", "weight", "sleep", "measure", "workout", "meal"].includes(
            r.type,
          ),
        )
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 12),
    )
  );
}
export function list(s, rows) {
  return (
    '<section class="list">' +
    (rows
      .map(
        (r) =>
          `<div class="row"><span class="tile sage">${ico(modules[r.type])}</span><div class="grow"><strong>${esc(r.title || moduleName(r.type))}</strong><small>${esc([r.date && pretty(r.date), r.type === "sleep" ? sleepHours(r).toFixed(1) + " h" : r.amount !== undefined ? r.amount + " " + ({ water: "ml", weight: "kg", measure: "cm", goal: "%", finance: "BRL", study: "min", book: "pág." }[r.type] || "") : "", r.status || r.category].filter(Boolean).join(" · "))}</small></div>${(r.history?.length ? iconBtn("history|" + r.id, "Histórico", "Clock3") : "") + (r.type === "plan" ? iconBtn("fromplan|" + r.id, "Registrar treino com esta ficha", "Dumbbell") : r.type === "workout" ? iconBtn("fromsession|" + r.id, "Registrar série", "Plus") : "") + iconBtn("edit|" + r.id, "Editar", "Pencil")}${iconBtn("delete|" + r.id, "Excluir", "Trash2")}</div>`,
      )
      .join("") || empty("Nenhum registro neste período.")) +
    "</section>"
  );
}
export function library(s, type) {
  if (type === "photo")
    return (
      pageHeading(
        moduleName(type),
        "Compare suas imagens lado a lado.",
        "newphoto",
        "Foto",
      ) + '<section id="photos" class="photos"></section>'
    );
  if (type && Object.hasOwn(schemas, type) && type !== "profile") {
    const rows = s.rows
      .filter((r) => r.type === type)
      .sort((a, b) => b.date.localeCompare(a.date));
    let summary = "";
    if (type === "habit") {
      summary =
        '<section class="card facts">' +
        [7, 30]
          .map((n) => {
            const stat = habitStats(s.rows, shift(s.today, 1 - n), s.today);
            return `<span>Consistência em ${n} dias<b>${stat.percent === null ? "—" : stat.percent + "%"}</b>${stat.done} concluídos de ${stat.total} previstos</span>`;
          })
          .join("") +
        "</section>";
    }
    if (type === "workout") {
      const sessions = rows.filter(
        (r) =>
          r.date >= shift(s.today, -((weekday(s.today) + 6) % 7)) &&
          r.date <= s.today &&
          r.status === "Realizado",
      );
      summary =
        '<section class="card"><h2>Treinos nesta semana</h2><p>' +
        sessions.length +
        " de " +
        Number(s.profile.workoutGoal || 3) +
        " sessões</p></section>";
    }
    if (type === "finance") {
      const monthly = rows.filter((r) =>
        r.date.startsWith(s.today.slice(0, 7)),
      );
      summary = `<section class="card facts">${[
        "Receita",
        "Despesa",
        "Orçamento",
      ]
        .map(
          (c) =>
            `<span>${c} no mês<b>${sum(
              monthly.filter((r) => r.category === c),
              "amount",
            ).toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}</b></span>`,
        )
        .join("")}</section>`;
    }
    return (
      pageHeading(
        moduleName(type),
        "Histórico e acompanhamento.",
        "new|" + type,
        "Adicionar",
      ) +
      summary +
      list(s, rows)
    );
  }
  return (
    pageHeading("Mais", "Seu espaço pessoal e preferências.") +
    heading("Layers", "Organização pessoal") +
    links([
      "routine",
      "habit",
      "goal",
      "journal",
      "study",
      "book",
      "skill",
      "screen",
      "financialGoal",
      "spirit",
      "reading",
      "finance",
    ]) +
    `<section class="card">${heading("Settings2", "Preferências e dados")}<div class="settings">${[
      ["profile", "Configurar perfil e aparência", "Settings2"],
      ["report", "Exportar para análise", "ClipboardList"],
      ["backup", "Criar backup", "Download"],
      ["import", "Restaurar backup", "Upload"],
      ["persist", "Solicitar armazenamento persistente", "Layers"],
      ["erase", "Apagar todos os dados", "Trash2"],
    ]
      .map(([a, l, i]) => button(a, l, i, "secondary"))
      .join(
        "",
      )}</div><p class="muted" id="offlineState">Aguardando o cache offline da versão de produção.</p><p class="muted">Último backup: ${esc(s.profile.lastBackup || "ainda não registrado")}. ${s.profile.lastBackup && s.profile.lastBackup < shift(s.today, -30) ? "Já passou um mês. Faça uma nova cópia." : "Guarde a cópia em local seguro."}</p></section>`
  );
}
export const metrics = {
  water: ["Água", "ml"],
  weight: ["Peso", "kg"],
  loadLog: ["Carga por exercício", "kg"],
  sleep: ["Sono", "h"],
  measure: ["Medida corporal", "cm"],
  study: ["Estudo", "min"],
  task: ["Atividades concluídas", ""],
  habit: ["Hábitos concluídos", ""],
  workout: ["Treinos realizados", ""],
  goal: ["Progresso das metas", "%"],
};
export function series(rows, type, end, n, category = "") {
  return Array.from({ length: n }, (_, i) => {
    const date = shift(end, i - n + 1);
    const data = rows.filter(
      (r) =>
        r.date === date &&
        (type === "habit"
          ? r.type === "task" && r.kind === "habit"
          : r.type === type) &&
        (!category || r.category === category || r.title === category),
    );
    let v = null;
    if (data.length) {
      if (type === "sleep")
        v = data.reduce((a, r) => a + sleepHours(r), 0) / data.length;
      else if (["weight", "measure", "goal", "loadLog"].includes(type))
        v = sum(data, "amount") / data.length;
      else if (["task", "habit"].includes(type))
        v = data.filter((r) => r.done).length;
      else if (type === "workout")
        v = data.filter((r) => r.status === "Realizado").length;
      else v = sum(data, "amount");
    }
    return { date, v };
  });
}
export function analytics(s) {
  const measures = [
    ...new Set(s.rows.filter((r) => r.type === s.metric).map((r) => r.title)),
  ];
  if (
    ["measure", "loadLog"].includes(s.metric) &&
    measures.length &&
    !measures.includes(s.filter)
  )
    s.filter = measures[0];
  const data = series(s.rows, s.metric, s.today, s.n, s.filter);
  const prior = series(s.rows, s.metric, shift(s.today, -s.n), s.n, s.filter);
  const comparison = [
    ["Período atual", data],
    ["Período anterior", prior],
  ]
    .map(([label, rows]) => {
      const avg = periodMean(rows);
      return `<span>${label}<b>${avg === null ? "—" : avg.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + " " + metrics[s.metric][1]}</b></span>`;
    })
    .join("");
  return (
    pageHeading("Evolução", "Acompanhe seus registros ao longo do tempo.") +
    `<section class="card"><div class="toolbar"><select id="metric" aria-label="Indicador">${Object.entries(
      metrics,
    )
      .map(
        ([k, [name]]) =>
          `<option value="${k}" ${k === s.metric ? "selected" : ""}>${name}</option>`,
      )
      .join(
        "",
      )}</select><select aria-label="Período" id="period">${[7, 30, 365].map((n) => `<option value="${n}" ${n === s.n ? "selected" : ""}>${n} dias</option>`).join("")}</select>${["measure", "loadLog"].includes(s.metric) && measures.length ? `<select id="categoryFilter" aria-label="Medida">${measures.map((m) => `<option ${m === s.filter ? "selected" : ""}>${esc(m)}</option>`).join("")}</select>` : `<input id="categoryFilter" aria-label="Filtrar título ou categoria" placeholder="Categoria ou título" value="${esc(s.filter)}">`}</div><h2>${metrics[s.metric][0]}</h2>${data.some((d) => d.v !== null) ? '<div class="chart"><canvas id="chart"></canvas></div>' : empty("Nenhum registro para este indicador no período selecionado.")}<h3 class="metric-title">Média dos dias com registros</h3><div class="facts">${comparison}</div></section>`
  );
}
export function periodMean(rows) {
  const values = rows.map((d) => d.v).filter((v) => v !== null);
  return values.length
    ? values.reduce((a, b) => a + b, 0) / values.length
    : null;
}
