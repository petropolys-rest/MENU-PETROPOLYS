"use strict";

// ---------------------------------------------------------------------------
// Pedido en línea. Aquí solo se decide qué versión sale, según la pantalla:
//   · celular, también de lado ....... pedido-celular.js + movil.js
//   · computadora y tableta .......... pedido-compu.js + bolsa.js
// La carta y los precios están en menu.js, para las dos.
// ---------------------------------------------------------------------------
(() => {
  const pantalla = matchMedia("(max-width: 720px), (pointer: coarse) and (max-width: 999.98px) and (max-height: 500px)");
  const plantilla = document.getElementById("pedidoCompu");
  if (!plantilla) {
    // Página guardada de antes del 2 de enero de 2027: se recarga una vez para traer la nueva.
    try {
      if (!sessionStorage.getItem("petropolys-recarga")) {
        sessionStorage.setItem("petropolys-recarga", "1");
        location.reload();
      }
    } catch (e) {}
    return;
  }
  const v = "?v=20270102a";
  const carga = (...archivos) =>
    archivos.forEach((archivo) => {
      const script = document.createElement("script");
      script.src = archivo + v;
      script.async = false; // en orden
      document.body.append(script);
    });
  if (pantalla.matches) carga("menu.js", "pedido-celular.js", "movil.js");
  else {
    const partes = plantilla.content.cloneNode(true);
    const seccion = document.getElementById("ordenar");
    seccion.classList.add("antes");
    seccion.querySelector(".horizonte").remove();
    document.getElementById("menuPanel").classList.add("menu-panel");
    document.getElementById("comandaLado").replaceWith(partes.querySelector("#bolsaLado"));
    document.getElementById("cartDrawer").replaceWith(partes.querySelector("#cartDrawer"));
    document.querySelector(".cart-fab__label").textContent = "Ver tu bolsa";
    carga("menu.js", "gsap.min.js", "bolsa.js", "pedido-compu.js");
  }
  // Si la ventana cambia de un tamaño a otro, entra la otra versión. El pedido está guardado, no se pierde.
  pantalla.addEventListener("change", () => {
    if (!document.activeElement.matches("input, textarea, select")) location.reload();
  });
})();
