const categories = new Set([
  "Comunicado",
  "Foto de treino",
  "Evento",
  "Campeonato",
  "Graduação",
  "Seminário",
  "Mudança de horário",
]);

function requireBoard(condition, message, status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status });
}

function boardText(value, max) {
  requireBoard(
    typeof value === "string" && value.length <= max,
    "Confira os campos da publicação.",
  );
  return value.trim();
}

function boardDate(value) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().startsWith(value)
  );
}

// Use only on the demo base. Deleting the final post must not restore examples.
export function boardSeed(s, today) {
  if (s.posts || !boardDate(today)) return false;
  const teacher = s.people.find((p) => p.admin);
  if (!teacher) return false;
  const plus = (n) =>
    new Date(Date.parse(today) + n * 86400000).toISOString().slice(0, 10);
  const common = {
    author: teacher.id,
    version: 1,
    pinned: false,
    photo: false,
  };
  s.posts = [
    {
      ...common,
      id: 1,
      published: plus(-2),
      kind: "Graduação",
      title: "Encontro de graduação",
      body: "Vamos celebrar a evolução de cada aluno. Familiares são bem-vindos para acompanhar a entrega das faixas.",
      day: plus(18),
      time: "10:00",
      place: "Tatame principal",
    },
    {
      ...common,
      id: 2,
      published: plus(-1),
      kind: "Foto de treino",
      title: "Turma de fundamentos",
      body: "Registro do fim do treino de ontem. Obrigado a todos pela parceria no tatame!",
      sample: true,
      day: "",
      time: "",
      place: "",
    },
    {
      ...common,
      id: 3,
      published: today,
      kind: "Seminário",
      title: "Seminário de passagem de guarda",
      body: "Vamos revisar as técnicas do ciclo em duplas. Traga o kimono e confirme sua participação com o professor até a véspera.",
      day: plus(6),
      time: "09:00",
      place: "Tatame principal",
      pinned: true,
    },
  ];
  s.boardSequence = s.posts.length;
  return true;
}

export function boardPhoto(s, id, db) {
  if (!s.posts?.some((post) => post.id === Number(id) && post.photo))
    return null;
  return (
    db.prepare("SELECT jpg FROM board_photos WHERE id=?").get(Number(id))
      ?.jpg ?? null
  );
}

// Called inside the same transaction that persists the rest of the academy.
export function boardUpdate(s, op, b, user, storePhoto) {
  requireBoard(
    s.people.some((p) => p.id === user && p.admin),
    "Apenas professores podem publicar no mural.",
    403,
  );
  requireBoard(
    op === "board-save" || op === "board-delete",
    "Operação inválida.",
  );
  const posts = (s.posts ??= []);
  const id = b.id ?? 0;
  const previous = posts.find((post) => post.id === id);
  if (op === "board-delete" || id !== 0) {
    requireBoard(
      previous && previous.version === Number(b.version),
      "A publicação mudou. Atualize a página antes de tentar novamente.",
      409,
    );
  }
  if (op === "board-delete") {
    if (previous.photo) storePhoto("board-photo", id, null);
    s.posts = posts.filter((post) => post.id !== id);
    return;
  }
  const title = boardText(b.title, 90);
  const body = boardText(b.body ?? "", 2500);
  const day = boardText(b.eventDay ?? "", 10);
  const time = boardText(b.eventTime ?? "", 5);
  const place = boardText(b.place ?? "", 120);
  const kind = b.kind;
  requireBoard(
    title && categories.has(kind),
    "Escolha a categoria e informe o título.",
  );
  requireBoard(
    day
      ? boardDate(day)
      : !time && ["Comunicado", "Foto de treino"].includes(kind),
    "Informe a data do evento ou da mudança.",
  );
  requireBoard(
    !time || /^([01]\d|2[0-3]):[0-5]\d$/.test(time),
    "Informe um horário válido.",
  );
  const uploaded = b.attachment;
  const remove = b.removeImage === "on";
  const photo = !!uploaded || (!remove && !!previous?.photo);
  const sample = !remove && !uploaded && !!previous?.sample;
  requireBoard(
    kind !== "Foto de treino" || photo || sample,
    "Anexe uma foto do treino.",
  );
  requireBoard(
    body || photo || sample,
    "Escreva uma mensagem ou anexe uma foto.",
  );
  const nextId = id || (s.boardSequence ?? 0) + 1;
  if (uploaded) {
    requireBoard(
      b.photoConfirmed === "on",
      "Confirme a autorização para compartilhar a foto.",
    );
    requireBoard(
      typeof uploaded === "string" && uploaded.length < 5400000,
      "A foto é muito grande.",
    );
    const jpg =
      typeof Buffer !== "undefined"
        ? Buffer.from(uploaded, "base64")
        : Uint8Array.from(atob(uploaded), (c) => c.charCodeAt(0));
    requireBoard(
      jpg.length > 16 &&
        jpg.length <= 4000000 &&
        jpg[0] === 255 &&
        jpg[1] === 216 &&
        jpg.at(-2) === 255 &&
        jpg.at(-1) === 217,
      "Envie uma foto JPEG válida de até 4 MB.",
    );
    storePhoto("board-photo", nextId, jpg);
  } else if (remove && previous?.photo) {
    storePhoto("board-photo", id, null);
  }
  const post = {
    id: nextId,
    kind,
    title,
    body,
    day,
    time,
    place,
    photo,
    sample,
    pinned: b.pinned === "on",
    author: previous?.author ?? user,
    published:
      previous?.published ??
      new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }),
    version: (previous?.version ?? 0) + 1,
  };
  if (previous) Object.assign(previous, post);
  else {
    s.boardSequence = nextId;
    posts.push(post);
  }
}
