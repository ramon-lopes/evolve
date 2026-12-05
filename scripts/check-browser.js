// Serve the production output below a Pages-style subdirectory. Only synthetic records.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, extname } from "node:path";
import { chromium } from "playwright-core";
const root = "/evolve/";
let release = 1;
const server = createServer(async (req, res) => {
  const route = new URL(req.url, "http://localhost").pathname;
  if (!route.startsWith(root)) {
    res.writeHead(404).end();
    return;
  }
  const file = route.slice(root.length) || "index.html";
  try {
    let data = await readFile(join("dist", file));
    if (file === "sw.js" && release === 2)
      data = Buffer.from(
        data.toString().replace(/(const cacheName = [^;]+)/, '$1 + "-next"'),
      );
    res.setHeader(
      "content-type",
      {
        ".js": "text/javascript",
        ".css": "text/css",
        ".html": "text/html",
        ".webmanifest": "application/manifest+json",
        ".png": "image/png",
        ".webp": "image/webp",
      }[extname(file)] || "application/octet-stream",
    );
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = "http://127.0.0.1:" + server.address().port + root;
const dir = await mkdtemp(join(tmpdir(), "evolve-test-"));
const errors = [];
let ctx;
const start = () =>
  chromium.launchPersistentContext(dir, {
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--no-sandbox"],
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
try {
  ctx = await start();
  let p = ctx.pages()[0];
  const listen = (page) => page.on("pageerror", (e) => errors.push(e.message));
  listen(p);
  await p.goto(url);
  await p.waitForSelector(".hero");
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  const manifest = await p.evaluate(
    async () => await (await fetch("./manifest.webmanifest")).json(),
  );
  assert.equal(manifest.scope, "./");
  for (const i of manifest.icons) {
    assert.equal((await p.request.get(url + i.src)).status(), 200);
  }
  await p.locator('[data-action="new|task"]').first().click();
  await p.getByLabel("Nome", { exact: true }).fill("Atividade de teste");
  await p.getByRole("button", { name: "Salvar tarefa" }).click();
  await p.waitForSelector("dialog:not([open])", { state: "attached" });
  assert.match(await p.locator(".hero").innerText(), /Atividade de teste/);
  await p.locator('.quick [data-action="water"]').click();
  await p.getByRole("button", { name: "250 ml", exact: true }).click();
  await p.waitForFunction(() =>
    document.querySelector(".amount")?.textContent.includes("0,25"),
  );
  await ctx.setOffline(true);
  await p.reload();
  await p.waitForSelector(".hero");
  assert.match(await p.locator(".hero").innerText(), /Atividade de teste/);
  await p.locator('nav.bottom a[href="#evolucao"]').click();
  await p.waitForSelector("#chart");
  await ctx.setOffline(false);
  await p.goto(url + "#mais/photo");
  await p.getByRole("button", { name: "Foto", exact: true }).click();
  await p.locator("[name=file]").setInputFiles("public/icons/192.png");
  await p.getByRole("button", { name: "Salvar foto" }).click();
  await p.waitForSelector("#photos img");
  assert.ok(
    await p
      .locator("#photos img")
      .evaluate((im) => im.complete && im.naturalWidth > 0),
  );
  await p.goto(url + "#mais");
  await p
    .getByRole("button", { name: "Configurar perfil e aparência" })
    .click();
  await p.getByLabel("Aparência").selectOption("Escuro");
  await p.getByRole("button", { name: "Salvar perfil" }).click();
  await p.waitForSelector("html[data-theme=Escuro]");
  await p.getByRole("button", { name: "Criar backup" }).click();
  await p.locator("#includePhotos").check();
  const saving = p.waitForEvent("download");
  await p.getByRole("button", { name: "Baixar backup" }).click();
  const backup = join(dir, "backup.json");
  await (await saving).saveAs(backup);
  await p
    .getByRole("button", { name: "Restaurar backup", exact: true })
    .click();
  await p.locator("#backupFile").setInputFiles(backup);
  await p.getByRole("button", { name: "Restaurar", exact: true }).click();
  await p.getByRole("button", { name: "Exportar para análise" }).click();
  await p.getByRole("button", { name: "Gerar prévia" }).click();
  assert.match(await p.locator("#output").inputValue(), /Atividade de teste/);
  const exporting = p.waitForEvent("download");
  await p.getByRole("button", { name: "Baixar", exact: true }).click();
  assert.match((await exporting).suggestedFilename(), /\.md$/);
  await p.getByRole("button", { name: "Fechar", exact: true }).click();
  release = 2;
  await p.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    await reg.update();
  });
  await p.waitForFunction(
    async () => !!(await navigator.serviceWorker.ready).waiting,
  );
  await ctx.close();
  ctx = await start();
  p = ctx.pages()[0];
  listen(p);
  await p.goto(url);
  await p.waitForSelector(".hero");
  assert.match(await p.locator(".hero").innerText(), /Atividade de teste/);
  await p.waitForFunction(async () =>
    (await caches.keys()).some((k) => k.endsWith("-next")),
  );
  assert.equal(await p.locator("html").getAttribute("data-theme"), "Escuro");
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    true,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Chromium móvel: cache, navegação offline, fotos, backup/restauração, exportação, tema, reabertura e atualização verificados.",
  );
} finally {
  await ctx?.close();
  server.close();
  await rm(dir, { recursive: true, force: true });
}
