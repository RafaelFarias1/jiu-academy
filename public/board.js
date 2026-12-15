const boardUI = (() => {
  const kinds = new Map([
    ["Comunicado", "megaphone"],
    ["Foto de treino", "camera"],
    ["Evento", "calendar-days"],
    ["Campeonato", "trophy"],
    ["Graduação", "award"],
    ["Seminário", "book-open"],
    ["Mudança de horário", "clock-3"],
  ]);
  const events = (kind) => !["Comunicado", "Foto de treino"].includes(kind);
  const posts = () =>
    [...(s.posts || [])].sort(
      (a, b) => Number(b.pinned) - Number(a.pinned) || b.id - a.id,
    );
  const action = (code, id, text, glyph, css = "") =>
    `<button type="button" class="${css}" data-board="${code}" data-id="${id}">${glyph ? icon(glyph, 16) : ""}${text}</button>`;
  const src = (p) =>
    p.photo
      ? photoUrl("board-photo", p.id, p.version)
      : p.sample && s.demo
        ? "/turma-demo.png"
        : "";
  const when = (p) =>
    [p.day ? full(p.day) : "", p.time, p.place]
      .filter(Boolean)
      .map(esc)
      .join(" · ");
  const kindLabel = (p) =>
    `<span class="board-category">${icon(kinds.get(p.kind), 15)}${esc(p.kind)}</span>`;
  const meta = (p) =>
    `<div class="board-meta">${kindLabel(p)}${p.pinned ? `<span>${icon("pin", 15)} Fixado</span>` : ""}</div>`;
  const options = (k) =>
    [...kinds.keys()]
      .map((name) => `<option ${k === name ? "selected" : ""}>${name}</option>`)
      .join("");
  const adminControls = (p) =>
    s.me.admin
      ? `<div class="board-tools">${action("edit", p.id, "Editar", "pencil", "outline")}${action("delete", p.id, "Excluir", "trash-2", "outline")}</div>`
      : "";
  function image(p, detail) {
    if (!src(p)) return "";
    const img = `<img src="${src(p)}" alt="${esc(p.title)}" loading="lazy">`;
    return detail
      ? `<div class="board-full">${img}</div>`
      : action("view", p.id, img, "", "board-image");
  }
  function postCard(p, detail = false) {
    const teacher = person(p.author);
    const signature = teacher
      ? `<div class="board-sign">${avatar(teacher)}<span>Prof. ${esc(teacher.name)}<small>${full(p.published)}${p.version > 1 ? " · Editado" : ""}</small></span></div>`
      : "";
    return `<article class="board-card ${detail ? "board-detail" : ""}">
    ${meta(p)}${detail ? "" : `<h2>${esc(p.title)}</h2>`}
    ${when(p) ? `<div class="board-date">${icon("calendar-days", 17)}<span>${when(p)}</span></div>` : ""}
    ${p.body ? `<p>${esc(p.body)}</p>` : ""}
    ${image(p, detail)}
    <div class="board-footer">${signature}${detail ? adminControls(p) : action("view", p.id, "Ver publicação " + icon("arrow-right", 16), "", "link")}</div>
   </article>`;
  }
  function feed(category = "") {
    const items = posts().filter((p) => !category || category === p.kind);
    return (
      items.map((p) => postCard(p)).join("") ||
      `<section class="board-empty">${icon("megaphone", 30)}<h2>${category ? "Nenhuma publicação nesta categoria" : "Mural vazio"}</h2><p>${category ? "Escolha outra categoria para ver mais publicações." : s.me.admin ? "Publique o primeiro aviso da academia." : "Os avisos dos professores vão aparecer aqui."}</p></section>`
    );
  }
  function calendar() {
    const upcoming = posts()
      .filter((p) => p.day >= s.today)
      .sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
    if (!upcoming.length) return "";
    return `<aside class="board-events"><h2>Próximas datas</h2>${upcoming.map((p) => action("view", p.id, `<time datetime="${p.day}"><b>${p.day.slice(-2)}</b>${date(p.day, { month: "short" })}</time><span>${esc(p.title)}<small>${esc(p.kind)}${p.time ? " · " + p.time : ""}</small></span>${icon("chevron-right", 16)}`, "", "board-date-item")).join("")}</aside>`;
  }
  function pageView() {
    const side = calendar();
    return `<div class="board-top"><select id="boardFilter" aria-label="Filtrar por categoria"><option value="">Todas as categorias</option>${options()}</select>
   ${s.me.admin ? action("new", 0, "Nova publicação", "plus", "gold") : ""}</div>
   <div class="board-columns ${side ? "" : "board-single"}"><div class="board-feed">${feed()}</div>${side}</div>`;
  }
  function preview() {
    const p = posts().find((p) => !p.day || p.day >= s.today);
    if (!p) return "";
    return `<div class="board-preview">${action("view", p.id, `<span class="board-flag">${icon(kinds.get(p.kind), 21)}</span><span><small>Mural · ${esc(p.kind)}${p.day ? " · " + date(p.day) : ""}</small><b>${esc(p.title)}</b></span>`, "", "board-latest")}${btn("page", "Ver mural " + icon("arrow-right", 16), "", "link", "Mural")}</div>`;
  }
  function edit(p) {
    const current = p || { id: 0, kind: "Comunicado", version: 0 };
    const old = src(current);
    openBox(
      p ? "Editar publicação" : "Nova publicação",
      form(
        "board-save",
        `
    <input type="hidden" name="version" value="${current.version}">
    <label>Categoria<select name="kind">${options(current.kind)}</select></label>
    ${input("title", "Título", current.title)}
    <label>Mensagem<textarea name="body" placeholder="O que a equipe precisa saber?" rows="3" maxlength="2500">${esc(current.body)}</textarea></label>
    <div class="pair">${input("eventDay", "Data", current.day, "date", "")}${input("eventTime", "Hora", current.time, "time", "")}</div>
    <small id="boardNote"></small>
    ${input("place", "Local (opcional)", current.place, "text", "")}
    <div class="board-attachment"><label>${icon("camera", 18)} ${old ? "Trocar foto" : "Anexar foto"}<input type="file" id="boardFile" accept="image/*"></label>
    <input type="hidden" name="attachment"><input type="hidden" name="removeImage">
    <img id="boardPreview" alt="Prévia da foto" ${old ? `src="${old}"` : "hidden"}>
    <button type="button" id="boardRemove" ${old ? "" : "hidden"}>Remover foto</button>
    <label class="board-check" hidden id="boardConfirm"><input type="checkbox" name="photoConfirmed">Tenho autorização para compartilhar esta foto com todos da academia.</label></div>
    <label class="board-check"><input type="checkbox" name="pinned" ${current.pinned ? "checked" : ""}>Fixar no topo do mural</label>
    <small>${icon("users", 16)} Todos os alunos e professores poderão ver esta publicação.</small>`,
        current.id,
        p ? "Salvar alterações" : "Publicar",
      ),
    );
    const f = modal.querySelector("form");
    const controls = f.elements;
    const preview = f.querySelector("#boardPreview"),
      remove = f.querySelector("#boardRemove"),
      file = f.querySelector("#boardFile"),
      confirm = f.querySelector("#boardConfirm"),
      submit = f.querySelector(".gold"),
      error = f.querySelector(".error");
    const adjust = () => {
      const kind = controls.kind.value;
      controls.eventDay.required = events(kind) || !!controls.eventTime.value;
      f.querySelector("#boardNote").textContent =
        kind === "Mudança de horário"
          ? "Este aviso não muda a agenda. Edite também a aula em Aulas."
          : events(kind)
            ? "Informe o dia do evento. O horário é opcional."
            : "Data e hora são opcionais.";
      file.required = kind === "Foto de treino" && preview.hidden;
    };
    controls.kind.onchange = controls.eventTime.oninput = adjust;
    adjust();
    function setImage(url) {
      preview.hidden = remove.hidden = confirm.hidden = !url;
      controls.attachment.value = url.split(",")[1] || "";
      controls.photoConfirmed.checked = false;
      controls.photoConfirmed.required = !!url;
      controls.removeImage.value = url ? "" : "on";
      if (url) preview.src = url;
      else preview.removeAttribute("src");
      adjust();
    }
    remove.onclick = () => {
      setImage("");
      error.textContent = "";
    };
    file.onchange = async () => {
      if (!file.files.length) return;
      const image = file.files[0];
      file.value = "";
      submit.disabled = remove.disabled = file.disabled = true;
      error.textContent = "";
      try {
        const bitmap = await createImageBitmap(image);
        const ratio = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
        canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
        canvas
          .getContext("2d")
          .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        const data = canvas.toDataURL("image/jpeg", 0.84);
        if (!data.startsWith("data:image/jpeg;") || data.length > 5300000)
          throw new Error();
        setImage(data);
      } catch {
        error.textContent = "Escolha uma imagem JPEG ou PNG válida e menor.";
      } finally {
        submit.disabled = remove.disabled = file.disabled = false;
      }
    };
  }
  document.addEventListener("change", (e) => {
    if (e.target.id !== "boardFilter") return;
    $(".board-feed").innerHTML = feed(e.target.value);
    draw();
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-board]");
    if (!b) return;
    const p = posts().find((p) => p.id === Number(b.dataset.id));
    if (b.dataset.board === "view" && p)
      return openBox(p.title, postCard(p, true));
    if (!s.me.admin) return;
    if (b.dataset.board === "new") return edit();
    if (!p) return;
    if (b.dataset.board === "edit") return edit(p);
    if (b.dataset.board === "delete")
      openBox(
        "Excluir publicação?",
        form(
          "board-delete",
          `<input type="hidden" name="version" value="${p.version}"><p>“${esc(p.title)}” e os anexos serão removidos do mural para todos. Não é possível desfazer.</p>${action("view", p.id, "Cancelar", "", "outline")}`,
          p.id,
          "Excluir publicação",
        ),
      );
  });
  return { pageView, preview };
})();
function boardPage() {
  return boardUI.pageView();
}
function boardPreview() {
  return boardUI.preview();
}
