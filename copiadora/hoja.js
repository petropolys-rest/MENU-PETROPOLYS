// Mira cada hoja en el equipo del cliente: si trae color y si es casi toda oscura.
const Hoja = (() => {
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

  // Más del 60 % de la hoja en tonos muy oscuros: gasta tanta tinta que se cotiza aparte.
  function casiTodaOscura(c) {
    const d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let k = 0; k < d.length; k += 4) if (0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2] < 95) n++;
    return n > c.width * c.height * 0.6;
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
  return { reduce, casiTodaOscura, traeColor };
})();
