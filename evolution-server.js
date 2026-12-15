function expect(condition, message, status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status });
}

// Compute before the student's personal attendance filter. Peers are represented
// by a count at each score, never by their identity or a persistent pseudonym.
export function evolutionState(s, user) {
  const today =
    s.today ??
    new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
  const members = new Set(s.people.filter((p) => !p.admin).map((p) => p.id));
  const admin = s.people.some((p) => p.id === user && p.admin);
  const byMonth = new Map();
  for (const l of s.lessons) {
    if (l.day > today || !l.present.length) continue;
    const month = l.day.slice(0, 7);
    if (!byMonth.has(month)) byMonth.set(month, new Map());
    const scores = byMonth.get(month);
    for (const id of new Set(l.present)) {
      if (members.has(id)) scores.set(id, (scores.get(id) || 0) + 1);
    }
  }
  const months = {};
  for (const [month, scores] of byMonth) {
    const groups = new Map();
    for (const [id, score] of scores) {
      if (!groups.has(score)) groups.set(score, []);
      groups.get(score).push(id);
    }
    let rank = 1;
    months[month] = [...groups.entries()]
      .sort(([a], [b]) => b - a)
      .map(([score, ids]) => {
        const row = { rank, score, count: ids.length };
        if (admin) row.ids = ids;
        else row.mine = ids.includes(user);
        rank += ids.length;
        return row;
      });
  }
  s.evolution = { months };
  return s.evolution;
}

export function evolutionUpdate(s, op, b, user) {
  expect(
    s.people.some((p) => p.id === user && p.admin),
    "Apenas professores.",
    403,
  );
  expect(op === "evo-challenge" || op === "evo-delete", "Operação inválida.");
  s.challenges ??= [];
  const existing = s.challenges.find((c) => c.id === b.id);
  if (b.id || op === "evo-delete") {
    expect(
      existing && b.version === existing.version,
      "O desafio mudou. Atualize a página antes de editar.",
      409,
    );
  }
  if (op === "evo-delete") {
    s.challenges = s.challenges.filter((c) => c.id !== b.id);
    return;
  }
  const name = typeof b.name === "string" ? b.name.trim() : "";
  expect(name && name.length <= 90, "Informe o título do desafio.");
  expect(
    typeof b.month === "string" && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(b.month),
    "Escolha um mês válido.",
  );
  const target = Number(b.target);
  expect(
    ["number", "string"].includes(typeof b.target) &&
      Number.isInteger(target) &&
      target > 0 &&
      target <= 999,
    "Escolha uma meta de 1 a 999 treinos.",
  );
  const challenge = existing || {
    id: Math.max(0, ...s.challenges.map((c) => c.id)) + 1,
    teacher: user,
  };
  Object.assign(challenge, {
    name,
    month: b.month,
    target,
    version: crypto.randomUUID(),
  });
  if (!existing) s.challenges.push(challenge);
}
