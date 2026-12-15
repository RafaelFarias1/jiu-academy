import { chromium } from "playwright";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1080, height: 448 },
  });
  const font = (family, weight) =>
    `@font-face{font-family:${family === "inter" ? "Inter" : "Barlow"};font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync("node_modules/@fontsource/" + family + "/files/" + family + "-latin-" + weight + "-normal.woff2").toString("base64")})}`;
  const css =
    font("barlow-condensed", 700) +
    font("inter", 700) +
    readFileSync("public/medals.css", "utf8") +
    `
*{box-sizing:border-box}body{margin:0;background:#111210;color:white;font-family:Inter;text-align:center}main{display:grid;grid-template-columns:repeat(4,1fr);margin:0 30px}
h1{font:700 15px Inter;color:#f7c860;letter-spacing:3.5px;margin:32px 0 17px}
h2{font:700 29px Barlow;margin:7px 0 6px}
article{background:radial-gradient(ellipse 55% 49% at 50% 39%,#ffffff17,transparent)}
small{font:700 12px Inter;letter-spacing:.5px;color:#b8b8ae}.award-stage{width:242px;margin:auto}button{background:none;color:#f7c860;border:1px solid #ffffff42;padding:10px 21px;border-radius:9px;cursor:pointer;margin-top:27px}
@media(max-width:850px){main{grid-template-columns:repeat(2,1fr);margin:0 10px;gap:16px}.award-stage{width:min(90%,221px)}h2{font-size:23px}h1{font-size:12px}}
`;
  await page.setContent(
    "<style>" +
      css +
      "</style><h1>JIU-JITSU ACADEMY &nbsp; / &nbsp; MEDALHAS</h1><main></main>",
  );
  await page.addScriptTag({ path: "public/medals.js" });
  await page.evaluate(async () => {
    document.querySelector("main").innerHTML = medalsUI.collection
      .map(
        ({ title, metal, goal }, i) =>
          `<article><div class="award-stage">${medalsUI.art(i)}</div><h2>${title}</h2><small>${metal} · ${goal} treinos</small></article>`,
      )
      .join("");
    await document.fonts.ready;
    window.sequence = document.getAnimations().map((a) => {
      a.pause();
      return {
        a,
        lag:
          [...document.querySelectorAll("article")].indexOf(
            a.effect.target.closest("article"),
          ) * 190,
      };
    });
  });
  const standalone = await page.evaluate(
    () =>
      document.querySelector("style").outerHTML +
      document.querySelector("h1").outerHTML +
      document.querySelector("main").outerHTML,
  );
  writeFileSync(
    "previews/medalhas.html",
    '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Medalhas · Jiu-Jitsu Academy</title>' +
      standalone +
      '<button onclick="location.reload()">Rever animação</button></html>',
  );
  const tmp = "/private/tmp/jiu-medals-" + process.pid;
  mkdirSync(tmp);
  for (let i = 0; i <= 62; i++) {
    await page.evaluate(
      (ms) =>
        window.sequence.forEach(({ a, lag }) => {
          a.currentTime = ms - lag;
        }),
      (i * 1000) / 24,
    );
    await page.screenshot({ path: tmp + "/" + i + ".png" });
  }
  writeFileSync("previews/medalhas.png", readFileSync(tmp + "/62.png"));
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-y",
    "-framerate",
    "24",
    "-i",
    tmp + "/%d.png",
    "-filter_complex",
    "scale=900:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=4",
    "-loop",
    "0",
    "-final_delay",
    "240",
    "previews/medalhas.gif",
  ]);
} finally {
  await browser.close();
}
