// Loaded before app.js; use the academy's date, form and rendering helpers at render time.
const evolutionUI = (() => {
  const goals = medalsUI.collection.map((m) => m.goal);
  const sessions = (p) =>
    visits(p)
      .filter((l) => l.day <= s.today)
      .reverse();
  const monday = (day) =>
    shift(day, -((new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7));
  const trainingCount = (n) => (n === 1 ? "1 treino" : n + " treinos");
  const monthName = (m) => date(m + "-01", { month: "long", year: "numeric" });
  const action = (op, label, symbol, value = "", cls = "") =>
    `<button type="button" class="ev-action ${cls}" data-evo="${op}" value="${value}" aria-label="${esc(label)}">${icon(symbol, 17)}${cls.includes("ev-icon") ? "" : esc(label)}</button>`;

  function stats(rows) {
    let best = 0,
      run = 0,
      prior = null,
      minutes = 0,
      known = 0;
    for (const l of rows) {
      const week = monday(l.day);
      if (week !== prior) {
        run = prior && days(prior, week) === 7 ? run + 1 : 1;
        best = Math.max(best, run);
        prior = week;
      }
      if (Number.isInteger(l.minutes) && l.minutes > 0) {
        minutes += l.minutes;
        known++;
      }
    }
    const duration = !rows.length
      ? "0h"
      : !known
        ? "—"
        : Math.floor(minutes / 60) +
          "h" +
          (minutes % 60 ? String(minutes % 60).padStart(2, "0") : "");
    const note =
      known === rows.length
        ? ""
        : known
          ? `Duração informada em ${known} de ${rows.length} treinos.`
          : "As aulas ainda não têm duração informada.";
    return `<div class="ev-stats">
      <div>${icon("calendar-check")}<strong>${rows.length}</strong>Treinos</div>
      <div>${icon("timer")}<strong>${duration}</strong>No tatame</div>
      <div>${icon("flame")}<strong>${best} sem.</strong>Recorde de sequência</div>
      </div>${note ? `<small class="ev-note">${note}</small>` : ""}`;
  }

  function calendar(rows, offset = 0) {
    const last = shift(monday(s.today), 6 - offset * 7);
    const start = shift(last, -(13 * 7 - 1));
    const freq = new Map();
    for (const row of rows) freq.set(row.day, 1 + (freq.get(row.day) || 0));
    const cells = Array.from({ length: 91 }, (_, i) => {
      const day = shift(start, i),
        count = freq.get(day) || 0;
      const title = full(day) + " · " + trainingCount(count);
      return day > s.today
        ? "<span></span>"
        : `<button type="button" data-evo="day" value="${day}" data-level="${Math.min(count, 3)}" title="${title}" aria-label="${title}"></button>`;
    });
    return `<div class="ev-row"><h3>Frequência</h3><div class="ev-switch">
      ${rows.length && rows[0].day < start ? action("weeks", "13 semanas anteriores", "chevron-left", offset + 13, "ev-icon") : ""}
      <span>${date(start)} – ${date(last > s.today ? s.today : last)}</span>
      ${offset ? action("weeks", "13 semanas seguintes", "chevron-right", offset - 13, "ev-icon") : ""}</div></div>
      <div class="ev-heat"><span>Seg</span><span></span><span>Qua</span><span></span><span>Sex</span><span></span><span>Dom</span>${cells.join("")}</div>
      <div class="ev-key">Menos <i data-level="0"></i><i data-level="1"></i><i data-level="2"></i><i data-level="3"></i> Mais</div>
      <div class="ev-readout" aria-live="polite">Selecione um dia para ver os treinos.</div>`;
  }

  function timeline(p, rows) {
    const events = [];
    if (rows.length)
      events.push({
        day: rows[0].day,
        title: "Primeiro treino · " + rows[0].name,
      });
    for (const n of goals)
      if (rows[n - 1])
        events.push({
          day: rows[n - 1].day,
          title: "Medalha de " + trainingCount(n),
        });
    for (const g of p.history || [])
      events.push({
        day: g.last,
        title: `Faixa ${g.fromBelt.toLowerCase()} · ${g.fromDegree}º → ${g.belt.toLowerCase()} · ${g.degree}º grau`,
      });
    if (p.last && !p.history?.some((g) => g.last === p.last))
      events.push({
        day: p.last,
        title: `Faixa ${p.belt.toLowerCase()} · ${p.degree}º grau`,
      });
    for (const c of s.challenges || []) {
      const finish = rows.filter((l) => l.day.startsWith(c.month))[
        c.target - 1
      ];
      if (finish)
        events.push({
          day: finish.day,
          title: "Desafio concluído · " + c.name,
        });
    }
    return `<h3>Linha do tempo</h3><ol class="ev-path">${
      events
        .sort((a, b) => b.day.localeCompare(a.day))
        .map((e) => `<li><time>${full(e.day)}</time>${esc(e.title)}</li>`)
        .join("") || "<li>Nenhum marco registrado.</li>"
    }</ol>`;
  }

  function personal(p, compact = false) {
    const rows = sessions(p);
    const body = `<div class="ev-personal" data-student="${p.id}">
     ${stats(rows)}
     <div class="ev-calendar">${calendar(rows)}</div>
     <div class="ev-block">${medalsUI.shelf(rows)}</div>
     <div class="ev-block">${timeline(p, rows)}</div></div>`;
    return compact
      ? `<details class="ev ev-details"><summary>Evolução e medalhas</summary>${body}</details>`
      : body;
  }

  function standings(groups) {
    const total = groups.reduce((n, g) => n + g.count, 0);
    const mine = groups.find((g) => g.mine);
    const sub = s.me.admin
      ? `${total} ${total === 1 ? "aluno treinou" : "alunos treinaram"} neste mês`
      : mine
        ? `Sua posição · ${mine.rank}º de ${total}`
        : "Sem treinos registrados neste mês";
    const rows = groups.flatMap((g) =>
      s.me.admin
        ? g.ids.map((id) => {
            const p = person(id);
            return `<button type="button" class="ev-place" data-action="detailStudent" data-id="${id}"><b>${g.rank}º</b>${avatar(p)}<span>${esc(p.name)}</span><strong>${trainingCount(g.score)}</strong></button>`;
          })
        : [
            `<div class="ev-place ${g.mine ? "ev-mine" : ""}"><b>${g.rank}º</b><span>${g.mine ? "Você" + (g.count > 1 ? " e mais " + (g.count - 1) : "") : g.count === 1 ? "1 aluno" : g.count + " alunos"}</span><strong>${trainingCount(g.score)}</strong></div>`,
          ],
    );
    return `<section><h2>Ranking mensal</h2><p>${sub}</p><div class="ev-ranking">${rows.join("")}</div>${total ? `<small>Cada presença vale um ponto. Empates dividem a posição.</small>` : ""}</section>`;
  }

  function challenges(groups, month) {
    const own = groups.find((g) => g.mine)?.score || 0;
    const cards = (s.challenges || [])
      .filter((c) => c.month === month)
      .map((c) => {
        const admins = s.me.admin;
        const finish = groups
          .filter((g) => g.score >= c.target)
          .reduce((sum, g) => sum + g.count, 0);
        const subtitle = admins
          ? `${finish} ${finish === 1 ? "aluno atingiu" : "alunos atingiram"} a meta`
          : own >= c.target
            ? "Desafio concluído"
            : own + " de " + trainingCount(c.target);
        return `<article class="ev-challenge">
        <div class="ev-row"><h3>${esc(c.name)}</h3>${admins ? action("edit", "Editar desafio", "pencil", c.id, "ev-icon") + action("delete", "Excluir desafio", "trash-2", c.id, "ev-icon") : ""}</div>
        <div class="ev-target">${icon("trophy", 20)} Meta de ${trainingCount(c.target)}</div>
        ${admins ? "" : `<progress value="${Math.min(own, c.target)}" max="${c.target}" aria-label="Presenças no desafio"></progress>`}
        <small>${subtitle}</small></article>`;
      });
    return `<section><div class="ev-row"><h2>Desafios</h2>${s.me.admin ? action("create", "Novo desafio", "plus", "", "gold") : ""}</div>
    ${cards.join("") || "<p>Nenhum desafio para este mês.</p>"}</section>`;
  }

  let selected = "",
    ownerId;
  function monthly() {
    const current = s.today.slice(0, 7);
    const scores = s.evolution?.months || {};
    const months = [
      ...new Set([
        current,
        ...Object.keys(scores),
        ...(s.challenges || []).map((c) => c.month),
      ]),
    ]
      .sort()
      .reverse();
    if (ownerId !== s.me.id || !months.includes(selected)) selected = current;
    ownerId = s.me.id;
    const groups = scores[selected] || [];
    return `<div class="ev-month"><label>${icon("calendar-days")}<select aria-label="Mês do ranking e dos desafios" data-evo-month>${months.map((m) => `<option value="${m}" ${m === selected ? "selected" : ""}>${monthName(m)}</option>`).join("")}</select></label>${s.me.admin ? '<button type="button" class="ev-preview" data-award="0">' + icon("medal") + " Ver medalhas</button>" : ""}</div>
      ${challenges(groups, selected)}${standings(groups)}`;
  }
  function pageView() {
    return `<div class="ev ${s.me.admin ? "ev-admin" : "ev-student"}">
      ${s.me.admin ? "" : `<section><h2>Minha trajetória</h2>${personal(s.me)}</section>`}
      <div class="ev-monthly">${monthly()}</div></div>`;
  }
  function challengeForm(op, id) {
    const item = s.challenges?.find((c) => c.id === id);
    const version = item
      ? `<input type="hidden" name="version" value="${esc(item.version)}">`
      : "";
    if (op === "delete")
      return openBox(
        "Excluir desafio",
        form(
          "evo-delete",
          version +
            `<p>Excluir “${esc(item.name)}” de ${monthName(item.month)}? As presenças serão mantidas.</p>`,
          id,
          "Excluir desafio",
        ),
      );
    openBox(
      item ? "Editar desafio" : "Novo desafio",
      form(
        "evo-challenge",
        version +
          input("name", "Título", item?.name) +
          input("month", "Mês", item?.month || selected, "month") +
          input(
            "target",
            "Meta de treinos por aluno",
            item?.target || 10,
            "number",
            'required min="1" max="999"',
          ) +
          "<small>Todas as presenças do mês escolhido contam para o desafio, inclusive as anteriores à publicação.</small>",
        id,
        item ? "Salvar" : "Publicar desafio",
      ),
    );
  }
  document.addEventListener("click", (event) => {
    const b = event.target.closest("[data-evo]");
    if (!b) return;
    const op = b.dataset.evo;
    if (op === "day" || op === "weeks") {
      const wrapper = b.closest(".ev-calendar");
      const rows = sessions(
        person(+b.closest("[data-student]").dataset.student),
      );
      if (op === "weeks") {
        wrapper.innerHTML = calendar(rows, +b.value);
        draw();
      } else {
        wrapper.querySelector(".ev-picked")?.classList.remove("ev-picked");
        b.classList.add("ev-picked");
        const lessons = rows
          .filter((l) => l.day === b.value)
          .map((l) => l.time + " · " + l.name);
        wrapper.querySelector(".ev-readout").textContent =
          full(b.value) + " · " + (lessons.join(" / ") || "Sem treinos");
      }
    } else if (s.me.admin) challengeForm(op, +b.value);
  });
  document.addEventListener("change", (event) => {
    if (!event.target.matches("[data-evo-month]")) return;
    selected = event.target.value;
    event.target.closest(".ev-monthly").innerHTML = monthly();
    draw();
  });
  document.addEventListener("submit", (e) => {
    if (e.target.dataset.op === "evo-challenge")
      selected = e.target.elements.month.value;
  });
  return { pageView, personal };
})();
function evolutionPage() {
  return evolutionUI.pageView();
}
function studentEvolution(p) {
  return evolutionUI.personal(p, true);
}
