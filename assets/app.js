"use strict";
// Pestañas, filtros y paginación. Sin JavaScript se ve todo el contenido seguido.
document.documentElement.classList.add("js");

const plain = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

for (const list of document.querySelectorAll(".list")) {
  const items = [...list.querySelectorAll(".ledger > li")];
  const texts = items.map((li) => plain(li.textContent));
  const size = Number(list.dataset.size);
  const state = { cat: "", year: "", query: "", page: 0 };
  const pager = list.querySelector(".pager");
  const select = list.querySelector("select");
  const cats = [...list.querySelectorAll(".cats button")];
  // el gráfico de años filtra la lista de su misma página
  const bars = [...document.querySelectorAll(".histogram button")];

  const draw = () => {
    const words = plain(state.query).split(/\s+/).filter(Boolean);
    const found = items.filter((li, i) =>
      (!state.cat || li.dataset.cat === state.cat) &&
      (!state.year || li.dataset.year === state.year) &&
      words.every((w) => texts[i].includes(w)));
    const pages = Math.max(1, Math.ceil(found.length / size));
    state.page = Math.min(state.page, pages - 1);
    const visible = new Set(found.slice(state.page * size, (state.page + 1) * size));
    for (const li of items) li.hidden = !visible.has(li);
    // primera entrada visible de cada fecha: los diseños que agrupan por año solo la muestran ahí
    let previous = null;
    for (const li of items) {
      if (li.hidden) continue;
      const when = li.querySelector(".when")?.firstChild?.textContent ?? "";
      li.classList.toggle("grp", when !== previous);
      previous = when;
    }
    list.querySelector(".none").hidden = found.length > 0;
    pager.hidden = pages === 1;
    pager.querySelector("span").textContent = `${state.page + 1} ${list.dataset.of} ${pages} (${found.length})`;
    pager.querySelector('[data-step="-1"]').disabled = state.page === 0;
    pager.querySelector('[data-step="1"]').disabled = state.page === pages - 1;
    for (const b of cats) b.classList.toggle("on", b.dataset.value === state.cat);
    if (select) select.value = state.year;
    for (const b of bars) b.classList.toggle("on", b.dataset.year === state.year);
  };
  const set = (changes) => { Object.assign(state, { page: 0 }, changes); draw(); };

  for (const b of cats) b.addEventListener("click", () => set({ cat: b.dataset.value }));
  select?.addEventListener("change", () => set({ year: select.value }));
  list.querySelector('input[type="search"]')?.addEventListener("input", (ev) => set({ query: ev.target.value }));
  for (const b of bars) b.addEventListener("click", () => set({ year: state.year === b.dataset.year ? "" : b.dataset.year }));
  for (const b of pager.querySelectorAll("button")) {
    b.addEventListener("click", () => {
      state.page += Number(b.dataset.step);
      draw();
      list.scrollIntoView({ block: "start" });
    });
  }
  draw();
}

const tabs = [...document.querySelectorAll("[data-tab]")];
if (tabs.length) {
  const open = () => {
    const wanted = location.hash.slice(1);
    const name = tabs.some((a) => a.dataset.tab === wanted) ? wanted : tabs[0].dataset.tab;
    for (const a of tabs) a.classList.toggle("on", a.dataset.tab === name);
    for (const panel of document.querySelectorAll(".panel")) panel.classList.toggle("on", panel.id === "tab-" + name);
    // al cambiar de idioma se conserva la pestaña
    const lang = document.querySelector(".lang");
    lang.href = lang.href.split("#")[0] + "#" + name;
  };
  for (const a of tabs) {
    a.addEventListener("click", (ev) => {
      ev.preventDefault();
      history.replaceState(null, "", "#" + a.dataset.tab);
      open();
    });
  }
  addEventListener("hashchange", open);
  open();
}

// copiar la cita o el BibTeX
for (const button of document.querySelectorAll(".copy button")) {
  const label = button.textContent;
  button.addEventListener("click", async () => {
    const source = button.previousElementSibling;
    try {
      await navigator.clipboard.writeText(source.textContent.trim());
    } catch {
      // sin permiso de portapapeles (p. ej. al abrir el fichero): se selecciona y se copia a la antigua
      getSelection().selectAllChildren(source);
      if (!document.execCommand("copy")) return;
    }
    button.textContent = button.dataset.done;
    setTimeout(() => { button.textContent = label; }, 1500);
  });
}

const marks = document.getElementById("marks");
if (marks) {
  const apply = () => document.body.classList.toggle("show-marks", marks.checked);
  try { marks.checked = localStorage.getItem("marks") !== "no"; } catch { /* sin almacenamiento */ }
  marks.addEventListener("change", () => {
    apply();
    try { localStorage.setItem("marks", marks.checked ? "yes" : "no"); } catch { /* sin almacenamiento */ }
  });
  apply();
}
