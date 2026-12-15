import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const child = spawn(process.execPath, ["server.js"], {
  env: {
    ...process.env,
    PROF_EMAIL: "",
    YOUTUBE_SYNC: "off",
    DB_PATH: ":memory:",
    PORT: "4197",
  },
});
const base = "http://127.0.0.1:4197";
let browser;
try {
  await Promise.race([
    once(child.stdout, "data"),
    once(child, "exit").then(() => {
      throw Error("Servidor indisponível");
    }),
  ]);
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const p = await browser.newPage({ viewport: { width: 1360, height: 930 } });
  const errors = [];
  p.on("pageerror", (err) => {
    errors.push(err.message);
    console.log(err.message);
  });
  p.setDefaultTimeout(4000);
  const click = (a) =>
    p
      .locator('[data-action="' + a + '"]')
      .first()
      .click();
  const field = (k) => p.locator('dialog [name="' + k + '"]');
  const submit = async () => {
    await p.locator("dialog .gold").click();
    await p.waitForSelector("dialog", { state: "hidden" });
  };
  const go = async (name) => {
    const item = p.locator('nav [data-id="' + name + '"]');
    if (await item.isVisible()) await item.click();
    else {
      await click("more");
      await p.locator('dialog [data-id="' + name + '"]').click();
    }
    await p
      .locator('nav [data-id="' + name + '"].active')
      .waitFor({ state: "attached" });
    await p.locator("dialog").waitFor({ state: "hidden" });
  };
  await p.goto(base);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "/private/tmp/entrada.png" });
  await click("reveal");
  assert.equal(await p.locator("[name=password]").getAttribute("type"), "text");
  await click("demo");
  await p.waitForSelector(".hero");
  await p.evaluate(() => document.fonts.ready);
  await p.mouse.move(0, 0);
  await p.evaluate(() =>
    Promise.all(
      document.getAnimations().map((a) => a.finished.catch(() => {})),
    ),
  );
  await p.screenshot({ path: "/private/tmp/academy.png" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "/private/tmp/academy-mobile.png" });
  const state = async () => (await p.request.get(base + "/api/state")).json();
  const initial = await state();
  await go("Panorama");
  await click("benchmark");
  await field("target").fill("8");
  await submit();
  assert.equal((await state()).reviewAfter, 8);
  await go("Evolução");
  await p.locator(".ev-preview").click();
  await p.locator('.award-choices [value="3"]').click();
  await p
    .locator(".show-award h2")
    .getByText("Legado")
    .or(p.locator(".show-award h2").filter({ hasText: "Legado" }))
    .first()
    .waitFor();
  await p.locator(".award-replay").click();
  await p.waitForFunction(() =>
    document
      .querySelector(".award-stage")
      .getAnimations({ subtree: true })
      .some((a) => a.animationName === "coin-in"),
  );
  await p.locator(".show-award [value=close]").click();
  await p.locator("[data-evo=create]").click();
  await field("name").fill("Oito treinos");
  await field("target").fill("8");
  await submit();
  assert.equal((await state()).challenges[0].target, 8);
  await go("Mural");
  await p.locator("[data-board=new]").click();
  await field("title").fill("Treino de sábado");
  await field("body").fill("Tragam o kimono azul.");
  await submit();
  await p.getByText("Treino de sábado").first().waitFor();
  await go("Início");
  await p.locator(".day").nth(1).click();
  await click("lesson");
  assert.equal(
    await field("day").inputValue(),
    await p.locator(".day[aria-pressed=true]").getAttribute("data-id"),
  );
  await click("close");
  await p.locator("nav button").first().click();
  await p.locator('[data-action="attendance"]').nth(1).click();
  await p.locator("#example").click();
  await p.waitForSelector("#preview");
  const mark = async (x, y, id) => {
    const box = await p.locator("#preview").boundingBox();
    await p
      .locator("#preview")
      .click({ position: { x: x * box.width, y: y * box.height } });
    await p.locator('.roll button[value="' + id + '"]').click();
  };
  await mark(0.21, 0.65, 4);
  await mark(0.33, 0.68, 3);
  await mark(0.42, 0.67, 3);
  assert.equal(await p.locator(".spot").count(), 2);
  await mark(0.62, 0.68, 6);
  await mark(0.8, 0.66, 5);
  await p.locator("#only").click();
  await p.screenshot({ path: "/private/tmp/checkin-marcado.png" });
  await p.setViewportSize({ width: 1280, height: 840 });
  await p.screenshot({ path: "/private/tmp/checkin-grande.png" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.locator('.spot[value="4"]').click();
  await p.locator(".remove").click();
  await p.locator('[name=present][value="6"]').uncheck();
  await p.locator('[name=present][value="5"]').uncheck();

  await p.waitForSelector("#preview");
  await p.screenshot({ path: "/private/tmp/chamada.png" });
  await p.locator('[name="present"][value="3"]').check();
  await submit();
  assert.equal((await state()).lessons.find((l) => l.id === 8).pins.length, 1);
  await p.reload();
  await p.locator('[data-action=attendance][data-id="8"]').click();
  await p.waitForSelector('.spot[value="3"]');
  await click("close");
  const post = (op, data) => p.request.post(base + "/api/" + op, { data });
  assert.equal(
    (
      await post("login", { email: "bruno@demo.com", password: "tatame123" })
    ).status(),
    200,
  );
  assert.equal(
    (await post("attendance", { id: 8, version: 0, present: [] })).status(),
    400,
  );
  assert.equal(
    (await post("attendance", { id: 8, version: 1, present: [3, 3] })).status(),
    200,
  );
  assert.equal((await p.request.get(base + "/photo/8")).status(), 200);
  await p.reload();
  await click("lesson");
  await field("name").fill("Revisão de passagem");
  await field("url").fill("https://youtu.be/teste");
  await submit();
  await p.getByText("Revisão de passagem").waitFor();
  await go("Ciclos");
  await click("cycle");
  await field("name").fill("Defesas");
  await submit();
  await p.getByText("Defesas").waitFor();
  await go("Alunos");
  await p.locator("#search").fill("joao");
  await p.getByText("João Lima").click();
  await p.getByText("Histórico de treinos").waitFor();
  await click("close");
  await click("student");
  await field("name").fill("Teste Silva");
  await field("email").fill("teste@example.org");
  await field("password").fill("senhateste");
  await field("birth").fill("2000-04-20");
  await submit();
  await p.getByText("Teste Silva").waitFor();
  assert.equal((await state()).people.length, initial.people.length + 1);
  await p.getByText("Lucas Almeida").click();
  await click("graduation");
  await p.locator("dialog .gold").click();
  await p.getByText("Graduação registrada").waitFor();
  await click("close");
  assert.equal(
    (
      await post("graduation", {
        id: 3,
        version: 0,
        belt: "Azul",
        degree: 2,
        last: initial.today,
      })
    ).status(),
    400,
  );
  await p.locator("#rankFilter").selectOption("Azul");
  await p.locator("#sorting").selectOption("since");
  await p.locator("#toast").waitFor({ state: "hidden" });
  await p.screenshot({ path: "/private/tmp/alunos.png" });
  await go("Academias");
  for (const [name, ids] of [
    ["Academia Centro", [3, 4, 5, 6]],
    ["Academia Norte", [3, 8]],
  ]) {
    await click("academy");
    await field("name").fill(name);
    for (const id of ids)
      await p.locator('[name=members][value="' + id + '"]').check();
    await submit();
    await p
      .locator(".school-detail h2")
      .getByText(name)
      .or(p.locator(".school-detail h2").filter({ hasText: name }))
      .first()
      .waitFor();
    assert.equal(await p.locator(".school-people button").count(), ids.length);
  }
  assert.deepEqual(
    (await state()).people.find((a) => a.id === 3).academyIds,
    [1, 2],
  );
  assert.equal(
    (
      await post("academy", {
        name: " academia   centro ",
        members: [],
        version: 0,
      })
    ).status(),
    400,
  );
  await click("chooseAcademy");
  await p.locator(".school-detail [data-action=lesson]").click();
  assert.equal(await field("academyId").inputValue(), "1");
  await field("name").fill("Treino da manhã");
  await field("time").fill("08:30");
  await submit();
  await p
    .locator(".lesson .place")
    .getByText("Academia Centro")
    .or(p.locator(".lesson .place").filter({ hasText: "Academia Centro" }))
    .first()
    .waitFor();
  await go("Academias");
  await p.locator(".school-detail [data-action=academy]").click();
  await field("name").fill("Academia Central");
  await p.locator("#membersSearch").fill("joao");
  await p.locator(".school-options label:visible input").check();
  await submit();
  await p
    .locator(".school-detail h2")
    .filter({ hasText: "Academia Central" })
    .waitFor();
  await p.locator("#toast").waitFor({ state: "hidden" });
  await p.screenshot({ path: "/private/tmp/academias-mobile.png" });
  await p.setViewportSize({ width: 1360, height: 930 });
  await p.screenshot({ path: "/private/tmp/academias.png" });
  await p.setViewportSize({ width: 390, height: 844 });
  await go("Biblioteca");
  await p.waitForSelector(".tech");
  await p.waitForLoadState("networkidle");
  await p.screenshot({ path: "/private/tmp/biblioteca-mobile.png" });
  await click("filters");
  await p.locator("#collection").selectOption({ index: 1 });
  await click("filters");
  assert.equal(await p.locator("#filterLabel").innerText(), "Filtros (1)");
  await click("filters");
  await click("clearFilters");
  assert.equal(await p.locator("#collection").inputValue(), "");
  await click("filters");
  await p.setViewportSize({ width: 1360, height: 930 });
  await p.screenshot({ path: "/private/tmp/biblioteca.png" });
  await click("favorite");
  await click("saved");
  await p.waitForSelector(".tech:only-child");
  await click("saved");
  await click("technique");
  await field("name").fill("Revisão técnica");
  await field("notes").fill("Revisão do mês");
  await submit();
  await p.locator("#query").fill("revisao tecnica");
  assert.equal(await p.locator(".tech").count(), 1);
  await p.setViewportSize({ width: 390, height: 844 });
  await click("account");
  await click("logout");
  await p.locator(".demos button").nth(2).click();
  await p.waitForSelector(".hero");
  await click("gradeSeen");
  const student = await state();
  assert.equal(student.people.length, 3);
  assert.deepEqual(student.me.academyIds, [1, 2]);
  assert.equal(await p.locator("nav [data-id=Academias]").count(), 0);
  assert.equal(
    (await post("academy", { name: "XYZ", members: [], version: 0 })).status(),
    403,
  );
  assert.equal(
    student.lessons.find((l) => l.name === "Treino da manhã").academyId,
    1,
  );
  assert.equal(student.me.history.length, 1);
  assert.deepEqual(student.favorites, []);
  assert.equal((await post("graduation", {})).status(), 403);
  assert.equal((await post("technique", {})).status(), 403);
  await click("favorite");
  await p.waitForSelector(".bookmark[aria-pressed=true]");
  assert.equal((await state()).favorites.length, 1);
  await p.reload();
  await p.waitForSelector(".bookmark[aria-pressed=true]");
  await p.locator("nav button").first().click();
  await p.waitForSelector(".feature");
  await p.screenshot({ path: "/private/tmp/inicio.png", fullPage: true });
  assert.ok(student.lessons.every((l) => !("pins" in l)));
  assert.deepEqual(student.lessons.find((l) => l.id === 8).present, [3]);
  assert.equal((await p.request.get(base + "/photo/8")).status(), 403);
  assert.equal((await post("lesson", {})).status(), 403);
  assert.equal(await p.evaluate(() => document.body.scrollWidth), 390);
  await go("Meu perfil");
  await p.waitForSelector(".profile");
  assert.equal(await p.locator(".visit:not(.promotion)").count(), 8);
  await p.screenshot({ path: "/private/tmp/perfil.png" });
  await click("card");
  await p.waitForSelector(".member");
  await click("close");
  await click("account");
  await p.locator("#portrait").setInputFiles("public/logo.jpg");
  await p.locator(".account-photo img").waitFor();
  await click("close");
  await go("Diário");
  await p.locator("[data-study=diary]").first().click();
  await field("learned").fill("Treinei a postura hoje.");
  await submit();
  assert.equal(Object.keys((await state()).study.diary).length, 1);
  await go("Biblioteca");
  await click("read");
  await field("stage").selectOption("Revisar");
  await field("notes").fill("Rever na quinta");
  await submit();
  assert.equal(
    Object.values((await state()).study.progress)[0].stage,
    "Revisar",
  );
  for (const op of ["review", "evo-challenge", "board-save"])
    assert.equal((await post(op, {})).status(), 403);
  await go("Evolução");
  assert.equal(await p.locator(".award-shelf .locked").count(), 4);
  await p.locator(".award-shelf button").first().click();
  assert.match(await p.locator(".show-award small").textContent(), /8 de 10/);
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.locator('.award-choices [value="1"]').click();
  assert.equal(
    await p
      .locator(".show-award")
      .evaluate((el) => el.getAnimations({ subtree: true }).length),
    0,
  );
  await p.screenshot({ path: "/private/tmp/medalha-celular.png" });
  await p.keyboard.press("Escape");
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.locator('.ev-heat button[data-level="1"]').first().click();
  assert.ok(await p.locator(".ev-readout").first().textContent());
  await click("theme");
  await p.locator("#toast").waitFor({ state: "hidden" });
  await p.screenshot({ path: "/private/tmp/evolucao.png" });
  await p.reload();
  await p.waitForSelector(".hero");
  assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
  await p.setViewportSize({ width: 1360, height: 930 });
  await p.screenshot({ path: "/private/tmp/dark.png" });
  await go("Mural");
  await p.screenshot({ path: "/private/tmp/mural.png" });
  await click("account");
  await click("logout");
  await click("demo");
  await p.waitForSelector(".hero");
  const coach = await state();
  assert.deepEqual(coach.study.diary, {});
  assert.equal(coach.privateStudies, undefined);
  await click("theme");
  await go("Panorama");
  await p.screenshot({ path: "/private/tmp/panorama.png", fullPage: true });
  for (const view of [
    "Início",
    "Mural",
    "Panorama",
    "Academias",
    "Alunos",
    "Biblioteca",
    "Evolução",
    "Aulas",
    "Ciclos",
  ]) {
    await p.setViewportSize({ width: 1360, height: 900 });
    await go(view);
    for (const width of [320, 390, 820, 1024, 1360]) {
      await p.setViewportSize({ width, height: 840 });
      const overflow = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      assert.equal(overflow, 0, view + " em " + width + "px");
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "OK · 7 módulos, perfis e permissões, fotos e chamadas, telas de 320 a 1360 px",
  );
} finally {
  await browser?.close();
  child.kill();
}
