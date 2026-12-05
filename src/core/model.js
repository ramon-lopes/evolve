export const day = (date = new Date(), zone = "America/Sao_Paulo") =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
export function shift(date, n) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const weekday = (date) => new Date(date + "T12:00:00Z").getUTCDay();
export const pretty = (date, opts = { day: "numeric", month: "long" }) =>
  new Intl.DateTimeFormat("pt-BR", { ...opts, timeZone: "UTC" }).format(
    new Date(date + "T12:00:00Z"),
  );
export const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export const sleepHours = (r) =>
  ((minutes(r.wake) - minutes(r.bed) + 1440) % 1440) / 60;
export const sum = (rows, key) => rows.reduce((s, r) => s + Number(r[key]), 0);
export const progress = (rows) =>
  rows.length
    ? Math.round((100 * rows.filter((r) => r.done).length) / rows.length)
    : null;
const field = (key, label, type = "text", extra = {}) => ({
  key,
  label,
  type,
  ...extra,
});
const title = field("title", "Nome", "text", { required: true }),
  date = field("date", "Data", "date", { required: true }),
  note = field("note", "Observações", "textarea"),
  time = field("time", "Horário", "time"),
  category = field("category", "Categoria"),
  days = field("days", "Dias da semana", "days", { required: true });
const num = (key, label, min = 0, max = 1000000, required = true) =>
  field(key, label, "number", { min, max, required });
const pick = (key, label, options) =>
  field(key, label, "select", { options: options.split("|"), required: true });
const priority = pick("priority", "Prioridade", "Normal|Alta|Baixa"),
  period = pick("period", "Período", "Todos|Férias|Letivo|Feriado|Trabalho");
export const schemas = {
  photo: [
    "Foto",
    [
      { key: "date", label: "Data", type: "date", required: true },
      {
        key: "view",
        label: "Vista",
        type: "select",
        options: ["Frontal", "Lateral", "Posterior"],
        required: true,
      },
    ],
  ],
  profile: [
    "Perfil",
    [
      field("name", "Como quer ser chamado?"),
      field("age", "Idade", "number", { min: 1, max: 125 }),
      field("height", "Altura (cm)", "number", { min: 30, max: 280 }),
      num("initialWeight", "Peso inicial (kg)", 1, 600, false),
      num("target", "Meta de peso (kg)", 1, 600, false),
      field("objective", "Objetivo físico"),
      field("education", "Formação e estudos"),
      field("values", "Valores pessoais"),
      field("career", "Objetivo profissional"),
      field("zone", "Fuso horário", "text", {
        required: true,
        initial: "America/Sao_Paulo",
      }),
      pick("theme", "Aparência", "Automático|Claro|Escuro"),
      pick("accent", "Cor de destaque", "Floresta|Oceano|Ameixa"),
      period,
      num("workoutGoal", "Treinos por semana", 1, 30, false),
      num("waterGoal", "Meta de água (ml)", 1, 15000),
      pick("metrics", "Indicadores de saúde", "Exibir|Ocultar"),
    ],
  ],
  task: ["Tarefa", [title, date, time, priority, category, note]],
  event: [
    "Compromisso",
    [
      title,
      date,
      field("time", "Início", "time", { required: true }),
      field("end", "Fim", "time", { required: true }),
      pick("repeat", "Repetição", "Uma vez|Diária|Semanal"),
      category,
      priority,
      note,
    ],
  ],
  routine: [
    "Rotina",
    [
      title,
      date,
      days,
      period,
      num("duration", "Duração estimada por atividade (min)", 1, 1440, false),
      field(
        "exceptions",
        "Datas de exceção (AAAA-MM-DD, separadas por vírgula)",
      ),
      field(
        "items",
        "Atividades em ordem (uma por linha, horário opcional HH:MM)",
        "textarea",
        { required: true },
      ),
      note,
    ],
  ],
  habit: [
    "Hábito",
    [
      title,
      date,
      days,
      time,
      category,
      field("unit", "Unidade"),
      num("target", "Meta por dia", 0.01, 100000, false),
      pick("status", "Estado", "Ativo|Pausado|Arquivado"),
      note,
    ],
  ],
  water: ["Água", [date, num("amount", "Quantidade (ml)", 1, 10000)]],
  weight: ["Peso", [date, num("amount", "Peso (kg)", 1, 600), note]],
  sleep: [
    "Sono",
    [
      field("date", "Data ao acordar", "date", { required: true }),
      field("bed", "Hora de dormir", "time", { required: true }),
      field("wake", "Hora de acordar", "time", { required: true }),
      pick("quality", "Qualidade", "Boa|Regular|Ruim"),
      num("awakenings", "Despertares", 0, 100, false),
      note,
    ],
  ],
  measure: [
    "Medida corporal",
    [title, date, num("amount", "Medida (cm)", 0.1, 500), note],
  ],
  workout: [
    "Treino",
    [
      title,
      date,
      pick("status", "Estado", "Planejado|Realizado"),
      field("plan", "Ficha de treino"),
      field("exercise", "Exercício"),
      num("sets", "Séries", 1, 100, false),
      num("reps", "Repetições", 1, 500, false),
      num("load", "Carga (kg)", 0, 2000, false),
      num("rest", "Descanso (segundos)", 0, 3600, false),
      note,
    ],
  ],
  meal: [
    "Refeição",
    [
      pick("title", "Refeição", "Café da manhã|Almoço|Lanche|Jantar|Outra"),
      date,
      pick("status", "Estado", "Realizada|Planejada"),
      field("foods", "Alimentos", "textarea", { required: true }),
      field("quantity", "Quantidade"),
      num("calories", "Energia informada (kcal)", 0, 20000, false),
      num("protein", "Proteína (g)", 0, 2000, false),
      num("carbs", "Carboidratos (g)", 0, 2000, false),
      num("fat", "Gordura (g)", 0, 2000, false),
      note,
    ],
  ],
  exercise: ["Exercício", [title, date, category, note]],
  loadLog: [
    "Série de exercício",
    [
      title,
      date,
      field("session", "Sessão de treino"),
      num("sets", "Séries", 1, 100),
      num("reps", "Repetições", 1, 1000),
      num("amount", "Carga (kg)", 0, 2000),
      num("rest", "Descanso (s)", 0, 3600, false),
      note,
    ],
  ],
  screen: [
    "Tempo de tela",
    [title, date, num("amount", "Tempo informado (min)", 0, 1440), note],
  ],
  financialGoal: [
    "Objetivo financeiro",
    [
      title,
      date,
      num("amount", "Valor poupado (R$)", 0),
      num("target", "Meta (R$)", 0.01),
      field("deadline", "Prazo", "date"),
      note,
    ],
  ],
  medical: [
    "Saúde complementar",
    [
      title,
      date,
      time,
      pick("category", "Tipo", "Medicamento|Consulta|Exame|Sintoma|Observação"),
      note,
    ],
  ],
  plan: [
    "Ficha de treino",
    [
      title,
      date,
      days,
      field(
        "exercises",
        "Exercícios, séries, repetições e descanso (um por linha)",
        "textarea",
        { required: true },
      ),
      note,
    ],
  ],
  reading: [
    "Plano de leitura bíblica",
    [
      title,
      date,
      days,
      field("chapters", "Capítulos previstos", "textarea", { required: true }),
      field("completed", "Capítulos lidos", "textarea"),
      note,
    ],
  ],
  spirit: [
    "Espiritualidade",
    [
      title,
      date,
      pick(
        "category",
        "Tipo",
        "Oração|Plano de leitura|Capítulos lidos|Gratidão|Pedido|Versículo|Reflexão|Igreja",
      ),
      note,
    ],
  ],
  goal: [
    "Meta",
    [
      title,
      date,
      category,
      pick("term", "Horizonte", "Curto prazo|Médio prazo|Longo prazo"),
      field("deadline", "Prazo", "date"),
      field("motive", "Motivação"),
      num("amount", "Progresso (%)", 0, 100),
      field("steps", "Etapas intermediárias", "textarea"),
      field("linkedTasks", "Tarefas relacionadas"),
      pick("status", "Estado", "Em andamento|Concluída|Pausada"),
      note,
    ],
  ],
  study: [
    "Estudo",
    [title, date, num("amount", "Tempo (min)", 1, 1440), category, note],
  ],
  book: ["Livro", [title, date, num("amount", "Páginas lidas"), note]],
  journal: [
    "Diário",
    [
      title,
      date,
      pick("category", "Revisão", "Diária|Semanal|Mensal"),
      field("mood", "Como se sentiu?"),
      field("note", "Pensamentos, aprendizados e gratidão", "textarea"),
    ],
  ],
  skill: [
    "Desenvolvimento pessoal",
    [title, date, category, field("activity", "Atividade prática"), note],
  ],
  finance: [
    "Finanças",
    [
      title,
      date,
      pick("category", "Operação", "Despesa|Receita|Orçamento"),
      field("group", "Categoria"),
      num("amount", "Valor (R$)", 0.01),
      pick("status", "Situação", "Pago|Pendente"),
      note,
    ],
  ],
};
export function validDate(value) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value + "T12:00Z")) &&
    shift(value, 0) === value
  );
}
export function validate(r) {
  if (!Object.hasOwn(schemas, r.type))
    throw Error("Tipo de registro inválido.");
  for (const f of schemas[r.type][1]) {
    const v = r[f.key];
    if (v == null || v === "") {
      if (f.required) throw Error("Preencha " + f.label + ".");
      continue;
    }
    if (
      typeof v !== "string" &&
      !(f.type === "number" && typeof v === "number")
    )
      throw Error("Campo inválido.");
    if (
      (f.type === "number" &&
        (!Number.isFinite(Number(v)) || +v < f.min || +v > f.max)) ||
      (f.type === "date" && !validDate(v)) ||
      (f.type === "select" && !f.options.includes(v)) ||
      (f.type === "days" && !/^[0-6](,[0-6])*$/.test(v)) ||
      (f.type === "time" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) ||
      String(v).length > 20000 ||
      (f.required && !String(v).trim())
    )
      throw Error("Confira " + f.label + ".");
  }
  if (r.exceptions && r.exceptions.split(",").some((v) => !validDate(v.trim())))
    throw Error("Confira as datas de exceção.");
  if (
    r.type === "finance" &&
    Math.abs(Number(r.amount) * 100 - Math.round(Number(r.amount) * 100)) > 1e-7
  )
    throw Error("Use até duas casas decimais.");
  if (r.type === "sleep" && r.bed === r.wake)
    throw Error("Informe horários de sono distintos.");
  if (r.type === "profile")
    new Intl.DateTimeFormat("pt-BR", { timeZone: r.zone });
  if (r.deadline && r.deadline < r.date)
    throw Error("O prazo antecede o início.");
  return r;
}
export function occurrences(rows, date, period) {
  const out = [];
  for (const r of rows) {
    if (
      !["routine", "habit", "event"].includes(r.type) ||
      r.date > date ||
      r.exceptions
        ?.split(",")
        .map((v) => v.trim())
        .includes(date)
    )
      continue;
    if (r.type === "event") {
      if (
        (r.repeat === "Uma vez" && r.date !== date) ||
        (r.repeat === "Semanal" && weekday(date) !== weekday(r.date))
      )
        continue;
    } else if (
      !r.days.split(",").includes(String(weekday(date))) ||
      (r.status && r.status !== "Ativo") ||
      (r.period && r.period !== "Todos" && r.period !== period)
    )
      continue;
    const items =
      r.type === "routine"
        ? r.items
            .split("\n")
            .map((v) => v.trim())
            .filter(Boolean)
        : [r.title];
    items.forEach((item, i) => {
      const m =
        r.type === "routine" &&
        item.match(/^([01]\d:[0-5]\d|2[0-3]:[0-5]\d)\s+(.+)/);
      out.push({
        id: [r.id, date, i].join(":"),
        type: "task",
        source: r.id,
        originDate: date,
        kind: r.type,
        title: m ? m[2] : item,
        date,
        time: m ? m[1] : r.time || "",
        end: r.end || "",
        category: r.category || "",
        priority: r.priority || "Normal",
        order: i,
        note: r.note || "",
        target: r.target || "",
        unit: r.unit || "",
      });
    });
  }
  return out;
}
