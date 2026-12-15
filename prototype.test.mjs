import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
test("Demonstração local de professor e aluno com check-in temporário", async () => {
  const seed = JSON.parse(readFileSync("dist/seed.json", "utf8"));
  globalThis.window = {};
  globalThis.fetch = async (url) => {
    assert.equal(url, "/seed.json");
    return { json: async () => seed };
  };
  const { request } = await import("./dist/prototype.js");
  const login = (name) =>
    request("login", { email: name + "@demo.com", password: "tatame123" });
  login("rafael");
  const teacher = request("state");
  assert.equal(teacher.me.admin, true);
  assert.equal(teacher.youtube.items.length, 15);
  const id = teacher.lessons.find(
    (l) => l.day === teacher.today && !l.present.length,
  ).id;
  request("attendance", { id, version: 0, present: [3, 4], photo: "/9j/2Q==" });
  assert.match(window.prototypePhoto("photo", id), /^blob:/);
  request("logout");
  login("lucas");
  const student = request("state");
  assert.deepEqual(student.lessons.find((l) => l.id === id).present, [3]);
  assert.throws(() => request("academy", { name: "Teste", version: 0, members: [] }));
  request("logout");
  login("bruno");
  request("academy", { name: "Teste", version: 0, members: [3] });
  assert.equal(request("state").academies.at(-1).name, "Teste");
});
