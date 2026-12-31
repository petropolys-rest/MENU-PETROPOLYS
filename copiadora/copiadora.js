"use strict";
// Cotizador: cuenta las páginas en el equipo del cliente, suma, y deja listo el mensaje de WhatsApp.
{
  const $ = (id) => document.getElementById(id);
  const pesos = (n) => `$${n.toLocaleString("es-MX")}`;
  const crea = (tag, clase, texto) => {
    const el = document.createElement(tag);
    if (clase) el.className = clase;
    if (texto != null) el.textContent = texto;
    return el;
  };
  const cuantas = (n, una, varias) => `${n} ${n === 1 ? una : varias}`;
  const { precios, whatsapp, cuenta, horario, cerrados } = NEGOCIO;

  /* ---------- Abierto o cerrado, con la hora de Mérida ---------- */
  const hora = (h) => `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`;
  function ahora() {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Merida", hourCycle: "h23",
        year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
      }).formatToParts(new Date()).map((x) => [x.type, x.value]),
    );
    return { fecha: new Date(Date.UTC(+p.year, p.month - 1, +p.day)), h: +p.hour + p.minute / 60 };
  }
  function estado() {
    const { fecha, h } = ahora();
    const hoy = cerrados.includes(fecha.toISOString().slice(0, 10)) ? null : horario[fecha.getUTCDay()];
    return hoy && h >= hoy[0] && h < hoy[1] ? `Abierto hasta las ${hora(hoy[1])}` : null;
  }
  function pintaEstado() {
    const abierto = estado();
    $("abierto").hidden = false;
    $("abierto").lastElementChild.textContent = abierto || "Pedidos por WhatsApp";
    $("cuando").textContent = abierto
      ? "Te avisamos por WhatsApp cuando tu pedido esté listo. Lo recoges en la Calle 70 #526-C."
      : "Ahorita el local está cerrado, pero sí te lo entregamos ahí mismo, en la Calle 70 #526-C. Te confirmamos la hora por WhatsApp.";
    document.querySelectorAll(".horas tr").forEach((tr) => tr.classList.toggle("hoy", tr.dataset.abierto === (abierto ? "si" : "no")));
  }
  pintaEstado();
  setInterval(pintaEstado, 30000);
  document.querySelectorAll("[data-precio]").forEach((b) => (b.textContent = precios[b.dataset.precio]));

  /* ---------- Cuenta para transferir ---------- */
  function dato(id, valor, copia) {
    const dd = $(id);
    if (!valor) return dd.replaceChildren(crea("span", "pendiente", "Pendiente"));
    dd.replaceChildren(crea("span", "", valor));
    if (!copia) return;
    const b = crea("button", "copiar", "Copiar");
    b.type = "button";
    b.dataset.copia = id;
    dd.append(b);
  }
  dato("clabe", cuenta.clabe && cuenta.clabe.replace(/\D/g, "").replace(/(\d{3})(\d{3})(\d{11})(\d)/, "$1 $2 $3 $4"), true);
  dato("banco", cuenta.banco);
  const letras = "ACDEFHJKMNPRTUVWXY3479";
  // El código se recuerda en este equipo por si recargan después de pagar. Cambia a las 24 horas,
  // o una hora después de abrir WhatsApp, para que un pedido nuevo tenga el suyo.
  const HORA = 3600000;
  const guardaCodigo = (d) => { try { localStorage.setItem("copiadora-pedido", JSON.stringify(d)); } catch { /* sin memoria: dura lo que la página */ } };
  let codigo = null;
  try { codigo = JSON.parse(localStorage.getItem("copiadora-pedido")); } catch { /* igual */ }
  const sirve = /^[A-Z0-9]{4}$/.test(codigo?.folio) && Date.now() - codigo.creado < 24 * HORA && !(Date.now() - codigo.enviado > HORA);
  if (!sirve) {
    codigo = { folio: Array.from(crypto.getRandomValues(new Uint8Array(4)), (n) => letras[n % letras.length]).join(""), creado: Date.now() };
    guardaCodigo(codigo);
  }
  const folio = codigo.folio;
  $("whats").addEventListener("click", () => { codigo.enviado = Date.now(); guardaCodigo(codigo); });
  $("folio").textContent = folio;
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-copia]");
    if (!b) return;
    const de = $(b.dataset.copia);
    const texto = (b.dataset.copia === "clabe" ? de.firstElementChild.textContent.replace(/\s/g, "") : de.textContent).trim();
    try {
      await navigator.clipboard.writeText(texto);
      b.textContent = "Copiado";
    } catch {
      const r = document.createRange();
      r.selectNodeContents(b.dataset.copia === "clabe" ? de.firstElementChild : de);
      getSelection().removeAllRanges();
      getSelection().addRange(r);
      b.textContent = "Cópialo";
    }
    setTimeout(() => (b.textContent = "Copiar"), 2200);
  });

  /* ---------- Archivos ---------- */
  // Cada pieza: { tipo: "pdf" | "fotos" | "manual", nombre, hojas: [{ fuera }], color, copias, juntas }
  let piezas = [];
  let lector = null;
  function abreLector() {
    lector ||= import(new URL("lib/pdf.min.js", document.baseURI)).then((m) => {
      m.GlobalWorkerOptions.workerSrc = new URL("lib/pdf.worker.min.js", document.baseURI).href;
      return m;
    }).catch((e) => { lector = null; throw e; });
    return lector;
  }
  const va = (h) => !h.fuera && !h.cotiza;
  const van = (p) => p.hojas.filter(va).length;
  const sinFondo = (p) => p.hojas.some((h) => va(h) && h.plan);
  const paginas = (p) => (p.tipo === "manual" ? p.paginas : p.juntas ? Math.ceil(van(p) / 2) : van(p));
  // Color: h.color es true (trae color), false (no trae) o nada (no se pudo ver).
  // Cada página o foto con color se cobra a color y las demás no, salvo que el cliente escoja todo en blanco y negro.
  const puedeColor = (p) => p.tipo === "manual" || p.hojas.some((h) => va(h) && h.color !== false);
  const traeColor = (p) => p.hojas.some((h) => va(h) && h.color);
  const vaAColor = (p, h) => p.color && h.color !== false;
  const precio = (p, h) => precios[vaAColor(p, h) ? "color" : "negro"];
  // En fotos se cobra cada una, aunque vayan dos en la misma hoja: gastan tinta de dos.
  const importe = (p) => p.copias * (p.tipo === "manual"
    ? p.paginas * precios[p.color ? "color" : "negro"]
    : p.hojas.filter(va).reduce((s, h) => s + precio(p, h), 0));

  async function recibe(lista) {
    const nuevos = [...lista];
    if (!nuevos.length) return;
    avisa("");
    $("pedido").classList.add("trabaja");
    $("panEstado").textContent = "Contando páginas…";
    const fallas = [];
    for (const f of nuevos) {
      const ext = f.name.split(".").pop().toLowerCase();
      if (f.type === "application/pdf" || ext === "pdf") {
        try {
          const { getDocument } = await abreLector();
          const doc = await getDocument({ data: await f.arrayBuffer(), isEvalSupported: false }).promise;
          agrega({ tipo: "pdf", nombre: f.name, doc, hojas: Array.from({ length: doc.numPages }, () => ({})) });
        } catch (e) {
          agrega({
            tipo: "manual", nombre: f.name, paginas: 1,
            nota: e?.name === "PasswordException"
              ? "Tiene contraseña. Escribe cuántas páginas son y mándanos la clave por WhatsApp."
              : "No pudimos contarlo. Escribe cuántas páginas son.",
          });
        }
      } else if (f.type.startsWith("image/") || ["heic", "heif"].includes(ext)) {
        let fotos = piezas.find((p) => p.tipo === "fotos");
        if (!fotos) {
          fotos = { tipo: "fotos", nombre: "", hojas: [] };
          agrega(fotos);
        }
        fotos.hojas.push({ nombre: f.name, archivo: f, url: URL.createObjectURL(f) });
        fotos.nombre = fotos.hojas.length === 1 ? f.name : `${fotos.hojas.length} fotos`;
        fotos.sucia = true;
      } else if (["doc", "docx"].includes(ext)) {
        agrega({ tipo: "manual", nombre: f.name, paginas: 1, nota: "Escribe cuántas páginas tiene tu Word. Si lo guardas como PDF, las contamos por ti. ¿Tiene fondo oscuro? Pregúntanos el precio antes de pagar." });
      } else fallas.push(f.name);
    }
    if (fallas.length) avisa(`No podemos abrir ${fallas.join(", ")}. Manda PDF, fotos o Word.`);
    revisando++;
    pinta();
    for (const p of [...piezas]) await revisa(p);
    revisando--;
    if (!revisando) $("pedido").classList.remove("trabaja");
    pinta();
  }

  /* ---------- Fondo oscuro ---------- */
  let revisando = 0;
  const respira = () => new Promise((si) => setTimeout(si));
  const aUrl = (c) => new Promise((si) => c.toBlob((b) => si(URL.createObjectURL(b)), "image/jpeg", 0.88));

  // Dibuja una hoja con su lado largo de `lado` puntos.
  async function dibuja(p, h, lado) {
    if (p.tipo === "fotos") {
      const foto = await createImageBitmap(h.archivo);
      const c = Fondo.reduce(foto, lado);
      foto.close();
      return c;
    }
    const pagina = await p.doc.getPage(p.hojas.indexOf(h) + 1);
    const base = pagina.getViewport({ scale: 1 });
    const vista = pagina.getViewport({ scale: lado / Math.max(base.width, base.height) });
    const c = crea("canvas");
    c.width = Math.round(vista.width);
    c.height = Math.round(vista.height);
    await pagina.render({ canvasContext: c.getContext("2d"), viewport: vista }).promise;
    pagina.cleanup();
    return c;
  }
  async function revisa(p) {
    for (const h of p.hojas) {
      if (h.revisada) continue;
      h.revisada = true;
      try {
        const c = await dibuja(p, h, 760);
        h.color = Fondo.traeColor(c);
        const plan = Fondo.analiza(c);
        if (plan) {
          h.antes = await aUrl(c);
          if (plan.cotiza) h.cotiza = true;
          else {
            h.plan = plan;
            h.limpia = await aUrl(Fondo.aplica(c, plan));
          }
          p.sucia = true;
        }
      } catch { /* si no se puede abrir, se queda como hoja normal */ }
      await respira();
      if (!piezas.includes(p)) return;
    }
  }

  const base = (p) => (p.tipo === "fotos" && p.hojas.length > 1 ? "Fotos" : p.nombre.replace(/\.[^.]+$/, ""));
  const nombreLimpio = (p) => `${base(p).replace(/[\\/:*?"<>|]/g, " ").trim()} sin fondo.pdf`;
  const lista = (p, cual) => cifras(p.hojas.flatMap((h, i) => (!h.fuera && h[cual] ? [i + 1] : [])));
  function pregunta(p, cual) {
    const que = p.tipo === "fotos" ? cuantas(p.hojas.filter((h) => h[cual]).length, "foto", "fotos") : `la página ${lista(p, cual)}`.replace(/^la página (.*[ ,].*)$/, "las páginas $1");
    const texto = `Hola, quiero imprimir ${que} de "${p.nombre}" con su fondo oscuro. ¿Cuánto me cuesta?`;
    const a = crea("a", "", "");
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.href = `https://wa.me/${whatsapp ? `52${whatsapp}` : ""}?text=${encodeURIComponent(texto)}`;
    return a;
  }
  function avisoFondo(p) {
    const limpias = p.hojas.filter((h) => h.plan);
    const aparte = p.hojas.filter((h) => h.cotiza);
    const cosa = p.tipo === "fotos" ? "foto" : "página";
    const partes = [];
    if (limpias.length) {
      const caja = crea("div", "fondo");
      const par = crea("div", "par");
      [["Como venía", "antes"], ["Como se imprime", "limpia"]].forEach(([texto, cual]) => {
        const f = crea("figure");
        const img = crea("img");
        img.src = limpias[0][cual];
        img.alt = "";
        f.append(img, crea("figcaption", "", texto));
        par.append(f);
      });
      const dice = crea("div");
      p.precioFondo = crea("p");
      const con = pregunta(p, "plan");
      con.textContent = "Pregúntanos por WhatsApp";
      const chico = crea("p", "chico", limpias.length > 1 ? "¿Las quieres con su fondo o no quedaron bien? " : "¿La quieres con su fondo o no quedó bien? ");
      chico.append(con);
      dice.append(crea("h4", "", limpias.length > 1 ? `Les quitamos el fondo oscuro a ${limpias.length} ${cosa}s` : "Le quitamos el fondo oscuro"), p.precioFondo, chico);
      caja.append(par, dice);
      partes.push(caja);
    }
    if (aparte.length) {
      const caja = crea("div", "fondo aparte");
      const varias = aparte.length > 1;
      const a = pregunta(p, "cotiza");
      a.className = "boton";
      a.textContent = "Preguntar precio por WhatsApp";
      caja.append(
        crea("h4", "", varias ? `${aparte.length} ${cosa}s se cotizan aparte` : `Esta ${cosa} se cotiza aparte`),
        crea("p", "", `${varias ? "Son casi todas oscuras y gastan" : "Es casi toda oscura y gasta"} mucha tinta. No ${varias ? "están" : "está"} en tu total.`),
        a,
      );
      if (!varias && p.hojas.length > 1) caja.firstChild.textContent = `La ${cosa} ${lista(p, "cotiza")} se cotiza aparte`;
      partes.push(caja);
    }
    return partes;
  }

  // Arma un PDF con lo que se va a imprimir: las hojas normales intactas y las oscuras ya limpias.
  let armador = null;
  function abreArmador() {
    armador ||= new Promise((si, no) => {
      const s = crea("script");
      s.src = "lib/pdf-lib.min.js";
      s.onload = () => si(window.PDFLib);
      s.onerror = () => { armador = null; s.remove(); no(new Error("pdf-lib")); };
      document.head.append(s);
    });
    return armador;
  }
  async function arma(p, avance) {
    const { PDFDocument } = await abreArmador();
    const sale = await PDFDocument.create();
    const hojas = p.hojas.filter(va);
    const imagen = async (h) => {
      let c = await dibuja(p, h, p.tipo === "fotos" ? 2400 : 2300);
      if (h.plan) c = Fondo.aplica(c, h.plan);
      if (!p.color) Fondo.aGris(c);
      const b = await new Promise((si) => c.toBlob(si, "image/jpeg", 0.92));
      return sale.embedJpg(await b.arrayBuffer());
    };
    const pon = (hoja, img, x, y, w, h) => {
      const e = Math.min(w / img.width, h / img.height);
      hoja.drawImage(img, { x: x + (w - img.width * e) / 2, y: y + (h - img.height * e) / 2, width: img.width * e, height: img.height * e });
    };
    let original = null;
    if (p.tipo === "pdf") try { original = await PDFDocument.load(await p.doc.getData()); } catch { /* se dibuja todo */ }
    let hoja = null;
    for (const [i, h] of hojas.entries()) {
      avance(i + 1, hojas.length);
      await respira();
      if (p.tipo === "pdf") {
        const n = p.hojas.indexOf(h);
        if (original && !h.plan) {
          sale.addPage((await sale.copyPages(original, [n]))[0]);
          continue;
        }
        const v = (await p.doc.getPage(n + 1)).getViewport({ scale: 1 });
        const img = await imagen(h);
        sale.addPage([v.width, v.height]).drawImage(img, { x: 0, y: 0, width: v.width, height: v.height });
      } else {
        const img = await imagen(h);
        if (p.juntas) {
          if (i % 2 === 0) hoja = sale.addPage([612, 792]);
          pon(hoja, img, 36, i % 2 ? 36 : 408, 540, 348);
        } else {
          const ancha = img.width > img.height;
          hoja = sale.addPage(ancha ? [792, 612] : [612, 792]);
          pon(hoja, img, 24, 24, ancha ? 744 : 564, ancha ? 564 : 744);
        }
      }
    }
    return new Blob([await sale.save()], { type: "application/pdf" });
  }
  async function guarda(p, b) {
    const clave = JSON.stringify([p.color, p.juntas, p.hojas.map(va)]);
    const texto = b.textContent;
    b.disabled = true;
    try {
      if (p.listo?.clave !== clave) p.listo = { clave, blob: await arma(p, (n, de) => (b.textContent = `Preparando ${n} de ${de}…`)) };
      const filename = nombreLimpio(p);
      const descargas = window.claude?.use ? await window.claude.use("downloads") : null;
      if (descargas) await descargas.save({ filename, data: p.listo.blob });
      else {
        const a = crea("a");
        a.href = URL.createObjectURL(p.listo.blob);
        a.download = filename;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      }
      b.textContent = "Guardar otra vez";
    } catch {
      b.textContent = p.listo ? "Toca otra vez para guardar" : texto;
      if (!p.listo) avisa("No pudimos preparar tu archivo. Mándanos el original y dinos que lo quieres sin fondo.");
    }
    b.disabled = false;
  }
  let serie = 0;
  function agrega(p) {
    piezas.push(Object.assign(p, { id: ++serie, hojas: p.hojas || [], quiere: null, copias: 1, juntas: false }));
    Object.defineProperty(p, "color", {
      get: () => puedeColor(p) && (p.quiere ?? traeColor(p)),
      set: (v) => { p.quiere = v; },
    });
  }
  function avisa(texto) {
    $("aviso").hidden = !texto;
    $("aviso").textContent = texto;
  }

  /* ---------- Pintar ---------- */
  const alVer = new IntersectionObserver((vistas) => {
    for (const v of vistas) if (v.isIntersecting) { alVer.unobserve(v.target); v.target.dibuja?.(); }
  }, { rootMargin: "0px 400px" });

  function hoja(p, h, n) {
    const b = crea("button", "hoja");
    b.type = "button";
    b.style.setProperty("--n", n);
    const lamina = crea("span", "lamina");
    const pie = crea("small");
    b.append(lamina, pie);
    const di = () => {
      b.setAttribute("aria-pressed", !h.fuera);
      b.setAttribute("aria-label", `Imprimir ${p.tipo === "fotos" ? "foto" : "página"} ${n + 1}`);
      pie.textContent = h.cotiza ? "Se cotiza" : h.fuera ? "No va" : h.plan ? `${n + 1}, sin fondo` : `${n + 1}`;
    };
    di();
    b.disabled = !!h.cotiza;
    b.addEventListener("click", () => {
      if (!h.fuera && van(p) === 1) return avisa("Deja al menos una página. Si ya no quieres el archivo, tócale Quitar.");
      avisa("");
      h.fuera = !h.fuera;
      di();
      cuentas();
    });
    if (p.tipo === "fotos" || h.antes) {
      const img = crea("img");
      img.alt = "";
      img.src = h.limpia || h.antes || h.url;
      img.addEventListener("error", () => lamina.replaceChildren(crea("span", "", "Foto sin vista previa")));
      lamina.append(img);
    } else {
      lamina.dibuja = async () => {
        try {
          const pagina = await p.doc.getPage(n + 1);
          const base = pagina.getViewport({ scale: 1 });
          const vista = pagina.getViewport({ scale: Math.min(232 / base.width, 300 / base.height) });
          const lienzo = crea("canvas");
          lienzo.width = vista.width;
          lienzo.height = vista.height;
          lienzo.style.width = `${vista.width / 2}px`;
          await pagina.render({ canvasContext: lienzo.getContext("2d"), viewport: vista }).promise;
          lamina.replaceChildren(lienzo);
          pagina.cleanup();
        } catch {
          lamina.replaceChildren(crea("span", "", "Sin vista previa"));
        }
      };
      alVer.observe(lamina);
    }
    return b;
  }

  function contador(etiqueta, id, valor, cambia) {
    const caja = crea("div", "ajuste corto");
    const nombre = crea("span", "", etiqueta);
    nombre.id = `${id}-t`;
    const fila = crea("div", "cuenta");
    const menos = crea("button", "", "−");
    const mas = crea("button", "", "+");
    menos.type = mas.type = "button";
    menos.setAttribute("aria-label", `Menos ${etiqueta.toLowerCase()}`);
    mas.setAttribute("aria-label", `Más ${etiqueta.toLowerCase()}`);
    const campo = crea("input");
    Object.assign(campo, { id, type: "number", inputMode: "numeric", min: 1, max: 999, value: valor });
    campo.setAttribute("aria-labelledby", nombre.id);
    const pon = (n, escribe = true) => {
      const v = Math.min(999, Math.max(1, Math.round(n) || 1));
      if (escribe) campo.value = v;
      cambia(v);
      cuentas();
    };
    menos.addEventListener("click", () => pon(+campo.value - 1));
    mas.addEventListener("click", () => pon(+campo.value + 1));
    campo.addEventListener("input", () => pon(+campo.value, false));
    campo.addEventListener("change", () => pon(+campo.value));
    fila.append(menos, campo, mas);
    caja.append(nombre, fila);
    return caja;
  }

  function tarjeta(p) {
    const el = crea("article", "archivo nuevo");
    el.classList.toggle("es-negro", !p.color);
    const tope = crea("div", "archivo-tope");
    const quien = crea("div");
    p.cuantas = crea("p");
    quien.append(crea("h3", "", p.nombre), p.cuantas);
    const quitar = crea("button", "quitar", "Quitar");
    quitar.type = "button";
    quitar.setAttribute("aria-label", `Quitar ${p.nombre}`);
    quitar.addEventListener("click", () => {
      p.hojas.forEach((h) => [h.url, h.antes, h.limpia].forEach((u) => u && URL.revokeObjectURL(u)));
      p.doc?.destroy();
      piezas = piezas.filter((x) => x !== p);
      pinta();
      $("elegir").focus({ preventScroll: true });
    });
    tope.append(quien, quitar);
    el.append(tope);

    if (p.hojas.length) {
      const tira = crea("div", "hojas");
      tira.append(...p.hojas.map((h, n) => hoja(p, h, n)));
      el.append(tira);
      if (p.hojas.length > 1) el.append(crea("p", "ayuda", "Toca las que no quieras imprimir."));
      el.append(...avisoFondo(p));
    } else if (p.nota) el.append(crea("p", "nota", p.nota));

    if (p.tipo === "fotos" && p.hojas.length > 1) {
      const junta = crea("label", "junta");
      const caja = crea("input");
      Object.assign(caja, { type: "checkbox", id: `junta${p.id}`, checked: p.juntas });
      caja.addEventListener("change", () => { p.juntas = caja.checked; cuentas(); });
      junta.append(caja, "Dos fotos por página, como la INE por los dos lados. Se cobra por foto.");
      el.append(junta);
    }

    const ajustes = crea("div", "ajustes");
    const tinta = crea("div", "ajuste");
    tinta.append(crea("span", "", "Tinta"));
    const grupo = crea("div", "tinta");
    grupo.setAttribute("role", "radiogroup");
    grupo.setAttribute("aria-label", "Tinta");
    p.radios = [];
    [["Blanco y negro", false], ["Color", true]].forEach(([texto, color]) => {
      const l = crea("label");
      const r = crea("input");
      Object.assign(r, { type: "radio", name: `tinta${p.id}`, checked: p.color === color });
      r.addEventListener("change", () => { p.color = color; cuentas(); });
      p.radios[+color] = r;
      l.append(r, crea("span", "", `${texto} ${pesos(precios[color ? "color" : "negro"])}`));
      grupo.append(l);
    });
    p.dice = crea("p", "dice");
    tinta.append(grupo, p.dice);
    if (p.tipo === "manual") ajustes.append(contador("Páginas", `paginas${p.id}`, p.paginas, (n) => (p.paginas = n)));
    ajustes.append(tinta, contador("Copias", `copias${p.id}`, p.copias, (n) => (p.copias = n)));
    const imp = crea("p", "importe");
    p.imp = [crea("small"), crea("b")];
    imp.append(...p.imp);
    ajustes.append(imp);
    el.append(ajustes);
    return el;
  }

  function pinta() {
    for (const p of piezas) {
      if (p.el && !p.sucia) { p.el.classList.remove("nuevo"); continue; }
      const antes = p.el;
      p.el = tarjeta(p);
      if (antes) p.el.classList.remove("nuevo");
      p.sucia = false;
    }
    $("archivos").replaceChildren(...piezas.map((p) => p.el));
    const hay = piezas.length > 0;
    document.body.classList.toggle("con-archivos", hay);
    $("entradaTitulo").textContent = hay ? "Agregar otro archivo" : "Elige tu archivo";
    cuentas();
  }

  // «1 a 3, 7» en lugar de «1, 2, 3, 7».
  const rango = (p) => cifras(p.hojas.flatMap((h, i) => (va(h) ? [i + 1] : [])));
  function cifras(n) {
    const r = [];
    for (const x of n) {
      const u = r.at(-1);
      if (u && x === u[1] + 1) u[1] = x;
      else r.push([x, x]);
    }
    return r.map(([a, b]) => (a === b ? `${a}` : b === a + 1 ? `${a}, ${b}` : `${a} a ${b}`)).join(", ");
  }

  function pintaTinta(p) {
    const color = p.color;
    p.radios[0].checked = !color;
    p.radios[1].checked = color;
    p.radios[1].disabled = !puedeColor(p);
    p.el.classList.toggle("es-negro", !color);
    const cosa = p.tipo === "fotos" ? (p.hojas.length > 1 ? "Tus fotos traen" : "Tu foto trae") : "Tu archivo trae";
    p.dice.textContent = p.tipo === "manual" || revisando ? ""
      : !puedeColor(p) ? `${cosa.replace(/traen?$/, "no $&")} color.`
      : color && tintaDe(p) !== "color" ? `${p.tipo === "fotos" ? "Fotos" : "Páginas"}: ${tintaDe(p)}. Si quieres, cámbialo todo a blanco y negro.`
      : traeColor(p) ? (color ? `${cosa} color. Si quieres, ${cosa.includes("fotos") ? "cámbialas" : cosa.includes("foto") ? "cámbiala" : "cámbialo"} a blanco y negro.` : `${cosa} color, pero ${cosa.includes("fotos") ? "se imprimen" : "se imprime"} en blanco y negro.`)
      : "";
  }
  // «color», «blanco y negro» o cuántas van de cada una.
  function tintaDe(p) {
    const van = p.hojas.filter(va);
    const n = van.filter((h) => vaAColor(p, h)).length;
    return !p.color ? "blanco y negro" : p.tipo !== "manual" && n < van.length ? `${n} a color y ${van.length - n} en blanco y negro` : "color";
  }
  let cobra = false;
  function cuentas() {
    let total = 0;
    let hojas = 0;
    for (const p of piezas) {
      const n = paginas(p);
      const $$ = importe(p);
      total += $$;
      hojas += n * p.copias;
      pintaTinta(p);
      if (p.precioFondo) p.precioFondo.textContent = `Se lee mejor y ${p.hojas.filter((h) => h.plan).length > 1 ? "cada una" : ""} te sale en ${[...new Set(p.hojas.filter((h) => h.plan).map((h) => pesos(precio(p, h))))].sort().join(" o ")}.`.replace("  ", " ");
      p.cuantas.textContent = !n ? "Se cotiza aparte" : p.tipo === "manual"
        ? cuantas(n, "página", "páginas")
        : p.tipo === "fotos"
          ? `${cuantas(van(p), "foto", "fotos")} en ${cuantas(n, "página", "páginas")}`
          : van(p) < p.hojas.length
            ? `${n} de ${p.hojas.length} páginas`
            : cuantas(n, "página", "páginas");
      const cobro = p.juntas ? cuantas(van(p), "foto", "fotos") : cuantas(n, "página", "páginas");
      p.imp[0].textContent = !n ? "" : p.copias > 1 ? `${cobro} × ${p.copias} copias` : cobro;
      p.imp[1].textContent = n ? pesos($$) : "Por cotizar";
    }
    $("panEstado").textContent = revisando ? "Revisando páginas…" : hojas ? cuantas(hojas, "página", "páginas") : "Lista para tu archivo";
    $("panTotal").textContent = $("total").textContent = $("barraTotal").textContent = pesos(total);
    $("barraQue").textContent = cuantas(hojas, "página", "páginas");
    cobra = total > 0 && !revisando;
    $("pagar").hidden = !cobra;
    // Lo que el cliente adjunta: si limpiamos hojas, manda el PDF que guardó y no el original.
    const limpias = piezas.filter(sinFondo);
    const sueltos = piezas.reduce((s, p) => s + (p.tipo === "fotos" && !sinFondo(p) ? van(p) : van(p) || p.tipo === "manual" ? 1 : 0), 0);
    $("adjuntos").textContent = limpias.length
      ? sueltos === 1 ? "el archivo que guardaste" : `tus ${sueltos} archivos, con ${limpias.length > 1 ? "los que guardaste" : "el que guardaste"} en vez del original,`
      : sueltos === 1 ? "tu archivo" : `tus ${sueltos} archivos`;
    $("guardar").hidden = !limpias.length;
    $("guardados").replaceChildren(...limpias.map((p) => {
      const clave = JSON.stringify([p.color, p.juntas, p.hojas.map(va)]);
      if (p.boton?.clave !== clave) {
        const b = crea("button", "copiar", `Guardar ${nombreLimpio(p)}`);
        b.type = "button";
        b.addEventListener("click", () => guarda(p, b));
        p.boton = { clave, b };
      }
      return p.boton.b;
    }));
    barra();
    mensaje(total);
  }

  function mensaje(total) {
    const nombre = $("nombre").value.trim();
    const lineas = piezas.filter(paginas).map((p, i) => {
      const n = paginas(p);
      const partes = [cuantas(n, "página", "páginas"), tintaDe(p), cuantas(p.copias, "copia", "copias")];
      if (p.tipo === "pdf" && !sinFondo(p) && van(p) < p.hojas.length) partes.splice(1, 0, `solo ${van(p) === 1 ? "la" : "las"} ${rango(p)}`);
      if (p.juntas) partes.splice(0, 1, `${cuantas(van(p), "foto", "fotos")}, dos por página (${cuantas(n, "hoja", "hojas")})`);
      return `${i + 1}. ${sinFondo(p) ? `${nombreLimpio(p)} (imprimir completo)` : p.tipo === "fotos" && p.hojas.length > 1 ? "Fotos" : p.nombre}: ${partes.join(", ")} = ${pesos(importe(p))}`;
    });
    const texto = [
      "Hola, hice un pedido de impresión en su página.",
      `*Pedido ${folio}*${nombre ? ` a nombre de ${nombre}` : ""}`,
      "",
      ...lineas,
      "",
      `*Total: ${pesos(total)}*`,
      ...(piezas.some((p) => p.hojas.some((h) => h.cotiza)) ? ["Aparte quiero cotizar hojas con fondo oscuro."] : []),
      `Ya transferí con el concepto ${folio}. Ahorita les mando mi archivo y la captura del pago.`,
    ].join("\n");
    $("whats").href = `https://wa.me/${whatsapp ? `52${whatsapp}` : ""}?text=${encodeURIComponent(texto)}`;
  }
  $("nombre").addEventListener("input", cuentas);

  // La barra de abajo aparece mientras el pago no esté a la vista.
  let seVe = false;
  const barra = () => ($("barra").hidden = !cobra || seVe);
  new IntersectionObserver(([v]) => { seVe = v.isIntersecting || v.boundingClientRect.top < 0; barra(); }).observe($("pagar"));

  /* ---------- Entradas ---------- */
  $("elegir").addEventListener("change", async (e) => {
    const lista = [...e.target.files];
    e.target.value = "";
    await recibe(lista);
  });
  const zona = $("pedido");
  ["dragenter", "dragover"].forEach((t) => zona.addEventListener(t, (e) => { e.preventDefault(); zona.classList.add("encima"); }));
  ["dragleave", "drop"].forEach((t) => zona.addEventListener(t, (e) => { e.preventDefault(); if (t === "drop" || !zona.contains(e.relatedTarget)) zona.classList.remove("encima"); }));
  zona.addEventListener("drop", (e) => recibe(e.dataTransfer.files));
}
