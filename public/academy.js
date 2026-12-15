document.documentElement.dataset.theme =
  localStorage.getItem("jiu-theme") || "light";
function avatar(p) {
  return p.portrait
    ? `<img class="avatar" src="${photoUrl("portrait", p.id, p.portrait)}" alt="">`
    : `<b class="avatar">${initials(p.name)}</b>`;
}
function navItems() {
  return [
    ["Início", "layout-dashboard"],
    ["Aulas", "calendar-days"],
    s.me.admin ? ["Alunos", "users"] : ["Diário", "notebook-pen"],
    ["Biblioteca", "book-open"],
    ["Mural", "megaphone"],
    ...(s.me.admin ? [["Academias", "building-2"]] : []),
    ["Ciclos", "layers"],
    ["Evolução", "trophy"],
    s.me.admin
      ? ["Panorama", "chart-no-axes-combined"]
      : ["Meu perfil", "user"],
  ];
}
function navButton([name, glyph]) {
  return btn("page", name, glyph, name === page ? "active" : "", name);
}
function shell() {
  const m = s.me,
    items = navItems();
  return `<header class="rail"><div class="wrap">${brand}
 <nav aria-label="Principal">${items.map(navButton).join("")}${btn("more", "Mais", "menu", items.slice(4).some(([name]) => page === name) ? "active" : "")}</nav>
 <div class="rail-end">${themeButton()}
 ${btn("account", `${avatar(m)}<span>${esc(m.name.split(" ")[0])}<small>${m.admin ? "Professor" : "Aluno"}</small></span>${icon("chevron-down", 16)}`, "", "account")}</div></div></header>`;
}
function themeButton() {
  const dark = document.documentElement.dataset.theme === "dark";
  return btn(
    "theme",
    `<span>Modo ${dark ? "claro" : "escuro"}</span>`,
    dark ? "sun" : "moon",
    "switchmode",
  ).replace(
    "<button ",
    '<button aria-label="Ativar modo ' + (dark ? "claro" : "escuro") + '" ',
  );
}
function dashboard() {
  return (
    studentCelebration() +
    `<div class="daily"><section id="schedule">${schedule()}</section>
 ${hero()}${s.me.admin ? teamSummary() : progressSummary()}
 </div>${boardPreview()}${videoSpotlight()}`
  );
}
function progressSummary() {
  const total = visits(s.me).length;
  const awards = medalsUI.collection;
  const i = awards.findIndex((m) => m.goal > total);
  const next = awards[i] || awards.at(-1);
  return `<section class="snapshot learner" data-student="${s.me.id}"><div class="row"><h2>Meu progresso</h2>${btn("page", "Evolução " + icon("arrow-up-right", 15), "", "link", "Evolução")}</div>
 <button class="to-medal" data-award="${i < 0 ? awards.length - 1 : i}">${medalsUI.art(i < 0 ? awards.length - 1 : i)}<span><b>${total} treinos</b><small>${i < 0 ? "Todas as medalhas conquistadas" : (next.goal - total === 1 ? "Falta 1 treino" : "Faltam " + (next.goal - total) + " treinos") + " para " + next.title}</small><span class="progress"><div style="width:${Math.min(100, (total / next.goal) * 100)}%"></div></span></span></button>
 <div class="profile-foot">${btn("page", "Meu perfil", "user", "link", "Meu perfil")}${btn("card", "Carteirinha", "contact", "link", s.me.id)}</div></section>`;
}
function teamSummary() {
  const { group, absent, review } = overview();
  return `<section class="snapshot"><div class="row"><h2>Minha equipe</h2>${btn("page", "Panorama " + icon("arrow-up-right", 15), "", "link", "Panorama")}</div>
 <div class="metrics">${[
   ["Alunos", group.length, "Alunos"],
   ["absent", absent.length, "Ausentes", "Sem treino há mais de 15 dias"],
   [
     "review",
     s.reviewAfter ? review.length : "—",
     "Avaliação",
     "Alunos próximos da avaliação",
   ],
 ]
   .map(
     ([id, n, title, hint]) =>
       `<button data-action="${id === "Alunos" ? "page" : "insight"}" data-id="${id}" title="${hint || title}"><strong>${n}</strong>${title}</button>`,
   )
   .join("")}</div></section>`;
}
function overview() {
  const group = students().map((p) => {
    const visitsList = visits(p).filter((l) => l.day <= s.today);
    const last = visitsList[0]?.day || p.joined;
    const count = p.last
      ? visitsList.filter((l) => l.day >= p.last).length
      : null;
    return {
      p,
      gap: last ? days(last, s.today) : null,
      count,
      attended: !!visitsList.length,
    };
  });
  const target = s.reviewAfter;
  return {
    group,
    absent: group.filter((a) => a.gap > 15).sort((a, b) => b.gap - a.gap),
    review: group
      .filter((a) => target && a.count >= Math.ceil(target * 0.8))
      .sort((a, b) => b.count - a.count),
    births: group
      .filter((a) => a.p.birth.slice(5, 7) === s.today.slice(5, 7))
      .sort((a, b) => a.p.birth.slice(8).localeCompare(b.p.birth.slice(8))),
  };
}
function insightBody(type, data) {
  const people = data[type];
  const descriptions = {
    absent:
      "Mais de 15 dias desde a última presença ou desde a matrícula, se o aluno nunca treinou.",
    review: s.reviewAfter
      ? `A partir de ${Math.ceil(s.reviewAfter * 0.8)} treinos desde o último grau (80% da referência de ${s.reviewAfter}). Avaliação a critério do professor.`
      : "Defina quantos treinos usar como referência para lembrar de avaliar cada aluno.",
    births: "Aniversários de " + date(s.today, { month: "long" }) + ".",
  };
  const missing = data.group.filter((a) =>
    type === "review" ? a.count === null : type === "absent" && a.gap === null,
  ).length;
  return `<p>${descriptions[type]}</p>${type === "review" ? btn("benchmark", "Definir referência", "settings", "outline") : ""}
 ${
   people
     .map(({ p, count, gap, attended }) => {
       const detail =
         type === "absent"
           ? (attended ? "Última aula há " : "Sem treinar há ") + gap + " dias"
           : type === "births"
             ? full(p.birth).slice(0, 5)
             : count + " treinos";
       return btn(
         "detailStudent",
         avatar(p) +
           `<span>${esc(p.name)}<small>${detail}</small></span>` +
           icon("chevron-right"),
         "",
         "plain item",
         p.id,
       );
     })
     .join("") || "<p>Nenhum aluno nesta lista.</p>"
 }
 ${missing ? `<p>${missing} sem data de ${type === "review" ? "último grau" : "matrícula ou presença"}.</p>` : ""}`;
}
const insights = {
  absent: "Ausências prolongadas",
  review: "Avaliação de grau",
  births: "Aniversariantes",
};
function panorama() {
  const data = overview();
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(s.today.slice(0, 7) + "-01T12:00:00Z");
    d.setUTCMonth(d.getUTCMonth() - 5 + i);
    const month = d.toISOString().slice(0, 7);
    const n = data.group.filter(
      ({ p }) => p.joined && p.joined.slice(0, 7) <= month,
    ).length;
    return { month, n };
  });
  const groups = new Map();
  for (const l of s.lessons) {
    if (
      l.day < shift(s.today, -29) ||
      l.day > s.today ||
      (!l.photo && !l.present.length)
    )
      continue;
    const key = [academyName(l), l.name.trim(), l.time]
      .filter(Boolean)
      .join(" · ");
    const g = groups.get(key) || { total: 0, n: 0 };
    g.total += l.present.length;
    g.n++;
    groups.set(key, g);
  }
  const known = months.at(-1).n;
  return `<div class="analytics"><section id="chart">${chart()}</section><section><h2>Alunos matriculados</h2><p>Acumulado nos últimos seis meses</p>
 <div class="bars">${months.map(({ month, n }) => `<div class="${month === s.today.slice(0, 7) ? "now" : ""}"><b>${n}</b><em style="height:${Math.max(2, (110 * n) / Math.max(known, 1))}px"></em>${date(month + "-01", { month: "short" })}</div>`).join("")}</div>
 <p>${data.group.length - known} sem data de matrícula.</p></section>
 <section><h2>Média por turma</h2><p>Alunos por chamada nos últimos 30 dias</p>
 ${Array.from(groups, ([key, g]) => `<div class="mean"><span>${esc(key)}<small>${g.n} ${g.n === 1 ? "chamada" : "chamadas"}</small></span><strong>${(g.total / g.n).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</strong></div>`).join("") || "<p>Ainda não há chamadas no período.</p>"}</section>
 ${Object.entries(insights)
   .map(
     ([key, title]) =>
       `<section><h2>${title}</h2>${insightBody(key, data)}</section>`,
   )
   .join("")}</div>`;
}
function membership(p) {
  return `<div class="member"><div class="row">${brand}<small>ALUNO</small></div>
 <div class="member-name">${avatar(p)}<div><h2>${esc(p.name)}</h2><small>Faixa ${p.belt.toLowerCase()} · ${p.degree}º grau</small></div></div>
 ${belt(p)}<div class="row"><span>Nº ${String(p.id).padStart(5, "0")}</span>${p.joined ? "Desde " + full(p.joined) : ""}</div></div>`;
}
function celebrate(p) {
  return `<div class="celebrate">${icon("award", 44)}<h2>Parabéns, ${esc(p.name.split(" ")[0])}!</h2><p>Faixa ${p.belt.toLowerCase()} · ${p.degree}º grau</p>${belt(p)}</div>`;
}
function accountMenu() {
  const m = s.me;
  openBox(
    m.name,
    `<div class="account-photo">${avatar(m)}<div><p>${esc(m.email)}</p><label class="photo-choice">${icon("camera")} Alterar foto<input type="file" accept="image/*" id="portrait"></label>${m.portrait ? btn("clearPortrait", "Remover", "", "plain") : ""}</div></div><div class="error" role="alert"></div>
 ${video(s.channel, "Jiu-Jitsu Academy")}<div class="account-list">${m.admin ? btn("channel", "Configurar canal", "settings", "outline") : btn("card", "Minha carteirinha", "contact", "outline", m.id)}
 ${btn("logout", "Sair", "log-out", "outline")}</div>`,
  );
}
async function changePortrait(file) {
  const error = modal.querySelector(".error");
  let photo = null;
  try {
    if (file) {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 480;
      const d = Math.min(bitmap.width, bitmap.height);
      canvas
        .getContext("2d")
        .drawImage(
          bitmap,
          (bitmap.width - d) / 2,
          (bitmap.height - d) / 2,
          d,
          d,
          0,
          0,
          480,
          480,
        );
      bitmap.close();
      photo = canvas.toDataURL("image/jpeg", 0.88).split(",")[1];
    }
    if (!error.isConnected) return;
    await api("portrait", { photo });
    await refresh();
    if (error.isConnected) accountMenu();
  } catch {
    error.textContent = "Não foi possível atualizar a foto.";
  }
}
document.addEventListener("change", (e) => {
  if (e.target.id === "portrait" && e.target.files[0])
    changePortrait(e.target.files[0]);
});

// Announce a new graduation once on the student's device, even after an offline period.
function studentCelebration() {
  const p = s.me;
  if (p.admin || !p.history?.length) return "";
  const key = "graduation-" + p.id;
  const version = String(p.history.length);
  if (localStorage.getItem(key) === version) return "";
  return `<div class="welcome-grade">${celebrate(p)}${btn("gradeSeen", "Entendi", "check", "outline")}</div>`;
}

let selectedAcademy = null;
function academyName(lesson) {
  return find(s.academies, lesson.academyId)?.name || "";
}
function locationLine(lesson) {
  const place = academyName(lesson);
  return place
    ? `<small class="place">${icon("map-pin", 14)}${esc(place)}</small>`
    : "";
}
function studentLocations(p) {
  const names = s.academies
    .filter((a) => p.academyIds?.includes(a.id))
    .map((a) => a.name);
  return names.length
    ? `<p class="place">${icon("building-2", 16)}${esc(names.join(" · "))}</p>`
    : "";
}
function membershipFields(p) {
  if (!s.academies.length) return "";
  return `<fieldset class="locations"><legend>Academias</legend>${s.academies.map((a) => `<label><input type="checkbox" name="academyIds" value="${a.id}" ${p.academyIds?.includes(a.id) ? "checked" : ""}>${esc(a.name)}</label>`).join("")}</fieldset>`;
}
function academyMembers(id) {
  return students()
    .filter((p) => (id ? p.academyIds?.includes(id) : !p.academyIds?.length))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}
function editAcademy(id) {
  const a = find(s.academies, id);
  const sorted = students().sort((x, y) =>
    x.name.localeCompare(y.name, "pt-BR"),
  );
  openBox(
    a ? "Editar academia" : "Nova academia",
    form(
      "academy",
      `<div class="school-form">${input("name", "Nome da academia", a?.name)}
 <h3>Alunos vinculados (<span id="pickedCount">${a ? academyMembers(id).length : 0}</span>)</h3>
 <small>O aluno pode treinar em mais de uma academia.</small>
 <input id="membersSearch" type="search" placeholder="Buscar aluno" aria-label="Buscar aluno para vincular">
 <div class="school-options">${sorted.map((p) => `<label data-member="${p.id}"><input type="checkbox" name="members" value="${p.id}" ${p.academyIds?.includes(id) ? "checked" : ""}><span>${esc(p.name)}<small>${esc(p.email)}</small></span>${belt(p)}</label>`).join("")}<p class="not-found" ${sorted.length ? "hidden" : ""}>Nenhum aluno encontrado.</p></div></div>`,
      id,
      a ? "Salvar alterações" : "Cadastrar academia",
    ),
  );
}
function academiesPage() {
  const all = s.academies
    .slice()
    .sort((x, y) => x.name.localeCompare(y.name, "pt-BR"));
  const unassigned = academyMembers(0);
  if (!all.length)
    return `<section class="schools-start">${icon("building-2", 38)}<h2>Onde você dá aula?</h2><p>Cadastre a primeira academia e escolha os alunos que treinam lá. Depois, selecione o local ao publicar uma aula.</p>${btn("academy", "Cadastrar academia", "plus", "gold")}</section>`;
  if (
    !all.some((a) => a.id === selectedAcademy) &&
    !(selectedAcademy === 0 && unassigned.length)
  )
    selectedAcademy = all[0].id;
  if (unassigned.length) all.push({ id: 0, name: "Sem academia" });
  const current = find(all, selectedAcademy);
  const list = academyMembers(current.id);
  const classes = s.lessons.filter((l) => l.academyId === current.id).reverse();
  return `<div class="school-layout">
 <div class="school-index">${all
   .map((a) => {
     const n = academyMembers(a.id).length;
     return btn(
       "chooseAcademy",
       `<span>${esc(a.name)}<small>${n} ${n === 1 ? "aluno" : "alunos"}</small></span>${icon("chevron-right", 16)}`,
       a.id ? "building-2" : "user-round",
       a.id === current.id ? "selected" : "",
       a.id,
     );
   })
   .join("")}</div>
 <section class="school-detail"><div class="row"><h2>${esc(current.name)}</h2>
 ${current.id ? btn("academy", "Editar", "pencil", "outline", current.id) : ""}</div>
 ${!current.id ? "<p>Abra a ficha de um aluno e toque em Editar para escolher onde ele treina.</p>" : ""}
 <div class="row"><h3>Alunos (${list.length})</h3><input id="schoolSearch" type="search" aria-label="Buscar aluno nesta academia" placeholder="Buscar aluno"></div>
 <div class="school-people">${list.map((p) => `<button data-action="detailStudent" data-id="${p.id}" data-member="${p.id}">${avatar(p)}<span>${esc(p.name)}<small>${p.belt} · ${p.degree}º grau</small></span>${belt(p)}${icon("chevron-right", 16)}</button>`).join("")}
 <p class="not-found" ${list.length ? "hidden" : ""}>${list.length ? "Nenhum aluno encontrado." : "Use Editar para vincular alunos à academia."}</p></div>
 ${current.id ? `<div class="row campus-lessons"><h3>Aulas (${classes.length})</h3>${btn("lesson", "Nova aula", "plus", "outline")}</div>${classes.length ? lessons(classes, true) : "<p>Nenhuma aula cadastrada neste local.</p>"}` : ""}
 </section></div>`;
}
