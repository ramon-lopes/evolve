import { s, byId, baseProfile } from "./state.js";
import { all, advanceCalendar } from "../core/db.js";
import { day, pretty } from "../core/model.js";
import { ico, esc } from "../components/ui.js";
import { sections, dashboard, todayHeader } from "../features/dashboard.js";
import {
  agenda,
  health,
  library,
  analytics,
  series,
  metrics,
} from "../features/pages.js";
import { clearPhotos, photos } from "../features/photos.js";
let chart;
const nav = (key, label, icon, current) =>
  `<a href="#${key}" class="${current === key ? "active" : ""}" ${current === key ? 'aria-current="page"' : ""}>${ico(icon)}<span>${label}</span></a>`;
export async function render(db) {
  s.rows = await all(db);
  s.profile = byId("profile") || baseProfile;
  const now = day(new Date(), s.profile.zone);
  if (now !== s.today && s.selected === s.today) s.selected = now;
  s.today = now;
  await advanceCalendar(db, now, baseProfile);
  s.rows = await all(db);
  s.profile = byId("profile") || baseProfile;
  const [path, sub] = location.hash.slice(1).split("/"),
    route = sections.some((v) => v[0] === path) ? path : "hoje",
    section = sections.find((v) => v[0] === route);
  const menu = sections.map(([k, l, i]) => nav(k, l, i, route)).join("");
  document.documentElement.dataset.theme = s.profile.theme;
  document.documentElement.dataset.accent = s.profile.accent;
  chart?.destroy();
  clearPhotos();
  document.querySelector("#app").innerHTML =
    `<aside><div class="brand"><img src="./icons/192.png" alt="">Evolve</div><div class="sidegroup">ESPAÇO PESSOAL</div><nav>${menu}</nav><div class="sidegroup divider">ATALHOS</div><nav>${nav("mais/journal", "Meu diário", "NotebookPen", path + "/" + sub)}${nav("mais/goal", "Minhas metas", "Target", path + "/" + sub)}</nav><button class="user" data-action="profile"><span class="avatar">${s.profile.name ? esc(s.profile.name[0].toUpperCase()) : ico("Leaf")}</span><span><b>${esc(s.profile.name || "Meu perfil")}</b><small>Configurações</small></span>${ico("ChevronRight", 16)}</button></aside><div class="workspace"><div class="topbar"><span class="desktop">${ico("Layers", 16)} Meu espaço <i>/</i> <b>${section[1]}</b></span><span class="mobilebrand"><img src="./icons/192.png" alt=""> Evolve</span><span class="local"><i></i> Armazenamento local</span></div><main>${route === "hoje" ? todayHeader(s) + dashboard(s) : route === "agenda" ? agenda(s) : route === "saude" ? health(s) : route === "evolucao" ? analytics(s) : library(s, sub)}</main></div><nav class="bottom">${menu}</nav>`;
  const offline = document.querySelector("#offlineState");
  if (offline && "serviceWorker" in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.ready.then((reg) => {
      if (offline.isConnected && reg.active)
        offline.textContent = "Cache offline pronto neste navegador.";
    });
  }
  const photoBox = document.querySelector("#photos");
  if (photoBox) photoBox.innerHTML = photos(s.rows);
  const canvas = document.querySelector("#chart");
  if (canvas) {
    const { default: Chart } = await import("chart.js/auto");
    if (canvas.isConnected) {
      const data = series(s.rows, s.metric, s.today, s.n, s.filter);
      chart = new Chart(canvas, {
        type: "bar",
        data: {
          labels: data.map((d) =>
            pretty(d.date, { day: "2-digit", month: "2-digit" }),
          ),
          datasets: [
            {
              label: metrics[s.metric].join(" · "),
              data: data.map((d) => d.v),
              backgroundColor: "#61957a",
              borderRadius: 4,
            },
          ],
        },
        options: { maintainAspectRatio: false, animation: false },
      });
    }
  }
}
