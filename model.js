import { studyCategories, studyState } from "./study-server.js";
import { evolutionUpdate, evolutionState } from "./evolution-server.js";
import { boardUpdate } from "./board-server.js";
const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
const date = (n) =>
  new Date(Date.parse(today()) + 86400000 * n).toISOString().slice(0, 10);
const belts = [
  "Branca",
  "Cinza",
  "Amarela",
  "Laranja",
  "Verde",
  "Azul",
  "Roxa",
  "Marrom",
  "Preta",
  "Coral",
  "Vermelha",
];
function check(ok, msg = "Confira os dados informados.", status = 400) {
  if (!ok) throw Object.assign(Error(msg), { status });
}
function validDate(d) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(d) &&
    Number.isFinite(Date.parse(d)) &&
    new Date(d).toISOString().startsWith(d)
  );
}
function youtube(url) {
  if (!url) return "";
  let u;
  try {
    u = new URL(url);
  } catch {
    check(false, "Confira o endereço do YouTube.");
  }
  check(
    u.protocol === "https:" &&
      /^(?:(?:www\.|m\.|music\.)?youtube\.com|youtu\.be)$/.test(u.hostname),
    "Use um link https do YouTube.",
  );
  return u.href;
}
function updateAcademy(s, b) {
  s.academies ??= [];
  const name =
    typeof b.name === "string" ? b.name.trim().replace(/\s+/g, " ") : "";
  check(name && name.length <= 90, "Informe o nome da academia.");
  check(
    !s.academies.some(
      (a) =>
        a.id !== b.id &&
        a.name.localeCompare(name, "pt-BR", { sensitivity: "base" }) === 0,
    ),
    "Já existe uma academia com esse nome.",
  );
  const a = b.id
    ? s.academies.find((a) => a.id === b.id)
    : { id: s.academies.length + 1, version: 0 };
  check(
    a && a.version === b.version,
    "Outro professor atualizou a academia. Reabra a lista para continuar.",
    409,
  );
  const members = new Set(b.members);
  check(
    Array.isArray(b.members) &&
      b.members.every((id) => s.people.some((p) => !p.admin && p.id === id)),
    "Selecione alunos cadastrados.",
  );
  for (const p of s.people) {
    if (p.admin) continue;
    const current = new Set(p.academyIds);
    if (current.has(a.id) === members.has(p.id)) continue;
    if (members.has(p.id)) current.add(a.id);
    else current.delete(a.id);
    p.academyIds = [...current];
    p.membershipVersion = (p.membershipVersion || 0) + 1;
  }
  a.name = name;
  a.version++;
  if (!b.id) s.academies.push(a);
  return a.id;
}
function update(s, op, b, user, { account, storePhoto }) {
  if (op.startsWith("board-")) return boardUpdate(s, op, b, user, storePhoto);
  if (op.startsWith("evo-")) return evolutionUpdate(s, op, b, user);
  if (op === "review") {
    check(
      Number.isInteger(b.target) && b.target >= 1 && b.target <= 1000,
      "Informe de 1 a 1000 treinos.",
    );
    s.reviewAfter = b.target;
    return;
  }
  const name = b.name?.trim();
  if (op === "graduation") {
    const p = s.people.find((x) => !x.admin && x.id === b.id);
    check(
      p && b.version === (p.rankVersion || 0),
      "A ficha mudou. Reabra a ficha do aluno.",
    );
    const { belt, degree, last } = b;
    check(
      belts.includes(belt) &&
        Number.isInteger(degree) &&
        degree >= 0 &&
        degree <= 10,
    );
    check(
      validDate(last) && last >= (p.last || p.birth) && last <= today(),
      "Confira a data da graduação.",
    );
    check(
      belt !== p.belt || degree > p.degree,
      "Escolha uma nova faixa ou um grau superior.",
    );
    p.history ??= [];
    p.history.push({
      fromBelt: p.belt,
      fromDegree: p.degree,
      belt,
      degree,
      last,
      teacher: user,
    });
    Object.assign(p, { belt, degree, last, rankVersion: b.version + 1 });
    return;
  }
  if (op === "channel") {
    s.channel = youtube(b.url);
    return;
  }
  if (op === "attendance") {
    const l = s.lessons.find((x) => x.id === b.id);
    check(l && l.day <= today(), "Escolha uma aula de hoje ou anterior.");
    check(
      b.version === (l.version || 0),
      "A chamada foi alterada. Atualize a página.",
    );
    check(
      Array.isArray(b.present) &&
        b.present.every((id) => s.people.some((p) => !p.admin && p.id === id)),
    );
    const present = new Set(b.present);
    const pins = b.pins ?? [];
    const seen = new Set();
    check(
      Array.isArray(pins) && pins.length <= present.size,
      "Confira as marcações da turma.",
    );
    l.pins = pins.map((pin) => {
      const { id, x, y } = pin || {};
      check(
        present.has(id) &&
          !seen.has(id) &&
          [x, y].every((n) => Number.isFinite(n) && n >= 0 && n <= 1),
        "Cada marcador deve estar na foto e corresponder a um único aluno presente.",
      );
      seen.add(id);
      return { id, x, y };
    });
    if (b.photo) {
      const jpg = decodePhoto(b.photo);
      check(
        jpg.length < 4000000 && jpg[0] === 255 && jpg[1] === 216,
        "Foto inválida ou muito grande.",
      );
      storePhoto("photo", l.id, jpg);
      l.photo = true;
    }
    check(l.photo, "Adicione a foto da turma.");
    l.present = [...present];
    l.version = b.version + 1;
    l.confirmedBy = user;
    return;
  }
  check(name && name.length <= 90, "Preencha o nome ou título.");
  if (op === "student") {
    const { birth, belt, degree, last } = b;
    check(
      validDate(birth) &&
        birth <= today() &&
        birth >= "1900-01-01" &&
        belts.includes(belt) &&
        Number.isInteger(degree) &&
        degree >= 0 &&
        degree <= 10,
    );
    check(
      !last || (validDate(last) && last >= birth && last <= today()),
      "Confira a data do último grau.",
    );
    let p = s.people.find((x) => x.id === b.id && !x.admin);
    if (!b.id) {
      p = { id: account(b.email, b.password), email: b.email.toLowerCase() };
      s.people.push(p);
    }
    check(p);
    if (b.id) {
      check(
        (b.version || 0) === (p.rankVersion || 0),
        "A ficha mudou. Reabra a ficha do aluno.",
      );
      if (belt !== p.belt || degree !== p.degree || last !== p.last)
        p.rankVersion = (p.rankVersion || 0) + 1;
    }
    const joined = b.joined ?? p.joined ?? (b.id ? "" : today());
    check(
      !joined || (validDate(joined) && joined >= birth && joined <= today()),
      "Confira a data da matrícula.",
    );
    if (b.academyIds !== undefined) {
      check(
        (b.membershipVersion ?? 0) === (p.membershipVersion ?? 0),
        "Os vínculos mudaram. Atualize a página e tente novamente.",
        409,
      );
      check(
        Array.isArray(b.academyIds) &&
          b.academyIds.every((id) => s.academies?.some((a) => a.id === id)),
        "Academia inválida.",
      );
      const ids = new Set(b.academyIds);
      const before = new Set(p.academyIds);
      for (const a of s.academies || [])
        if (ids.has(a.id) !== before.has(a.id)) {
          a.version++;
          p.membershipVersion = (p.membershipVersion || 0) + 1;
        }
      p.academyIds = [...ids];
    }
    Object.assign(p, { name, birth, belt, degree, last, joined });
    return;
  }
  const item = { name, notes: b.notes?.trim() || "", url: youtube(b.url) };
  check(item.notes.length <= 3000);
  if (op === "technique") {
    check(
      b.cycle === 0 || s.cycles.some((c) => c.id === b.cycle),
      "Ciclo inválido.",
    );
    check([0, 1, 2].includes(b.cover));
    check(
      item.notes || item.url,
      "Adicione o conteúdo ou um vídeo do YouTube.",
    );
    const t = b.id
      ? s.techniques.find((x) => x.id === b.id)
      : { id: s.techniques.length + 1, teacher: user };
    check(t);
    const category = b.category ?? t.category ?? "Outros";
    check(studyCategories.includes(category), "Categoria inválida.");
    Object.assign(t, item, { cycle: b.cycle, cover: b.cover, category });
    if (!b.id) s.techniques.push(t);
    return;
  }
  if (op === "cycle") {
    const { start, end } = b;
    check(
      validDate(start) && validDate(end) && end >= start,
      "Confira o início e o fim do ciclo.",
    );
    check(
      !s.cycles.some((c) => c.id !== b.id && start <= c.end && end >= c.start),
      "Já existe um ciclo nesse período.",
    );
    check(
      !s.lessons.some(
        (l) => l.cycle === b.id && (l.day < start || l.day > end),
      ),
      "Há aulas vinculadas fora desse período.",
    );
    const c = b.id
      ? s.cycles.find((x) => x.id === b.id)
      : { id: s.cycles.length + 1 };
    check(c);
    Object.assign(c, item, { start, end });
    if (!b.id) s.cycles.push(c);
  } else {
    check(op === "lesson");
    const { day, time, teacher, cycle } = b;
    check(
      validDate(day) &&
        /^([01]\d|2[0-3]):[0-5]\d$/.test(time) &&
        s.people.some((p) => p.admin && p.id === teacher),
    );
    check(
      !cycle ||
        s.cycles.some((c) => c.id === cycle && c.start <= day && day <= c.end),
      "A data da aula está fora do ciclo selecionado.",
    );
    const l = b.id
      ? s.lessons.find((x) => x.id === b.id)
      : { id: s.lessons.length + 1, present: [] };
    check(l && (!l.photo || day <= today()));
    const minutes = b.minutes === undefined ? (l.minutes ?? null) : b.minutes;
    check(
      minutes === null ||
        (Number.isInteger(minutes) && minutes >= 1 && minutes <= 600),
      "Confira a duração da aula.",
    );
    const academyId = b.academyId ?? l.academyId ?? 0;
    check(
      academyId === 0 || s.academies?.some((a) => a.id === academyId),
      "Academia inválida.",
    );
    Object.assign(l, item, { day, time, teacher, cycle, minutes, academyId });
    if (!b.id) s.lessons.push(l);
  }
}
export function decodePhoto(value) {
  return typeof Buffer !== "undefined"
    ? Buffer.from(value, "base64")
    : Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
}
export function viewState(s, user, demo, youtube) {
  const me = s.people.find((p) => p.id === user);
  s.academies ??= [];
  studyState(s, user);
  evolutionState(s, user);
  if (!me.admin) {
    delete s.reviewAfter;
    s.academies = s.academies
      .filter(
        (a) =>
          me.academyIds?.includes(a.id) ||
          s.lessons.some((l) => l.academyId === a.id),
      )
      .map(({ id, name }) => ({ id, name }));
    s.people = s.people
      .filter((p) => p.admin || p.id === user)
      .map((p) =>
        p.admin
          ? { id: p.id, name: p.name, admin: true, portrait: p.portrait }
          : p,
      );
    s.lessons = s.lessons.map(({ pins, ...l }) => ({
      ...l,
      present: l.present.filter((id) => id === user),
    }));
  }
  const favorites = s.favorites?.[user] || [];
  delete s.favorites;
  return {
    ...s,
    me,
    favorites,
    today: today(),
    belts,
    demo,
    youtube,
  };
}
export { today, date, check, updateAcademy, update };
