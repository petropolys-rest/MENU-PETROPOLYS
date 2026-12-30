"use strict";

// Catálogo de productos para llevar, sin precios. Los datos viven en assets/catalogo-web/productos.json.
(() => {
  const RUTA = "assets/catalogo-web/";
  const dialogo = document.getElementById("catalogo");
  if (!dialogo) return;
  const cuerpo = dialogo.querySelector(".ct-cuerpo");
  const panel = document.getElementById("ctPanel");
  const buscador = document.getElementById("ctBuscar");
  const aviso = document.getElementById("ctAviso");
  const titulo = document.getElementById("ctTitulo");
  const tabs = [...dialogo.querySelectorAll(".ct-tab")];
  const llano = (s) =>
    s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const crea = (tag, clase, texto) => {
    const el = document.createElement(tag);
    if (clase) el.className = clase;
    if (texto) el.textContent = texto;
    return el;
  };
  // «Nutella Nutella» no: si el producto se llama igual que la marca, va una sola vez.
  const marcaDe = (p) => (p.marca && !llano(p.nombre).startsWith(llano(p.marca)) ? p.marca : "");
  const completo = (p) => [marcaDe(p), p.nombre].filter(Boolean).join(" ");
  const cuantos = (n) => (n === 1 ? "1 producto" : `${n} productos`);

  // Los primeros de cada categoría se bajan al abrir el catálogo y se quedan en memoria:
  // así al cambiar de pestaña ya están y no se ve un hueco en blanco.
  const PRIMEROS = 8;
  let guardadas = null;
  function adelanta(lista) {
    guardadas ||= tabs.flatMap((t) =>
      lista
        .filter((p) => p.categoria === t.dataset.cat)
        .slice(0, PRIMEROS)
        .map((p) => {
          const img = new Image();
          img.src = p.imagen;
          img.decode().catch(() => {});
          return img;
        }),
    );
  }

  let datos = null;
  let categoria = tabs[0].dataset.cat;
  let origen = null;
  let elegido = null;
  let altura = 0;

  function carga() {
    datos ||= fetch(`${RUTA}productos.json?v=20261230b`)
      .then((r) => {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .then((lista) =>
        lista.map((p) => ({ ...p, busca: llano([p.marca, p.nombre, p.presentacion, p.categoria].join(" ")) })),
      )
      .catch((error) => {
        datos = null;
        throw error;
      });
    return datos;
  }

  function tarjeta(p, n) {
    const li = crea("li", "ct-item");
    li.id = `ct-${p.id}`;
    li.style.setProperty("--n", n);
    const nombre = completo(p);
    const marca = marcaDe(p);
    const foto = crea("span", "ct-foto");
    const img = crea("img");
    Object.assign(img, { alt: nombre, width: 480, height: 600, decoding: n < PRIMEROS ? "sync" : "async", loading: n < PRIMEROS ? "eager" : "lazy" });
    img.src = p.imagen;
    foto.append(img);
    li.append(foto);
    if (marca) li.append(crea("p", "ct-marca", marca));
    li.append(crea("h4", "", p.nombre));
    if (p.presentacion) li.append(crea("p", "ct-pres", p.presentacion));
    return li;
  }
  function grupo(nombre, lista) {
    const seccion = crea("section", "ct-grupo");
    const cabeza = crea("div", "ct-cabeza");
    cabeza.append(crea("h3", "", nombre), crea("p", "", cuantos(lista.length)));
    const ul = crea("ul", "ct-rejilla");
    ul.append(...lista.map(tarjeta));
    seccion.append(cabeza, ul);
    return seccion;
  }

  function marcaTabs(activa) {
    tabs.forEach((tab, i) => {
      const si = tab.dataset.cat === activa;
      tab.setAttribute("aria-selected", si);
      tab.tabIndex = si || (!activa && i === 0) ? 0 : -1;
      if (si) {
        const fila = tab.parentElement;
        fila.scrollTo({ left: tab.offsetLeft - (fila.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
      }
    });
  }

  let vuelta = 0;
  async function pinta() {
    const esta = ++vuelta;
    let lista;
    try {
      lista = await carga();
    } catch {
      if (esta !== vuelta) return;
      const caja = crea("div", "ct-nada");
      caja.append(
        crea("h3", "", "El catálogo no cargó"),
        crea("p", "", "Revisa tu internet y vuelve a abrirlo."),
      );
      panel.replaceChildren(caja);
      return;
    }
    if (esta !== vuelta) return;
    adelanta(lista);
    const palabras = llano(buscador.value).split(" ").filter(Boolean);
    const buscando = palabras.length > 0;
    marcaTabs(buscando ? null : categoria);
    if (buscando) panel.removeAttribute("aria-labelledby");
    else panel.setAttribute("aria-labelledby", tabs.find((t) => t.dataset.cat === categoria).id);
    const quedan = buscando
      ? lista.filter((p) => palabras.every((w) => p.busca.includes(w)))
      : lista.filter((p) => p.categoria === categoria);
    const grupos = tabs
      .map((t) => [t.dataset.cat, quedan.filter((p) => p.categoria === t.dataset.cat)])
      .filter(([, g]) => g.length)
      .map(([nombre, g]) => grupo(nombre, g));
    if (!grupos.length) {
      const texto = buscador.value.trim();
      const caja = crea("div", "ct-nada");
      caja.append(
        crea("h3", "", `No encontramos “${texto}”`),
        crea("p", "", "Prueba con la marca o con otra palabra."),
      );
      grupos.push(caja);
    }
    panel.classList.toggle("ct-entra", !buscando);
    panel.replaceChildren(...grupos);
    cuerpo.scrollTop = 0;
    aviso.textContent = buscando ? `${cuantos(quedan.length)} para “${buscador.value.trim()}”` : "";
    if (elegido) {
      const li = document.getElementById(`ct-${elegido}`);
      elegido = null;
      if (li) {
        li.classList.add("es-elegido");
        li.scrollIntoView({ block: "center" });
        setTimeout(() => li.classList.remove("es-elegido"), 3200);
      }
    }
  }

  // --- Abrir y cerrar (el botón «atrás» del celular también lo cierra) ---
  function abre(boton) {
    origen = boton;
    categoria = boton.dataset.catalogo || tabs[0].dataset.cat;
    elegido = boton.dataset.producto || null;
    buscador.value = "";
    altura = window.scrollY;
    dialogo.showModal();
    titulo.focus({ preventScroll: true });
    document.body.classList.add("modal-open");
    history.pushState({ catalogo: true }, "");
    pinta();
  }
  document.querySelectorAll("[data-catalogo]").forEach((boton) =>
    boton.addEventListener("click", () => abre(boton)),
  );
  dialogo.querySelector(".ct-cerrar").addEventListener("click", () => dialogo.close());
  dialogo.addEventListener("close", () => {
    document.body.classList.remove("modal-open");
    if (history.state?.catalogo) history.back();
    origen?.focus({ preventScroll: true });
    window.scrollTo({ top: altura, behavior: "instant" });
  });
  window.addEventListener("popstate", () => {
    if (dialogo.open) dialogo.close();
  });

  // --- Pestañas y buscador ---
  function elige(tab, foco) {
    categoria = tab.dataset.cat;
    buscador.value = "";
    if (foco) tab.focus({ preventScroll: true });
    pinta();
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => elige(tab));
    tab.addEventListener("keydown", (e) => {
      const a = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (a === undefined) return;
      e.preventDefault();
      elige(tabs[(a + tabs.length) % tabs.length], true);
    });
  });
  buscador.addEventListener("input", pinta);
  buscador.addEventListener("keydown", (e) => {
    if (e.key === "Enter") buscador.blur();
  });

  // Los datos se piden cuando la sección se acerca, para que abra al instante.
  const seccion = document.getElementById("productos");
  new IntersectionObserver(
    ([entrada], ojo) => {
      if (!entrada.isIntersecting) return;
      ojo.disconnect();
      carga().catch(() => {});
    },
    { rootMargin: "600px" },
  ).observe(seccion);
})();
