// User-specific diary and technique records never live on visible student or lesson objects.
export const studyCategories = [
  "Fundamentos",
  "Guarda",
  "Passagem",
  "Raspagem",
  "Defesa",
  "Finalização",
  "Queda",
  "Controle",
  "Outros",
];
const moods = ["Difícil", "Cansativo", "Regular", "Bom", "Excelente"];
const stages = ["Não iniciada", "Aprendendo", "Revisar", "Dominada"];

export function techniqueCategory(t) {
  if (studyCategories.includes(t.category)) return t.category;
  if (t.name === "Pegadas e postura") return "Fundamentos";
  if (t.name === "Passagem de joelho") return "Passagem";
  if (t.name === "Controle lateral") return "Controle";
  return "Outros";
}

function ensure(ok, message = "Confira os dados.", status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status });
}
function text(value = "") {
  ensure(
    typeof value === "string" && value.length <= 2000,
    "Cada anotação pode ter até 2.000 caracteres.",
  );
  return value.trim();
}
function emptyStudy() {
  return { diary: {}, progress: {} };
}

export function studyState(s, user) {
  const personal = s.privateStudies?.[user] || emptyStudy();
  delete s.privateStudies;
  s.study = personal;
  s.studyCategories = studyCategories;
  s.studyMoods = moods;
  s.studyStages = stages;
  for (const t of s.techniques) t.category = techniqueCategory(t);
}

export function studyUpdate(s, op, b, user) {
  ensure(
    s.people.some((p) => p.id === user && !p.admin),
    "Apenas alunos podem escrever no próprio diário.",
    403,
  );
  const { id } = b;
  ensure(Number.isSafeInteger(id) && id > 0);
  s.privateStudies ??= {};
  const personal = (s.privateStudies[user] ??= emptyStudy());
  if (op === "study-progress") {
    ensure(
      s.techniques.some((t) => t.id === id),
      "Técnica não encontrada.",
    );
    ensure(stages.includes(b.stage));
    const notes = text(b.notes);
    if (!notes && b.stage === stages[0]) delete personal.progress[id];
    else personal.progress[id] = { stage: b.stage, notes };
    return;
  }
  if (op === "study-delete") {
    ensure(personal.diary[id], "Registro não encontrado.", 404);
    delete personal.diary[id];
    return;
  }
  ensure(op === "study-diary");
  const l = s.lessons.find((l) => l.id === id);
  // A corrected attendance list must not destroy an existing diary entry.
  ensure(
    l && (l.present.includes(user) || personal.diary[id]),
    "O diário está disponível após a confirmação de presença.",
    403,
  );
  const mood = b.mood || "";
  ensure(mood === "" || moods.includes(mood));
  const entry = {
    mood,
    learned: text(b.learned),
    difficulty: text(b.difficulty),
    review: text(b.review),
    memo: text(b.memo),
  };
  ensure(
    Object.values(entry).some(Boolean),
    "Registre como se sentiu ou preencha uma das anotações.",
  );
  personal.diary[id] = entry;
}
