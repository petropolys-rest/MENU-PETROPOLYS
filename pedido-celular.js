"use strict";

// ---------------------------------------------------------------------------
// Pedido en línea en celular: todo el menú corrido, con las categorías que siguen
// lo que vas viendo, el detalle de cada platillo y el pedido en una hoja que sube
// desde abajo. Se manda como mensaje de WhatsApp al turno disponible (usa
// activeOrderConfig() de script.js). La carta está en menu.js.
// ---------------------------------------------------------------------------
(() => {
  const { MENU, ITEMS, FRUTA } = window.CARTA;

  // --- Referencias del DOM ---
  const tabsEl = document.getElementById("menuTabs");
  const panelEl = document.getElementById("menuPanel");
  if (!tabsEl || !panelEl) return;
  const fab = document.getElementById("cartFab");
  const fabCount = document.getElementById("cartCount");
  const fabTotal = document.getElementById("cartFabTotal");
  const drawer = document.getElementById("cartDrawer");
  const linesEl = document.getElementById("cartLines");
  const emptyEl = document.getElementById("cartEmpty");
  const form = document.getElementById("cartForm");
  const totalEl = document.getElementById("cartTotal");
  const sendBtn = document.getElementById("cartSend");
  const sentEl = document.getElementById("cartSent");
  const shiftNote = document.getElementById("cartShiftNote");
  const sectionShift = document.getElementById("cartShift");
  const sheet = document.getElementById("itemSheet");
  const sheetForm = document.getElementById("itemSheetForm");
  const sheetGroups = document.getElementById("itemSheetGroups");
  const sheetQty = document.getElementById("itemSheetQty");
  const sheetSubmit = document.getElementById("itemSheetSubmit");
  const toast = document.getElementById("cartToast");
  const buscar = document.getElementById("menuBuscar");
  const comanda = document.getElementById("comanda");
  const lado = document.getElementById("comandaLado");
  const turnoEl = document.getElementById("comandaTurno");
  const voz = document.getElementById("comandaVoz");
  const linksEl = document.getElementById("comandaLinks");
  const ancha = matchMedia("(min-width: 1000px)");
  const cel = matchMedia("(max-width: 720px), (pointer: coarse) and (max-width: 999.98px) and (max-height: 500px)"); // en teléfono el menú va corrido, con foto y detalle
  const motion = document.documentElement.classList.contains("motion");
  const STORAGE_KEY = "petropolys-pedido-v1";

  const money = (n) => `$${n.toLocaleString("es-MX")}`;
  const escapeHtml = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  // --- Estado del carrito (se guarda en este navegador) ---
  let state = { lines: [], form: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && Array.isArray(saved.lines)) {
      state.lines = saved.lines.filter((line) => ITEMS.has(line.id) && line.qty > 0);
      state.form = saved.form || {};
    }
  } catch (error) {
    /* Navegación privada o almacenamiento bloqueado: el carrito vive en memoria. */
  }
  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      /* Sin almacenamiento disponible. */
    }
  };

  function unitPrice(line) {
    const item = ITEMS.get(line.id);
    let price = item.price;
    (item.options || []).forEach((group, i) => {
      const value = group.values.find((v) => v.label === line.choices[i]);
      if (value) price += value.add;
    });
    return price;
  }
  const lineTotal = (line) => unitPrice(line) * line.qty;
  const cartCount = () => state.lines.reduce((sum, line) => sum + line.qty, 0);
  const cartTotal = () => state.lines.reduce((sum, line) => sum + lineTotal(line), 0);
  const describeChoices = (line) => line.choices.filter((c) => c && !/^Sin /.test(c) && c !== "Clásica");

  const lineKey = (id, choices, note) => [id, ...choices, note.trim().toLowerCase()].join("|");
  let recienKey = null; // el renglón que se acaba de apuntar entra con una animación corta
  // Resortes: los mismos de pedido.css, para lo que se anima desde aquí.
  const conLinear = window.CSS && CSS.supports("animation-timing-function", "linear(0, 1)");
  const RESORTE = conLinear ? "linear(0, 0.073, 0.239, 0.434, 0.62, 0.775, 0.893, 0.973, 1.022, 1.047, 1.054, 1.051, 1.043, 1.032, 1.022, 1.013, 1.007, 1.002, 0.999, 0.998, 0.997, 0.997, 0.998, 0.998, 0.999, 0.999, 1)" : "cubic-bezier(0.3, 1.3, 0.5, 1)";
  const REBOTE = conLinear ? "linear(0, 0.121, 0.401, 0.724, 1.002, 1.188, 1.269, 1.262, 1.198, 1.11, 1.027, 0.965, 0.932, 0.925, 0.937, 0.96, 0.984, 1.004, 1.016, 1.021, 1.019, 1.014, 1.007, 1.001, 0.997, 0.995, 0.994, 0.996, 0.997, 0.999, 1.001, 1.001, 1)" : "cubic-bezier(0.3, 1.9, 0.5, 1)";
  // Un reflejo recorre el riel de cobre (en celular, la barra "Ver comanda").
  const brillos = [document.querySelector(".riel i"), document.querySelector(".cart-fab__brillo i")];
  function destello() {
    if (!motion) return;
    const el = brillos[ancha.matches ? 0 : 1];
    el.getAnimations().forEach((a) => a.cancel());
    el.animate({ transform: ["translateX(-110%)", "translateX(330%)"], opacity: [1, 1] }, { duration: ancha.matches ? 850 : 700, easing: "cubic-bezier(0.35, 0.1, 0.3, 1)" });
  }
  // Contador de rodillos: cada cifra gira hasta la nueva.
  function rodillos(el, n) {
    const text = money(n);
    const dice = el.dataset.n;
    if (dice === text) return;
    el.dataset.n = text;
    if (!motion) {
      el.textContent = text;
      return;
    }
    const pinta = (t) =>
      `<span class="cm-oculto">${text}</span><span aria-hidden="true" class="odo">${[...t].map((c, i) => (/\d/.test(c) ? `<span class="odo__d"><span style="--d:${c};--k:${t.length - 1 - i}">${"0123456789".replace(/\d/g, "<i>$&</i>")}</span></span>` : `<span>${c}</span>`)).join("")}</span>`;
    const forma = (t) => t.replace(/\d/g, "0");
    if (!dice || !el.querySelector(".odo")) {
      el.innerHTML = pinta(text);
      return;
    }
    // Si cambia el número de cifras, las nuevas entran girando desde cero.
    if (forma(dice) !== forma(text)) {
      const viejas = [...dice].reverse();
      el.innerHTML = pinta([...text].reverse().map((c, i) => (/\d/.test(c) ? (/\d/.test(viejas[i] || "") ? viejas[i] : "0") : c)).reverse().join(""));
      void el.offsetWidth;
    }
    el.querySelector(".cm-oculto").textContent = text;
    const cifras = text.replace(/\D/g, "");
    el.querySelectorAll(".odo__d > span").forEach((d, i) => d.style.setProperty("--d", cifras[i]));
  }
  function refresh(text) {
    save();
    destello();
    renderCart();
    renderControls();
    if (text) voz.textContent = text;
  }
  function addLine(id, choices, qty, note) {
    const key = lineKey(id, choices, note);
    const existing = state.lines.find((line) => line.key === key);
    if (existing) existing.qty += qty;
    else {
      state.lines.push({ key, id, choices, qty, note: note.trim() });
      recienKey = key;
    }
    sentEl.hidden = true;
    refresh(`${ITEMS.get(id).name} agregado a tu comanda`);
    bumpFab();
  }
  // Cambia la fruta o la nota de un renglón; si queda igual a otro, se juntan.
  function editLine(line, choices, note) {
    const key = lineKey(line.id, choices, note);
    const twin = state.lines.find((l) => l !== line && l.key === key);
    if (twin) {
      twin.qty += line.qty;
      state.lines = state.lines.filter((l) => l !== line);
    } else Object.assign(line, { key, choices, note: note.trim() });
    refresh();
  }

  // --- Cómo se pide cada platillo ---
  const isFruit = (group) => group === FRUTA;
  const variants = (item) => (item.options || []).filter((group) => !isFruit(group));
  // "directo": un toque. "sabores": un toque en el sabor. "hoja": hay que elegir varias cosas.
  function orderMode(item) {
    const groups = variants(item);
    if (!groups.length) return "directo";
    if (cel.matches) return "hoja"; // los sabores se eligen en el detalle del platillo
    return groups.length === 1 && groups[0].values.length <= 6 && groups[0].values.every((v) => !v.add) ? "sabores" : "hoja";
  }
  const choicesFor = (item, label) => (item.options || []).map((group) => (isFruit(group) ? group.values[0].label : label));
  const linesOf = (id, label) => state.lines.filter((line) => line.id === id && (!label || line.choices.includes(label)));

  // --- Categorías ---
  // Abre en lo que se antoja a esa hora en Mérida. data-abrir en #menuPanel la deja fija.
  function categoryForNow() {
    if (panelEl.dataset.abrir) return panelEl.dataset.abrir;
    const hour = typeof meridaMinutes === "function" ? meridaMinutes() / 60 : 9;
    return hour >= 6 && hour < 12 ? "desayunos" : hour >= 12 && hour < 18 ? "fuertes" : "antojitos";
  }
  let activeCat = categoryForNow();
  tabsEl.innerHTML =
    MENU.map(
      (cat, k) =>
        `<button aria-controls="menuPanel" aria-selected="false" class="cm-tab" data-cat="${cat.id}" id="tab-${cat.id}" role="tab" tabindex="-1" type="button"><i aria-hidden="true">${String(k + 1).padStart(2, "0")}</i><span>${escapeHtml(cat.label)}</span></button>`,
    ).join("") + '<span aria-hidden="true" class="cm-tabs__raya"></span>';
  const pill = tabsEl.querySelector(".cm-tabs__raya");

  function movePill() {
    const tab = tabsEl.querySelector('[aria-selected="true"]');
    pill.style.opacity = tab ? 1 : 0;
    if (!tab) return;
    pill.style.setProperty("--x", `${tab.offsetLeft}px`);
    pill.style.setProperty("--h", `${tab.offsetHeight}px`);
    pill.style.setProperty("--n", tab.offsetWidth);
  }

  // --- La carta ---
  const raiz = document.documentElement;
  // El texto del botón solo se ve en celular; el lector de pantalla usa la etiqueta completa.
  function controls(item) {
    const mode = orderMode(item);
    if (mode !== "sabores") return `<div class="cm-pedir cm-pedir--uno" data-id="${item.id}" data-mode="${mode}"></div>`;
    const group = variants(item)[0];
    return `<div aria-label="${escapeHtml(group.name)}" class="cm-sabores" role="group">${group.values
      .map((v) => `<div class="cm-pedir cm-pedir--sabor" data-id="${item.id}" data-label="${escapeHtml(v.label)}" data-mode="sabores"></div>`)
      .join("")}</div>`;
  }
  const esSabores = (item) => orderMode(item) === "sabores";
  // En Antojitos y tortas, con 4 opciones o más, los sabores van debajo del nombre.
  const saboresAbajo = (item) => esSabores(item) && ITEMS.get(item.id).category === "Antojitos y tortas" && variants(item)[0].values.length >= 4;
  const detalle = (item) => {
    const text = [item.tag && `<b>${escapeHtml(item.tag)}</b>`, item.desc && escapeHtml(item.desc)].filter(Boolean).join(". ");
    return text ? `<p class="cm-desc">${text}</p>` : "";
  };

  // Cada platillo es un renglón.
  // El renglón dice entre qué se puede elegir solo donde el menú original también lo muestra; en los demás queda tal cual.
  const aElegir = (item) => {
    const [grupo, otro] = variants(item);
    if (item.desc || !grupo || otro || grupo.values.length > 6 || grupo.values.some((v) => v.add)) return "";
    const nombre = item.name.toLowerCase();
    if (grupo.values.every((v) => nombre.includes(v.label.toLowerCase()))) return "";
    const nombres = grupo.values.map((v, i) => (i ? v.label.charAt(0).toLowerCase() + v.label.slice(1) : v.label));
    return `<p class="cm-desc">${escapeHtml(nombres.slice(0, -1).join(", "))} o ${escapeHtml(nombres[nombres.length - 1])}</p>`;
  };
  const plato = (item) => `<li class="pl" data-id="${item.id}">
      <div class="pl__que"><h4><button class="pl__abre" type="button">${escapeHtml(item.name)}</button></h4>${detalle(item)}${aElegir(item)}<span class="cm-precio">${money(item.price)}</span></div>
      <div class="pl__foto">${controls(item)}</div>
    </li>`;
  const fila = (item) => cel.matches ? plato(item) : `<li class="fila${esSabores(item) ? " fila--sabores" : ""}${saboresAbajo(item) ? " fila--abajo" : ""}">
      <div class="fila__que"><h4>${escapeHtml(item.name)}</h4>${detalle(item)}</div>
      ${controls(item)}
      <span class="cm-precio">${money(item.price)}</span>
    </li>`;
  const titulo = (text, note, chico) =>
    `<header class="titulo${chico ? " titulo--chico" : ""}"><h3>${escapeHtml(text)}</h3>${note ? `<p>${escapeHtml(note)}</p>` : ""}</header>`;
  const lista = (items) => `<ul class="filas">${items.map(fila).join("")}</ul>`;

  // Entran escalonados solo los renglones que caben en pantalla; así cambiar de categoría no cuesta nada.
  function enter(animate) {
    renderControls();
    if (!motion || !animate) return;
    const max = Math.min(11, Math.ceil(innerHeight / 80));
    [...panelEl.querySelectorAll(".titulo, .fila")].slice(0, max).forEach((el, i) => {
      el.style.setProperty("--i", i);
      el.classList.add("ola");
    });
  }
  panelEl.addEventListener("animationend", (event) => {
    if (event.animationName === "ola") event.target.classList.remove("ola");
  });
  // --- Teléfono: cada categoría abre con su encabezado de color y su dibujo ---
  const DIBUJO = { desayunos: "hotcakes", diarios: "chilaquiles", fuertes: "arrachera", paquetes: "paq-hamburguesa", antojitos: "tres-panuchos", postres: "flan", bebidas: "jarra-jamaica" };
  const hojaCat = (id, label, cuerpo) => `<section class="pl-cat" data-cat="${id}"><header class="pl-cab"><h3>${escapeHtml(label)}</h3><img alt="" decoding="async" height="320" loading="lazy" src="assets/iconos/${DIBUJO[id]}.webp" width="320" /></header><div class="pl-hoja">${cuerpo}</div></section>`;

  function renderPanel(animate) {
    if (cel.matches) {
      const nota = (text) => (text ? `<p class="pl-nota">${escapeHtml(text)}</p>` : "");
      panelEl.removeAttribute("aria-labelledby");
      panelEl.innerHTML = MENU.map((cat) => hojaCat(cat.id, cat.label, nota(cat.note) + cat.sections
        .map((s) => `${s.title && s.title !== cat.label ? `<h4 class="pl-sub">${escapeHtml(s.title)}</h4>` : ""}${s.note !== cat.note ? nota(s.note) : ""}${lista(s.items)}`)
        .join(""))).join("");
      renderControls();
      return;
    }
    const cat = MENU.find((c) => c.id === activeCat);
    // Si todas las secciones ya traen título, no se repite el de la categoría.
    const titled = cat.sections.every((section) => section.title);
    panelEl.setAttribute("aria-labelledby", `tab-${cat.id}`);
    panelEl.innerHTML = cat.sections
      .map((s) => `<section class="cm-seccion">${s.title ? titulo(s.title, s.note, !titled) : titulo(cat.label, cat.note)}${lista(s.items)}</section>`)
      .join("");
    enter(animate);
  }

  // --- Buscador: nombre, descripción y sabores, sin importar acentos ---
  const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const haystack = new Map(
    [...ITEMS.values()].map((item) => [
      item.id,
      plain([item.name, item.desc || "", ...variants(item).flatMap((g) => g.values.map((v) => v.label))].join(" ")),
    ]),
  );
  function renderSearch() {
    const text = buscar.value.trim();
    const words = plain(text).split(/\s+/).filter(Boolean);
    if (!words.length) {
      selectTab(activeCat, false, false);
      return;
    }
    markTabs(null);
    const groups = MENU.map((cat) => ({
      id: cat.id,
      label: cat.label,
      items: cat.sections.flatMap((s) => s.items).filter((item) => words.every((w) => haystack.get(item.id).includes(w))),
    })).filter((g) => g.items.length);
    const n = groups.reduce((sum, g) => sum + g.items.length, 0);
    panelEl.removeAttribute("aria-labelledby");
    panelEl.innerHTML = n
      ? groups.map((g) => cel.matches ? hojaCat(g.id, g.label, lista(g.items)) : `<section class="cm-seccion">${titulo(g.label, "", true)}${lista(g.items)}</section>`).join("")
      : `<p class="cm-nada"><b>No encontramos “${escapeHtml(text)}” en la carta.</b> Prueba con otra palabra, por ejemplo cochinita o huevos.</p>`;
    voz.textContent = n === 1 ? "1 platillo encontrado" : `${n} platillos encontrados`;
    enter();
  }
  buscar.addEventListener("input", () => {
    renderSearch();
    if (buscar.value.trim()) backToTop();
  });
  // Si ya habías bajado, la lista nueva empieza desde arriba.
  function backToTop() {
    const top = panelEl.getBoundingClientRect().top;
    const limit = tabsEl.getBoundingClientRect().bottom;
    if (top < limit - 4) window.scrollBy({ top: top - limit - 24, behavior: "instant" });
  }

  function markTabs(id) {
    tabsEl.querySelectorAll(".cm-tab").forEach((tab) => {
      const selected = tab.dataset.cat === id;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected || (!id && tab.dataset.cat === activeCat) ? 0 : -1;
    });
    movePill();
  }
  // --- Teléfono: la categoría marcada sigue a lo que vas viendo, y al tocarla te lleva ahí ---
  let yendo = 0; // mientras la página se desliza sola, no se cambia de categoría
  let cuadroTel = 0;
  const orilla = () => tabsEl.offsetHeight + document.querySelector(".site-header").offsetHeight - 1;
  function centraTab(id) {
    const tab = tabsEl.querySelector(`[data-cat="${id}"]`);
    tabsEl.scrollTo({ left: tab.offsetLeft - (tabsEl.clientWidth - tab.offsetWidth) / 2, behavior: motion ? "smooth" : "auto" });
  }
  function sigue() {
    cuadroTel = 0;
    if (!cel.matches || buscar.value.trim() || performance.now() < yendo) return;
    let id = MENU[0].id;
    panelEl.querySelectorAll(".pl-cat").forEach((el) => {
      if (el.getBoundingClientRect().top <= orilla() + 24) id = el.dataset.cat;
    });
    if (id === activeCat) return;
    activeCat = id;
    markTabs(id);
    centraTab(id);
  }
  function llevaA(id, focus) {
    activeCat = id;
    markTabs(id);
    centraTab(id);
    if (focus) tabsEl.querySelector(`[data-cat="${id}"]`).focus({ preventScroll: true });
    yendo = performance.now() + 1500;
    const cat = panelEl.querySelector(`.pl-cat[data-cat="${id}"]`);
    const top = cat.getBoundingClientRect().top - parseFloat(getComputedStyle(cat).marginTop) + window.scrollY - orilla() + 1;
    window.scrollTo({ top, behavior: motion ? "smooth" : "auto" });
  }
  window.addEventListener("scroll", () => (cuadroTel = cuadroTel || requestAnimationFrame(sigue)), { passive: true });
  window.addEventListener("scrollend", () => {
    yendo = 0;
    sigue();
  });
  cel.addEventListener("change", () => selectTab(activeCat || MENU[0].id, false, false));

  function selectTab(id, focus = false, scroll = true) {
    if (cel.matches) {
      renderPanel(false);
      activeCat = "";
      sigue();
      return;
    }
    activeCat = id;
    markTabs(id);
    const tab = tabsEl.querySelector(`[data-cat="${id}"]`);
    if (focus) tab.focus({ preventScroll: true });
    if (scroll) tabsEl.scrollTo({ left: tab.offsetLeft - (tabsEl.clientWidth - tab.offsetWidth) / 2, behavior: motion ? "smooth" : "auto" });
    renderPanel(scroll);
  }
  function chooseTab(id, focus) {
    if (cel.matches) {
      if (buscar.value) {
        buscar.value = "";
        renderPanel(false);
      }
      llevaA(id, focus);
      return;
    }
    buscar.value = "";
    selectTab(id, focus);
    backToTop();
  }
  tabsEl.addEventListener("click", (event) => {
    const tab = event.target.closest(".cm-tab");
    if (tab && tab.getAttribute("aria-selected") !== "true") chooseTab(tab.dataset.cat, false);
  });
  tabsEl.addEventListener("keydown", (event) => {
    const keys = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 };
    if (!(event.key in keys)) return;
    event.preventDefault();
    const i = MENU.findIndex((c) => c.id === activeCat);
    chooseTab(MENU[(i + keys[event.key] + MENU.length) % MENU.length].id, true);
  });
  window.addEventListener("resize", movePill);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(movePill);

  // --- Botones: finos al inicio; al agregar se llenan y cuentan ---
  function renderControls() {
    panelEl.querySelectorAll(".cm-pedir").forEach((box) => {
      const { id, label, mode } = box.dataset;
      const n = linesOf(id, label).reduce((sum, line) => sum + line.qty, 0);
      if (box.dataset.n === String(n)) return;
      const focused = box.contains(document.activeElement);
      const first = box.dataset.n === undefined;
      box.dataset.n = String(n);
      box.classList.toggle("is-on", n > 0);
      const name = escapeHtml(ITEMS.get(id).name + (label ? `, ${label}` : ""));
      const add = mode === "hoja" ? (n ? "Elegir otro" : "Elegir") : n ? "Agregar uno más de" : "Agregar";
      box.innerHTML = n
        ? `<button aria-label="Quitar uno de ${name}" data-d="-1" type="button">−</button><span><b>${n}</b>${label ? ` ${escapeHtml(label)}` : ""}</span><button aria-label="${add} ${name}" data-d="1" type="button">+</button>`
        : `<button aria-label="${add} ${name}" data-d="1" type="button"><span${label ? "" : ' class="palabra"'}>${label ? escapeHtml(label) : mode === "hoja" ? "Elegir" : "Agregar"}</span><i aria-hidden="true">+</i></button>`;
      if (focused && !first) box.querySelector('[data-d="1"]').focus({ preventScroll: true });
    });
  }
  // Rebote elástico del botón y, al agregar, una onda de cobre que sale de su contorno.
  function toque(box, antes, suma) {
    if (!motion) return;
    const w = box.offsetWidth;
    const h = box.offsetHeight;
    const crece = w - antes;
    box.animate({ transform: [`scale(${suma ? 0.9 : 0.95})`, "scale(1)"] }, { duration: 520, easing: REBOTE });
    // Al pasar de círculo a contador se abre hacia la izquierda en vez de aparecer de golpe.
    if (crece > 40 && !box.dataset.label && getComputedStyle(box).justifySelf === "end")
      box.animate({ clipPath: [`inset(-14px -14px -14px ${crece}px round 999px)`, "inset(-14px -14px -14px -14px round 999px)"] }, { duration: 260, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" });
    const n = box.querySelector("b");
    if (n) n.animate({ transform: [`translateY(${suma ? 9 : -9}px)`, "none"], opacity: [0, 1] }, { duration: 300, easing: RESORTE });
    if (!suma) return;
    const onda = document.createElement("span");
    onda.className = "onda";
    box.append(onda);
    onda
      .animate({ transform: ["none", `scale(${(w + 34) / w}, ${(h + 34) / h})`], opacity: [0.95, 0] }, { duration: 250, easing: "cubic-bezier(0.2, 0.6, 0.35, 1)" })
      .finished.catch(() => {})
      .then(() => onda.remove());
  }
  panelEl.addEventListener("click", (event) => {
    const abre = event.target.closest(".pl__abre");
    if (abre) {
      openSheet(ITEMS.get(abre.closest(".pl").dataset.id), abre);
      return;
    }
    const btn = event.target.closest(".cm-pedir button");
    if (!btn) return;
    const box = btn.parentElement;
    const antes = box.offsetWidth;
    const suma = btn.dataset.d === "1";
    queueMicrotask(() => toque(box, antes, suma));
    const item = ITEMS.get(box.dataset.id);
    if (box.dataset.mode === "hoja" && btn.dataset.d === "1") {
      openSheet(item, btn);
      return;
    }
    const line = linesOf(item.id, box.dataset.label).pop();
    if (!line) addLine(item.id, choicesFor(item, box.dataset.label), 1, "");
    else changeQty(line, Number(btn.dataset.d));
  });

  // --- Hoja para elegir opciones ---
  let sheetItem = null;
  let sheetTrigger = null;
  function sheetPrice() {
    const choices = sheetChoices();
    return unitPrice({ id: sheetItem.id, choices, qty: 1 }) * Number(sheetQty.textContent);
  }
  function sheetChoices() {
    return (sheetItem.options || []).map((group, i) => {
      const checked = sheetForm.querySelector(`input[name="g${i}"]:checked`);
      return checked ? checked.value : group.values[0].label;
    });
  }
  function updateSheetTotal() {
    sheetSubmit.querySelector("b").textContent = money(sheetPrice());
  }
  function openSheet(item, trigger) {
    sheetItem = item;
    sheetTrigger = trigger;
    sheet.querySelector(".item-sheet__cat").textContent = item.category;
    sheet.querySelector("#itemSheetTitle").textContent = item.name;
    const desc = sheet.querySelector(".item-sheet__desc");
    desc.textContent = item.desc || "";
    desc.hidden = !item.desc;
    sheet.querySelector(".item-sheet__precio").textContent = money(item.price);
    sheetGroups.innerHTML = (item.options || [])
      .map(
        (group, i) => `<fieldset class="choice-group">
          <legend>${escapeHtml(group.name)}</legend>
          <div class="choice-group__options">
            ${group.values
              .map(
                (v, j) => `<label class="choice"><input ${j === 0 ? "checked" : ""} name="g${i}" type="radio" value="${escapeHtml(v.label)}" /><span>${escapeHtml(v.label)}${v.add ? ` <small>+${money(v.add)}</small>` : ""}</span></label>`,
              )
              .join("")}
          </div>
        </fieldset>`,
      )
      .join("");
    sheetForm.elements.nota.value = "";
    sheetQty.textContent = "1";
    updateSheetTotal();
    sheet.showModal();
    document.body.classList.add("modal-open");
  }
  sheetForm.addEventListener("change", updateSheetTotal);
  sheet.querySelectorAll("[data-qty]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const next = Math.max(1, Math.min(30, Number(sheetQty.textContent) + Number(btn.dataset.qty)));
      sheetQty.textContent = String(next);
      updateSheetTotal();
    }),
  );
  sheetForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const qty = Number(sheetQty.textContent);
    addLine(sheetItem.id, sheetChoices(), qty, sheetForm.elements.nota.value);
    closeDialog(sheet);
  });
  sheet.querySelector(".item-sheet__close").addEventListener("click", () => closeDialog(sheet));

  // Cierre con animación para los dos diálogos del pedido.
  function closeDialog(dialog) {
    if (!dialog.open) return;
    if (!motion) {
      dialog.close();
      return;
    }
    dialog.classList.add("is-closing");
    setTimeout(() => {
      dialog.classList.remove("is-closing");
      dialog.close();
    }, 260);
  }
  [sheet, drawer].forEach((dialog) => {
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeDialog(dialog);
    });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeDialog(dialog);
    });
    dialog.addEventListener("close", () => {
      if (!sheet.open && !drawer.open) document.body.classList.remove("modal-open");
    });
  });

  function bumpFab() {
    if (!motion) return;
    fab.classList.remove("is-bumping");
    void fab.offsetWidth;
    fab.classList.add("is-bumping");
  }

  let toastTimer;
  function showToast(text) {
    // Dentro de un diálogo abierto el aviso debe vivir en él para verse encima.
    const host = [drawer, sheet].find((d) => d.open) || document.body;
    if (toast.parentNode !== host) host.append(toast);
    toast.textContent = text;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2200);
  }

  // --- Comanda ---
  const editing = new Set(); // renglones con la nota abierta
  // Lo que se mueve por un renglón nuevo o quitado se desliza a su lugar en vez de brincar.
  const partes = () => new Map([...[...linesEl.children].map((el) => [el.dataset.key, el]), ["datos", form], ["pie", comanda.querySelector(".comanda__pie")]]);
  function renderCart() {
    const viva = motion && comanda.offsetParent !== null;
    const antes = new Map();
    if (viva) partes().forEach((el, key) => el.offsetParent && antes.set(key, el.getBoundingClientRect().top));
    dibujaCart();
    if (!viva) return;
    const mueve = [];
    partes().forEach((el, key) => {
      if (!antes.has(key) || !el.offsetParent) return;
      const d = antes.get(key) - el.getBoundingClientRect().top;
      if (Math.abs(d) > 1) mueve.push([el, d]);
    });
    mueve.forEach(([el, d]) => el.animate({ transform: [`translateY(${d}px)`, "none"] }, { duration: 420, easing: "cubic-bezier(0.2, 0.85, 0.25, 1)" }));
  }
  function dibujaCart() {
    const count = cartCount();
    const total = cartTotal();
    const wasHidden = fab.hidden;
    fab.hidden = count === 0;
    if (wasHidden && !fab.hidden && motion) {
      fab.classList.remove("is-entering");
      void fab.offsetWidth;
      fab.classList.add("is-entering");
    }
    fabCount.textContent = String(count);
    rodillos(fabTotal, total);
    fab.setAttribute("aria-label", `Ver comanda: ${count} ${count === 1 ? "platillo" : "platillos"}, ${money(total)}`);
    rodillos(totalEl, total);
    emptyEl.hidden = count > 0;
    form.hidden = count === 0;
    linksEl.hidden = count === 0;
    comanda.classList.toggle("is-empty", count === 0);
    [comanda, lado].forEach((el) => el.classList.toggle("comanda-viva", count > 0));
    sendBtn.disabled = count === 0;
    linesEl.innerHTML = state.lines
      .map((line) => {
        const item = ITEMS.get(line.id);
        const fruit = (item.options || []).indexOf(FRUTA);
        const withFruit = fruit >= 0 && line.choices[fruit] === "Con fruta";
        const extra = describeChoices(line).filter((c) => c !== "Con fruta");
        const name = escapeHtml(item.name);
        return `<li class="renglon${line.key === recienKey ? " is-new" : ""}" data-key="${escapeHtml(line.key)}">
          <b class="renglon__cant">${line.qty}</b>
          <div class="renglon__que"><strong>${name}</strong>${extra.length ? `<span>${escapeHtml(extra.join(", "))}</span>` : ""}</div>
          <b class="renglon__importe">${money(lineTotal(line))}</b>
          <div class="renglon__ajustes">
            <div class="renglon__pasos">
              <button aria-label="Quitar uno de ${name}" data-step="-1" type="button">−</button><b class="renglon__n">${line.qty}</b>
              <button aria-label="Agregar uno más de ${name}" data-step="1" type="button">+</button>
            </div>
            ${fruit >= 0 ? `<button aria-pressed="${withFruit}" class="renglon__extra" data-fruit="${fruit}" type="button">${withFruit ? "Con fruta" : "+ Fruta"} <small>$15${line.qty > 1 ? " c/u" : ""}</small></button>` : ""}
            ${line.note || editing.has(line.key) ? "" : `<button class="renglon__extra" data-note type="button">+ Nota</button>`}
          </div>
          ${line.note || editing.has(line.key) ? `<input aria-label="Nota para ${name}" autocomplete="off" class="renglon__nota" maxlength="120" placeholder="Ej. sin cebolla, salsa aparte" type="text" value="${escapeHtml(line.note)}" />` : ""}
        </li>`;
      })
      .join("");
    // El renglón nuevo queda a la vista aunque la comanda ya sea larga.
    const fresh = linesEl.querySelector(".is-new");
    if (fresh) {
      const body = linesEl.parentElement;
      const gap = fresh.getBoundingClientRect().bottom - body.getBoundingClientRect().bottom;
      if (gap > 0) body.scrollTop += gap;
    }
    recienKey = null;
  }
  function changeQty(line, d) {
    line.qty = Math.min(30, line.qty + d);
    const name = ITEMS.get(line.id).name;
    if (line.qty > 0) {
      refresh(`${line.qty} de ${name}`);
      if (d > 0) bumpFab();
      return;
    }
    const li = [...linesEl.children].find((el) => el.dataset.key === line.key);
    state.lines = state.lines.filter((l) => l !== line);
    editing.delete(line.key);
    save();
    destello();
    renderControls();
    voz.textContent = `${name} quitado de tu comanda`;
    if (li && motion) {
      li.classList.add("is-leaving");
      setTimeout(renderCart, 160);
    } else renderCart();
  }
  // Después de volver a dibujar, el teclado se queda en el mismo botón.
  function keepFocus(key, selector) {
    const li = [...linesEl.children].find((el) => el.dataset.key === key);
    const el = li && li.querySelector(selector);
    if (el) el.focus({ preventScroll: true });
  }
  linesEl.addEventListener("click", (event) => {
    const btn = event.target.closest("button");
    if (!btn) return;
    const line = state.lines.find((l) => l.key === btn.closest(".renglon").dataset.key);
    if (!line) return;
    if (btn.dataset.step) {
      changeQty(line, Number(btn.dataset.step));
      keepFocus(line.key, `[data-step="${btn.dataset.step}"]`);
    } else if (btn.dataset.fruit) {
      const choices = [...line.choices];
      const i = Number(btn.dataset.fruit);
      choices[i] = choices[i] === "Con fruta" ? "Sin fruta" : "Con fruta";
      editLine(line, choices, line.note);
      keepFocus(lineKey(line.id, choices, line.note), "[data-fruit]");
    } else {
      editing.add(line.key);
      renderCart();
      keepFocus(line.key, ".renglon__nota");
    }
  });
  linesEl.addEventListener("input", (event) => {
    // Se guarda mientras escribes para que nunca se pierda al enviar.
    if (!event.target.matches(".renglon__nota")) return;
    const line = state.lines.find((l) => l.key === event.target.closest(".renglon").dataset.key);
    if (line) line.note = event.target.value.trim();
    save();
  });
  linesEl.addEventListener("change", (event) => {
    if (!event.target.matches(".renglon__nota")) return;
    const line = state.lines.find((l) => l.key === event.target.closest(".renglon").dataset.key);
    if (!line) return;
    editing.delete(line.key);
    // Espera a que termine el toque que sacó el cursor de la nota.
    setTimeout(() => state.lines.includes(line) && editLine(line, line.choices, line.note), 0);
  });
  linesEl.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.target.matches(".renglon__nota")) event.target.blur();
  });
  document.getElementById("cartClear").addEventListener("click", () => {
    state.lines = [];
    editing.clear();
    sentEl.hidden = true;
    refresh("Comanda vacía");
  });

  // En computadora la comanda está junto a la carta; en celular, dentro del cajón.
  function placeOrder() {
    if (ancha.matches && drawer.open) drawer.close();
    (ancha.matches ? lado : drawer).append(comanda);
    comanda.querySelector(ancha.matches ? ".comanda__cabeza" : ".comanda__pie").append(linksEl);
  }
  ancha.addEventListener("change", placeOrder);
  placeOrder();
  // En computadora el botón flotante solo sale cuando la comanda no está a la vista.
  new IntersectionObserver(([entry]) => {
    const near = ancha.matches && entry.isIntersecting;
    fab.classList.toggle("is-near", near);
    // El botón "Pedir ahora" se guarda mientras la comanda está a la vista, para no tapar su botón de enviar.
    raiz.classList.toggle("comanda-a-la-vista", near);
  }).observe(lado);

  function openDrawer() {
    sentEl.hidden = true;
    updateShift();
    if (ancha.matches) {
      document.getElementById("ordenar").scrollIntoView({ behavior: motion ? "smooth" : "auto" });
      return;
    }
    drawer.showModal();
    document.body.classList.add("modal-open");
  }
  fab.addEventListener("click", openDrawer);
  document.querySelectorAll("[data-open-cart]").forEach((btn) => btn.addEventListener("click", openDrawer));
  comanda.querySelector(".comanda__cerrar").addEventListener("click", () => closeDialog(drawer));
  document.getElementById("cartKeepShopping").addEventListener("click", () => closeDialog(drawer));

  // --- Datos de entrega ---
  function syncForm() {
    const data = new FormData(form);
    state.form = {
      nombre: data.get("nombre") || "",
      pago: data.get("pago") || "",
      notas: data.get("notas") || "",
    };
    save();
  }
  function restoreForm() {
    const f = state.form;
    if (f.nombre) form.elements.nombre.value = f.nombre;
    if (f.pago) form.elements.pago.value = f.pago;
    if (f.notas) form.elements.notas.value = f.notas;
  }
  form.addEventListener("input", syncForm);
  form.addEventListener("change", syncForm);

  // --- Turno disponible y mensaje de WhatsApp ---
  function updateShift() {
    if (typeof activeOrderConfig !== "function") return;
    const config = activeOrderConfig();
    const label = config === day ? "turno de día" : "turno de noche";
    shiftNote.textContent = `Se abre WhatsApp con tu pedido listo para el ${label}.`;
    turnoEl.innerHTML = `<b>Para recoger en el café.</b> Atiende el ${label}, ${config.label.replace(/ /g, "\u00a0")}`;
    if (sectionShift) sectionShift.textContent = `Ahora atiende el ${label} · ${config.label.replace(/ /g, "\u00a0")}`;
  }
  updateShift();
  setInterval(updateShift, 30000);

  function buildMessage() {
    const f = state.form;
    const lines = state.lines.map((line) => {
      const item = ITEMS.get(line.id);
      const extra = describeChoices(line);
      let text = `• ${line.qty} × ${item.name}${extra.length ? ` (${extra.join(", ")})` : ""} — ${money(lineTotal(line))}`;
      if (line.note) text += `\n   Nota: ${line.note}`;
      return text;
    });
    const parts = [
      "Hola, quiero hacer un pedido en Café Petropolys 🍽️",
      "",
      "*MI PEDIDO*",
      ...lines,
      "",
      `*Total estimado: ${money(cartTotal())} MXN*`,
      "",
      `*Nombre:* ${f.nombre.trim()}`,
      "*Entrega:* Paso a recogerlo",
    ];
    if (f.pago) parts.push(`*Pago:* ${f.pago}`);
    if (f.notas.trim()) parts.push(`*Notas:* ${f.notas.trim()}`);
    parts.push("", "Pedido armado desde la página web.");
    return parts.join("\n");
  }

  sendBtn.addEventListener("click", () => {
    syncForm();
    if (!state.form.nombre.trim()) {
      form.elements.nombre.focus();
      form.elements.nombre.closest(".field").classList.add("is-invalid");
      showToast("Escribe tu nombre para enviar el pedido");
      return;
    }
    const config = activeOrderConfig();
    const url = `https://wa.me/52${config.phone}?text=${encodeURIComponent(buildMessage())}`;
    const win = window.open(url, "_blank");
    if (win) win.opener = null;
    else window.location.href = url;
    sentEl.hidden = false;
    sentEl.scrollIntoView({ block: "nearest", behavior: motion ? "smooth" : "auto" });
  });
  form.addEventListener("input", (event) => {
    const field = event.target.closest(".field");
    if (field) field.classList.remove("is-invalid");
    toast.classList.remove("is-visible");
  });
  form.addEventListener("submit", (event) => event.preventDefault());

  // --- Inicio ---
  restoreForm();
  syncForm();
  selectTab(activeCat, false, false);
  renderCart();
  // Cuánto se acerca un valor a su meta en este cuadro; depende del tiempo, no de los Hz de la pantalla.
  const acerca = (ms, tau) => 1 - Math.exp(-Math.min(Math.max(ms, 1), 50) / tau);
  // La luz del renglón persigue al cursor con un poco de inercia.
  if (motion && matchMedia("(hover: hover)").matches) {
    let row = null;
    let raf = 0;
    const luz = { x: 0, y: 0, tx: 0, ty: 0 };
    let antes = 0;
    const paso = (ahora) => {
      const k = acerca(ahora - antes, 75);
      antes = ahora;
      luz.x += (luz.tx - luz.x) * k;
      luz.y += (luz.ty - luz.y) * k;
      if (row) {
        row.style.setProperty("--lx", `${luz.x.toFixed(1)}px`);
        row.style.setProperty("--ly", `${luz.y.toFixed(1)}px`);
      }
      raf = row && Math.abs(luz.tx - luz.x) + Math.abs(luz.ty - luz.y) > 0.4 ? requestAnimationFrame(paso) : 0;
    };
    panelEl.addEventListener("pointermove", (event) => {
      const now = event.target.closest(".fila");
      if (!now) {
        row = null;
        return;
      }
      const box = now.getBoundingClientRect();
      luz.tx = event.clientX - box.left;
      luz.ty = event.clientY - box.top;
      if (now !== row) {
        row = now;
        luz.x = luz.tx;
        luz.y = luz.ty;
      }
      if (!raf) {
        antes = performance.now();
        raf = requestAnimationFrame(paso);
      }
    });
    panelEl.addEventListener("pointerleave", () => (row = null));
  }
  new ResizeObserver(movePill).observe(tabsEl);

  const seccion = document.getElementById("ordenar");
  const tope = (n) => Math.min(1, Math.max(0, n));
  // La barra de categorías se vuelve sólida solo cuando se pega arriba.
  const mesa = seccion.querySelector(".cm-mesa");
  const barra = seccion.querySelector(".cm-barra");
  const pegada = () => {
    const top = getComputedStyle(barra).display === "contents" ? tabsEl.getBoundingClientRect().top : mesa.getBoundingClientRect().top;
    seccion.classList.toggle("barra-pegada", top <= document.querySelector(".site-header").offsetHeight + 1);
  };
  if (!motion) {
    window.addEventListener("scroll", pegada, { passive: true });
    pegada();
  } else {
    const cuerpo = seccion.querySelector(".cm-cuerpo");
    const horizonte = seccion.querySelector(".horizonte");
    // El horizonte se enciende según cuánto ha entrado la sección. La entrada 3D del menú ocurre
    // una sola vez, avanza con el scroll y, si te detienes a la mitad, termina de acomodarse sola.
    const luz = { va: 0, meta: 0 };
    const giro = { va: 0, meta: 0, listo: false };
    let raf = 0;
    let antes = 0;
    let quieto;
    const inclina = () => {
      const f = giro.va * (2 - giro.va) * 0.5 + giro.va * 0.5;
      const cel = innerWidth <= 720;
      cuerpo.style.transform = `perspective(${cel ? 900 : 1300}px) translate3d(0, ${((1 - f) * (cel ? 90 : 130)).toFixed(2)}px, 0) rotateX(${((1 - f) * (cel ? 34 : 42)).toFixed(2)}deg) scale(${(0.84 + 0.16 * f).toFixed(4)})`;
      cuerpo.style.opacity = tope(giro.va * 3.6).toFixed(3);
    };
    const enciende = () => {
      const f = luz.va * luz.va * (3 - 2 * luz.va);
      horizonte.style.opacity = f.toFixed(3);
      horizonte.style.transform = `translate3d(0, ${((1 - f) * 110).toFixed(1)}px, 0) scale(${(1.1 - 0.1 * f).toFixed(4)})`;
    };
    const paso = (ahora) => {
      const ms = ahora - antes;
      antes = ahora;
      luz.va += (luz.meta - luz.va) * acerca(ms, 130);
      enciende();
      if (!giro.listo) {
        giro.va += (giro.meta - giro.va) * acerca(ms, 230);
        if (giro.va > 0.997) {
          giro.listo = true;
          cuerpo.style.cssText = "";
        } else inclina();
      }
      const falta = Math.abs(luz.meta - luz.va) > 0.002 || (!giro.listo && giro.meta - giro.va > 0.0005);
      raf = falta ? requestAnimationFrame(paso) : 0;
    };
    const sigue = () => {
      if (raf) return;
      antes = performance.now();
      raf = requestAnimationFrame(paso);
    };
    const mide = () => {
      pegada();
      luz.meta = tope((innerHeight - seccion.getBoundingClientRect().top) / (innerHeight * 0.8));
      if (!giro.listo) {
        giro.meta = Math.max(giro.meta, tope((innerHeight - mesa.getBoundingClientRect().top - 40) / (innerHeight * 0.5)));
        clearTimeout(quieto);
        if (giro.meta > 0.04) quieto = setTimeout(() => {
          giro.meta = 1;
          sigue();
        }, 170);
      }
      sigue();
    };
    cuerpo.style.willChange = "transform, opacity";
    cuerpo.style.transformOrigin = "50% 180px";
    inclina();
    enciende();
    seccion.classList.add("por-entrar");
    // Fuera de la sección nada trabaja: ni el cálculo del scroll ni las luces que se repiten.
    new IntersectionObserver(
      ([entry]) => {
        seccion.classList.toggle("en-vista", entry.isIntersecting);
        window[entry.isIntersecting ? "addEventListener" : "removeEventListener"]("scroll", mide, { passive: true });
        if (entry.isIntersecting) mide();
      },
      { rootMargin: "15% 0px" },
    ).observe(seccion);
    window.addEventListener("resize", mide);
    // El título entra la primera vez que se ve; después ya se queda quieto.
    const alVer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        alVer.disconnect();
        seccion.classList.replace("por-entrar", "entra");
        seccion.querySelector("h2 em").addEventListener("animationend", (event) => {
          if (event.animationName === "barrido" && !event.pseudoElement) seccion.classList.remove("entra");
        });
      },
      { threshold: 0.45 },
    );
    alVer.observe(seccion.querySelector(".order-online__head h2"));

    // --- Comanda en 3D: se inclina hacia el cursor (máx. 4.5°) y la luz la acompaña ---
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      const MAX = 4.5;
      const brillo = comanda.querySelector(".comanda__luz i");
      const reflejo = lado.querySelector(".riel__cursor");
      const v = { x: 0, y: 0, rx: 0, ry: 0 };
      const m = { x: 0, y: 0, rx: 0, ry: 0 };
      let caja = null;
      let id = 0;
      let t0 = 0;
      const cuadro = (ahora) => {
        const ms = ahora - t0;
        t0 = ahora;
        const k = acerca(ms, 110);
        const kl = acerca(ms, 60);
        v.rx += (m.rx - v.rx) * k;
        v.ry += (m.ry - v.ry) * k;
        v.x += (m.x - v.x) * kl;
        v.y += (m.y - v.y) * kl;
        const falta = Math.abs(m.rx - v.rx) + Math.abs(m.ry - v.ry) > 0.01 || Math.abs(m.x - v.x) + Math.abs(m.y - v.y) > 0.5;
        if (!falta && !caja) {
          lado.style.transform = "";
          lado.style.willChange = "";
          id = 0;
          return;
        }
        lado.style.transform = `perspective(1100px) rotateX(${v.rx.toFixed(3)}deg) rotateY(${v.ry.toFixed(3)}deg)`;
        brillo.style.transform = `translate3d(${v.x.toFixed(1)}px, ${v.y.toFixed(1)}px, 0)`;
        reflejo.style.transform = `translate3d(${v.x.toFixed(1)}px, 0, 0)`;
        id = falta ? requestAnimationFrame(cuadro) : 0;
      };
      const mueve = () => {
        if (id) return;
        t0 = performance.now();
        id = requestAnimationFrame(cuadro);
      };
      const suelta = () => {
        caja = null;
        m.rx = m.ry = 0;
        lado.classList.remove("con-luz");
        mueve();
      };
      // Al escribir se queda plana, para no estorbar.
      const escribe = () => lado.contains(document.activeElement) && document.activeElement.matches("input, textarea, select");
      lado.addEventListener("pointermove", (event) => {
        if (!giro.listo || escribe()) {
          if (caja) suelta();
          return;
        }
        if (!caja) {
          caja = lado.getBoundingClientRect();
          v.x = m.x = event.clientX - caja.left;
          v.y = m.y = event.clientY - caja.top;
          lado.style.willChange = "transform";
          lado.classList.add("con-luz");
        }
        const px = tope((event.clientX - caja.left) / caja.width);
        const py = tope((event.clientY - caja.top) / lado.offsetHeight);
        m.ry = (px - 0.5) * 2 * MAX;
        m.rx = (0.5 - py) * 2 * MAX;
        m.x = event.clientX - caja.left;
        m.y = event.clientY - caja.top;
        mueve();
      });
      lado.addEventListener("pointerleave", suelta);
      lado.addEventListener("focusin", () => escribe() && caja && suelta());
      window.addEventListener("scroll", () => caja && suelta(), { passive: true });
    }
  }

  // Permite abrir una categoría desde enlaces como <a data-menu-cat="bebidas">.
  document.querySelectorAll("[data-menu-cat]").forEach((link) =>
    link.addEventListener("click", () => {
      buscar.value = "";
      selectTab(link.dataset.menuCat);
    }),
  );
})();
