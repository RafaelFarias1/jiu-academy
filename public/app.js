const $ = (s) => document.querySelector(s),
  app = $("#app"),
  modal = $("dialog");
let s,
  page = "Início",
  filter = "",
  week = 0,
  focusDay = "",
  rollCall,
  timer;
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const icon = (name, size = 18) =>
  `<i data-lucide="${name}" width="${size}" height="${size}"></i>`;
const draw = () => lucide.createIcons({ attrs: { "stroke-width": 1.85 } });
const date = (d, opts = { day: "2-digit", month: "short" }) =>
  new Date(d + "T12:00:00")
    .toLocaleDateString("pt-BR", opts)
    .replaceAll(".", "")
    .replaceAll(" de ", " ");
const full = (d) => (d ? d.split("-").reverse().join("/") : "Não informado");
const shift = (d, n) =>
  new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const initials = (n) =>
  esc(
    n
      .trim()
      .split(/\s+/)
      .filter((x, i, a) => !i || i === a.length - 1)
      .map((x) => x[0])
      .join("")
      .toUpperCase(),
  );
const btn = (a, label, i = "", cls = "", id = "") =>
  `<button type="button" class="${cls}" data-action="${a}" data-id="${id}">${i ? icon(i) : ""}${label}</button>`;
const find = (arr, id) => arr?.find((x) => x.id === id);
const person = (id) => find(s.people, id);
const students = () => s.people.filter((p) => !p.admin);
const active = (d = s.today) =>
  s.cycles.find((c) => c.start <= d && c.end >= d);
const brand = `<div class="brand"><img src="/logo.jpg" alt="">JIU-JITSU <span>ACADEMY</span></div>`;
function toast(msg, success = false) {
  $("#toast").innerHTML =
    (success
      ? '<svg class="saved-check" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f6be36" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path pathLength="1" d="M7 12l3.5 3.5L17 9"/></svg>'
      : "") + esc(msg);
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").textContent = ""), 3200);
}
const prototypeMode = document.documentElement.hasAttribute("data-prototype");
function photoUrl(kind, id, version) {
  return prototypeMode
    ? window.prototypePhoto(kind, id)
    : "/" + kind + "/" + id + "?v=" + version;
}
async function api(op, data) {
  if (prototypeMode) return (await import("/prototype.js")).request(op, data);
  const r = await fetch(
    "/api/" + op,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {},
  );
  const body = await r.json();
  if (!r.ok) throw Error(body.error);
  return body;
}
async function refresh() {
  s = await api("state");
  if (!s.me) {
    page = "Início";
    selectedAcademy = null;
    youtubeTab = false;
    week = 0;
    focusDay = "";
    filter = "";
    app.innerHTML = `<div class="login"><aside><img src="/logo.jpg" alt="Brasão da academia"><div>JIU-JITSU<br><em>ACADEMY</em></div></aside>
    <div class="entry"><h1>${prototypeMode ? "Explore o protótipo" : "Bem-vindo de volta"}</h1><p>${prototypeMode ? "Escolha um perfil abaixo. Use apenas dados fictícios. Fotos e alterações ficam nesta aba até recarregar a página." : "Entre para acompanhar seus treinos."}</p>
    <form data-op="login" ${prototypeMode ? "hidden" : ""}>
    <label>E-mail<span class="credential">${icon("mail")}<input name="email" type="email" required autocomplete="username" placeholder="seu@email.com"></span></label>
    <label>Senha<span class="credential">${icon("lock-keyhole")}<input name="password" type="password" required autocomplete="current-password" placeholder="Digite sua senha"><button type="button" data-action="reveal" aria-label="Mostrar senha">${icon("eye")}</button></span></label>
    <div class="error" role="alert"></div><button class="gold">Entrar ${icon("arrow-right")}</button></form>
    ${s.demo ? `<div class="divider">Acessos de demonstração</div><div class="demos">${["Rafael Santos", "Bruno Costa", "Lucas Almeida"].map((name, i) => btn("demo", `<span class="avatar">${initials(name)}</span><b>${name.split(" ")[0]}</b><small>${i === 2 ? "Aluno" : "Professor"}</small>`, "", "", i)).join("")}</div>` : ""}</div></div>`;
    draw();
    return;
  }
  s.lessons.sort(
    (a, b) => a.day.localeCompare(b.day) || a.time.localeCompare(b.time),
  );
  s.cycles.sort((a, b) => b.start.localeCompare(a.start));
  render();
}
function render() {
  app.replaceChildren();
  const m = s.me,
    home = page === "Início";
  const pages = {
    Início: dashboard,
    Aulas: agenda,
    Ciclos: cycles,
    Biblioteca: library,
    Mural: boardPage,
    Evolução: () =>
      evolutionPage() +
      (m.admin
        ? ""
        : `<section id="chart" class="personal-chart">${chart()}</section>`),
    ...(m.admin
      ? { Alunos: roster, Panorama: panorama, Academias: academiesPage }
      : { Diário: diaryPage, "Meu perfil": () => profile(m) }),
  };
  if (!Object.hasOwn(pages, page)) page = "Início";
  const actions = {
    Início: ["lesson", "Nova aula"],
    Aulas: ["lesson", "Nova aula"],
    Ciclos: ["cycle", "Novo ciclo"],
    Biblioteca: ["technique", "Nova técnica"],
    Alunos: ["student", "Novo aluno"],
    Academias: ["academy", "Nova academia"],
  };
  const [op, label] = actions[page] || [];
  app.innerHTML = `${shell()}<div class="workspace">
 <main class="wrap"><div class="heading"><div><h1>${home ? "Olá, " + esc(m.name.split(" ")[0]) + "!" : page}</h1>${home ? `<div class="date">${new Date(s.today + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</div>` : ""}</div>
 ${m.admin && op && !(page === "Biblioteca" && youtubeTab) ? btn(op, label, "plus", "gold") : ""}</div>
 ${pages[page]()}</main></div>`;
  draw();
}
function hero() {
  const c = active();
  const elapsed = c ? days(c.start, s.today) + 1 : 0,
    total = c ? days(c.start, c.end) + 1 : 0;
  return `<button type="button" class="hero" data-action="${c ? "detailCycle" : "cycles"}" data-id="${c?.id || 0}">
 <span class="cycle-top"><span class="tag">${icon("layers", 16)}${c ? "Ciclo atual" : "Ciclos"}</span><span class="circle-link">${icon("arrow-up-right", 20)}</span></span>
 <span class="cycle-name">${c ? esc(c.name) : "Ver ciclos"}</span>
 ${
   c
     ? `<span class="range">Semana ${Math.ceil(elapsed / 7)} de ${Math.ceil(total / 7)}<span></span>${date(c.start)} a ${date(c.end)}</span>
 <span class="progress"><div style="width:${(elapsed / total) * 100}%"></div></span>`
     : ""
 }</button>`;
}
function chart() {
  const end = shift(s.today, week * 7),
    start = shift(end, -6);
  const values = Array.from({ length: 7 }, (_, i) => {
    const day = shift(start, i);
    return {
      day,
      n: s.lessons
        .filter((l) => l.day === day)
        .reduce((a, l) => a + l.present.length, 0),
    };
  });
  const max = Math.max(1, ...values.map((x) => x.n));
  const attended = s.lessons.filter(
    (l) => l.day >= start && l.day <= end && l.present.length,
  );
  const count = new Set(attended.flatMap((l) => l.present)).size;
  const summary = s.me.admin
    ? [
        [count, "Alunos presentes"],
        [attended.length, "Aulas com presença"],
      ]
    : [
        [values.filter((v) => v.n).length, "Dias de treino"],
        [visits(s.me).length, "Total de treinos"],
      ];
  return `<div class="row"><h2>Presenças</h2><div class="arrows">${btn("prev", '<span class="sr">Semana anterior</span>', "chevron-left", "plain")}<small>${date(start)} – ${date(end)}</small>${btn("next", '<span class="sr">Próxima semana</span>', "chevron-right", "plain" + (!week ? " disabled" : ""))}</div></div>
 <div class="total"><strong>${values.reduce((a, v) => a + v.n, 0)}</strong> ${s.me.admin ? "check-ins" : "treinos"} em 7 dias</div><div class="bars">${values.map(({ n, day }) => `<div class="${day === s.today ? "now" : ""}"><b>${n}</b><em style="height:${Math.max(3, (94 * n) / max)}px"></em>${date(day, { weekday: "short" })}</div>`).join("")}</div><div class="summary">${summary.map(([value, title]) => `<span><strong>${value}</strong>${title}</span>`).join("")}</div>`;
}
function lessons(list, showDate = false) {
  return (
    list
      .map((l) => {
        const check = s.me.admin && l.day <= s.today;
        const done = check
          ? l.photo || l.present.length > 0
          : l.present.length > 0;
        const action = done
          ? check
            ? "Chamada"
            : "Presente"
          : check
            ? "Check-in"
            : "Ver aula";
        return `<div class="lesson ${done ? "recorded" : ""}"><button class="plain info" data-action="detailLesson" data-id="${l.id}">
 <div class="time">${l.time}<small>${showDate ? date(l.day) : l.minutes ? l.minutes + " min" : ""}</small></div>
 <div><h3>${esc(l.name)}</h3>${locationLine(l)}<small>Prof. ${esc(person(l.teacher).name.split(" ")[0])}${s.me.admin && l.present.length ? " · " + l.present.length + " presentes" : ""}</small></div></button>
 ${btn(check ? "attendance" : "detailLesson", action, done ? "circle-check" : check ? "camera" : "arrow-up-right", done ? "done" : check ? "call-action" : "outline", l.id)}</div>`;
      })
      .join("") ||
    `<div class="free-day">${icon("calendar-days", 29)}<h3>Sem aulas neste dia</h3>${s.me.admin ? btn("lesson", "Agendar aula", "plus", "outline") : btn("all", "Consultar agenda", "calendar-days", "outline")}</div>`
  );
}
function schedule() {
  const selected = focusDay || s.today;
  const start = shift(
    selected,
    -((new Date(selected + "T12:00:00").getDay() + 6) % 7),
  );
  const heading =
    selected === s.today
      ? "Aulas de hoje"
      : selected === shift(s.today, 1)
        ? "Aulas de amanhã"
        : "Aulas de " + date(selected);
  return `<div class="row"><h2>${heading}</h2>${selected !== s.today ? btn("day", "Hoje", "calendar-check", "link", s.today) : btn("all", "Agenda " + icon("arrow-up-right", 15), "", "link")}</div>
 <div class="calendar">${btn("day", '<span class="sr">Sete dias antes</span>', "chevron-left", "plain", shift(selected, -7))}
 ${Array.from({ length: 7 }, (_, i) => {
   const d = shift(start, i),
     count = s.lessons.filter((x) => x.day === d).length;
   return `<button class="day" data-action="day" data-id="${d}" aria-label="${full(d)}, ${count} aulas" aria-pressed="${d === selected}">${date(d, { weekday: "short" })}<strong>${d.slice(-2)}</strong><span>${"<i></i>".repeat(Math.min(count, 3))}</span></button>`;
 }).join(
   "",
 )}${btn("day", '<span class="sr">Sete dias depois</span>', "chevron-right", "plain", shift(selected, 7))}</div>
 ${lessons(s.lessons.filter((l) => l.day === selected))}`;
}
function agenda() {
  return `<section><div class="row"><h2>Agenda</h2><input aria-label="Filtrar por data" id="day" type="date" value="${filter}"></div><div id="list">${agendaList()}</div></section>`;
}
function agendaList() {
  const list = filter
    ? s.lessons.filter((x) => x.day === filter)
    : [
        ...s.lessons.filter((x) => x.day >= s.today),
        ...s.lessons.filter((x) => x.day < s.today).reverse(),
      ];
  return lessons(list, true);
}
function video(url, label = "Assistir no YouTube") {
  return url
    ? `<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${icon("youtube")} ${label} ${icon("arrow-up-right", 15)}</a>`
    : "";
}
function cycles() {
  return `<section><div class="row"><h2>Conteúdos</h2>${s.me.admin ? btn("channel", "Canal", "settings", "outline") : ""}</div>${video(s.channel, "Jiu-Jitsu Academy")}${s.cycles.map((c) => btn("detailCycle", `<div><small>${c === active() ? "Em andamento" : c.start > s.today ? "Próximo" : "Encerrado"} · ${full(c.start)} a ${full(c.end)}</small><h2>${esc(c.name)}</h2></div>${icon("arrow-right")}`, "", "item plain", c.id)).join("") || "<p>Nenhum ciclo publicado.</p>"}</section>`;
}
function belt(p) {
  const colors = {
    Branca: "#f7f7f7",
    Cinza: "#a0a5a9",
    Amarela: "#ffd148",
    Laranja: "#fa7d28",
    Verde: "#37844d",
    Azul: "#2463c5",
    Roxa: "#7648ad",
    Marrom: "#764936",
    Preta: "#222",
    Coral: "#bd2929",
    Vermelha: "#b41d26",
  };
  return `<span class="belt" aria-hidden="true" style="--belt:${colors[p.belt]}"><span style="background-color:${p.belt === "Preta" ? "#be2424" : "#151515"}">${"<i></i>".repeat(p.degree)}</span></span>`;
}
function visits(p) {
  return s.lessons.filter((l) => l.present.includes(p.id)).reverse();
}
function profile(p) {
  const age =
    +s.today.slice(0, 4) -
    Number(p.birth.slice(0, 4)) -
    (s.today.slice(5) < p.birth.slice(5));
  const history = visits(p);
  const since = p.last ? history.filter((l) => l.day >= p.last).length : null;
  return `<div class="profile"><div class="identity">${avatar(p)}<div><h2>${esc(p.name)}</h2><small>${age} anos · ${esc(p.email)}</small></div>${s.me.admin ? btn("student", "Editar", "pencil", "outline", p.id) : ""}</div>
 ${studentLocations(p)}<div class="id-link">${btn("card", "Carteirinha digital", "contact", "outline", p.id)}</div><div class="rank">${belt(p)}<h3>Faixa ${p.belt.toLowerCase()} · ${p.degree}º grau</h3><small>Último grau · ${full(p.last)}</small></div>
 <div class="totals"><div><strong>${history.length}</strong>Presenças</div><div><strong>${history.filter((l) => l.day >= shift(s.today, -29)).length}</strong>Últimos 30 dias</div><div><strong>${since ?? "—"}</strong>Desde o grau</div></div>
 ${milestones(p)}${studentEvolution(p)}<h2>Histórico de treinos</h2>${history.map((l) => `<div class="visit">${icon("circle-check", 18)}<div>${esc(l.name)}${locationLine(l)}<small>Prof. ${esc(person(l.teacher).name)}</small></div><time>${full(l.day)}<small>${l.time}</small></time></div>`).join("") || "<p>Ainda sem presenças.</p>"}</div>`;
}
function graduation(p) {
  openBox(
    "Registrar graduação",
    form(
      "graduation",
      `<div class="rank">${belt(p)}<h3>${esc(p.name)}</h3><small>Faixa ${p.belt.toLowerCase()} · ${p.degree}º grau</small></div>
 <div class="pair">${select(
   "belt",
   "Nova faixa",
   s.belts.map((x) => [x, x]),
   p.belt,
 )}${input("degree", "Novo grau", Math.min(10, p.degree + 1), "number", 'required min="0" max="10"')}</div>
 ${input("last", "Data da graduação", s.today, "date", 'required max="' + s.today + '" min="' + (p.last || p.birth) + '"')}`,
      p.id,
      "Confirmar graduação",
    ),
  );
}
function milestones(p) {
  const log = (p.history || []).slice().reverse();
  return `${s.me.admin ? btn("graduation", "Registrar graduação", "award", "promote", p.id) : ""}
 ${log.length ? `<h2>Graduações</h2>${log.map((g) => `<div class="visit promotion">${icon("award")}<div>${g.fromBelt} · ${g.fromDegree}º → ${g.belt} · ${g.degree}º<small>Prof. ${esc(person(g.teacher).name)}</small></div><time>${full(g.last)}</time></div>`).join("")}` : ""}`;
}
function rosterRows() {
  const q = normalized($("#search")?.value || "");
  const rank = $("#rankFilter")?.value;
  const order = $("#sorting")?.value;
  const list = students()
    .filter((p) => (!rank || p.belt === rank) && normalized(p.name).includes(q))
    .map((p) => {
      const v = visits(p);
      return {
        p,
        last: v[0]?.day,
        total: v.length,
        since: p.last ? v.filter((l) => l.day >= p.last).length : null,
      };
    })
    .sort(
      (a, b) =>
        (order === "since"
          ? (b.since ?? -1) - (a.since ?? -1)
          : order === "recent"
            ? (b.last || "").localeCompare(a.last || "")
            : 0) || a.p.name.localeCompare(b.p.name),
    );
  return (
    `<div class="roster-head"><span>Aluno</span><span>Graduação</span><span>Desde o grau</span><span>Última aula</span></div>` +
    (list
      .map(({ p, last, since, total }) =>
        btn(
          "detailStudent",
          `<span class="who">${avatar(p)}<span>${esc(p.name)}<small>${total} treinos</small></span></span><span class="beltcol">${belt(p)}<small>${p.belt} · ${p.degree}º grau</small></span><span class="since">${since ?? "—"}<small>${since === null ? "Sem data" : "Desde o grau"}</small></span><span class="latest">${last ? full(last) : "Sem presenças"}</span>${icon("chevron-right", 16)}`,
          "",
          "studentrow",
          p.id,
        ),
      )
      .join("") || "<p>Nenhum aluno encontrado.</p>")
  );
}
function roster() {
  return `<section class="roster"><div class="controls">
 <label class="searchbox">${icon("search")}<input id="search" placeholder="Buscar aluno" aria-label="Buscar aluno"></label>
 <select id="rankFilter" aria-label="Filtrar faixa"><option value="">Todas as faixas</option>${s.belts.map((b) => `<option>${b}</option>`).join("")}</select>
 <select id="sorting" aria-label="Ordenar por"><option value="name">Nome</option><option value="since">Treinos desde o grau</option><option value="recent">Última aula</option></select>
 <b>${students().length} alunos</b></div><div id="rosterRows">${rosterRows()}</div></section>`;
}
function openBox(title, html) {
  modal.innerHTML = `<div class="row"><h2>${esc(title)}</h2>${btn("close", '<span class="sr">Fechar</span>', "x", "plain")}</div>${html}`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  draw();
}
const input = (key, label, value = "", type = "text", extra = "required") =>
  `<label>${label}<input name="${key}" type="${type}" value="${esc(value)}" ${extra} ${type === "text" ? 'maxlength="90"' : ""}></label>`;
const select = (key, label, choices, value) =>
  `<label>${label}<select name="${key}">${choices.map(([id, name]) => `<option value="${id}" ${id === value ? "selected" : ""}>${esc(name)}</option>`).join("")}</select></label>`;
const form = (op, fields, id = 0, label = "Salvar") =>
  `<form data-op="${op}" data-id="${id}">${fields}<div class="error" role="alert"></div><button class="gold">${label}</button></form>`;
const content = (x) =>
  `<label>Conteúdo<textarea name="notes" rows="4" maxlength="3000" placeholder="Descreva o que será trabalhado">${esc(x.notes)}</textarea></label>${input("url", "Vídeo do YouTube (opcional)", x.url, "url", "")}`;
function edit(op, id) {
  if (op === "student") {
    const p = person(id) || {};
    openBox(
      id ? "Editar aluno" : "Novo aluno",
      form(
        op,
        input("name", "Nome completo", p.name) +
          (id
            ? ""
            : input("email", "E-mail", "", "email") +
              input(
                "password",
                "Senha de acesso",
                "",
                "password",
                'required minlength="8" placeholder="Mínimo de 8 caracteres"',
              )) +
          input(
            "birth",
            "Nascimento para calcular a idade",
            p.birth,
            "date",
            'required max="' + s.today + '"',
          ) +
          input(
            "joined",
            "Data de matrícula",
            id ? p.joined : s.today,
            "date",
            'max="' + s.today + '"',
          ) +
          membershipFields(p) +
          `<div class="pair">${select(
            "belt",
            "Faixa",
            s.belts.map((x) => [x, x]),
            p.belt,
          )}${input("degree", "Grau", p.degree ?? 0, "number", 'required min="0" max="10"')}</div>` +
          input(
            "last",
            "Data do último grau",
            p.last,
            "date",
            'max="' + s.today + '"',
          ),
        id,
      ),
    );
  } else if (op === "lesson") {
    const l = find(s.lessons, id) || {
      day: (page === "Início" ? focusDay : filter) || s.today,
      time: "19:00",
      academyId: page === "Academias" ? selectedAcademy : 0,
      teacher: s.me.id,
      cycle: active((page === "Início" ? focusDay : filter) || s.today)?.id,
    };
    openBox(
      id ? "Editar aula" : "Nova aula",
      form(
        op,
        input("name", "Título da aula", l.name) +
          select(
            "academyId",
            "Academia",
            [
              [0, "Sem local definido"],
              ...s.academies.map((a) => [a.id, a.name]),
            ],
            l.academyId || 0,
          ) +
          (!s.academies.length
            ? "<small>Cadastre o local em Academias para selecioná-lo aqui.</small>"
            : "") +
          `<div class="pair">${input("day", "Data", l.day, "date")}${input("time", "Hora", l.time, "time")}</div>` +
          input(
            "minutes",
            "Duração em minutos",
            id ? (l.minutes ?? "") : 60,
            "number",
            'min="1" max="600" placeholder="Não informada"',
          ) +
          select(
            "teacher",
            "Professor",
            s.people.filter((p) => p.admin).map((p) => [p.id, p.name]),
            l.teacher,
          ) +
          select(
            "cycle",
            "Ciclo",
            [
              [0, "Aula avulsa"],
              ...s.cycles.map((c) => [c.id, c.name + " · " + date(c.start)]),
            ],
            l.cycle,
          ) +
          content(l),
        id,
        id ? "Salvar" : "Publicar aula",
      ),
    );
  } else {
    const c = find(s.cycles, id) || {
      start: active() ? shift(active().end, 1) : s.today,
    };
    openBox(
      id ? "Editar ciclo" : "Novo ciclo",
      form(
        op,
        input("name", "Tema", c.name) +
          `<div class="pair">${input("start", "Início", c.start, "date")}${input("end", "Fim", c.end || shift(c.start, 27), "date")}</div>` +
          content(c),
        id,
        id ? "Salvar" : "Publicar ciclo",
      ),
    );
  }
}
function attendance(l) {
  rollCall = new Attendance(l);
}
modal.addEventListener("cancel", (e) => {
  if (rollCall && !rollCall.canClose()) e.preventDefault();
});
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-action]");
  if (!b) return;
  const op = b.dataset.action,
    id = +b.dataset.id,
    l = find(s.lessons, id),
    c = find(s.cycles, id);
  const editButton = (type) =>
    s.me.admin ? btn(type, "Editar", "pencil", "outline", id) : "";
  try {
    switch (op) {
      case "technique":
        technique(id);
        break;
      case "graduation":
        graduation(person(id));
        break;
      case "read": {
        const t = find(s.techniques, id);
        openBox(
          t.name,
          `${cover(t)}<p>${esc(cycleName(t))} · Prof. ${esc(person(t.teacher).name)}</p><p>${esc(t.notes)}</p>${video(t.url)} ${editButton("technique")}${studyDetail(t)}`,
        );
        break;
      }
      case "favorite": {
        b.disabled = true;
        try {
          const saved = !s.favorites.includes(id);
          await api("favorite", { id, saved });
          s.favorites = s.favorites.filter((x) => x !== id);
          if (saved) s.favorites.push(id);
          if (page === "Biblioteca") updateLibrary();
          else {
            b.setAttribute("aria-pressed", saved);
            b.setAttribute(
              "aria-label",
              (saved ? "Remover dos salvos" : "Salvar") +
                " · " +
                find(s.techniques, id).name,
            );
          }
          toast(saved ? "Técnica salva" : "Técnica removida dos salvos");
        } finally {
          b.disabled = false;
        }
        break;
      }
      case "saved":
        b.setAttribute(
          "aria-pressed",
          b.getAttribute("aria-pressed") !== "true",
        );
        updateLibrary();
        break;
      case "reveal": {
        const pass = b.form.elements.password;
        const reveal = pass.type === "password";
        pass.type = reveal ? "text" : "password";
        b.setAttribute(
          "aria-label",
          reveal ? "Ocultar senha" : "Mostrar senha",
        );
        b.innerHTML = icon(reveal ? "eye-off" : "eye");
        draw();
        break;
      }
      case "day":
        focusDay = b.dataset.id;
        $("#schedule").innerHTML = schedule();
        draw();
        break;
      case "close":
        if (!rollCall || rollCall.canClose()) modal.close();
        break;
      case "demo":
        await api("login", {
          email: ["rafael", "bruno", "lucas"][id] + "@demo.com",
          password: "tatame123",
        });
        await refresh();
        break;
      case "page":
      case "all":
      case "cycles":
        youtubeTab = false;
        page = op === "page" ? b.dataset.id : op === "all" ? "Aulas" : "Ciclos";
        filter = "";
        focusDay = "";
        modal.close();
        await refresh();
        window.scrollTo(0, 0);
        break;
      case "gradeSeen":
        localStorage.setItem(
          "graduation-" + s.me.id,
          String(s.me.history.length),
        );
        b.closest(".welcome-grade").remove();
        break;
      case "account":
        accountMenu();
        break;
      case "clearPortrait":
        await changePortrait(null);
        break;
      case "more":
        openBox(
          "Mais opções",
          `<div class="morelinks">${navItems().slice(4).map(navButton).join("")}</div>`,
        );
        break;
      case "theme": {
        const root = document.documentElement;
        root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
        localStorage.setItem("jiu-theme", root.dataset.theme);
        b.outerHTML = themeButton();
        draw();
        break;
      }
      case "card":
        openBox("Carteirinha digital", membership(person(id)));
        break;
      case "insight":
        openBox(
          insights[b.dataset.id],
          insightBody(b.dataset.id, overview()) +
            btn("page", "Ver panorama", "chart-column", "outline", "Panorama"),
        );
        break;
      case "benchmark":
        openBox(
          "Avaliação de grau",
          form(
            "review",
            input(
              "target",
              "Referência de treinos desde o último grau",
              s.reviewAfter,
              "number",
              'required min="1" max="1000"',
            ) +
              "<p>O aviso aparece ao atingir 80% da referência. Nenhuma graduação é automática.</p>",
          ),
        );
        break;
      case "logout":
        await api("logout", {});
        $("#toast").textContent = "";
        modal.close();
        modal.innerHTML = "";
        await refresh();
        break;
      case "media":
        homeMedia = b.dataset.id;
        $("#yt-home").outerHTML = videoSpotlight();
        draw();
        break;
      case "channelVideos":
        youtubeTab = true;
        page = "Biblioteca";
        modal.close();
        await refresh();
        window.scrollTo(0, 0);
        break;
      case "clearFilters":
        document
          .querySelectorAll("#filters select")
          .forEach((el) => (el.value = ""));
        updateLibrary();
        $("#collection").focus();
        break;
      case "filters":
        const filters = $("#filters");
        filters.hidden = !filters.hidden;
        b.setAttribute("aria-expanded", String(!filters.hidden));
        break;
      case "techniques":
        youtubeTab = false;
        render();
        break;
      case "channel":
        openBox(
          "Jiu-Jitsu Academy",
          form(
            "channel",
            input(
              "url",
              "Endereço do canal no YouTube",
              s.channel,
              "url",
              'placeholder="https://www.youtube.com/channel/UC..."',
            ) +
              "<small>Para importar automaticamente, use o endereço com /channel/UC… . Links com @ funcionam apenas como atalho.</small>",
          ),
        );
        break;
      case "next":
      case "prev":
        week = Math.min(0, week + (op === "next" ? 1 : -1));
        $("#chart").innerHTML = chart();
        draw();
        break;
      case "detailStudent":
        openBox("Ficha do aluno", profile(person(id)));
        break;
      case "detailCycle":
        openBox(
          c.name,
          `<p>${full(c.start)} a ${full(c.end)}</p><p>${esc(c.notes)}</p>${video(c.url)}${editButton("cycle")}${s.techniques
            .filter((t) => t.cycle === id)
            .map((t) =>
              btn(
                "read",
                icon("book-open") + esc(t.name) + icon("chevron-right"),
                "",
                "item plain",
                t.id,
              ),
            )
            .join("")}<h2 class="sub">Aulas do ciclo</h2>${lessons(
            s.lessons.filter((l) => l.cycle === id),
            true,
          )}`,
        );
        break;
      case "detailLesson":
        openBox(
          l.name,
          `${locationLine(l)}<p>${full(l.day)} às ${l.time}${l.minutes ? " · " + l.minutes + " min" : ""} · Prof. ${esc(person(l.teacher).name)}</p>${l.cycle ? btn("detailCycle", esc(find(s.cycles, l.cycle).name), "layers", "link", l.cycle) : ""}<p>${esc(l.notes)}</p>${video(l.url)}${editButton("lesson")}${!s.me.admin ? diaryButton(l) : ""} ${s.me.admin && l.day <= s.today ? btn("attendance", "Check-in", "camera", "gold", id) : ""}`,
        );
        break;
      case "academy":
        editAcademy(id);
        break;
      case "chooseAcademy":
        selectedAcademy = id;
        render();
        break;
      case "attendance":
        attendance(l);
        break;
      default:
        edit(op, id);
    }
  } catch (err) {
    toast(err.message);
  }
});
document.addEventListener("input", (e) => {
  const el = e.target;
  if (el.id === "schoolSearch" || el.id === "membersSearch") {
    const box = el.closest(".school-detail, .school-form");
    const term = normalized(el.value);
    box
      .querySelectorAll("[data-member]")
      .forEach(
        (row) =>
          (row.hidden = !normalized(person(+row.dataset.member).name).includes(
            term,
          )),
      );
    box.querySelector(".not-found").hidden = !!box.querySelector(
      "[data-member]:not([hidden])",
    );
    return;
  }
  if (el.name === "members")
    $("#pickedCount").textContent = el.form.querySelectorAll(
      "[name=members]:checked",
    ).length;
  if (el.id === "query" || el.id === "collection") {
    updateLibrary();
    return;
  }
  if (el.closest(".roster")) {
    $("#rosterRows").innerHTML = rosterRows();
    draw();
    return;
  }
  if (el.name === "belt" && el.form.dataset.op === "graduation") {
    const p = person(+el.form.dataset.id);
    el.form.elements.degree.value =
      el.value === p.belt ? Math.min(10, p.degree + 1) : 0;
  }
  if (el.id === "day") {
    filter = el.value;
    $("#list").innerHTML = agendaList();
    draw();
  }
  if (el.name === "day")
    el.form.elements.cycle.value = active(el.value)?.id || 0;
});
document.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!e.target.dataset.op) return;
  const f = e.target,
    op = f.dataset.op,
    fd = new FormData(f),
    data = Object.fromEntries(fd),
    submit = f.querySelector(".gold");
  if (submit.disabled) return;
  data.id = +f.dataset.id || 0;
  for (const k of ["cycle", "degree", "teacher", "cover"])
    if (k in data) data[k] = +data[k];
  if (op === "academy") {
    data.members = fd.getAll("members").map(Number);
    data.version = find(s.academies, data.id)?.version || 0;
  }
  if (op === "student") {
    data.academyIds = fd.getAll("academyIds").map(Number);
    data.membershipVersion = person(data.id)?.membershipVersion || 0;
  }
  if (op === "lesson") data.academyId = Number(data.academyId);
  if (op === "lesson")
    data.minutes = data.minutes ? Number(data.minutes) : null;
  if (op === "review") {
    data.target = Number(data.target);
  }
  if (["graduation", "student"].includes(op) && data.id)
    data.version = person(data.id).rankVersion || 0;
  if (op === "attendance") {
    if (!rollCall.ready()) return;
    Object.assign(data, rollCall.payload());
    rollCall.saving = true;
    f.inert = true;
  }
  submit.disabled = true;
  try {
    const result = await api(op, data);
    if (op === "academy") selectedAcademy = result.academyId;
    modal.close();
    if (op === "lesson") {
      page = "Aulas";
      filter = data.day;
    }
    if (op === "cycle") page = "Ciclos";
    if (op === "technique" || op === "channel") youtubeTab = false;
    if (op === "review") page = "Panorama";
    await refresh();
    if (op === "graduation")
      openBox(
        "Graduação registrada",
        celebrate(person(data.id)) + profile(person(data.id)),
      );
    if (op !== "login")
      toast(
        op === "attendance"
          ? data.present.length === 1
            ? "1 presença confirmada"
            : data.present.length + " presenças confirmadas"
          : "Dados salvos",
        true,
      );
  } catch (err) {
    f.querySelector(".error").textContent = err.message;
  } finally {
    if (op === "attendance" && rollCall?.form === f) {
      rollCall.saving = false;
      f.inert = false;
    }
    submit.disabled = false;
  }
});
modal.addEventListener("close", () => {
  if (modal.open) return;
  rollCall = null;
  modal.innerHTML = "";
});
refresh().catch((err) => toast(err.message));
