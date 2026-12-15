class Attendance {
  constructor(lesson) {
    this.lesson = lesson;
    this.present = new Set(lesson.present);
    this.pins = new Map((lesson.pins || []).map((pin) => [pin.id, pin]));
    const enrolled = (p) =>
      Number(p.academyIds?.includes(lesson.academyId) || false);
    this.people = students().sort(
      (a, b) => enrolled(b) - enrolled(a) || a.name.localeCompare(b.name),
    );
    this.photo = null;
    openBox(
      "Check-in com foto",
      `<form id="call" data-op="attendance" data-id="${lesson.id}">
   <div class="classline">${esc(lesson.name)} · ${full(lesson.day)} · ${lesson.time}${locationLine(lesson)}</div>
   <div class="scene">
    <div id="photoButton"><label>${icon("camera", 22)}<span id="photoText">Tirar ou escolher foto</span><input type="file" accept="image/*" id="photo"></label>
    ${s.demo && !lesson.photo ? '<button type="button" id="example">Usar foto fictícia</button>' : ""}
    <button type="button" id="zoom" hidden>${icon("zoom-in")} Ampliar</button></div>
    <div class="viewport" hidden><div class="frame"><img draggable="false" id="preview" alt="Foto da turma"><div id="markers"></div></div></div>
    <small id="hint" aria-live="polite"></small>
   </div>
   <div class="chooser">
   <div class="picker"><b id="prompt">Alunos</b><button type="button" id="cancelPin" hidden>Cancelar</button><button type="button" id="only">Ver presentes</button></div>
   <label class="searchbox">${icon("search")}<input type="search" id="lookup" aria-label="Buscar aluno" placeholder="Buscar aluno" autocomplete="off"></label>
   <div class="roll"></div></div>
   <div class="error" role="alert"></div>
   <div class="callfoot"><span id="count" aria-live="polite"></span><button class="gold">Confirmar chamada</button></div>
  </form>`,
    );
    this.form = $("#call");
    this.img = $("#preview");
    this.img.onerror = () => this.error("Não foi possível carregar a foto.");
    this.img.onload = () => {
      $(".viewport").hidden = false;
      $("#zoom").hidden = false;
      $("#photoButton").classList.add("compact");
      $("#photoText").textContent = "Trocar foto";
      $("#example")?.remove();
      this.fit();
    };
    if (lesson.photo)
      this.img.src = photoUrl("photo", lesson.id, lesson.version);
    this.resize = new ResizeObserver(() => this.fit());
    this.resize.observe($(".viewport"));
    modal.addEventListener("close", () => this.resize.disconnect(), {
      once: true,
    });
    $("#photo").onchange = (e) => {
      if (e.target.files.length) this.load(e.target.files[0]);
      e.target.value = "";
    };
    if ($("#example")) $("#example").onclick = () => this.load();
    $("#zoom").onclick = () => {
      this.zoom = !this.zoom;
      $("#zoom").innerHTML =
        icon(this.zoom ? "zoom-out" : "zoom-in") +
        (this.zoom ? " Reduzir" : " Ampliar");
      this.fit();
      draw();
    };
    this.img.onclick = (e) => {
      const rect = this.img.getBoundingClientRect();
      this.select({
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height,
      });
    };
    $("#markers").onclick = (e) => {
      const pin = e.target.closest("button");
      if (pin) this.select(this.pins.get(+pin.value));
    };
    $("#lookup").oninput = () => this.list();
    $("#lookup").onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const options = this.form.querySelectorAll(".roll button");
        if (options.length === 1) options[0].click();
      }
    };
    $("#only").onclick = () => {
      this.only = !this.only;
      this.reset();
    };
    $("#cancelPin").onclick = () => this.reset();
    $(".roll").onchange = (e) => {
      const id = +e.target.value;
      if (e.target.checked) this.present.add(id);
      else {
        this.present.delete(id);
        this.pins.delete(id);
      }
      this.dirty = true;
      this.paint();
    };
    $(".roll").onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const id = +b.value;
      if (this.pending) {
        const { x, y, id: previous } = this.pending;
        if (previous) {
          this.pins.delete(previous);
          this.present.delete(previous);
        }
        if (id) {
          this.pins.set(id, { id, x, y });
          this.present.add(id);
        }
        this.dirty = true;
        this.reset();
      }
    };
    this.paint();
  }
  fit() {
    if (!this.form.isConnected || !this.img.naturalWidth) return;
    const box = $(".viewport");
    const width = Math.min(
      box.clientWidth,
      (box.clientHeight * this.img.naturalWidth) / this.img.naturalHeight,
    );
    $(".frame").style.width = width * (this.zoom ? 2.4 : 1) + "px";
  }
  async load(file) {
    if (this.busy) return;
    this.busy = true;
    this.error("");
    try {
      const bitmap = await createImageBitmap(
        file || (await (await fetch("/turma-demo.png")).blob()),
      );
      if (!this.form.isConnected) {
        bitmap.close();
        return;
      }
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
      canvas.width = bitmap.width * scale;
      canvas.height = bitmap.height * scale;
      canvas
        .getContext("2d")
        .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const data = canvas.toDataURL("image/jpeg", 0.86);
      if (!data.startsWith("data:image/jpeg") || data.length > 5300000)
        throw Error();
      if (
        this.pins.size &&
        !confirm(
          "Trocar a foto apaga as marcações da imagem e mantém os nomes na lista. Continuar?",
        )
      )
        return;
      this.photo = data.split(",")[1];
      this.img.src = data;
      this.pins.clear();
      this.dirty = true;
      this.reset();
    } catch {
      if (this.form.isConnected)
        this.error("Use uma foto menor em JPEG ou PNG.");
    } finally {
      this.busy = false;
    }
  }
  select(point) {
    this.pending = point;
    this.only = false;
    $("#lookup").value = "";
    this.paint();
    $(".roll").scrollTop = 0;
    if (matchMedia("(pointer:fine)").matches)
      $("#lookup").focus({ preventScroll: true });
  }
  reset() {
    this.pending = null;
    $("#lookup").value = "";
    this.paint();
    $(".roll").scrollTop = 0;
  }
  list() {
    const q = normalized($("#lookup").value);
    const pins = [...this.pins.keys()];
    const entries = this.people.filter(
      (p) =>
        (!this.only || this.present.has(p.id)) &&
        normalized(p.name).includes(q),
    );
    if (this.only)
      entries.sort(
        (a, b) =>
          (pins.indexOf(a.id) + 1 || Infinity) -
          (pins.indexOf(b.id) + 1 || Infinity),
      );
    $(".roll").innerHTML =
      (this.pending?.id
        ? `<button type="button" class="remove" value="0">Remover presença de ${esc(person(this.pending.id).name)}</button>`
        : "") +
      (entries
        .map((p) => {
          const pos = pins.indexOf(p.id) + 1;
          const name = `<span>${esc(p.name)}${pos ? ` <b class="ref">#${pos}</b>` : ""}</span>`;
          return this.pending
            ? `<button type="button" value="${p.id}" class="studentpick">${name}${pos && p.id !== this.pending.id ? "<small>Mover</small>" : belt(p)}</button>`
            : `<label class="studentpick"><input type="checkbox" name="present" value="${p.id}" ${this.present.has(p.id) ? "checked" : ""}>${name}${belt(p)}</label>`;
        })
        .join("") || "<p>Nenhum aluno na lista.</p>");
  }
  paint() {
    this.error("");
    const pins = [...this.pins.values()];
    const point = this.pending;
    $("#markers").innerHTML = [...pins, ...(point && !point.id ? [point] : [])]
      .map(
        ({ x, y, id }, i) =>
          `<button type="button" class="spot ${point && point.id === id ? "chosen" : ""}" value="${id || 0}" ${id ? "" : "disabled"} style="left:${x * 100}%;top:${y * 100}%" title="${id ? esc(person(id).name) : "Nova marcação"}" aria-label="${id ? esc(person(id).name) : "Nova marcação"}">${id ? i + 1 : "+"}</button>`,
      )
      .join("");
    $("#hint").textContent = point
      ? "Escolha um nome na lista ou toque em outro ponto."
      : "Toque em uma pessoa na foto ou use a lista.";
    $("#prompt").textContent = point?.id
      ? person(point.id).name
      : point
        ? "Quem está aqui?"
        : this.only
          ? "Presentes"
          : "Alunos";
    $("#cancelPin").hidden = !point;
    $("#only").hidden = !!point;
    $("#only").textContent = this.only ? "Ver todos" : "Ver presentes";
    $("#count").textContent =
      this.present.size +
      (this.present.size === 1 ? " presente" : " presentes") +
      " · " +
      pins.length +
      " na foto";
    this.form.querySelector(".gold").disabled = !!point;
    this.list();
  }
  canClose() {
    if (this.saving) return false;
    if (this.pending) {
      this.reset();
      return false;
    }
    return !this.dirty || confirm("Sair sem salvar a chamada?");
  }
  error(msg) {
    this.form.querySelector(".error").textContent = msg;
  }
  ready() {
    if (this.busy || this.pending) return false;
    if (!this.lesson.photo && !this.photo) {
      this.error("Adicione a foto da turma.");
      return false;
    }
    return (
      this.present.size > 0 || confirm("Salvar a chamada sem nenhuma presença?")
    );
  }
  payload() {
    return {
      photo: this.photo,
      pins: [...this.pins.values()],
      present: [...this.present],
      version: this.lesson.version || 0,
    };
  }
}
