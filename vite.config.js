import { defineConfig } from "vite";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
export default defineConfig({
  base: "./",
  plugins: [
    {
      name: "offline-shell",
      apply: "build",
      closeBundle() {
        const files = readdirSync("dist", {
          recursive: true,
          withFileTypes: true,
        })
          .filter((f) => f.isFile() && f.name !== "sw.js")
          .map(
            (f) =>
              "./" +
              f.parentPath
                .replace(/^dist\/?/, "")
                .split("/")
                .filter(Boolean)
                .concat(f.name)
                .join("/"),
          )
          .sort();
        const worker = readFileSync("src/service-worker.js", "utf8");
        const hash = createHash("sha256").update(worker);
        for (const f of files) hash.update(readFileSync("dist/" + f));
        writeFileSync(
          "dist/sw.js",
          worker
            .replace("__VERSION__", hash.digest("hex").slice(0, 16))
            .replace("__ASSETS__", JSON.stringify(files)),
        );
      },
    },
  ],
});
