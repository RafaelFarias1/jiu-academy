import {
  today,
  date,
  check,
  updateAcademy,
  update,
  viewState,
} from "./model.js";
import { defaultChannel, youtubeSync } from "./youtube-server.js";
import { studyUpdate } from "./study-server.js";
import { boardPhoto, boardSeed } from "./board-server.js";

import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";

const demo = !process.env.PROF_EMAIL;
const db = new DatabaseSync(
  process.env.DB_PATH || (demo ? "demo.sqlite" : "academy.sqlite"),
);
db.exec(`CREATE TABLE IF NOT EXISTS accounts(id INTEGER PRIMARY KEY,email TEXT UNIQUE,secret TEXT,admin INTEGER);
CREATE TABLE IF NOT EXISTS academy(id INTEGER PRIMARY KEY,data TEXT);
CREATE TABLE IF NOT EXISTS portraits(id INTEGER PRIMARY KEY, jpg BLOB);
CREATE TABLE IF NOT EXISTS photos(id INTEGER PRIMARY KEY, jpg BLOB);`);
const sessions = new Map();
const token = () => randomBytes(24).toString("hex");
function account(email, password, admin = false) {
  check(
    typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
    "Informe um e-mail válido.",
  );
  check(
    typeof password === "string" &&
      password.length >= 8 &&
      password.length <= 128,
    "Use de 8 a 128 caracteres na senha.",
  );
  const salt = token();
  const result = db
    .prepare("INSERT OR IGNORE INTO accounts(email,secret,admin) VALUES(?,?,?)")
    .run(
      email.toLowerCase(),
      salt + ":" + scryptSync(password, salt, 64).toString("hex"),
      +admin,
    );
  check(result.changes, "Este e-mail já está cadastrado.");
  return result.lastInsertRowid;
}
const save = (s) =>
  db
    .prepare("INSERT OR REPLACE INTO academy VALUES(1,?)")
    .run(JSON.stringify(s));
function seed() {
  const s = { people: [], cycles: [], lessons: [], channel: defaultChannel };
  for (const [i, name] of ["Rafael Santos", "Bruno Costa"].entries()) {
    const email = demo
      ? ["rafael@demo.com", "bruno@demo.com"][i]
      : process.env[i ? "PROF2_EMAIL" : "PROF_EMAIL"];
    const id = account(
      email,
      demo ? "tatame123" : process.env[i ? "PROF2_PASSWORD" : "PROF_PASSWORD"],
      true,
    );
    s.people.push({
      id,
      email,
      name: demo
        ? name
        : process.env[i ? "PROF2_NAME" : "PROF_NAME"] || "Professor " + (i + 1),
      admin: true,
    });
  }
  if (demo) {
    "Lucas Almeida,Ana Oliveira,Caio Mendes,Marina Silva,Felipe Souza,Beatriz Rocha,João Lima,Igor Alves,Carla Dias,Vitor Gomes,Lara Castro,Diego Reis,José Santos,Daniel Rocha,Pedro Costa,Letícia Leal,Danilo Gomes,Nina Lopes,Henrique Pires,Gabriel Moura,Clara Abreu,Marcelo Freitas,Enzo Sá,Luana Borges"
      .split(",")
      .forEach((name, i) => {
        const email = i ? "aluno" + i + "@demo.com" : "lucas@demo.com";
        s.people.push({
          id: account(email, "tatame123"),
          name,
          email,
          birth: 1998 - (i % 10) + "-03-21",
          belt: ["Azul", "Branca", "Roxa", "Marrom"][i % 4],
          degree: i % 5,
          last: i % 5 ? date(-80 - i) : "",
        });
      });
    s.cycles.push({
      id: 1,
      name: "Passagem de guarda",
      start: date(-15),
      end: date(12),
      notes:
        "Vamos trabalhar a abertura da guarda fechada, a passagem de joelho e a estabilização no controle lateral.",
      url: "",
    });
    const add = (n, time, name, count, teacher = 1) =>
      s.lessons.push({
        id: s.lessons.length + 1,
        day: date(n),
        time,
        name,
        cycle: 1,
        teacher,
        notes: "",
        url: "",
        present: s.people.slice(2, 2 + count).map((p) => p.id),
      });
    [10, 16, 12, 19, 14, 8, 18].forEach((count, i) =>
      add(i - 6, "07:00", "Jiu-Jitsu • Adulto", count),
    );
    add(0, "16:00", "Fundamentos", 0, 2);
    add(0, "19:30", "No-Gi • Adulto", 0);
    add(1, "08:00", "Treino livre", 0, 2);
  }
  save(s);
}
function transaction(fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const out = fn();
    db.exec("COMMIT");
    return out;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
if (!db.prepare("SELECT id FROM academy").get()) transaction(seed);
const load = () =>
  JSON.parse(db.prepare("SELECT data FROM academy").get().data);
// Add the library once, retaining existing students, lessons and attendance.
transaction(() => {
  const s = load();
  if (s.techniques) return;
  s.techniques = [];
  const cycle = demo && s.cycles.find((c) => c.name === "Passagem de guarda");
  if (cycle) {
    const samples = [
      [
        "Pegadas e postura",
        "Observe como a postura muda durante a disputa de pegadas. Na próxima aula, revise com o professor os pontos em que você perde o equilíbrio.",
      ],
      [
        "Passagem de joelho",
        "Tema da semana para a aula de fundamentos. Compare os dois lados na prática com o parceiro e leve suas dúvidas para a revisão.",
      ],
      [
        "Controle lateral",
        "Revisão do final da passagem. A turma vai trabalhar a transição para o controle lateral em duplas.",
      ],
    ];
    s.techniques = samples.map(([name, notes], i) => ({
      id: i + 1,
      name,
      notes,
      cycle: cycle.id,
      cover: i,
      url: "",
      teacher: 1,
    }));
  }
  save(s);
});
if (demo)
  transaction(() => {
    const s = load();
    let changed = boardSeed(s, today());
    if (!s.demoDates) {
      s.demoDates = true;
      s.people
        .filter((p) => !p.admin)
        .forEach((p, i) => {
          if (p.email.endsWith("@demo.com") && p.id <= 26)
            p.joined ??= date(-210 + i * 8);
        });
      s.lessons
        .filter((l) => l.id <= 10)
        .forEach((l) => {
          if (l.minutes === undefined) l.minutes = 60;
        });
      s.reviewAfter ??= 6;
      changed = true;
    }
    if (changed) save(s);
  });
function storePhoto(kind, id, jpg) {
  if (kind === "photo")
    return db.prepare("INSERT OR REPLACE INTO photos VALUES(?,?)").run(id, jpg);
  if (!jpg) return db.prepare("DELETE FROM board_photos WHERE id=?").run(id);
  db.exec(
    "CREATE TABLE IF NOT EXISTS board_photos(id INTEGER PRIMARY KEY, jpg BLOB NOT NULL)",
  );
  db.prepare("INSERT OR REPLACE INTO board_photos VALUES(?,?)").run(id, jpg);
}
export const files = {
  "/": "public/index.html",
  "/attendance.js": "public/attendance.js",
  "/attendance.css": "public/attendance.css",
  ...(demo ? { "/turma-demo.png": "public/turma-demo.png" } : {}),
  "/lucide.js": "node_modules/lucide/dist/umd/lucide.min.js",
};
for (const f of ["app.js", "style.css", "logo.jpg", "capa.png", "treinos.png"])
  files["/" + f] = "public/" + f;
for (const mod of ["academy", "board", "study", "evolution", "medals"])
  for (const ext of ["js", "css"])
    files["/" + mod + "." + ext] = "public/" + mod + "." + ext;
for (const family of ["barlow-condensed", "inter"])
  for (const w of [400, 500, 600, 700, 800])
    files["/" + family + w + ".woff2"] =
      "node_modules/@fontsource/" +
      family +
      "/files/" +
      family +
      "-latin-" +
      w +
      "-normal.woff2";
const channelSync = youtubeSync(db, () => load().channel);
const syncEnabled = process.env.YOUTUBE_SYNC !== "off";
const tries = new Map();
export function prototypeSeed() {
  check(demo && process.env.DB_PATH === ":memory:");
  return { data: load(), day: today() };
}
if (process.env.BUILD_PROTOTYPE !== "1")
  createServer(async (req, res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; img-src 'self' data: blob: https://i.ytimg.com; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    );
    res.setHeader("Cache-Control", "no-store");
    const json = (data, status = 200) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    };
    try {
      const path = req.url.split("?")[0];
      if (Object.hasOwn(files, path)) {
        const file = files[path];
        res.setHeader(
          "Content-Type",
          {
            html: "text/html; charset=utf-8",
            css: "text/css",
            js: "text/javascript",
            jpg: "image/jpeg",
            png: "image/png",
            woff2: "font/woff2",
          }[file.split(".").pop()],
        );
        return res.end(readFileSync(file));
      }
      const sid = req.headers.cookie?.match(/(?:^|; )jiu=([a-f0-9]+)/)?.[1];
      const session = sessions.get(sid);
      const user = session?.expires > Date.now() ? session.id : null;
      if (path === "/api/videos") {
        check(user, "Entre novamente.", 401);
        return json({ youtube: channelSync.status() });
      }
      if (path === "/api/state") {
        if (!user) return json({ demo });
        return json(viewState(load(), user, demo, channelSync.status()));
      }
      if (/^\/(portrait|board-photo)\/\d+$/.test(path)) {
        const [, kind, value] = path.split("/");
        const id = Number(value),
          s = load(),
          me = s.people.find((p) => p.id === user);
        check(me, "Entre novamente.", 401);
        let jpg;
        if (kind === "portrait") {
          check(
            me.admin ||
              me.id === id ||
              s.people.some((p) => p.id === id && p.admin),
            "Acesso restrito",
            403,
          );
          jpg = db.prepare("SELECT jpg FROM portraits WHERE id=?").get(id)?.jpg;
        } else jpg = boardPhoto(s, id, db);
        check(jpg, "Imagem indisponível", 404);
        res.setHeader("Content-Type", "image/jpeg");
        return res.end(jpg);
      }
      if (/^\/photo\/\d+$/.test(path)) {
        check(
          user && load().people.some((p) => p.admin && p.id === user),
          "Acesso restrito",
          403,
        );
        const row = db
          .prepare("SELECT jpg FROM photos WHERE id=?")
          .get(+path.split("/")[2]);
        check(row, "Foto indisponível", 404);
        res.setHeader("Content-Type", "image/jpeg");
        return res.end(row.jpg);
      }
      check(
        req.method === "POST" &&
          req.headers["content-type"] === "application/json" &&
          (!req.headers.origin ||
            new URL(req.headers.origin).host === req.headers.host),
        "Requisição inválida",
        403,
      );
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        raw += chunk;
        check(raw.length < 6000000, "Foto muito grande.");
      }
      const b = JSON.parse(raw);
      let academyId;
      if (path === "/api/login") {
        const key = req.socket.remoteAddress;
        let t = tries.get(key);
        if (!t || t.until < Date.now()) {
          t = { n: 0, until: Date.now() + 60000 };
          tries.set(key, t);
        }
        check(++t.n <= 20, "Aguarde um minuto e tente novamente.", 429);
        const a = db
          .prepare("SELECT * FROM accounts WHERE email=?")
          .get(b.email.trim().toLowerCase());
        const [salt, hash] = (a?.secret || ":").split(":");
        const computed = scryptSync(b.password, salt, 64);
        check(
          a && timingSafeEqual(computed, Buffer.from(hash, "hex")),
          "E-mail ou senha incorretos.",
          401,
        );
        const id = token();
        sessions.delete(sid);
        sessions.set(id, { id: a.id, expires: Date.now() + 86400000 });
        res.setHeader(
          "Set-Cookie",
          "jiu=" +
            id +
            "; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400" +
            (process.env.SECURE_COOKIE ? "; Secure" : ""),
        );
      } else if (path === "/api/logout") {
        sessions.delete(sid);
      } else {
        check(user, "Entre novamente.", 401);
        transaction(() => {
          const s = load();
          if (path === "/api/portrait") {
            const me = s.people.find((p) => p.id === user);
            if (b.photo === null) {
              db.prepare("DELETE FROM portraits WHERE id=?").run(user);
              delete me.portrait;
            } else {
              const jpg = Buffer.from(b.photo, "base64");
              check(
                jpg.length < 500000 && jpg[0] === 255 && jpg[1] === 216,
                "Escolha uma imagem menor.",
              );
              db.prepare("INSERT OR REPLACE INTO portraits VALUES(?,?)").run(
                user,
                jpg,
              );
              me.portrait = Date.now();
            }
            save(s);
            return;
          }
          if (path.startsWith("/api/study-")) {
            studyUpdate(s, path.slice(5), b, user);
            save(s);
            return;
          }
          if (path === "/api/favorite") {
            check(
              s.techniques.some((t) => t.id === b.id) &&
                typeof b.saved === "boolean",
            );
            s.favorites ??= {};
            const ids = new Set(s.favorites[user] || []);
            if (b.saved) ids.add(b.id);
            else ids.delete(b.id);
            s.favorites[user] = [...ids];
            save(s);
            return;
          }
          check(
            s.people.some((p) => p.id === user && p.admin),
            "Apenas professores.",
            403,
          );
          if (path === "/api/academy") academyId = updateAcademy(s, b);
          else update(s, path.slice(5), b, user, { account, storePhoto });
          save(s);
        });
      }
      if (path === "/api/channel" && syncEnabled) channelSync.sync();
      json({ ok: true, academyId });
    } catch (e) {
      if (!e.status) console.error(e);
      json(
        {
          error: e.status ? e.message : "Não foi possível concluir a operação.",
        },
        e.status || 500,
      );
    }
  }).listen(Number(process.env.PORT || 4173), "127.0.0.1", () => {
    console.log("Jiu-Jitsu Academy pronta");
    if (syncEnabled) channelSync.start();
  });
