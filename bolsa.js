"use strict";

// ---------------------------------------------------------------------------
// La bolsa del pedido. El menú, los precios y el mensaje están en pedido.js;
// aquí solo está lo que se ve: el icono sale del botón +, vuela y cae adentro.
// Son imágenes en capas (sin 3D) y GSAP 3 para el movimiento.
// ---------------------------------------------------------------------------
window.Bolsa = (() => {
  // El icono que cae en la bolsa por cada platillo. Si cambia según lo que eliges: { base, "Opción": otro icono }.
  const AGUA_DE = (k) => ({ base: `${k}-jamaica`, Horchata: `${k}-horchata`, Jamaica: `${k}-jamaica`, Tamarindo: `${k}-tamarindo`, Cebada: `${k}-cebada`, "Té": `${k}-te`, "Piña con chaya": `${k}-pina-chaya`, "Fresa-kiwi": `${k}-fresa-kiwi`, "Limón con chía": `${k}-limon-chia`, Pepino: `${k}-pepino` });
  const TRES = { base: "tres-panuchos", Salbutes: "tres-salbutes", Tacos: "tres-tacos" };
  const ICONOS = {
    "d-combinado": "combinado", "d-chilaquiles": "chilaquiles", "d-motulenos": "motulenos", "d-club": "club", "d-estrellados": "hotcakes", "d-huevos-gusto": "revueltos", "d-burro": "burro",
    "p-chilaquiles": "chilaquiles", "p-omelet": "omelet", "p-quesadillas": { base: "quesadilla", Burritas: "burro" }, "p-quesadillas-prep": { base: "quesadilla-prep", Burritas: "burro" }, "p-tostadas": "tostada", "p-combinado": "combinado", "p-club": "club", "p-revueltos": "revueltos", "p-ensalada": "frutas", "p-motulenos": "motulenos",
    "f-tampiquena": "arrachera", "f-pechuga-rellena": "pechuga-rellena", "f-poc-chuc": "poc-chuc", "f-bistec": "bistec", "f-cochinita": "cochinita", "f-filete": "pescado", "f-pavo": "relleno-negro", "f-pollo-frito": "pollo-frito", "f-fajitas": "fajitas", "f-pechuga-asada": "pechuga", "f-encebollada": "encebollada", "f-milanesa": "milanesa",
    "c-caldo-pollo": "caldo", "c-consome": "consome", "c-sopa-lima": "sopa-lima", "e-lechon": "lechon",
    "k-filete": "paq-pescado", "k-fajitas": "paq-fajitas", "k-poc-chuc": "paq-poc-chuc", "k-1": "paq-hamburguesa", "k-2": "paq-torta", "k-3": TRES,
    "a-pieza": { base: "panucho", Salbute: "salbute", "Taco de maíz": "taco-maiz" }, "a-3-piezas": TRES, "a-taco-harina": "taco", "a-tacos-petropolys": "taco-queso",
    "t-carne": { base: "torta-cochinita", Relleno: "torta-negro", Pierna: "torta", "Pollo deshebrado": "torta-pollo" }, "t-especial": { base: "torta-milanesa", Asado: "torta" }, "t-petropolys": "torta", "t-cubana": "torta-cubana", "t-super-fa": "torta-super", "h-hamburguesa": "hamburguesa",
    "x-postre": { base: "flan", "Pay de queso": "pay", "Gelatina de sabores": "gelatina", "Pastel de tres leches": "tres-leches" }, "x-papas": "papas", "x-platanos": "platanos",
    "b-olla": "cafe-olla", "b-cafe": { base: "cafe", "Con leche": "cafe-leche" }, "b-capuchino": "capuchino", "b-chocolate": "chocolate", "b-naranja": "jugo", "b-agua-500": AGUA_DE("agua"), "b-agua-litro": AGUA_DE("agua-litro"), "b-jarra": AGUA_DE("jarra"),
  };

  // Lugares donde se asoma cada cosa, en el orden en que se llenan. x, y (centro) y w (ancho) en % del dibujo
  // de la bolsa; tilt = giro; z = más alto, más adelante; low = cuánto baja si no tiene a nadie adelante.
  const LUGARES = [
    { x: 41, y: 33, w: 31, tilt: -5, z: 6 }, { x: 60, y: 33.5, w: 31, tilt: 6, z: 7 }, { x: 25.5, y: 32.5, w: 29, tilt: -13, z: 5 }, { x: 75, y: 32.5, w: 29, tilt: 13, z: 5 },
    { x: 50.5, y: 21.5, w: 31, tilt: 2, z: 3, low: 11 }, { x: 32, y: 21.5, w: 29, tilt: -11, z: 2, low: 11 }, { x: 69, y: 21.5, w: 29, tilt: 11, z: 2, low: 11 },
  ];

  // Las capas de la bolsa (1100 × 1056). Para cambiarla, cambia estos archivos. Si falta uno, sale un dibujo.
  const BOLSA = { shadow: "assets/bolsa/bag-shadow.webp", back: "assets/bolsa/bag-back.webp", front: "assets/bolsa/bag-front.webp", handle: "assets/bolsa/bag-handle.webp", rivets: 48.5 };

  // Dibujo de respaldo de la bolsa, por si alguna de sus imágenes no carga.
  const DIBUJO = (() => {
    const abre = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 1056" width="1100" height="1056"><defs>
      <linearGradient id="lona" x1=".1" y1="0" x2=".95" y2="1"><stop stop-color="#fbf3e3"/><stop offset=".5" stop-color="#eedfc4"/><stop offset="1" stop-color="#c9b08a"/></linearGradient>
      <linearGradient id="dentro" x2="0" y2="1"><stop stop-color="#d9c5a0"/><stop offset=".3" stop-color="#a98f68"/><stop offset="1" stop-color="#5d4630"/></linearGradient>
      <linearGradient id="piel" x1="0" y1="0" x2="1" y2=".7"><stop stop-color="#c27b43"/><stop offset=".45" stop-color="#9a5527"/><stop offset="1" stop-color="#6d3714"/></linearGradient>
      <radialGradient id="oro" cx=".35" cy=".3" r=".8"><stop stop-color="#fff0b8"/><stop offset=".45" stop-color="#d9a941"/><stop offset="1" stop-color="#7d5614"/></radialGradient>
      <radialGradient id="vino" cx=".4" cy=".32" r=".85"><stop stop-color="#94303a"/><stop offset=".55" stop-color="#7A1C24"/><stop offset="1" stop-color="#4b0e14"/></radialGradient>
      <pattern id="hilo" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 1.5h7M0 5h7" stroke="#8a6b3e" stroke-opacity=".13"/><path d="M1.5 0v7M5 0v7" stroke="#fff" stroke-opacity=".2"/></pattern>
      <filter id="b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="13"/></filter></defs>`;
    const arco = (y, alto) => `M352 ${y}V${alto + 190}C352 ${alto + 55} 440 ${alto} 550 ${alto}S748 ${alto + 55} 748 ${alto + 190}V${y}`;
    const asa = (y, alto) => `<path d="${arco(y, alto)}" fill="none" stroke="#3a1707" stroke-opacity=".35" stroke-width="60" stroke-linecap="round" transform="translate(3 7)" filter="url(#b)"/>
      <path d="${arco(y, alto)}" fill="none" stroke="url(#piel)" stroke-width="56" stroke-linecap="round"/>
      <path d="${arco(y, alto)}" fill="none" stroke="#e7ac74" stroke-opacity=".35" stroke-width="3" transform="translate(-22 -18)"/>
      <path d="${arco(y, alto)}" fill="none" stroke="#e0b558" stroke-width="42" stroke-dasharray="10 9" stroke-linecap="butt"/>
      <path d="${arco(y, alto)}" fill="none" stroke="url(#piel)" stroke-width="35"/>`;
    const boca = "M150 402C250 392 330 396 400 408C470 420 500 428 552 428S690 408 740 396C810 390 880 392 950 402";
    const cuerpo = `${boca}C948 560 952 700 944 800C938 880 900 914 830 915C640 920 430 920 270 915C200 914 160 880 156 800C148 680 152 540 150 402Z`;
    return {
      back: abre + asa(330, 76) + `<path d="M166 332C260 296 340 296 420 308C500 322 600 322 690 306C770 296 850 300 934 332L944 800Q930 860 860 868H240Q170 860 158 800Z" fill="url(#dentro)"/>
        <path d="M166 332C260 296 340 296 420 308C500 322 600 322 690 306C770 296 850 300 934 332L944 800Q930 860 860 868H240Q170 860 158 800Z" fill="url(#hilo)"/>
        <path d="M168 366C262 332 342 332 420 343C500 356 600 356 690 341C770 332 850 336 932 366" fill="none" stroke="#f7eccf" stroke-width="5" stroke-dasharray="13 10" stroke-linecap="round"/></svg>`,
      front: abre + `<path d="${cuerpo}" fill="url(#lona)"/><clipPath id="c"><path d="${cuerpo}"/></clipPath><g clip-path="url(#c)">
        <g filter="url(#b)" fill="none" stroke-linecap="round"><path d="M352 540C330 650 290 760 230 860M748 540C776 660 810 760 870 860" stroke="#9c7c4c" stroke-opacity=".5" stroke-width="26"/><path d="M322 540C300 640 262 740 206 830M780 540C806 650 838 740 896 826" stroke="#fffaf0" stroke-opacity=".75" stroke-width="18"/>
        <path d="M150 880C340 930 760 930 950 880" stroke="#7d5e34" stroke-opacity=".55" stroke-width="44"/><path d="M950 420V880" stroke="#8a6b3e" stroke-opacity=".5" stroke-width="40"/></g>
        <path d="${cuerpo}" fill="url(#hilo)"/><path d="${boca}" transform="translate(0 46)" fill="none" stroke="#8a6b3e" stroke-opacity=".28" stroke-width="5"/></g>
        <path d="${boca}" fill="none" stroke="#fffaf0" stroke-width="7"/>
        <g fill="none" stroke="#fffaf0" stroke-width="5.5" stroke-dasharray="13 10" stroke-linecap="round"><path d="${boca}" transform="translate(0 16)"/><path d="${boca}" transform="translate(0 40)"/></g>
        <circle cx="549" cy="720" r="170" fill="url(#vino)"/><circle cx="549" cy="720" r="157" fill="none" stroke="#C89B3C" stroke-width="4"/>
        <g text-anchor="middle" font-family="Fraunces,Georgia,'Times New Roman',serif" fill="#e6c270"><text x="549" y="690" font-style="italic" font-size="38">Café</text><text x="549" y="742" font-weight="700" font-size="46" textLength="262" lengthAdjust="spacingAndGlyphs">PETROPOLYS</text><path d="M459 766h180" stroke="#C89B3C" stroke-width="3"/><text x="549" y="802" font-size="25">Mérida, Yucatán</text></g></svg>`,
      handle: abre + asa(524, 140) + `<g fill="url(#oro)" stroke="#6b4510" stroke-opacity=".5" stroke-width="2"><circle cx="352" cy="512" r="15"/><circle cx="748" cy="512" r="15"/></g></svg>`,
      shadow: abre + `<ellipse cx="560" cy="905" rx="410" ry="34" fill="#000" fill-opacity=".5" filter="url(#b)"/></svg>`,
    };
  })();

  const enImagen = (svg) => "data:image/svg+xml;utf8," + encodeURIComponent(svg);
  const RESPALDO = { back: () => enImagen(DIBUJO.back), front: () => enImagen(DIBUJO.front), handle: () => enImagen(DIBUJO.handle) };

  const lado = document.getElementById("bolsaLado");
  if (!lado) return null;
  const raiz = document.documentElement;
  const motion = raiz.classList.contains("motion") && Boolean(window.gsap);
  const mezcla = (a, b, t) => a + (b - a) * t;
  let lineas = () => []; // pedido.js dice aquí qué lleva el pedido
  const icono = (id, choices = []) => {
    const dato = ICONOS[id];
    if (!dato) return "assets/iconos/tostada.webp";
    return `assets/iconos/${typeof dato === "string" ? dato : choices.map((c) => dato[c]).find(Boolean) || dato.base}.webp`;
  };
  const escena = lado.querySelector(".bl-escena");
  const bolsa = lado.querySelector(".bl-bolsa");
  const contenido = lado.querySelector(".bl-contenido");
  const chispas = lado.querySelector(".bl-chispas");
  const asa = lado.querySelector(".bl-asa img");
  const capas = [".bl-atras", ".bl-frente", ".bl-asa"].map((s) => lado.querySelector(s));

  const piezas = []; // lo que se ve asomado: una por lugar
  let orden = 0;
  const nuevo = (clase) => Object.assign(document.createElement("div"), { className: clase });
  // Copia chiquita y borrosa del icono: la estela del vuelo, sin usar filtros.
  const mancha = (img) => {
    const c = document.createElement("canvas");
    c.width = c.height = 110;
    if (img.naturalWidth) {
      const g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(img, 0, 0, 110, 110);
    }
    return c;
  };
  const pon = (el, { x, y, r, s }) => {
    el.style.transform = `translate(-50%,-50%) translate3d(${x}px,${y}px,0) rotate(${r}deg) scale(${s})`;
  };

  /* En celular la bolsa va chica para no tapar el menú: crece cuando algo va a caer y luego se vuelve
     a encoger. Vacía, apenas se asoma por abajo. En computadora siempre está de tamaño completo. */
  const anclada = matchMedia("(max-width: 999.98px)");
  const vista = { k: 1, y: 0 };
  let cambio = null; // el cambio de tamaño en curso
  let pausa = null; // lo que tarda en volver a encogerse
  const descanso = () => (!anclada.matches ? { k: 1, y: 0 } : { k: 0.56, y: lineas().length ? 0 : bolsa.offsetHeight * 0.17 });
  const pintaVista = () => {
    bolsa.style.transform = vista.k === 1 && !vista.y ? "" : `translate3d(0,${vista.y}px,0) scale(${vista.k})`;
    for (const p of piezas) if (p.sigue) p.sigue();
  };
  function cambiaVista(meta, como) {
    if (cambio) cambio.kill();
    cambio = null;
    lado.classList.toggle("is-grande", anclada.matches && meta.k === 1);
    if (!motion || !como) {
      Object.assign(vista, meta);
      pintaVista();
    } else cambio = gsap.to(vista, { ...meta, ...como, onUpdate: pintaVista });
  }
  function agranda() {
    if (!anclada.matches || !motion) return;
    if (pausa) pausa.kill();
    cambiaVista({ k: 1, y: 0 }, { duration: 0.4, ease: "back.out(1.4)" });
  }
  function encoge(tarda = 1) {
    if (!anclada.matches) return;
    if (!motion) {
      cambiaVista(descanso());
      return;
    }
    if (pausa) pausa.kill();
    pausa = gsap.delayedCall(tarda, () => volando === 0 && cambiaVista(descanso(), { duration: 0.55, ease: "power3.inOut" }));
  }
  // Dónde queda la bolsa de tamaño completo, esté como esté en este momento.
  const caja = () => {
    const e = escena.getBoundingClientRect();
    return { left: e.left + bolsa.offsetLeft, top: e.top + bolsa.offsetTop, width: bolsa.offsetWidth, height: bolsa.offsetHeight };
  };
  // El vuelo se calcula con la bolsa de tamaño completo; aquí se compensa el tamaño que lleva ahora.
  const ponEnVuelo = (el, lugar, ancho, alto, q) => {
    if (vista.k === 1 && !vista.y) {
      pon(el, q);
      return;
    }
    const dx = ancho * (lugar.x / 100 - 0.5);
    const dy = alto * (lugar.y / 100 - 0.9); // 0.9: el punto fijo de la bolsa (transform-origin en bolsa.css)
    pon(el, { x: (q.x + dx) / vista.k - dx, y: (q.y + dy - vista.y) / vista.k - dy, r: q.r, s: q.s / vista.k });
  };

  /* La bolsa se aplasta y se estira junto con todo lo que ya trae adentro. */
  const cuerpo = { x: 1, y: 1, sube: 0 };
  const aplasta = () => {
    const t = `translate3d(0,${cuerpo.sube}%,0) scale(${cuerpo.x},${cuerpo.y})`;
    for (const c of capas) c.style.transform = t;
    for (const p of piezas) p.caja.style.transform = p.dentro ? t : "";
  };
  const reposo = { x: 1, y: 1, sube: 0, ease: "elastic.out(1,0.5)", duration: 0.55 };
  let rebote = null;
  function golpe() {
    if (rebote) rebote.kill();
    rebote = gsap.timeline({ onUpdate: aplasta })
      .to(cuerpo, { x: 1.08, y: 0.91, sube: 0, duration: 0.12, ease: "power2.out", yoyo: true, repeat: 1 })
      .to(cuerpo, { x: 0.985, y: 1.022, duration: 0.09, ease: "sine.out" })
      .to(cuerpo, reposo);
  }
  function aligera(fuerza = 1) {
    if (!motion) return;
    if (rebote) rebote.kill();
    rebote = gsap.timeline({ onUpdate: aplasta })
      .to(cuerpo, { x: 1 - 0.022 * fuerza, y: 1 + 0.04 * fuerza, sube: -0.7 * fuerza, duration: 0.14, ease: "power2.out" })
      .to(cuerpo, reposo);
  }
  /* El asa de adelante se hace a un lado mientras algo entra o sale. */
  let abajo = false;
  let volando = 0;
  function mueveAsa() {
    if (volando > 0 === abajo) return;
    abajo = volando > 0;
    gsap.to(asa, abajo ? { rotationX: -46, duration: 0.3, ease: "power2.out", overwrite: true } : { rotationX: 0, duration: 1, ease: "elastic.out(1,0.42)", overwrite: true });
  }
  function destellos(x) {
    const g = nuevo("bl-rafaga");
    g.innerHTML = [-54, -19, 19, 54].map((a) => `<b style="transform:rotate(${a}deg)"><i></i></b>`).join("");
    g.style.left = `${x}%`;
    chispas.append(g);
    const lineas = g.querySelectorAll("i");
    gsap.timeline({ onComplete: () => g.remove() })
      .fromTo(lineas, { scaleY: 0.1, yPercent: 0 }, { scaleY: 1, yPercent: -70, duration: 0.16, ease: "power2.out", stagger: 0.012 })
      .to(lineas, { scaleY: 0, yPercent: -190, opacity: 0, duration: 0.24, ease: "power1.in", stagger: 0.012 });
  }

  /* Los de atrás descansan más abajo mientras no tengan a nadie adelante. */
  const ancho = (l) => [l.x - l.w / 2, l.x + l.w / 2];
  function altura(p) {
    const l = p.lugar;
    if (!l.low) return 0;
    const [a, b] = ancho(l);
    const adelante = piezas.filter((q) => q !== p && q.dentro && !q.lugar.low).map((q) => ancho(q.lugar));
    let tapado = 0;
    for (let i = 0; i < 20; i++) {
      const x = mezcla(a, b, (i + 0.5) / 20);
      if (adelante.some(([c, d]) => x > c && x < d)) tapado++;
    }
    return tapado >= 15 ? 0 : (l.low / 100) * bolsa.offsetHeight;
  }
  const quieto = (p) => ({ x: 0, y: altura(p), r: p.lugar.tilt, s: 1 });
  function asienta(p, duration = 0.5, fuerza = 2.1) {
    if (p.anima) p.anima.kill();
    if (!motion) {
      p.pose = quieto(p);
      pon(p.vuela, p.pose);
      return;
    }
    p.anima = gsap.to(p.pose, { ...quieto(p), duration, ease: `back.out(${fuerza})`, onUpdate: () => pon(p.vuela, p.pose) });
  }
  const reacomoda = (menos) => piezas.forEach((q) => q !== menos && q.dentro && Math.abs(q.pose.y - altura(q)) > 0.5 && asienta(q, 0.55, 1.7));

  function crea(lugar, key, src) {
    const caja = nuevo("bl-pieza");
    const vuela = nuevo("bl-vuela");
    const img = new Image();
    img.alt = "";
    img.src = src;
    vuela.append(img);
    caja.append(vuela);
    caja.style.zIndex = lugar.z;
    Object.assign(vuela.style, { left: `${lugar.x}%`, top: `${lugar.y}%`, width: `${lugar.w}%` });
    contenido.append(caja);
    const p = { lugar, key, src, caja, vuela, img, orden: orden++, pose: { x: 0, y: 0, r: 0, s: 1 }, estelas: [], dentro: false, volando: false, yendo: false, anima: null };
    piezas.push(p);
    return p;
  }
  function quita(p) {
    if (p.anima) p.anima.kill();
    p.estelas.forEach((e) => e.remove());
    if (p.volando) volando--;
    p.sigue = null;
    p.caja.remove();
    const i = piezas.indexOf(p);
    if (i >= 0) piezas.splice(i, 1);
  }
  const libre = () => LUGARES.find((l) => !piezas.some((p) => p.lugar === l && !p.yendo));

  /* Del botón a la bolsa (o al revés) en arco: la altura sigue la gravedad y el avance se frena
     al final, para que caiga derecho por la boca y no cruce la tela. */
  const desde = (el, p) => {
    const f = el.getBoundingClientRect();
    const b = caja();
    return { x: f.left + f.width / 2 - (b.left + (b.width * p.lugar.x) / 100), y: f.top + f.height / 2 - (b.top + (b.height * p.lugar.y) / 100), s: Math.min(0.7, 30 / p.vuela.offsetWidth), r: 0 };
  };
  function vuelo(p, a, { segundos, alto, crece, giro, frena, conEstela, espera = 0, alLlegar }) {
    const de = { ...p.pose };
    const meta = a();
    const base = caja();
    const arriba = Math.min(de.y, meta.y);
    // Que no se salga de la pantalla por arriba (ni se meta debajo de la cabecera).
    const techo = (parseFloat(getComputedStyle(raiz).getPropertyValue("--header-height")) || 76) + 8 - base.top - (base.height * p.lugar.y) / 100 + p.vuela.offsetHeight * 0.42;
    const cima = Math.min(Math.max(arriba - alto * base.width, techo), arriba - 14);
    const h = (Math.sqrt(de.y - cima) + Math.sqrt(meta.y - cima)) ** 2 / 4;
    const pose = (u) => {
      const c = Math.sin(Math.PI * u);
      return { x: mezcla(de.x, meta.x, frena ? 1 - (1 - u) ** 1.6 : u), y: mezcla(de.y, meta.y, u) - 4 * h * u * (1 - u), r: mezcla(de.r, meta.r, u) + giro * c, s: mezcla(de.s, meta.s, frena ? 1 - (1 - u) ** 2.3 : u ** 2) * (1 + crece * c) };
    };
    if (!p.volando) volando++;
    p.volando = true;
    p.dentro = false;
    p.caja.style.transform = "";
    p.caja.classList.add("is-volando");
    p.sigue = () => ponEnVuelo(p.vuela, p.lugar, base.width, base.height, p.pose);
    p.sigue();
    agranda();
    if (conEstela)
      p.estelas = [0.3, 0.2, 0.12].map((fuerza) => {
        const e = nuevo("bl-vuela bl-estela");
        e.style.cssText = p.vuela.style.cssText;
        e.append(mancha(p.img));
        e.fuerza = fuerza;
        p.caja.prepend(e);
        return e;
      });
    const t = { u: 0 };
    p.anima = gsap.to(t, {
      u: 1, duration: segundos, delay: espera, ease: "none",
      onStart: mueveAsa,
      onUpdate() {
        Object.assign(meta, a());
        p.pose = pose(t.u);
        p.sigue();
        p.estelas.forEach((e, i) => {
          const u = Math.max(0, t.u - 0.05 * (i + 1));
          ponEnVuelo(e, p.lugar, base.width, base.height, pose(u));
          e.style.opacity = e.fuerza * Math.min(1, u * 9) * Math.min(1, (1 - t.u) * 5);
        });
      },
      onComplete() {
        p.estelas.forEach((e) => e.remove());
        p.estelas = [];
        p.volando = false;
        p.sigue = null;
        volando--;
        p.caja.classList.remove("is-volando");
        alLlegar();
        mueveAsa();
        if (volando === 0) encoge();
      },
    });
  }

  /* Cuando ya no cabe a la vista, el más viejo se hunde y deja su lugar; sigue adentro. */
  function hunde() {
    const p = piezas.filter((q) => !q.yendo).sort((a, b) => a.orden - b.orden)[0];
    if (!p) return;
    p.yendo = true;
    p.dentro = false;
    if (p.anima) p.anima.kill();
    p.estelas.forEach((e) => e.remove());
    p.estelas = [];
    if (!motion) {
      quita(p);
      return;
    }
    p.anima = gsap.to(p.pose, { y: bolsa.offsetHeight * 0.2, duration: 0.26, ease: "power2.in", onUpdate: () => pon(p.vuela, p.pose), onComplete: () => quita(p) });
  }
  function mete(key, src, origen, espera = 0) {
    let lugar = libre();
    if (!lugar) {
      hunde();
      lugar = libre();
    }
    if (!lugar) return;
    const p = crea(lugar, key, src);
    const caja = origen && origen.getBoundingClientRect();
    const aLaVista = caja && caja.width && caja.bottom > 0 && caja.top < innerHeight;
    if (!motion) {
      p.dentro = true;
      asienta(p);
      reacomoda(p);
      encoge();
      return;
    }
    const cae = () => {
      p.dentro = true;
      golpe();
      destellos(lugar.x);
      asienta(p);
      reacomoda(p);
    };
    const hondo = () => ({ x: 0, y: bolsa.offsetWidth * 0.08 + altura(p), r: lugar.tilt * 1.25, s: 1 });
    // Si el renglón no está en pantalla, cae desde arriba de la bolsa.
    p.pose = aLaVista ? desde(origen, p) : { x: 0, y: -bolsa.offsetHeight * 0.55, r: lugar.x < 50 ? -18 : 18, s: 0.8 };
    vuelo(p, hondo, { segundos: aLaVista ? 0.74 : 0.5, alto: 0.3, crece: aLaVista ? 0.16 : 0, giro: lugar.x < 50 ? -12 : 12, frena: true, conEstela: aLaVista, espera, alLlegar: cae });
  }
  function saca(key, destino) {
    const p = piezas.filter((q) => q.key === key && !q.yendo).sort((a, b) => b.orden - a.orden)[0];
    aligera(p ? 1 : 0.5);
    if (!p) return;
    p.yendo = true;
    if (!motion) {
      quita(p);
      rellena();
      reacomoda();
      encoge();
      return;
    }
    if (p.anima) p.anima.kill();
    p.estelas.forEach((e) => e.remove());
    p.estelas = [];
    p.dentro = false;
    reacomoda(p);
    const caja = destino && destino.getBoundingClientRect();
    const aLaVista = caja && caja.width && caja.bottom > 0 && caja.top < innerHeight;
    const meta = aLaVista ? () => desde(destino, p) : () => ({ x: (p.lugar.x - 50) * 3, y: -bolsa.offsetHeight * 0.5, r: p.lugar.x < 50 ? -40 : 40, s: 0.5 });
    vuelo(p, meta, {
      segundos: 0.52, alto: 0.12, crece: 0.06, giro: p.lugar.x < 50 ? 10 : -10,
      alLlegar: () => quita(p),
    });
    gsap.to(p.vuela, { opacity: 0, duration: 0.14, delay: aLaVista ? 0.38 : 0.3 });
    gsap.delayedCall(0.18, rellena);
  }
  /* Lo que iba hasta abajo sube a los lugares vacíos. */
  const visibles = (key) => piezas.filter((p) => p.key === key && !p.yendo).length;
  function rellena() {
    for (const line of [...lineas()].reverse()) {
      while (line.qty > visibles(line.key)) {
        const lugar = libre();
        if (!lugar) return;
        const p = crea(lugar, line.key, icono(line.id, line.choices));
        p.dentro = true;
        p.pose = { ...quieto(p), y: bolsa.offsetHeight * 0.2 };
        asienta(p, 0.55, 1.5);
      }
    }
  }
  /* Deja la bolsa igual que el pedido: al abrir la página y después de editar en la hoja. */
  function sincroniza() {
    for (const line of lineas()) {
      let sobra = visibles(line.key) - line.qty;
      while (sobra-- > 0) quita(piezas.filter((p) => p.key === line.key && !p.yendo).pop());
    }
    const claves = new Set(lineas().map((line) => line.key));
    [...piezas].filter((p) => !p.yendo && !claves.has(p.key)).forEach(quita);
    rellena();
    reacomoda();
    if (motion) mueveAsa();
    if (volando === 0) cambiaVista(descanso());
  }
  anclada.addEventListener("change", () => cambiaVista(descanso()));
  const renombra = (antes, despues) => piezas.forEach((p) => p.key === antes && (p.key = despues));
  addEventListener("resize", () => piezas.forEach((p) => p.dentro && !p.volando && ((p.pose = quieto(p)), pon(p.vuela, p.pose))));

  /* La bolsa aparece cuando ya llegaron sus capas. Si falta alguna, se usa el dibujo de respaldo. */
  const imgs = [[lado.querySelector(".bl-sombra"), "shadow"], [capas[0], "back"], [capas[1], "front"], [asa, "handle"]];
  Promise.all(
    imgs.map(([img, k]) => new Promise((ok) => {
      img.onload = () => ok();
      img.onerror = () => {
        img.onerror = () => ok();
        if (k === "shadow") ok();
        else img.src = RESPALDO[k]();
      };
      img.src = BOLSA[k];
    })),
  ).then(() => {
    lado.classList.add("is-lista");
    sincroniza();
    if (motion) gsap.set(asa, { transformPerspective: 2200, transformOrigin: `50% ${BOLSA.rivets}%` });
  });

  return {
    icono, mete, saca, sincroniza, renombra, aligera,
    conecta(leer) {
      lineas = leer;
      if (lado.classList.contains("is-lista")) sincroniza();
    },
  };
})();
