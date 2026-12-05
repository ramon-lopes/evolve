import {
  pretty,
  weekday,
  shift,
  progress,
  sum,
  sleepHours,
} from "../core/model.js";
import { ico, esc, button, iconBtn, empty } from "../components/ui.js";
export const sections = [
  ["hoje", "Hoje", "Sun"],
  ["agenda", "Agenda", "CalendarDays"],
  ["saude", "Saúde", "HeartPulse"],
  ["evolucao", "Evolução", "ChartNoAxesCombined"],
  ["mais", "Mais", "LayoutGrid"],
];
export const shortcuts = [
  ["task", "Tarefa", "ListChecks", "sage"],
  ["water", "Água", "Droplets", "blue"],
  ["habit", "Hábito", "Repeat2", "amber"],
  ["journal", "Diário", "NotebookPen", "lilac"],
];
import { daily, getDay } from "../core/calendar.js";
export function week(date, active, cmd) {
  const first = shift(date, -((weekday(date) + 6) % 7));
  return (
    '<div class="week">' +
    Array.from({ length: 7 }, (_, i) => {
      const d = shift(first, i);
      return `<button class="${d === active ? "selected" : ""}" data-action="${cmd}|${d}"><small>${["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"][i]}</small><b>${Number(d.slice(-2))}</b></button>`;
    }).join("") +
    "</div>"
  );
}
export function taskList(tasks) {
  return tasks
    .map(
      (t) =>
        `<div class="row"><button class="check ${t.done ? "checked" : ""}" aria-label="${t.done ? "Desfazer" : "Concluir"} ${esc(t.title)}" data-action="toggle|${esc(t.id)}">${t.done ? ico("Check", 14) : ""}</button><div class="grow"><strong>${esc(t.title)}</strong><small>${esc([t.time, t.category, t.skipped ? "Pulado" : t.priority === "Alta" ? "Alta prioridade" : ""].filter(Boolean).join(" · "))}</small></div>${iconBtn("manage|" + t.id, "Opções da atividade", "MoreHorizontal")}</div>`,
    )
    .join("");
}
export function heading(icon, title, action = "", label = "") {
  return `<div class="cardhead"><h2>${ico(icon)}${title}</h2>${action ? button(action, label, "", "textlink") : ""}</div>`;
}
export function dashboard(s) {
  const { rows, today, profile, selected } = s;
  const tasks = daily(rows, today),
    active = tasks.filter((t) => !t.skipped),
    done = active.filter((t) => t.done).length;
  const next =
    active.find((t) => !t.done && t.priority === "Alta") ||
    active.find((t) => !t.done);
  const water = sum(
      rows.filter((r) => r.type === "water" && r.date === today),
      "amount",
    ),
    goal = Number(profile.waterGoal) || 2000;
  const selectedTasks = daily(rows, selected).filter((t) => t.kind !== "habit"),
    habits = tasks.filter((t) => t.kind === "habit");
  const currentTime = new Intl.DateTimeFormat("pt-BR", {
    timeZone: profile.zone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
  let upcoming;
  for (let i = 0; i < 8 && !upcoming; i++) {
    const d = shift(today, i);
    upcoming = getDay(s, d).find(
      (t) =>
        t.kind === "event" &&
        !t.done &&
        !t.skipped &&
        (i || t.time >= currentTime),
    );
  }
  const w = rows
      .filter((r) => r.type === "weight" && r.date <= today)
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) ||
          String(b.created || "").localeCompare(String(a.created || "")),
      )[0],
    slept = rows.find((r) => r.type === "sleep" && r.date === today),
    nextWorkout = rows
      .filter(
        (r) =>
          r.type === "workout" && r.status === "Planejado" && r.date >= today,
      )
      .sort((a, b) => a.date.localeCompare(b.date))[0];
  return `<div class="hero"><div class="hero-content"><div class="herolabel">${ico("Sunrise", 17)} FOCO DO DIA</div><h2>${esc(next?.title || "Planeje seu dia")}</h2><p>${next ? esc(next.time || "Atividade pendente") : "Escolha a próxima atividade da sua rotina."}</p>${button(next ? "manage|" + next.id : "new|task", next ? "Ver atividade" : "Adicionar tarefa", next ? "ArrowRight" : "Plus", "hero-btn")}</div></div>
<div class="quickhead"><h2>Registro rápido</h2></div><div class="quick">${shortcuts.map(([k, label, ic, c]) => `<button data-action="${k === "water" ? "water" : "new|" + k}"><span class="tile ${c}">${ico(ic)}</span>${label}${ico("Plus", 15)}</button>`).join("")}</div>
<div class="grid"><section class="card"><div class="cardhead"><h2>${ico("CalendarDays")} Minha agenda</h2><a href="#agenda">Ver agenda ${ico("ArrowUpRight", 14)}</a></div>${week(today, selected, "selectday")}${upcoming ? `<div class="upcoming">${ico("Clock3", 15)} Próximo compromisso · ${pretty(upcoming.date)} às ${esc(upcoming.time)} · ${esc(upcoming.title)}</div>` : ""}${taskList(selectedTasks.slice(0, 4)) || `<div class="blankline"><span class="tile sage">${ico("CalendarPlus")}</span><div><strong>Agenda livre</strong><small>Adicione uma atividade para este dia.</small></div>${iconBtn("newday|event", "Adicionar compromisso", "Plus")}</div>`}</section>
<section class="card"><div class="cardhead"><h2>${ico("Activity")} Progresso diário</h2></div><div class="progressbody"><div class="ring" style="--p:${progress(active) || 0}%"><strong>${active.length ? progress(active) + "%" : "—"}</strong></div><div><strong>${active.length ? done + " de " + active.length : "Sem atividades"}</strong><small>${active.length ? "atividades concluídas" : "planejadas para hoje"}</small></div></div></section>
<section class="card">${heading("Repeat2", "Meus hábitos", "new|habit", "+ Criar hábito")}${taskList(habits) || empty("Seus hábitos programados para hoje aparecem aqui.")}</section>
${profile.metrics !== "Ocultar" ? `<section class="card hydration">${heading("Droplets", "Hidratação", "water", "Registrar")}<div class="amount">${(water / 1000).toLocaleString("pt-BR")} <small>L / ${(goal / 1000).toLocaleString("pt-BR")} L</small></div><progress max="${goal}" value="${water}"></progress></section><section class="card full">${heading("HeartPulse", "Saúde de hoje")}<div class="facts"><span>Peso recente<b>${w ? esc(w.amount) + " kg" : "—"}</b></span><span>Sono registrado<b>${slept ? sleepHours(slept).toFixed(1) + " h" : "—"}</b></span><span>Próximo treino<b>${esc(nextWorkout?.title || "—")}</b></span></div></section>` : ""}</div>`;
}
export function pageHeading(title, sub, act, label) {
  return `<header class="pagehead"><div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div>${act ? button(act, label, "Plus", "primary") : ""}</header>`;
}
export function todayHeader(s) {
  const hr = Number(
    new Intl.DateTimeFormat("pt-BR", {
      timeZone: s.profile.zone,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date()),
  );
  return pageHeading(
    (hr < 12 ? "Bom dia" : hr < 18 ? "Boa tarde" : "Boa noite") +
      (s.profile.name ? ", " + s.profile.name.split(" ")[0] : "") +
      ".",
    pretty(s.today, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
    "quick",
    "Novo registro",
  );
}
