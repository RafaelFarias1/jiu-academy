// Inline SVGs have a unique paint-server namespace, even inside multiple open dialogs.
const medalsUI = (() => {
  const collection = [
    {
      goal: 10,
      title: "Primeiros passos",
      metal: "Bronze",
      ribbon: "#178574",
      palette: ["#fff0ce", "#ffbd82", "#ce7842", "#793817", "#432210"],
    },
    {
      goal: 50,
      title: "Constância",
      metal: "Prata",
      ribbon: "#336cc6",
      palette: ["#ffffff", "#dfe9fa", "#9daec7", "#526480", "#263042"],
    },
    {
      goal: 100,
      title: "Dedicação",
      metal: "Ouro",
      ribbon: "#a72a38",
      palette: ["#ffffcf", "#ffe086", "#efa927", "#94500b", "#432909"],
    },
    {
      goal: 500,
      title: "Legado",
      metal: "Ônix e ouro",
      ribbon: "#26262d",
      palette: ["#ffffdb", "#ffdf89", "#e9a52b", "#9f611a", "#35200e"],
    },
  ];
  let serial = 0;
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  function art(index) {
    const { goal, palette: p, ribbon } = collection[index];
    const id = "award" + ++serial + "-";
    const url = (key) => "url(#" + id + key + ")";
    const grad = (key, colors, angle = 55) =>
      `<linearGradient id="${id + key}" x1="0%" x2="100%" y1="0%" y2="0%" gradientTransform="rotate(${angle} .5 .5)">${colors.map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`).join("")}</linearGradient>`;
    const side = (shape) =>
      shape + `<g transform="translate(240 0) scale(-1 1)">${shape}</g>`;
    const star =
      "M0 -8 2 -2.6 8 -2.5 3.3 1.4 5 7 0 3.6 -5 7 -3.3 1.4 -8 -2.5 -2 -2.6Z";
    const accent = index === 3 ? "#cf3836" : p[2];
    const size = goal < 100 ? 75 : 60;
    return `<svg class="medal-art" aria-hidden="true" viewBox="0 0 240 252" xmlns="http://www.w3.org/2000/svg">
    <defs>
     ${grad("rim", [p[3], p[0], p[1], p[2], p[3], p[1], p[0], p[2], p[3]], 42)}
     ${grad("edge", [p[0], p[2], p[4], p[1], p[3]], 75)}
     ${grad("number", [p[0], p[1], p[2], p[1]], 78)}
     ${grad("face", index === 3 ? ["#47444a", "#141418", "#07080b", "#302d30"] : [p[3], p[4], "#121112", p[4]], 50)}
     ${grad("ribbon", ["#00000090", "#ffffff20", "#00000018", "#000000bb"], 90)}
     ${grad("light", ["#fff0", "#ffffffa6", "#fff0"], 0)}
     <pattern id="${id}weave" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 0H4M0 2H4" stroke="#000" stroke-opacity=".22" stroke-width=".6"/></pattern>
     <clipPath id="${id}cut"><circle cx="120" cy="149" r="86"/></clipPath>
    </defs>
    <g class="award-rays" stroke="${p[1]}" stroke-linecap="round">${repeat(18, (i) => `<path transform="rotate(${20 * i} 120 149)" d="M120 54v-${i % 2 ? 8 : 16}" stroke-width="${i % 2 ? 1 : 2}"/>`)}</g>
    <g class="award-ribbon">
     ${side(`<g transform="translate(44 12) skewX(28)"><rect width="49" height="78" rx="2" fill="${ribbon}"/><path d="M6 0V78 M43 0V78" stroke="${p[1]}" stroke-width="3"/><path d="M11 0V78 M38 0V78" stroke="${p[0]}"/><rect width="49" height="78" fill="${url("weave")}"/><rect width="49" height="78" fill="${url("ribbon")}"/></g>`)}
     <rect x="90" y="55" width="60" height="25" rx="7" fill="none" stroke="${url("rim")}" stroke-width="7"/>
    </g>
    <g class="award-body">
    ${index >= 2 ? side(`<path d="M67 188Q23 172 ${index === 3 ? "3 96L27 109 24 90 54 112" : "13 120L28 130 28 115 54 132"}Z" fill="${url("rim")}" stroke="${p[3]}" stroke-width="2"/><path d="M15 121L42 146M23 143L50 160" stroke="${p[3]}" stroke-width="2"/>`) : ""}
    <circle cx="120" cy="153" r="87" fill="${p[3]}"/>
    <circle cx="120" cy="149" r="87" fill="${url("rim")}" stroke="${p[0]}" stroke-width="1.4"/>
    <circle cx="120" cy="149" r="81" fill="${url("edge")}"/>
    <g class="award-ring">${repeat(72, (i) => `<path transform="rotate(${i * 5} 120 149)" d="M120 69V76" stroke="${i % 3 ? p[3] : p[0]}" stroke-width="${i % 3 ? 1 : 2}"/>`)}</g>
    <circle cx="120" cy="149" r="74" fill="${url("face")}" stroke="${url("rim")}" stroke-width="5"/>
    <circle cx="120" cy="149" r="67.5" fill="none" stroke="${p[1]}" stroke-width=".9" opacity=".7"/>
    ${side(`<g fill="${url("number")}"><path d="M60 159Q66 194 101 204" fill="none" stroke="${p[2]}" stroke-width="1.4"/>${repeat(6, (i) => `<g transform="rotate(${-i * 10} 120 149)"><path d="M60 167Q53 160 58 150Q63 158 60 167"/><path d="M61 170Q61 160 67 156Q68 164 61 170"/></g>`)}</g>`)}
    ${index === 3 ? `<path d="M89 91L81 51 106 67 120 40 134 67 159 51 151 91Q120 80 89 91Z" fill="${url("rim")}" stroke="${p[4]}" stroke-width="2"/><path d="M120 55L131 70 120 82 109 70Z" fill="#9a1b22" stroke="${p[0]}"/><path d="M120 57L120 79 111 70Z" fill="#f45038"/>` : ""}
    <g transform="translate(120 105)" fill="${url("number")}">
      <circle cy="-3" r="13" fill="${accent}" opacity=".92"/>
      <path d="M-30 -10Q0 -5 30 -10L26 -4H-26Z M-23 0H23V4H-23Z M-17 -5H-12L-13 12H-19Z M17 -5H12L13 12H19Z M-2 -6H2V1H-2Z" fill="#161517" stroke="${p[1]}" stroke-width="1.3"/>
    </g>
    <text x="120" y="${goal < 100 ? 176 : 171}" text-anchor="middle" font-size="${size}" font-family="Barlow, sans-serif" font-weight="700" stroke="#090807" stroke-width="4" paint-order="stroke" fill="${url("number")}">${goal}</text>
    <text x="121" y="190" text-anchor="middle" font-size="10.5" letter-spacing="1.7" fill="${p[0]}" font-weight="700" font-family="Inter,sans-serif">TREINOS</text>
    <path d="${star}" transform="translate(120 204)" fill="${url("number")}"/>
    <g clip-path="${url("cut")}"><g transform="skewX(-19)"><rect class="award-shine" x="-90" y="43" width="78" height="204" fill="${url("light")}"/></g></g>
    </g>
    <g class="award-glint" fill="#fff">${[
      [57, 89],
      [188, 192],
      [160, 74],
    ]
      .map(
        ([x, y]) =>
          `<path transform="translate(${x} ${y})" d="M0 -14Q1 -1 11 0Q1 1 0 14Q-1 1 -11 0Q-1 -1 0 -14"/>`,
      )
      .join("")}</g></svg>`;
  }
  function shelf(rows) {
    const next = collection.find((m) => m.goal > rows.length);
    return `<div class="ev-row"><h3>Medalhas</h3><small>${collection.filter((m) => rows.length >= m.goal).length} de 4</small></div>
     <div class="award-shelf">${collection
       .map(({ goal, title }, i) => {
         const won = rows.length >= goal;
         return `<button type="button" data-award="${i}" class="${won ? "earned" : "locked"}" aria-label="${title}, ${goal} treinos, ${won ? "conquistada" : "bloqueada"}">${art(i)}<b>${goal} treinos</b><small>${icon(won ? "circle-check" : "lock-keyhole", 12)} ${won ? "Conquistada" : "Bloqueada"}</small></button>`;
       })
       .join("")}</div>
     ${next ? `<small class="award-next">${next.goal - rows.length === 1 ? "Falta 1 treino" : "Faltam " + (next.goal - rows.length) + " treinos"} para <b>${next.title}</b></small><progress aria-label="Progresso até ${next.goal} treinos" value="${rows.length}" max="${next.goal}"></progress>` : ""}`;
  }
  function launch(index, p) {
    const rows = p
      ? visits(p)
          .filter((l) => l.day <= s.today)
          .reverse()
      : [];
    const dlg = document.createElement("dialog");
    dlg.className = "show-award";
    dlg.setAttribute("aria-label", "Galeria de medalhas");
    document.body.append(dlg);
    dlg.addEventListener("close", () => dlg.remove(), { once: true });
    function play() {
      const { goal, title, metal } = collection[index];
      const won = rows[goal - 1];
      dlg.innerHTML = `<div class="award-head"><span>${won ? "MEDALHA CONQUISTADA" : "PRÉVIA DA MEDALHA"}</span><button aria-label="Fechar" value="close">${icon("x")}</button></div>
       <div class="award-stage">${art(index)}</div>
       <h2>${title}</h2><p>${metal} · ${goal} treinos</p><small aria-live="polite">${won ? "Conquistada em " + full(won.day) : p ? rows.length + " de " + goal + " treinos confirmados" : "Concedida ao completar " + goal + " treinos"}</small>
       <div class="award-choices">${collection.map((m, i) => `<button value="${i}" aria-pressed="${i === index}" aria-label="${m.goal} treinos">${m.goal}</button>`).join("")}</div>
       <button class="award-replay" value="replay">${icon("rotate-ccw", 16)} Rever animação</button>`;
      draw();
    }
    dlg.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.value === "close") return dlg.close();
      if (b.value === "replay") {
        dlg.querySelector(".award-stage").innerHTML = art(index);
        return;
      }
      index = +b.value;
      play();
      dlg.querySelector("[aria-pressed=true]").focus({ preventScroll: true });
    };
    play();
    dlg.showModal();
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-award]");
    if (b)
      launch(
        +b.dataset.award,
        person(+b.closest("[data-student]")?.dataset.student),
      );
  });
  return { collection, art, shelf };
})();
