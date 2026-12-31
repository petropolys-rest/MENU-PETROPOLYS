// Quita el fondo oscuro de una hoja para gastar menos tinta. Todo pasa en el equipo del cliente.
const Fondo = (() => {
  const LADO = 760; // tamaño al que se analiza la hoja
  const OSCURO = 140; // luz máxima (0 a 255) para contar como fondo oscuro
  const PARTE = 0.25; // parte de la hoja que debe cubrir
  const luz = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

  function lienzo(w, h) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }
  function reduce(origen, lado) {
    const e = Math.min(1, lado / Math.max(origen.width, origen.height));
    const c = lienzo(origen.width * e, origen.height * e);
    const x = c.getContext("2d", { willReadFrequently: true });
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    x.imageSmoothingQuality = "high";
    x.drawImage(origen, 0, 0, c.width, c.height);
    return c;
  }

  // Promedio de 3 × 3, para que el grano de una foto no corte el fondo.
  function suaviza(d, w, h) {
    const s = new Float32Array(w * h * 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++)
        for (let i = Math.max(0, x - 1); i <= Math.min(w - 1, x + 1); i++) {
          const k = (j * w + i) * 4;
          r += d[k]; g += d[k + 1]; b += d[k + 2]; n++;
        }
      const o = (y * w + x) * 3;
      s[o] = r / n; s[o + 1] = g / n; s[o + 2] = b / n;
    }
    return s;
  }

  // Grupos de puntos vecinos que cumplen `va`. Con `caja`, solo dentro de ella.
  function grupos(va, w, h) {
    const id = new Int32Array(w * h);
    const lista = [null];
    const pila = new Int32Array(w * h);
    for (let ini = 0; ini < w * h; ini++) {
      if (!va[ini] || id[ini]) continue;
      const g = { area: 0, x0: w, y0: h, x1: 0, y1: 0 };
      const n = lista.push(g) - 1;
      let p = 0;
      pila[p++] = ini;
      id[ini] = n;
      while (p) {
        const k = pila[--p];
        const x = k % w, y = (k / w) | 0;
        g.area++;
        if (x < g.x0) g.x0 = x;
        if (x > g.x1) g.x1 = x;
        if (y < g.y0) g.y0 = y;
        if (y > g.y1) g.y1 = y;
        if (x && va[k - 1] && !id[k - 1]) { id[k - 1] = n; pila[p++] = k - 1; }
        if (x < w - 1 && va[k + 1] && !id[k + 1]) { id[k + 1] = n; pila[p++] = k + 1; }
        if (y && va[k - w] && !id[k - w]) { id[k - w] = n; pila[p++] = k - w; }
        if (y < h - 1 && va[k + w] && !id[k + w]) { id[k + w] = n; pila[p++] = k + w; }
      }
    }
    return { id, lista };
  }

  // Marca el fondo liso y oscuro que toca la orilla de la caja. Devuelve cuánto cubre.
  function fondoDe(s, L, w, c, fondo) {
    const orilla = [];
    for (let x = c.x0; x <= c.x1; x++) orilla.push(c.y0 * w + x, c.y1 * w + x);
    for (let y = c.y0; y <= c.y1; y++) orilla.push(y * w + c.x0, y * w + c.x1);
    const oscuros = orilla.filter((k) => L[k] < OSCURO);
    if (oscuros.length < orilla.length * 0.5) return 0;
    const medio = oscuros.map((k) => L[k]).sort((a, b) => a - b)[oscuros.length >> 1];
    const pila = oscuros.filter((k) => Math.abs(L[k] - medio) < 25);
    pila.forEach((k) => (fondo[k] = 1));
    let area = pila.length;
    const mira = (k, n) => {
      if (fondo[n] || L[n] > Math.min(OSCURO + 35, medio + 62) || L[n] < medio - 28) return;
      const a = k * 3, b = n * 3;
      if (Math.abs(s[a] - s[b]) > 7 || Math.abs(s[a + 1] - s[b + 1]) > 7 || Math.abs(s[a + 2] - s[b + 2]) > 7) return;
      fondo[n] = 1;
      area++;
      pila.push(n);
    };
    while (pila.length) {
      const k = pila.pop();
      const x = k % w, y = (k / w) | 0;
      if (x > c.x0) mira(k, k - 1);
      if (x < c.x1) mira(k, k + 1);
      if (y > c.y0) mira(k, k - w);
      if (y < c.y1) mira(k, k + w);
    }
    return area;
  }

  // Color del fondo en cada zona, en una cuadrícula chica: sirve también con degradados.
  function mapaFondo(s, fondo, w, h, paso) {
    const gw = Math.ceil(w / paso), gh = Math.ceil(h / paso);
    let m = new Float32Array(gw * gh * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = y * w + x;
      if (!fondo[k]) continue;
      const o = (((y / paso) | 0) * gw + ((x / paso) | 0)) * 4;
      m[o] += s[k * 3]; m[o + 1] += s[k * 3 + 1]; m[o + 2] += s[k * 3 + 2]; m[o + 3]++;
    }
    for (let o = 0; o < m.length; o += 4) if (m[o + 3]) {
      const n = m[o + 3];
      m[o] /= n; m[o + 1] /= n; m[o + 2] /= n; m[o + 3] = 1;
    }
    // Las zonas sin fondo toman el color de sus vecinas.
    for (let v = 0, falta = true; falta && v < gw + gh; v++) {
      falta = false;
      const q = m.slice();
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
        const o = (y * gw + x) * 4;
        if (m[o + 3]) continue;
        let r = 0, g = 0, b = 0, n = 0;
        for (let j = Math.max(0, y - 1); j <= Math.min(gh - 1, y + 1); j++)
          for (let i = Math.max(0, x - 1); i <= Math.min(gw - 1, x + 1); i++) {
            const u = (j * gw + i) * 4;
            if (m[u + 3]) { r += m[u]; g += m[u + 1]; b += m[u + 2]; n++; }
          }
        if (n) { q[o] = r / n; q[o + 1] = g / n; q[o + 2] = b / n; q[o + 3] = 1; } else falta = true;
      }
      m = q;
    }
    const c = lienzo(gw, gh);
    const img = new ImageData(gw, gh);
    for (let o = 0; o < m.length; o += 4) { img.data[o] = m[o]; img.data[o + 1] = m[o + 1]; img.data[o + 2] = m[o + 2]; img.data[o + 3] = 255; }
    c.getContext("2d").putImageData(img, 0, 0);
    return c;
  }

  function engorda(m, w, h, r) {
    for (let v = 0; v < r; v++) {
      const q = m.slice();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const k = y * w + x;
        if (m[k]) continue;
        if ((x && m[k - 1]) || (x < w - 1 && m[k + 1]) || (y && m[k - w]) || (y < h - 1 && m[k + w])) q[k] = 1;
      }
      m = q;
    }
    return m;
  }

  // Decide qué hacer con la hoja: null (normal), { cotiza: true } o el plan para limpiarla.
  function analiza(origen) {
    const c = reduce(origen, LADO);
    const w = c.width, h = c.height, total = w * h;
    const d = c.getContext("2d").getImageData(0, 0, w, h).data;
    const s = suaviza(d, w, h);
    const L = new Float32Array(total);
    let oscuros = 0;
    for (let k = 0; k < total; k++) {
      L[k] = luz(s[k * 3], s[k * 3 + 1], s[k * 3 + 2]);
      if (L[k] < 95) oscuros++;
    }
    if (oscuros < total * 0.12 && !L.some((v) => v < OSCURO)) return null;

    const fondo = new Uint8Array(total);
    let area = fondoDe(s, L, w, { x0: 0, y0: 0, x1: w - 1, y1: h - 1 }, fondo);
    let cajas = [];
    if (area < total * 0.06) {
      // Hoja blanca con recuadros oscuros adentro, como diapositivas impresas en carta.
      fondo.fill(0);
      area = 0;
      const { lista } = grupos(Uint8Array.from(L, (v) => (v < 225 ? 1 : 0)), w, h);
      for (const g of lista) {
        if (!g) continue;
        const caja = { x0: g.x0 + 3, y0: g.y0 + 3, x1: g.x1 - 3, y1: g.y1 - 3 };
        const mide = (caja.x1 - caja.x0) * (caja.y1 - caja.y0);
        if (caja.x1 - caja.x0 < 20 || caja.y1 - caja.y0 < 20 || mide < total * 0.05) continue;
        const a = fondoDe(s, L, w, caja, fondo);
        if (a < mide * 0.25) continue;
        area += a;
        cajas.push(g);
      }
    }
    if (area < total * PARTE) return oscuros > total * 0.6 ? { cotiza: true } : null;

    // Huecos del mismo color que quedaron encerrados: entre el brazo y el cuerpo, dentro de una "o".
    const paso = 20;
    const mapa = mapaFondo(s, fondo, w, h, paso);
    const cm = lienzo(w, h);
    const xm = cm.getContext("2d", { willReadFrequently: true });
    xm.imageSmoothingQuality = "high";
    xm.drawImage(mapa, 0, 0, mapa.width * paso, mapa.height * paso);
    const B = xm.getImageData(0, 0, w, h).data;
    const lejos = (k) => Math.max(Math.abs(s[k * 3] - B[k * 4]), Math.abs(s[k * 3 + 1] - B[k * 4 + 1]), Math.abs(s[k * 3 + 2] - B[k * 4 + 2]));
    const dentro = (x, y) => !cajas.length || cajas.some((g) => x >= g.x0 && x <= g.x1 && y >= g.y0 && y <= g.y1);
    const hueco = new Uint8Array(total);
    for (let k = 0; k < total; k++) if (!fondo[k] && lejos(k) < 9 && dentro(k % w, (k / w) | 0)) hueco[k] = 1;
    const gh = grupos(hueco, w, h);
    for (let k = 0; k < total; k++) if (gh.id[k] && gh.lista[gh.id[k]].area > total * 0.0006) fondo[k] = 1;

    // Un fondo de verdad es parejo; una foto de noche no lo es.
    let grano = 0, puntos = 0;
    for (let k = 0; k < total; k++) if (fondo[k]) { grano += Math.abs(L[k] - luz(B[k * 4], B[k * 4 + 1], B[k * 4 + 2])); puntos++; }
    if (grano / puntos > 8) return oscuros > total * 0.6 ? { cotiza: true } : null;

    // Lo que queda son letras (se pasan a negro) o figuras (se dejan como están).
    const resto = new Uint8Array(total);
    for (let k = 0; k < total; k++) resto[k] = !fondo[k] && dentro(k % w, (k / w) | 0) ? 1 : 0;
    const { id, lista } = grupos(resto, w, h);
    const st = lista.map(() => ({ n: 0, claro: 0, medio: 0, bajo: 0 }));
    for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) {
      const k = y * w + x, g = id[k];
      if (!g || lista[g].area < total * 0.004) continue;
      if (id[k - 3] !== g || id[k + 3] !== g || id[k - 3 * w] !== g || id[k + 3 * w] !== g) continue;
      const q = st[g];
      const b = luz(B[k * 4], B[k * 4 + 1], B[k * 4 + 2]);
      q.n++;
      if (L[k] < b + 25) q.bajo++;
      else if (L[k] > 205) q.claro++;
      else q.medio++;
    }
    const esFigura = lista.map((g, i) => {
      if (!g || g.area < total * 0.012 || !st[i].n) return false;
      const q = st[i];
      return q.n > total * 0.045 || q.bajo / q.n > 0.12 || (q.medio / q.n > 0.3 && q.n > g.area * 0.35);
    });
    // Pedacitos pegados a una figura son parte de ella.
    let figura = new Uint8Array(total);
    for (let k = 0; k < total; k++) if (esFigura[id[k]]) figura[k] = 1;
    if (figura.some(Boolean)) {
      const cerca = engorda(figura, w, h, 5);
      const toca = new Set();
      for (let k = 0; k < total; k++) if (cerca[k] && id[k] && !esFigura[id[k]]) toca.add(id[k]);
      for (let k = 0; k < total; k++) if (toca.has(id[k])) figura[k] = 1;
      figura = engorda(figura, w, h, 2); // la orilla del fondo queda como contorno
    }

    const plan = { w, h, paso, mapa, cajas, figura: lienzo(w, h), hayFigura: figura.some(Boolean) };
    const im = new ImageData(w, h);
    for (let k = 0; k < total; k++) { im.data[k * 4] = 255; im.data[k * 4 + 3] = figura[k] ? 255 : 0; }
    plan.figura.getContext("2d").putImageData(im, 0, 0);

    // Si aun limpia sigue llena de tinta, mejor se cotiza.
    const r = aplica(c, plan).getContext("2d").getImageData(0, 0, w, h).data;
    let tinta = 0;
    for (let k = 0; k < total; k++) tinta += 1 - luz(r[k * 4], r[k * 4 + 1], r[k * 4 + 2]) / 255;
    return tinta / total > 0.45 ? { cotiza: true } : plan;
  }

  // Dibuja la hoja limpia al tamaño que venga.
  function aplica(origen, plan) {
    const c = reduce(origen, 1e5);
    const W = c.width, H = c.height;
    const x = c.getContext("2d", { willReadFrequently: true });
    const img = x.getImageData(0, 0, W, H);
    const d = img.data;
    const escala = (cv, w, h) => {
      const t = lienzo(W, H);
      const y = t.getContext("2d", { willReadFrequently: true });
      y.imageSmoothingQuality = "high";
      y.drawImage(cv, 0, 0, w, h);
      return y.getImageData(0, 0, W, H).data;
    };
    const B = escala(plan.mapa, plan.mapa.width * plan.paso * W / plan.w, plan.mapa.height * plan.paso * H / plan.h);
    const F = plan.hayFigura ? escala(plan.figura, W, H) : null;
    const ex = W / plan.w, ey = H / plan.h;
    const zonas = plan.cajas.map((g) => [g.x0 * ex, g.y0 * ey, (g.x1 + 1) * ex, (g.y1 + 1) * ey]);
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k += 4) {
      if (zonas.length && !zonas.some((z) => i >= z[0] && i < z[2] && j >= z[1] && j < z[3])) continue;
      const f = F ? F[k + 3] / 255 : 0;
      if (f === 1) continue;
      const r = d[k], g = d[k + 1], b = d[k + 2];
      const lejos = Math.max(Math.abs(r - B[k]), Math.abs(g - B[k + 1]), Math.abs(b - B[k + 2]));
      const tope = Math.max(70, 0.72 * (255 - Math.min(B[k], B[k + 1], B[k + 2])));
      const a = Math.min(1, Math.max(0, (lejos - 22) / (tope - 22))); // cuánta tinta lleva el punto
      // Blanco pasa a negro; un color se queda en su tono, pero más oscuro.
      const mx = Math.max(r, g, b), viveza = mx ? (mx - Math.min(r, g, b)) / mx : 0;
      const q = viveza > 0.3 ? Math.min(1, 105 / Math.max(1, luz(r, g, b))) * viveza : 0;
      const pinta = (v, o) => { const n = 255 + (v * q - 255) * a; return n + (o - n) * f; };
      d[k] = pinta(r, r);
      d[k + 1] = pinta(g, g);
      d[k + 2] = pinta(b, b);
    }
    x.putImageData(img, 0, 0);
    return c;
  }

  function aGris(c) {
    const x = c.getContext("2d");
    const img = x.getImageData(0, 0, c.width, c.height);
    for (let k = 0, d = img.data; k < d.length; k += 4) d[k] = d[k + 1] = d[k + 2] = luz(d[k], d[k + 1], d[k + 2]);
    x.putImageData(img, 0, 0);
    return c;
  }
  // ¿Trae color, aunque sea un logo chiquito? Un color vivo cuenta con poquito; uno pastel, si cubre
  // algo más. El tono crema de un papel viejo o escaneado no cuenta.
  function traeColor(c) {
    const d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
    const total = c.width * c.height;
    let vivo = 0, pastel = 0;
    for (let k = 0; k < d.length; k += 4) {
      const r = d[k], g = d[k + 1], b = d[k + 2];
      const fuerza = Math.max(r, g, b) - Math.min(r, g, b);
      if (fuerza > 42) { if (++vivo > Math.max(20, total * 0.00006)) return true; }
      else if (fuerza > 18 && !(r >= g && g >= b) && ++pastel > total * 0.004) return true;
    }
    return false;
  }
  return { analiza, aplica, reduce, aGris, traeColor };
})();
