import { mkdirSync, copyFileSync, writeFileSync, readFileSync } from "node:fs";
Object.assign(process.env, {
  BUILD_PROTOTYPE: "1",
  PROF_EMAIL: "",
  DB_PATH: ":memory:",
  YOUTUBE_SYNC: "off",
});
const { files, prototypeSeed } = await import("./server.js");
mkdirSync("dist", { recursive: true });
for (const [url, file] of Object.entries(files)) {
  if (url === "/") continue;
  copyFileSync(file, "dist" + url);
}
for (const file of [
  "study-server.js",
  "model.js",
  "board-server.js",
  "evolution-server.js",
  "prototype.js",
])
  copyFileSync(file, "dist/" + file);
const seed = prototypeSeed();
seed.items = JSON.parse(readFileSync("videos-demo.json", "utf8"));
writeFileSync("dist/seed.json", JSON.stringify(seed));
writeFileSync(
  "dist/index.html",
  readFileSync("public/index.html", "utf8")
    .replace('<html lang="pt-BR">', '<html lang="pt-BR" data-prototype>')
    .replace("<title>", "<title>Protótipo · "),
);
