import { schemas } from "../core/model.js";
import { esc, button, iconBtn } from "./ui.js";
export const dialog = () => document.querySelector("#sheet");
export function sheet(title, html) {
  const d = dialog();
  d.setAttribute("aria-label", title);
  d.innerHTML = `<div class="sheethead"><h2>${esc(title)}</h2>${iconBtn("close", "Fechar", "X")}</div>${html}`;
  if (!d.open) d.showModal();
}
export function editor(type, date, record = {}, rows = []) {
  const [label, fields] = schemas[type];
  const suggestions =
    type === "loadLog"
      ? rows.filter((r) => r.type === "exercise").map((r) => r.title)
      : type === "goal"
        ? rows.filter((r) => r.type === "task").map((r) => r.title)
        : [];
  return `<form id="editForm"><datalist id="suggestions">${[...new Set(suggestions)].map((t) => "<option>" + esc(t) + "</option>").join("")}</datalist><datalist id="categories">${["Trabalho", "Faculdade", "Inglês", "Igreja", "Academia", "Saúde", "Estudos", "Família", "Relacionamentos", "Lazer", "Cuidados pessoais"].map((c) => "<option>" + c + "</option>").join("")}</datalist><div class="fields">${fields
    .map((f) => {
      const val =
        record[f.key] ??
        (f.type === "date" && f.key === "date"
          ? date
          : f.key === "waterGoal"
            ? 2000
            : f.key === "amount" && type === "goal"
              ? 0
              : (f.initial ?? ""));
      const attrs = `name="${f.key}" ${f.required ? "required" : ""}`;
      if (f.type === "days") {
        return `<fieldset><legend>${f.label}</legend><div class="daychecks">${["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d, i) => `<label><input type="checkbox" name="weekday" value="${i}" ${(record.days || "0,1,2,3,4,5,6").split(",").includes(String(i)) ? "checked" : ""}>${d}</label>`).join("")}</div></fieldset>`;
      }
      let input;
      if (f.type === "select")
        input = `<select ${attrs}>${f.options.map((o) => `<option ${o === val ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
      else if (f.type === "textarea")
        input = `<textarea maxlength="20000" rows="3" ${attrs}>${esc(val)}</textarea>`;
      else
        input = `<input ${attrs} type="${f.type}" ${f.key === "category" ? 'list="categories"' : (type === "loadLog" && f.key === "title") || (type === "goal" && f.key === "linkedTasks") ? 'list="suggestions"' : ""} ${f.type === "number" ? `min="${f.min}" max="${f.max}" step="any"` : 'maxlength="500"'} value="${esc(val)}">`;
      return `<label>${esc(f.label)}${input}</label>`;
    })
    .join(
      "",
    )}${type === "finance" && !record.id ? '<label>Distribuição<select name="seriesMode"><option>Único</option><option>Parcelado</option><option>Mensal</option></select></label><label>Número de lançamentos<input type="number" name="count" value="1" min="1" max="120"></label>' : ""}</div><p role="alert" id="formError"></p><footer>${button("close", "Cancelar", "", "secondary").replace("<button", '<button type="button"')}<button class="primary">Salvar ${label.toLowerCase()}</button></footer></form>`;
}
