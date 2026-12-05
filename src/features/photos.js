import { esc, iconBtn, empty } from "../components/ui.js";
export async function compress(file) {
  if (!file || !file.type.startsWith("image/") || file.size > 25e6)
    throw Error("Escolha uma imagem com até 25 MB.");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const factor = Math.min(1, 1500 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, img.width * factor);
    c.height = Math.max(1, img.height * factor);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((res, rej) =>
      c.toBlob(
        (blob) => (blob ? res(blob) : rej(Error("Falha ao comprimir imagem."))),
        "image/jpeg",
        0.83,
      ),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
let urls = [];
export function clearPhotos() {
  urls.forEach(URL.revokeObjectURL);
  urls = [];
}
export function photos(rows) {
  return (
    rows
      .filter((r) => r.type === "photo")
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((r) => {
        const url = URL.createObjectURL(r.blob);
        urls.push(url);
        return `<figure><img src="${url}" alt="Registro ${esc(r.view)}"><figcaption>${esc(r.date)} · ${esc(r.view)} ${iconBtn("delete|" + r.id, "Excluir foto", "Trash2")}</figcaption></figure>`;
      })
      .join("") || empty("Nenhuma fotografia registrada.")
  );
}
export const encode = (blob) =>
  new Promise((res, rej) => {
    const reader = new FileReader();
    reader.onload = () => res(reader.result);
    reader.onerror = rej;
    reader.readAsDataURL(blob);
  });
