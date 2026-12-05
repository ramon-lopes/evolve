import { day } from "../core/model.js";
export const s = {
  rows: [],
  today: day(),
  selected: day(),
  mode: "Dia",
  n: 7,
  metric: "water",
  filter: "",
};
export const baseProfile = {
  id: "profile",
  type: "profile",
  zone: "America/Sao_Paulo",
  theme: "Automático",
  accent: "Floresta",
  period: "Todos",
  workoutGoal: 3,
  waterGoal: 2000,
  metrics: "Exibir",
};
export const byId = (id) => s.rows.find((r) => r.id === id);
