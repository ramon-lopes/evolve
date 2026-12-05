import { s, byId } from "./state.js";
import { render as renderShell } from "./shell.js";
import { shift, weekday, validDate, validate, schemas } from "../core/model.js";
import {
  all,
  save,
  transact,
  materialize,
  moveTask,
  remove,
  restore,
  parseBackup,
} from "../core/db.js";
import { calendarFile, report } from "../core/report.js";
import { historyEntry } from "../core/history.js";
import { conflicts, installments } from "../core/schedule.js";
import { encrypt, decrypt } from "../core/encryption.js";
import { compress, encode } from "../features/photos.js";
import { shortcuts } from "../features/dashboard.js";
import { moduleName, modules } from "../features/pages.js";
import { sheet, dialog, editor } from "../components/forms.js";
import { button, download, esc, toast, error } from "../components/ui.js";
export function bindActions(db) {
  let editing, backupRaw;
  const render = () => renderShell(db);
  function edit(type, record, date = s.today) {
    editing = record || { type };
    sheet(
      type === "profile"
        ? "Configurar perfil"
        : (record?.id ? "Editar " : "Adicionar ") +
            schemas[type][0].toLowerCase(),
      editor(type, date, record, s.rows),
    );
  }
  function confirmSheet(title, msg, action, label) {
    sheet(
      title,
      `<p>${esc(msg)}</p><footer>${button("close", "Cancelar", "", "secondary")}${button(action, label, "", "primary")}</footer>`,
    );
  }
  async function finish(msg) {
    dialog().close();
    await render();
    if (msg) toast(msg);
  }
  function waterSheet() {
    sheet(
      "Registrar água",
      `<div class="settings">${[150, 250, 500].map((v) => button("drink|" + v, v + " ml", "Droplets", "secondary")).join("")}${button("new|water", "Outra quantidade", "Plus", "secondary")}</div>`,
    );
  }
  function manage(r) {
    sheet(
      r.title,
      `<p>${esc([r.date, [r.time, r.end].filter(Boolean).join(" – "), r.note, r.skipped].filter(Boolean).join(" · "))}</p><div class="settings">${button("toggle|" + r.id, r.done ? "Desfazer conclusão" : "Concluir atividade", "Check", "primary")}${button("edit|" + r.id, "Editar ou reagendar", "Pencil", "secondary")}${r.source && byId(r.source) ? button("edit|" + r.source, "Editar modelo", "Layers", "secondary") : ""}${button("delay|" + r.id, "Adiar um dia", "CalendarDays", "secondary")}${button("up|" + r.id, "Mover para cima", "ListChecks", "secondary")}${button("down|" + r.id, "Mover para baixo", "ListChecks", "secondary")}${button("first|" + r.id, "Priorizar atividade", "ListChecks", "secondary")}${button("skip|" + r.id, "Pular com motivo", "ArrowRight", "secondary")}</div>`,
    );
  }
  function reportSheet() {
    sheet(
      "Exportar para análise",
      `<form id="reportForm"><div class="fields"><label>De<input name="start" type="date" value="${shift(s.today, -6)}" required></label><label>Até<input name="end" type="date" value="${s.today}" required></label><fieldset><legend>Incluir no relatório</legend>${["task", "sleep", "workout", "weight", "measure", "water", "study", "goal", "journal", "spirit", "finance"].map((t) => `<label class="option"><input type="checkbox" name="types" value="${t}" ${t === "task" ? "checked" : ""}>${esc(moduleName(t))}</label>`).join("")}</fieldset>${
        s.rows.some((r) => r.type === "journal")
          ? `<details><summary>Selecionar reflexões do diário</summary>${s.rows
              .filter((r) => r.type === "journal")
              .map(
                (r) =>
                  `<label class="option"><input type="checkbox" name="entryId" value="${esc(r.id)}">${esc(r.date)} · ${esc(r.title)}</label>`,
              )
              .join("")}</details>`
          : ""
      }<label>Formato<select name="format"><option>Markdown</option><option>Texto</option><option>JSON</option><option>CSV</option></select></label><label class="option"><input type="checkbox" name="prompt"> Incluir prompt de orientação</label></div><footer><button class="primary">Gerar prévia</button></footer></form>`,
    );
  }
  function previewRestore(raw) {
    const records = parseBackup(raw);
    backupRaw = raw;
    confirmSheet(
      "Substituir dados locais?",
      records.length +
        " registros válidos, incluindo " +
        records.filter((r) => r.type === "photo").length +
        " fotografias. Todo o conteúdo atual será substituído.",
      "restore",
      "Restaurar",
    );
  }
  let exportFormat;
  async function act(action) {
    const [cmd, arg, ...rest] = action.split("|");
    const r = byId(arg);
    switch (cmd) {
      case "up":
      case "down":
        await moveTask(db, arg, cmd === "up" ? -1 : 1);
        await finish("Ordem atualizada.");
        break;
      case "close":
        dialog().close();
        break;
      case "quick":
        sheet(
          "Novo registro",
          '<div class="settings">' +
            [
              ...shortcuts.map((a) => a[0]),
              "event",
              "sleep",
              "weight",
              "goal",
              "study",
            ]
              .map((k) =>
                button(
                  k === "water" ? "water" : "new|" + k,
                  moduleName(k),
                  modules[k],
                  "secondary",
                ),
              )
              .join("") +
            "</div>",
        );
        break;
      case "fromplan":
        edit("workout", {
          type: "workout",
          plan: r.title,
          title: r.title,
          date: s.today,
          note: r.exercises,
          status: "Realizado",
        });
        break;
      case "fromsession":
        edit("loadLog", {
          type: "loadLog",
          session: r.title,
          date: r.date,
          sessionId: r.id,
        });
        break;
      case "profile":
        edit("profile", s.profile);
        break;
      case "new":
      case "newday":
        edit(arg, undefined, cmd === "newday" ? s.selected : s.today);
        break;
      case "history":
        sheet(
          "Histórico de alterações",
          (r.history || [])
            .map(
              (h) =>
                "<p>" +
                esc(new Date(h.date).toLocaleDateString("pt-BR")) +
                " · " +
                esc(Object.values(h.fields).join(" · ")) +
                "</p>",
            )
            .join(""),
        );
        break;
      case "edit":
        edit(r.type, r);
        break;
      case "manage":
        manage(r);
        break;
      case "toggle":
        if (r.kind === "habit" && Number(r.target) > 0 && !r.done) {
          editing = r;
          sheet(
            "Registrar hábito",
            `<form id="habitForm"><label>Quantidade realizada (${esc(r.unit || "unidades")})<input type="number" name="quantity" min="0" max="1000000" step="any" value="${Number(r.quantity || r.target)}" required></label><p>Meta de hoje: ${Number(r.target)} ${esc(r.unit)}</p><footer><button class="primary">Registrar</button></footer></form>`,
          );
          break;
        }
        await save(db, { ...r, done: !r.done, skipped: "", touched: true });
        await finish(r.done ? "Conclusão desfeita." : "Atividade concluída.");
        break;
      case "delay":
        await save(db, { ...r, date: shift(r.date, 1), touched: true });
        await finish("Atividade adiada.");
        break;
      case "first":
        await save(db, {
          ...r,
          priority: "Alta",
          order: -Date.now(),
          touched: true,
        });
        await finish("Prioridade atualizada.");
        break;
      case "skip":
        editing = r;
        sheet(
          "Pular atividade",
          '<form id="skipForm"><label>Motivo<input name="reason" required maxlength="500"></label><footer><button class="primary">Confirmar</button></footer></form>',
        );
        break;
      case "water":
        waterSheet();
        break;
      case "drink":
        await save(db, { type: "water", date: s.today, amount: Number(arg) });
        await finish(arg + " ml registrados.");
        break;
      case "selectday":
      case "pickday":
        s.selected = arg;
        if (arg >= s.today) await materialize(db, arg, s.profile.period);
        await render();
        break;
      case "openocc":
        if (arg >= s.today) await materialize(db, arg, s.profile.period);
        s.rows = await all(db);
        manage(byId(rest.join("|")));
        break;
      case "mode":
        s.mode = arg;
        await render();
        break;
      case "ics": {
        const start =
          s.mode === "Semana"
            ? shift(s.selected, -((weekday(s.selected) + 6) % 7))
            : s.mode === "Mês"
              ? s.selected.slice(0, 8) + "01"
              : s.selected;
        let end = s.mode === "Semana" ? shift(start, 6) : start;
        if (s.mode === "Mês")
          while (shift(end, 1).slice(0, 7) === start.slice(0, 7))
            end = shift(end, 1);
        download("agenda.ics", calendarFile(s, start, end), "text/calendar");
        break;
      }
      case "delete":
        confirmSheet(
          "Excluir registro?",
          r.title || moduleName(r.type),
          "delok|" + r.id,
          "Excluir",
        );
        break;
      case "delok":
        if (r.source)
          await save(db, {
            ...r,
            touched: true,
            skipped: "Cancelado",
            done: false,
          });
        else await remove(db, arg);
        await finish("Registro atualizado.");
        break;
      case "backup":
        sheet(
          "Backup dos dados",
          '<p>O arquivo contém dados privados. Use uma senha para criptografar a cópia e guarde-a em um local seguro.</p><label>Senha opcional<input type="password" id="backupPass" autocomplete="new-password"></label><label class="option"><input id="includePhotos" type="checkbox"> Incluir fotografias</label><footer>' +
            button("backok", "Baixar backup", "Download", "primary") +
            "</footer>",
        );
        break;
      case "backok": {
        const withPhotos = document.querySelector("#includePhotos").checked;
        const rows = await all(db);
        const records = await Promise.all(
          rows
            .filter((r) => r.type !== "photo" || withPhotos)
            .map(async (r) =>
              r.type === "photo" ? { ...r, blob: await encode(r.blob) } : r,
            ),
        );
        const plain = JSON.stringify({ format: "evolve", version: 1, records });
        const password = document.querySelector("#backupPass").value;
        download(
          "evolve-" + s.today + ".json",
          password ? await encrypt(plain, password) : plain,
          "application/json",
        );
        await save(db, { ...s.profile, lastBackup: s.today });
        await finish("Backup gerado.");
        break;
      }
      case "import":
        sheet(
          "Restaurar backup",
          '<label>Arquivo Evolve (.json)<input type="file" id="backupFile" accept="application/json,.json"></label>',
        );
        break;
      case "restore":
        await restore(db, backupRaw);
        backupRaw = null;
        await finish("Backup restaurado.");
        break;
      case "erase":
        confirmSheet(
          "Apagar todos os dados?",
          "Esta ação remove o perfil, fotos e todos os registros deste dispositivo.",
          "eraseok",
          "Apagar tudo",
        );
        break;
      case "eraseok":
        await transact(db, (store) => store.clear());
        await finish("Dados apagados.");
        break;
      case "persist":
        toast(
          (await navigator.storage?.persist?.())
            ? "Armazenamento persistente autorizado."
            : "O navegador gerencia a retenção neste dispositivo.",
        );
        break;
      case "newphoto":
        sheet(
          "Adicionar fotografia",
          '<form id="photoForm"><div class="fields"><label>Imagem<input type="file" accept="image/*" name="file" required></label><label>Data<input type="date" name="date" required value="' +
            s.today +
            '"></label><label>Vista<select name="view"><option>Frontal</option><option>Lateral</option><option>Posterior</option></select></label></div><footer><button class="primary">Salvar foto</button></footer></form>',
        );
        break;
      case "report":
        reportSheet();
        break;
      case "copy":
        await navigator.clipboard.writeText(
          document.querySelector("#output").value,
        );
        toast("Relatório copiado.");
        break;
      case "export":
        download(
          "evolve-relatorio." +
            { Markdown: "md", Texto: "txt", JSON: "json", CSV: "csv" }[
              exportFormat
            ],
          document.querySelector("#output").value,
          "text/plain;charset=utf-8",
        );
        break;
    }
  }
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]");
    if (el) {
      e.preventDefault();
      act(el.dataset.action).catch(error);
    }
  });
  document.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    const fd = new FormData(form);
    try {
      if (form.id === "editForm") {
        const row = { ...editing, ...Object.fromEntries(fd) };
        if (schemas[row.type][1].some((f) => f.key === "days"))
          row.days = fd.getAll("weekday").join(",");
        delete row.weekday;
        if (row.source) row.touched = true;
        if (["profile", "goal"].includes(row.type) && editing.created)
          row.history = [...(editing.history || []), historyEntry(editing)];
        delete row.count;
        delete row.seriesMode;
        if (
          row.type === "event" &&
          form.dataset.conflict !== JSON.stringify(row) &&
          conflicts(row, s.rows)
        ) {
          form.dataset.conflict = JSON.stringify(row);
          throw Error(
            "Conflito de horário. Ajuste o compromisso ou salve novamente para manter ambos.",
          );
        }
        if (
          row.type === "finance" &&
          !editing.id &&
          fd.get("seriesMode") !== "Único"
        ) {
          const records = installments(
            row,
            Number(fd.get("count")),
            fd.get("seriesMode") === "Mensal",
          );
          const stamp = new Date().toISOString();
          for (const item of records) validate(item);
          await transact(db, (store) => {
            for (const item of records)
              store.add({ ...item, created: stamp, updated: stamp });
          });
        } else await save(db, row);
        await finish("Registro salvo.");
      } else if (form.id === "habitForm") {
        const q = Number(fd.get("quantity"));
        await save(db, {
          ...editing,
          quantity: q,
          done: q >= Number(editing.target),
          touched: true,
          skipped: "",
        });
        await finish("Quantidade registrada.");
      } else if (form.id === "skipForm") {
        await save(db, {
          ...editing,
          skipped: String(fd.get("reason")).trim() || "Imprevisto",
          done: false,
          touched: true,
        });
        await finish("Atividade pulada.");
      } else if (form.id === "decryptForm") {
        previewRestore(
          await decrypt(JSON.parse(backupRaw), fd.get("password")),
        );
      } else if (form.id === "photoForm") {
        await save(db, {
          type: "photo",
          date: fd.get("date"),
          view: fd.get("view"),
          blob: await compress(fd.get("file")),
        });
        await finish("Fotografia salva.");
      } else if (form.id === "reportForm") {
        if (fd.get("end") < fd.get("start"))
          throw Error("Confira o intervalo de datas.");
        exportFormat = fd.get("format");
        const content = report(
          s.rows.filter(
            (r) => r.type !== "journal" || fd.getAll("entryId").includes(r.id),
          ),
          fd.get("start"),
          fd.get("end"),
          fd.getAll("types"),
          exportFormat,
          fd.has("prompt"),
        );
        sheet(
          "Revisar relatório",
          `<label>Edite ou remova informações antes de compartilhar<textarea id="output" rows="12">${esc(content)}</textarea></label><footer>${button("copy", "Copiar", "ClipboardList", "secondary")}${button("export", "Baixar", "Download", "primary")}</footer>`,
        );
      }
    } catch (err) {
      error(err);
    }
  });
  document.addEventListener("change", async (e) => {
    try {
      const el = e.target;
      if (el.id === "backupFile") {
        if (!el.files[0]) return;
        if (el.files[0].size > 150e6) throw Error("Arquivo excede 150 MB.");
        const raw = await el.files[0].text();
        if (JSON.parse(raw)?.format === "evolve-encrypted") {
          backupRaw = raw;
          sheet(
            "Desbloquear backup",
            '<form id="decryptForm"><label>Senha do backup<input type="password" name="password" required></label><p role="alert" id="formError"></p><footer><button class="primary">Ver prévia</button></footer></form>',
          );
        } else previewRestore(raw);
      }

      if (el.id === "agendaDate" && validDate(el.value)) {
        s.selected = el.value;
        await render();
      }
      if (
        el.id === "metric" ||
        el.id === "period" ||
        el.id === "categoryFilter"
      ) {
        if (el.id === "metric") {
          s.metric = el.value;
          s.filter = "";
        } else if (el.id === "period") s.n = Number(el.value);
        else s.filter = el.value;
        await render();
      }
    } catch (err) {
      error(err);
    }
  });
}
