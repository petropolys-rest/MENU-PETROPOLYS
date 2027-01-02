"use strict";

// ---------------------------------------------------------------------------
// Pedido en línea en computadora y tableta: los platillos van en tarjetas y lo que
// eliges cae en la bolsa (bolsa.js). Se manda como mensaje de WhatsApp al turno
// disponible (usa activeOrderConfig() de script.js). La carta está en menu.js.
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
  const lado = document.getElementById("bolsaLado");
  const turnoEl = document.getElementById("comandaTurno");
  const voz = document.getElementById("comandaVoz");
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
  // Resortes: los mismos de pedido.css, para lo que se anima desde aquí.
  const conLinear = window.CSS && CSS.supports("animation-timing-function", "linear(0, 1)");
  const RESORTE = conLinear ? "linear(0, 0.073, 0.239, 0.434, 0.62, 0.775, 0.893, 0.973, 1.022, 1.047, 1.054, 1.051, 1.043, 1.032, 1.022, 1.013, 1.007, 1.002, 0.999, 0.998, 0.997, 0.997, 0.998, 0.998, 0.999, 0.999, 1)" : "cubic-bezier(0.3, 1.3, 0.5, 1)";
  const REBOTE = conLinear ? "linear(0, 0.121, 0.401, 0.724, 1.002, 1.188, 1.269, 1.262, 1.198, 1.11, 1.027, 0.965, 0.932, 0.925, 0.937, 0.96, 0.984, 1.004, 1.016, 1.021, 1.019, 1.014, 1.007, 1.001, 0.997, 0.995, 0.994, 0.996, 0.997, 0.999, 1.001, 1.001, 1)" : "cubic-bezier(0.3, 1.9, 0.5, 1)";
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
    renderCart();
    renderControls();
    if (text) voz.textContent = text;
  }
  // origen: el botón que se tocó; de ahí sale el icono.
  function addLine(id, choices, qty, note, origen) {
    const key = lineKey(id, choices, note);
    const existing = state.lines.find((line) => line.key === key);
    if (existing) existing.qty += qty;
    else state.lines.push({ key, id, choices, qty, note: note.trim() });
    for (let i = 0; i < Math.min(qty, 5); i++) Bolsa.mete(key, Bolsa.icono(id, choices), origen, i * 0.13);
    sentEl.hidden = true;
    refresh(`${ITEMS.get(id).name} agregado a tu bolsa`);
    confirma(origen);
    bumpFab();
  }
  // Cambia la fruta o la nota de un renglón; si queda igual a otro, se juntan.
  function editLine(line, choices, note) {
    const key = lineKey(line.id, choices, note);
    Bolsa.renombra(line.key, key);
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
  let activeCat = MENU[0].id;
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

  // Cada platillo es una tarjeta.
  const MAS = '<svg aria-hidden="true" viewBox="0 0 16 16"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8"/></svg>';
  const LISTO = '<svg aria-hidden="true" viewBox="0 0 16 16"><path d="m3.500 8.400 3 3 6-6.600" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg>';
  function tarjeta(item, index) {
    const grupo = item.options && item.options[0];
    const opciones = grupo && grupo.values.length > 1 && !/^Sin /.test(grupo.values[0].label)
      ? `<p class="dish__opts">${escapeHtml(grupo.values.slice(0, 4).map((v) => v.label).join(" · "))}${grupo.values.length > 4 ? " …" : ""}</p>`
      : "";
    return `<article class="dish" data-id="${item.id}" style="--i:${index}">
      <span aria-hidden="true" class="dish__badge"></span>
      <div class="dish__body">
        ${item.tag ? `<span class="dish__tag">${escapeHtml(item.tag)}</span>` : ""}
        <h4>${escapeHtml(item.name)}</h4>
        ${item.desc ? `<p class="dish__desc">${escapeHtml(item.desc)}</p>` : ""}
        ${opciones}
      </div>
      <div class="dish__foot">
        <span class="dish__price">${money(item.price)}</span>
        <button aria-label="Agregar ${escapeHtml(item.name)} a la bolsa" class="dish__add" data-add="${item.id}" type="button">
          <span class="dish__add-label">${item.options ? "Elegir" : "Agregar"}</span><span class="dish__add-icon">${MAS}</span>
        </button>
      </div>
    </article>`;
  }
  const titulo = (text) => `<h3 class="menu-panel__title">${escapeHtml(text)}</h3>`;
  const lista = (items, desde = 0) => `<div class="dish-grid">${items.map((item, i) => tarjeta(item, desde + i)).join("")}</div>`;
  function enter(animate) {
    renderControls();
    if (!motion || !animate) return;
    panelEl.classList.remove("is-entering");
    void panelEl.offsetWidth;
    panelEl.classList.add("is-entering");
  }
  function renderPanel(animate) {
    const cat = MENU.find((c) => c.id === activeCat);
    const nota = cat.notaTarjetas || cat.note;
    let n = 0;
    panelEl.setAttribute("aria-labelledby", `tab-${cat.id}`);
    panelEl.innerHTML =
      (nota ? `<p class="menu-panel__note">${escapeHtml(nota)}</p>` : "") +
      cat.sections
        .map((s) => {
          const html = `<div class="menu-panel__section">${s.title ? titulo(s.title) : ""}${s.note ? `<p class="menu-panel__note menu-panel__note--small">${escapeHtml(s.note)}</p>` : ""}${lista(s.items, n)}</div>`;
          n += s.items.length;
          return html;
        })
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
      label: cat.label,
      items: cat.sections.flatMap((s) => s.items).filter((item) => words.every((w) => haystack.get(item.id).includes(w))),
    })).filter((g) => g.items.length);
    const n = groups.reduce((sum, g) => sum + g.items.length, 0);
    panelEl.removeAttribute("aria-labelledby");
    panelEl.innerHTML = n
      ? groups.map((g) => `<div class="menu-panel__section">${titulo(g.label)}${lista(g.items)}</div>`).join("")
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
  function selectTab(id, focus = false, scroll = true) {
    activeCat = id;
    markTabs(id);
    const tab = tabsEl.querySelector(`[data-cat="${id}"]`);
    if (focus) tab.focus({ preventScroll: true });
    if (scroll) tabsEl.scrollTo({ left: tab.offsetLeft - (tabsEl.clientWidth - tab.offsetWidth) / 2, behavior: motion ? "smooth" : "auto" });
    renderPanel(scroll);
  }
  function chooseTab(id, focus) {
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

  // --- Tarjetas: las que ya llevas se marcan con cuántas van ---
  function renderControls() {
    panelEl.querySelectorAll(".dish").forEach((card) => {
      const n = linesOf(card.dataset.id).reduce((sum, line) => sum + line.qty, 0);
      const badge = card.querySelector(".dish__badge");
      if (n) badge.textContent = `${n} en tu bolsa`;
      card.classList.toggle("is-in-cart", n > 0);
    });
  }
  // La palomita del botón al agregar.
  function confirma(btn) {
    if (!btn || !btn.isConnected || !btn.matches(".dish__add")) return;
    const icono = btn.querySelector(".dish__add-icon");
    btn.classList.add("is-added");
    icono.innerHTML = LISTO;
    clearTimeout(btn.listo);
    btn.listo = setTimeout(() => {
      btn.classList.remove("is-added");
      icono.innerHTML = MAS;
    }, 1300);
  }
  panelEl.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-add]");
    if (!btn) return;
    const item = ITEMS.get(btn.dataset.add);
    if (item.options) openSheet(item, btn);
    else addLine(item.id, [], 1, "", btn);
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
    sheetTrigger = trigger.closest(".cm-pedir") || trigger;
    sheet.querySelector(".item-sheet__cat").textContent = item.category;
    sheet.querySelector("#itemSheetTitle").textContent = item.name;
    const desc = sheet.querySelector(".item-sheet__desc");
    desc.textContent = item.desc || "";
    desc.hidden = !item.desc;
    sheetGroups.innerHTML = item.options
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
    const args = [sheetItem.id, sheetChoices(), Number(sheetQty.textContent), sheetForm.elements.nota.value, sheetTrigger.isConnected ? sheetTrigger : null];
    closeDialog(sheet, () => addLine(...args)); // primero se cierra, para que se vea caer en la bolsa
  });
  sheet.querySelector(".item-sheet__close").addEventListener("click", () => closeDialog(sheet));

  // Cierre con animación para los dos diálogos del pedido.
  function closeDialog(dialog, despues) {
    if (!dialog.open) return;
    if (!motion) {
      dialog.close();
      if (despues) despues();
      return;
    }
    dialog.classList.add("is-closing");
    setTimeout(() => {
      dialog.classList.remove("is-closing");
      dialog.close();
      if (despues) despues();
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

  // --- La bolsa: cuántos van y cuánto suma. Al tocarla se abre "Tu pedido" ---
  const editing = new Set(); // renglones con la nota abierta
  const cuantosEl = document.getElementById("bolsaCuantos");
  const estadoEl = document.getElementById("bolsaEstado");
  const montoEl = document.getElementById("bolsaMonto");
  const avanceEl = lado.querySelector(".bl-avance");
  const pedirBtn = document.getElementById("bolsaPedir");
  const verBtn = document.getElementById("bolsaVer"); // abre la misma hoja, para revisar sin mandar nada
  const escena = lado.querySelector(".bl-bolsa");
  Bolsa.conecta(() => state.lines);
  function renderCart() {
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
    [fabTotal, totalEl, montoEl].forEach((el) => rodillos(el, total));
    fab.setAttribute("aria-label", `Ver tu bolsa: ${count} ${count === 1 ? "platillo" : "platillos"}, ${money(total)}`);
    if (cuantosEl.textContent !== String(count)) {
      cuantosEl.textContent = String(count);
      if (motion) cuantosEl.animate({ transform: ["scale(1.45)", "none"] }, { duration: 420, easing: REBOTE });
    }
    avanceEl.style.strokeDashoffset = 100 - Math.min(100, count * 10);
    estadoEl.textContent = count ? `${count} en tu bolsa` : "Tu bolsa está vacía";
    lado.classList.toggle("is-con", count > 0);
    pedirBtn.disabled = verBtn.disabled = count === 0;
    drawer.classList.toggle("is-vacia", count === 0);
    if (drawer.open) pintaPedido();
    preparaEnvio();
  }
  function pintaPedido() {
    linesEl.innerHTML = state.lines
      .map((line) => {
        const item = ITEMS.get(line.id);
        const fruit = (item.options || []).indexOf(FRUTA);
        const withFruit = fruit >= 0 && line.choices[fruit] === "Con fruta";
        const extra = describeChoices(line).filter((c) => c !== "Con fruta");
        const name = escapeHtml(item.name);
        const conNota = line.note || editing.has(line.key);
        return `<li class="bl-renglon" data-key="${escapeHtml(line.key)}">
          <div class="bl-renglon__que"><strong>${name}</strong>${extra.length ? `<span>${escapeHtml(extra.join(", "))}</span>` : ""}</div>
          <b class="bl-renglon__importe">${money(lineTotal(line))}</b>
          <div class="bl-renglon__pie">
            <div class="bl-pasos"><button aria-label="Quitar uno de ${name}" data-step="-1" type="button">−</button><b>${line.qty}</b><button aria-label="Agregar uno más de ${name}" data-step="1" type="button">+</button></div>
            ${fruit >= 0 ? `<button aria-pressed="${withFruit}" class="bl-chip" data-fruit="${fruit}" type="button">${withFruit ? "Con fruta" : "+ Fruta"} $15${line.qty > 1 ? " c/u" : ""}</button>` : ""}
            ${conNota ? "" : '<button class="bl-chip" data-note type="button">+ Nota</button>'}
          </div>
          ${conNota ? `<input aria-label="Nota para ${name}" autocomplete="off" maxlength="120" placeholder="Ej. sin cebolla, salsa aparte" type="text" value="${escapeHtml(line.note)}" />` : ""}
        </li>`;
      })
      .join("");
  }
  // origen: el botón − o +. Sin él (desde "Tu pedido") la bolsa se acomoda sola al cerrar la hoja.
  function changeQty(line, d, origen) {
    const antes = line.qty;
    line.qty = Math.min(30, line.qty + d);
    const name = ITEMS.get(line.id).name;
    if (line.qty <= 0) {
      state.lines = state.lines.filter((l) => l !== line);
      editing.delete(line.key);
    }
    if (origen && line.qty > antes) Bolsa.mete(line.key, Bolsa.icono(line.id, line.choices), origen);
    if (origen && line.qty < antes) Bolsa.saca(line.key, origen);
    refresh(line.qty > 0 ? `${line.qty} de ${name}` : `${name} quitado de tu bolsa`);
    if (d > 0) bumpFab();
  }
  // Después de volver a dibujar, el teclado se queda en el mismo botón.
  function keepFocus(key, selector) {
    const li = [...linesEl.children].find((el) => el.dataset.key === key);
    const el = li && li.querySelector(selector);
    if (el) el.focus({ preventScroll: true });
  }
  const lineOf = (el) => state.lines.find((l) => l.key === el.closest(".bl-renglon").dataset.key);
  linesEl.addEventListener("click", (event) => {
    const btn = event.target.closest("button");
    const line = btn && lineOf(btn);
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
      pintaPedido();
      keepFocus(line.key, "input");
    }
  });
  linesEl.addEventListener("input", (event) => {
    // Se guarda mientras escribes para que nunca se pierda al enviar.
    const line = lineOf(event.target);
    if (line) line.note = event.target.value.trim();
    save();
    preparaEnvio();
  });
  linesEl.addEventListener("change", (event) => {
    const line = lineOf(event.target);
    if (!line) return;
    editing.delete(line.key);
    // Espera a que termine el toque que sacó el cursor de la nota.
    setTimeout(() => state.lines.includes(line) && editLine(line, line.choices, line.note), 0);
  });
  linesEl.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.target.matches("input")) event.target.blur();
  });
  document.getElementById("cartClear").addEventListener("click", () => {
    state.lines = [];
    editing.clear();
    sentEl.hidden = true;
    refresh("Bolsa vacía");
    closeDialog(drawer);
  });
  function openDrawer() {
    if (!cartCount()) {
      // En celular la bolsa vacía se asoma: al tocarla, dice qué hacer.
      if (innerWidth < 1000) {
        Bolsa.aligera();
        showToast("Tu bolsa está vacía. Agrega un platillo con su botón +");
      }
      return;
    }
    sentEl.hidden = true;
    updateShift();
    pintaPedido();
    preparaEnvio();
    drawer.showModal();
    document.body.classList.add("modal-open");
  }
  drawer.addEventListener("close", () => Bolsa.sincroniza());
  [fab, pedirBtn, verBtn, escena].forEach((el) => el.addEventListener("click", openDrawer));
  // "Pedir por WhatsApp" lleva directo a lo que falta: el nombre.
  pedirBtn.addEventListener("click", () => {
    const nombre = form.elements.nombre;
    if (drawer.open && !nombre.value.trim()) nombre.focus();
  });
  document.querySelectorAll("[data-open-cart]").forEach((btn) => btn.addEventListener("click", openDrawer));
  document.getElementById("cartKeepShopping").addEventListener("click", () => closeDialog(drawer));
  drawer.querySelector(".bl-cerrar").addEventListener("click", () => closeDialog(drawer));
  // El botón flotante y el de WhatsApp se guardan mientras la bolsa está a la vista.
  new IntersectionObserver(
    ([entry]) => {
      fab.classList.toggle("is-near", entry.isIntersecting);
      raiz.classList.toggle("comanda-a-la-vista", entry.isIntersecting);
    },
    { rootMargin: "-25% 0px -15%" },
  ).observe(document.querySelector("#ordenar .cm-mesa"));

  // --- Datos de entrega ---
  function syncForm() {
    const data = new FormData(form);
    state.form = {
      nombre: data.get("nombre") || "",
      pago: data.get("pago") || "",
      notas: data.get("notas") || "",
    };
    save();
    preparaEnvio();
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
    shiftNote.textContent = `Se abre WhatsApp con tu pedido escrito para el ${label}. Se manda cuando tocas enviar.`;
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

  const preparaEnvio = () => {
    const config = typeof activeOrderConfig === "function" ? activeOrderConfig() : { phone: "9992249678" };
    // Sin nombre, el enlace no lleva a ningún lado: al tocarlo se pide el nombre.
    if (state.form.nombre.trim()) sendBtn.href = `https://wa.me/52${config.phone}?text=${encodeURIComponent(buildMessage())}`;
    else sendBtn.removeAttribute("href");
  };
  sendBtn.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !sendBtn.hasAttribute("href")) sendBtn.click();
  });
  sendBtn.addEventListener("click", (event) => {
    syncForm(); // también revisa qué turno atiende en este momento
    if (!state.form.nombre.trim()) {
      event.preventDefault();
      form.elements.nombre.focus();
      form.elements.nombre.closest(".field").classList.add("is-invalid");
      showToast("Escribe tu nombre para enviar el pedido");
      return;
    }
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
  if (!motion || !seccion.querySelector(".horizonte")) {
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

  }

  // Permite abrir una categoría desde enlaces como <a data-menu-cat="bebidas">.
  document.querySelectorAll("[data-menu-cat]").forEach((link) =>
    link.addEventListener("click", () => {
      buscar.value = "";
      selectTab(link.dataset.menuCat);
    }),
  );
})();
