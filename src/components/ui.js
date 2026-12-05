import {
  createElement,
  Leaf,
  PanelTop,
  CalendarDays,
  HeartPulse,
  ChartNoAxesCombined,
  LayoutGrid,
  Plus,
  ChevronRight,
  ChevronLeft,
  ArrowUpRight,
  ArrowRight,
  Sun,
  Sunrise,
  Check,
  CheckCheck,
  Clock3,
  ListChecks,
  Droplets,
  Repeat2,
  BookOpen,
  Settings2,
  CalendarPlus,
  Activity,
  Scale,
  Moon,
  NotebookPen,
  Target,
  Wallet,
  Flame,
  Layers,
  CloudCheck,
  Undo2,
  SlidersHorizontal,
  X,
  Download,
  Upload,
  Pencil,
  Trash2,
  MoreHorizontal,
  Mountain,
  Flower2,
  ClipboardList,
  Utensils,
  Dumbbell,
  GraduationCap,
} from "lucide/dist/esm/lucide/src/lucide.js";
const icons = {
  Leaf,
  PanelTop,
  CalendarDays,
  HeartPulse,
  ChartNoAxesCombined,
  LayoutGrid,
  Plus,
  ChevronRight,
  ChevronLeft,
  ArrowUpRight,
  ArrowRight,
  Sun,
  Sunrise,
  Check,
  CheckCheck,
  Clock3,
  ListChecks,
  Droplets,
  Repeat2,
  BookOpen,
  Settings2,
  CalendarPlus,
  Activity,
  Scale,
  Moon,
  NotebookPen,
  Target,
  Wallet,
  Flame,
  Layers,
  CloudCheck,
  Undo2,
  SlidersHorizontal,
  X,
  Download,
  Upload,
  Pencil,
  Trash2,
  MoreHorizontal,
  Mountain,
  Flower2,
  ClipboardList,
  Utensils,
  Dumbbell,
  GraduationCap,
};
export const ico = (name, size = 20) =>
  createElement(icons[name] || Leaf, {
    width: size,
    height: size,
    "stroke-width": 1.7,
    "aria-hidden": "true",
  }).outerHTML;
export const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const button = (action, label, icon = "", cls = "") =>
  `<button class="${cls}" data-action="${esc(action)}">${icon ? ico(icon, 17) : ""}${esc(label)}</button>`;
export const iconBtn = (action, label, icon) =>
  `<button class="icon" aria-label="${esc(label)}" title="${esc(label)}" data-action="${esc(action)}">${ico(icon, 18)}</button>`;
export const empty = (label) => `<p class="empty">${esc(label)}</p>`;
export function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

let toastTimer;
export function toast(msg) {
  const t = document.querySelector("#toast");
  t.textContent = msg;
  t.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("visible"), 4000);
}

export function error(e) {
  const msg =
    e.name === "QuotaExceededError"
      ? "Armazenamento cheio. Exporte um backup e libere espaço."
      : e.message || "Não foi possível concluir.";
  const el = document.querySelector("#formError");
  if (document.querySelector("dialog").open) {
    const box = el || document.createElement("p");
    box.setAttribute("role", "alert");
    box.textContent = msg;
    if (!el) document.querySelector("dialog").append(box);
  } else toast(msg);
}
