"use strict";

// ---------------------------------------------------------------------------
// Solo teléfono (los estilos están en movil.css).
// ---------------------------------------------------------------------------
(() => {
  const chico = matchMedia("(max-width: 720px), (pointer: coarse) and (max-width: 999.98px) and (max-height: 500px)");
  const raiz = document.documentElement;

  // "Ver menú" lleva a la zona de pedidos, porque en teléfono no va la otra sección del menú.
  const alMenu = [...document.querySelectorAll('a[href="#menu"]')];
  const ajusta = () => {
    alMenu.forEach((a) => a.setAttribute("href", chico.matches ? "#ordenar" : "#menu"));
    // En teléfono se llama "pedido"; en computadora sigue siendo la comanda.
    document.querySelector(".cart-fab__label").textContent = chico.matches ? "Ver pedido" : "Ver comanda";
    document.getElementById("cartTitle").textContent = chico.matches ? "Tu pedido" : "Tu comanda";
  };
  ajusta();
  chico.addEventListener("change", ajusta);

  // El botón de WhatsApp no estorba en la portada ni en la zona de pedidos.
  const vigila = (id, clase, rootMargin) =>
    new IntersectionObserver(([e]) => raiz.classList.toggle(clase, e.isIntersecting), { rootMargin }).observe(document.getElementById(id));
  if ("IntersectionObserver" in window) {
    vigila("inicio", "en-portada", "-45% 0px 0px");
    vigila("ordenar", "en-pedido", "-30% 0px -20%");
  }

  // La comanda se cierra jalándola hacia abajo.
  const hoja = document.getElementById("cartDrawer");
  const cabeza = document.querySelector("#comanda .comanda__cabeza"); // en computadora la comanda vive a un lado, no en la hoja
  let t = null;
  const pon = (y) => (hoja.style.translate = y ? `0 ${y}px` : "");
  cabeza.addEventListener("pointerdown", (e) => {
    if (!chico.matches || !hoja.open || e.target.closest("button")) return;
    t = { y: e.clientY, d: 0, v: 0, hora: e.timeStamp };
    cabeza.setPointerCapture(e.pointerId);
    hoja.style.transition = "none";
  });
  cabeza.addEventListener("pointermove", (e) => {
    if (!t) return;
    const d = Math.max(0, e.clientY - t.y);
    t.v = (d - t.d) / Math.max(1, e.timeStamp - t.hora);
    t.d = d;
    t.hora = e.timeStamp;
    pon(d);
  });
  const suelta = () => {
    if (!t) return;
    const cierra = t.d > 110 || (t.d > 24 && t.v > 0.5);
    t = null;
    hoja.style.transition = "translate 0.28s cubic-bezier(0.2, 0.9, 0.3, 1)";
    pon(cierra ? hoja.offsetHeight : 0);
    setTimeout(() => {
      if (cierra) hoja.close();
      hoja.style.transition = "";
      pon(0);
    }, cierra ? 240 : 290);
  };
  cabeza.addEventListener("pointerup", suelta);
  cabeza.addEventListener("pointercancel", suelta);
})();
