function cover(t) {
  return `<span class="cover cover${t.cover}"></span>`;
}
function cycleName(t) {
  return find(s.cycles, t.cycle)?.name || "Técnica avulsa";
}
function card(t) {
  const saved = s.favorites.includes(t.id);
  const progress = s.study.progress[t.id];
  const stage =
    !s.me.admin && progress
      ? `<span class="study-stage">${icon(progress.stage === "Dominada" ? "check-circle" : "book-open", 14)}${esc(progress.stage)}</span>`
      : "";
  return `<article class="tech">
 ${btn("read", `${cover(t)}<span class="study-category">${esc(t.category)}</span><span class="techbody"><small>${t.url ? icon("circle-play", 16) : icon("notebook-text", 16)}${esc(cycleName(t))}</small><h2>${esc(t.name)}</h2>${stage}<span class="byline">Prof. ${esc(person(t.teacher).name)} ${icon("arrow-up-right")}</span></span>`, "", "open-tech", t.id)}
 <button type="button" data-action="favorite" data-id="${t.id}" class="bookmark" aria-label="${saved ? "Remover dos salvos" : "Salvar"} · ${esc(t.name)}" aria-pressed="${saved}">${icon("bookmark", 19)}</button></article>`;
}
const normalized = (v) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
function library() {
  const tabs = s.youtube
    ? `<div class="tube-tabs">${btn("techniques", "Técnicas", "book-open", youtubeTab ? "" : "current")}${btn("channelVideos", "YouTube", "youtube", youtubeTab ? "current" : "")}</div>`
    : "";
  if (s.youtube && youtubeTab) return tabs + channelVideos();
  return (
    tabs +
    `<div class="library-head"><div class="controls study-controls">
 <label class="searchbox">${icon("search")}<input id="query" placeholder="Buscar técnica" aria-label="Buscar técnica"></label>
 ${btn("saved", "Salvos", "bookmark", "outline")}<button class="outline" data-action="filters" aria-expanded="false" aria-controls="filters">${icon("sliders-horizontal")}<span id="filterLabel">Filtros</span></button></div>
 <div id="filters" class="controls" hidden><select id="collection" aria-label="Filtrar ciclo"><option value="">Todos os ciclos</option>${s.cycles.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}<option value="0">Avulsas</option></select>
 <select id="category" aria-label="Filtrar por categoria"><option value="">Todas as categorias</option>${s.studyCategories.map((c) => `<option>${esc(c)}</option>`).join("")}</select>
 ${s.me.admin ? "" : `<select id="stageFilter" aria-label="Filtrar por aprendizado"><option value="">Todo o progresso</option>${s.studyStages.map((c) => `<option>${esc(c)}</option>`).join("")}</select>`}
 <button class="link" data-action="clearFilters" hidden>Limpar filtros</button></div></div>
 <div id="results">${libraryResults()}</div>`
  );
}
function libraryResults() {
  const query = normalized($("#query")?.value || "");
  const collection = $("#collection")?.value || "";
  const saved =
    $("[data-action=saved]")?.getAttribute("aria-pressed") === "true";
  const category = $("#category")?.value;
  const stage = $("#stageFilter")?.value;
  const matches = (t, extra = "") =>
    (!collection || Number(collection) === t.cycle) &&
    normalized([t.name, t.notes, cycleName(t), extra].join(" ")).includes(
      query,
    );
  const items = s.techniques.filter(
    (t) =>
      matches(
        t,
        [
          t.category,
          person(t.teacher).name,
          s.study.progress[t.id]?.notes,
        ].join(" "),
      ) &&
      (!category || category === t.category) &&
      (!stage ||
        stage === (s.study.progress[t.id]?.stage || s.studyStages[0])) &&
      (!saved || s.favorites.includes(t.id)),
  );
  const films =
    saved || category || stage
      ? []
      : s.lessons.filter((l) => l.url && matches(l)).reverse();
  return `<div class="cards">${items.map(card).join("")}</div>
 ${films.length ? `<section class="recordings"><h2>Vídeos das aulas</h2>${films.map((l) => btn("detailLesson", `${icon("circle-play", 22)}<div>${esc(l.name)}<small>${full(l.day)} · ${esc(cycleName(l))}</small></div>${icon("chevron-right")}`, "", "item plain", l.id)).join("")}</section>` : ""}
 ${!items.length && !films.length ? `<section class="no-results">${icon(saved ? "bookmark" : "book-open", 30)}<h2>${saved && !s.favorites.length ? "Nenhuma técnica salva" : "Nenhum conteúdo encontrado"}</h2><p>${saved && !s.favorites.length ? "Use o marcador na capa para guardar uma técnica." : "Confira os filtros ou procure por outro tema."}</p></section>` : ""}`;
}
function updateLibrary() {
  const count = [...document.querySelectorAll("#filters select")].filter(
    (el) => el.value,
  ).length;
  $("#filterLabel").textContent = count ? `Filtros (${count})` : "Filtros";
  $("[data-action=clearFilters]").hidden = !count;
  $("#results").innerHTML = libraryResults();
  draw();
}
function technique(id) {
  const t = find(s.techniques, id) || { cycle: active()?.id || 0, cover: 0 };
  openBox(
    id ? "Editar técnica" : "Nova técnica",
    form(
      "technique",
      input("name", "Nome da técnica", t.name) +
        select(
          "cycle",
          "Ciclo",
          [[0, "Técnica avulsa"], ...s.cycles.map((c) => [c.id, c.name])],
          t.cycle,
        ) +
        select(
          "category",
          "Categoria",
          s.studyCategories.map((c) => [c, c]),
          t.category || s.studyCategories[0],
        ) +
        `<fieldset><legend>Capa</legend><div class="covers">${["Pegadas", "Guarda", "Controle"].map((title, i) => `<label><input type="radio" name="cover" value="${i}" ${t.cover === i ? "checked" : ""}>${cover({ cover: i })}${title}</label>`).join("")}</div></fieldset>` +
        content(t),
      id,
      id ? "Salvar" : "Publicar técnica",
    ),
  );
}

function studyDetail(t) {
  const category = `<span class="study-label">${icon("tag", 14)}${esc(t.category)}</span>`;
  if (s.me.admin) return category;
  const progress = s.study.progress[t.id] || {};
  return `${category}<div class="study-personal"><h3>Meu aprendizado</h3>
 ${form(
   "study-progress",
   select(
     "stage",
     "Como está esta técnica?",
     s.studyStages.map((c) => [c, c]),
     progress.stage || s.studyStages[0],
   ) +
     studyField(
       "notes",
       "Anotações privadas",
       progress.notes,
       "O que quero lembrar no próximo treino?",
     ),
   t.id,
   "Salvar progresso",
 )}</div>`;
}
function studyField(key, label, value, placeholder) {
  return `<label>${label}<textarea rows="2" name="${key}" maxlength="2000" placeholder="${esc(placeholder)}">${esc(value)}</textarea></label>`;
}
const journalSections = [
  ["learned", "O que aprendi", "Técnicas e detalhes que fizeram diferença"],
  ["difficulty", "Dificuldades", "Onde senti mais dificuldade?"],
  ["review", "Para revisar", "O que quero praticar de novo?"],
  ["memo", "Anotações pessoais", "Outras observações sobre o treino"],
];
function diaryButton(l) {
  if (s.me.admin || (!l.present.includes(s.me.id) && !s.study.diary[l.id]))
    return "";
  const recorded = !!s.study.diary[l.id];
  return `<button type="button" data-study="diary" data-id="${l.id}" class="${recorded ? "outline" : "gold"}">${icon(recorded ? "pencil" : "notebook-pen", 16)}${recorded ? "Editar registro" : "Anotar treino"}</button>`;
}
function diaryPage() {
  if (s.me.admin) return "";
  const entries = Object.keys(s.study.diary).length;
  return `<div class="journal-header">
 <div><h2>${entries === 1 ? "1 treino registrado" : entries + " treinos registrados"}</h2><small>${icon("lock-keyhole", 14)} Só você vê estas anotações no app.</small></div>
 <div class="controls"><label class="searchbox">${icon("search")}<input type="search" id="journalQuery" aria-label="Buscar no diário" placeholder="Buscar no diário"></label>
 <select id="journalFilter" aria-label="Filtrar treinos"><option value="">Todos os treinos</option><option value="done">Registrados</option><option value="review">Para revisar</option><option value="open">Sem registro</option></select></div></div>
 <div id="journalRows">${diaryRows()}</div>`;
}
function diaryRows() {
  const query = normalized($("#journalQuery")?.value || "");
  const filter = $("#journalFilter")?.value;
  const mine = s.lessons
    .filter((l) => l.present.includes(s.me.id) || s.study.diary[l.id])
    .reverse();
  if (!mine.length)
    return `<section class="no-results">${icon("notebook-pen", 32)}<h2>Seu primeiro registro</h2><p>Depois que o professor confirmar sua presença, a aula aparecerá aqui.</p></section>`;
  return (
    mine
      .map((l) => {
        const entry = s.study.diary[l.id];
        if (
          (filter === "open" && entry) ||
          (filter === "done" && !entry) ||
          (filter === "review" && !entry?.review)
        )
          return "";
        const teacher = person(l.teacher).name;
        const info = [
          l.name,
          teacher,
          full(l.day),
          l.time,
          find(s.cycles, l.cycle)?.name,
          ...Object.values(entry || {}),
        ];
        if (!normalized(info.join(" ")).includes(query)) return "";
        const details = entry
          ? journalSections
              .filter(([key]) => entry[key])
              .map(
                ([key, title]) =>
                  `<div class="journal-text ${key === "review" ? "journal-review" : ""}"><h4>${title}</h4><p>${esc(entry[key])}</p></div>`,
              )
              .join("")
          : "";
        return `<article class="journal-entry">
    <time datetime="${l.day}">${l.day.slice(8)}<small>${date(l.day, { month: "short" })}</small></time>
    <div class="journal-class"><h3>${esc(l.name)}</h3><small>${l.time} · ${l.day.slice(0, 4)} · Prof. ${esc(teacher)}</small></div>
    ${diaryButton(l)}
    ${entry ? `<div class="journal-body">${entry.mood ? `<span class="study-label">${icon("heart-pulse", 14)}${esc(entry.mood)}</span>` : ""}${details}</div>` : ""}
   </article>`;
      })
      .join("") ||
    '<section class="no-results"><h2>Nenhum treino encontrado</h2><p>Confira a busca e o filtro selecionado.</p></section>'
  );
}
function editDiary(l) {
  const entry = s.study.diary[l.id];
  openBox(
    entry ? "Editar registro" : "Anotar treino",
    `<div class="journal-heading"><h3>${esc(l.name)}</h3><small>${full(l.day)} · ${l.time}</small></div>` +
      form(
        "study-diary",
        select(
          "mood",
          "Como foi o treino?",
          [["", "Prefiro não informar"], ...s.studyMoods.map((m) => [m, m])],
          entry?.mood,
        ) +
          journalSections
            .map(([key, title, placeholder]) =>
              studyField(key, title, entry?.[key], placeholder),
            )
            .join("") +
          `<small>${icon("lock-keyhole", 14)} Só você vê este registro no app.</small>`,
        l.id,
        "Salvar registro",
      ) +
      (entry
        ? `<button type="button" class="journal-delete" data-study="remove" data-id="${l.id}">${icon("trash-2", 16)}Excluir registro</button>`
        : ""),
  );
}
document.addEventListener("input", (e) => {
  if (["category", "stageFilter"].includes(e.target.id)) updateLibrary();
  if (["journalQuery", "journalFilter"].includes(e.target.id)) {
    $("#journalRows").innerHTML = diaryRows();
    draw();
  }
});
document.addEventListener("click", async (e) => {
  const button = e.target.closest("[data-study]");
  if (!button) return;
  const id = +button.dataset.id;
  if (button.dataset.study === "diary") return editDiary(find(s.lessons, id));
  if (
    button.dataset.study === "remove" &&
    confirm("Excluir as anotações deste treino? Sua presença será mantida.")
  ) {
    const form = modal.querySelector("form");
    button.disabled = true;
    form.inert = true;
    try {
      await api("study-delete", { id });
      modal.close();
      await refresh();
      toast("Registro excluído");
    } catch (error) {
      form.querySelector(".error").textContent = error.message;
    } finally {
      button.disabled = false;
      form.inert = false;
    }
  }
});

let youtubeTab = false;
function tubeCard(item) {
  const day = new Date(item.published).toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo",
  });
  return `<a class="tube-item" href="https://www.youtube.com/watch?v=${item.id}" target="_blank" rel="noopener noreferrer"><span class="tube-cover"><img referrerpolicy="no-referrer" loading="lazy" alt="" src="https://i.ytimg.com/vi/${item.id}/hqdefault.jpg"><span>${icon("play", 18)}</span></span><span class="tube-title">${esc(item.title)}</span><small>YouTube · ${day} ${icon("arrow-up-right", 15)}</small></a>`;
}
let homeMedia = "techniques";
function videoSpotlight() {
  const current = active();
  const items = current
    ? s.techniques.filter((t) => t.cycle === current.id).slice(-3)
    : [];
  const videos = s.youtube?.items.slice(0, 3) || [];
  const showVideos = videos.length && (!items.length || homeMedia === "videos");
  if (!items.length && !videos.length) return '<div id="yt-home"></div>';
  return `<div id="yt-home" class="feature"><div class="row">
 <div class="media-tabs">${items.length ? btn("media", "Técnicas do ciclo", "", !showVideos ? "chosen" : "", "techniques") : ""}${videos.length ? btn("media", "YouTube", "youtube", showVideos ? "chosen" : "", "videos") : ""}</div>
 ${btn(showVideos ? "channelVideos" : "page", "Ver tudo " + icon("arrow-up-right", 15), "", "link", "Biblioteca")}</div>
 <div class="cards">${showVideos ? videos.map(tubeCard).join("") : items.map(card).join("")}</div></div>`;
}
function tubeList(q = "") {
  const feed = s.youtube;
  const items = feed.items.filter((v) =>
    normalized(v.title).includes(normalized(q)),
  );
  const status = feed.failed
    ? "Sem conexão com o YouTube. Nova tentativa automática em até 15 minutos."
    : feed.checked
      ? "Última consulta em " +
        new Date(feed.checked).toLocaleString("pt-BR", {
          dateStyle: "short",
          timeStyle: "short",
        })
      : "Buscando vídeos do canal…";
  return `<p class="tube-status" role="status">${esc(status)}</p><div class="cards">${items.map(tubeCard).join("")}</div>${q && !items.length ? "<p>Nenhum vídeo encontrado.</p>" : ""}`;
}
function channelVideos() {
  return `<div class="row tube-controls"><label class="searchbox">${icon("search")}<input id="tube-search" type="search" placeholder="Buscar vídeo" aria-label="Buscar vídeo"></label>${video(s.channel, "Abrir canal")}</div><div id="yt-list">${tubeList()}</div>`;
}
document.addEventListener("input", (e) => {
  if (e.target.id === "tube-search") {
    $("#yt-list").innerHTML = tubeList(e.target.value);
    draw();
  }
});
async function pollChannel() {
  if (document.hidden || !s?.me || (!$("#yt-home") && !$("#yt-list"))) return;
  const current = s;
  try {
    const { youtube } = await api("videos");
    if (
      current !== s ||
      !youtube ||
      youtube.channel !== s.youtube?.channel ||
      JSON.stringify(s.youtube) === JSON.stringify(youtube)
    )
      return;
    s.youtube = youtube;
    if ($("#yt-home")) $("#yt-home").outerHTML = videoSpotlight();
    if ($("#yt-list"))
      $("#yt-list").innerHTML = tubeList($("#tube-search").value);
    draw();
  } catch {
    /* A próxima consulta mantém a lista visível. */
  }
}
setInterval(pollChannel, 60000);
document.addEventListener("visibilitychange", pollChannel);
