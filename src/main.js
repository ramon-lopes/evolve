import "./styles/app.css";
import { s } from "./app/state.js";
import { render as renderShell } from "./app/shell.js";
import { bindActions } from "./app/actions.js";
import { openDB } from "./core/db.js";
import { day } from "./core/model.js";
import { dueReminders } from "./core/reminders.js";
import { dialog } from "./components/forms.js";
import { toast, error } from "./components/ui.js";
let db,
  ready = false;
const render = () => renderShell(db);
window.addEventListener("hashchange", () => {
  dialog().close();
  if (ready) render().catch(error);
  window.scrollTo(0, 0);
});
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => toast("Falha ao preparar cache offline. Reabra com conexão."));
async function start() {
  db = await openDB();
  bindActions(db);
  await render();
  ready = true;
  let lastMinute = "";
  const notify = () => {
    if (document.visibilityState !== "visible" || dialog().open) return;
    const now = new Date(),
      time = new Intl.DateTimeFormat("pt-BR", {
        timeZone: s.profile.zone,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).format(now),
      key = s.today + time;
    if (lastMinute === key) return;
    lastMinute = key;
    const due = dueReminders(s.rows, s.today, time);
    if (due.length) toast(time + " · " + due.map((r) => r.title).join(" · "));
  };
  setInterval(notify, 15000);
  notify();
  setInterval(() => {
    if (
      document.visibilityState === "visible" &&
      !dialog().open &&
      day(new Date(), s.profile.zone) !== s.today
    )
      render().catch(error);
  }, 30000);
}
start().catch(error);
