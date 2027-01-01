// Entrada de Café Petropolys. Va justo después de su HTML, para arrancar de inmediato.
(function () {
  "use strict";
  var raiz = document.documentElement, caja = document.querySelector("div.intro");
  if (!caja) return;
  if (!raiz.classList.contains("con-intro")) { caja.remove(); return; }

  var tema = document.querySelector('meta[name="theme-color"]'), color = tema && tema.content;
  var logo = caja.querySelector("img"), listo = false;
  if (tema) tema.content = "#000000"; // la barra del celular también en negro
  try { sessionStorage.setItem("petropolys-intro", "1"); } catch (e) {}

  function espera(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function termina() {
    if (listo) return;
    listo = true;
    raiz.classList.remove("con-intro", "intro-espera");
    caja.remove();
    if (tema) tema.content = color;
    window.dispatchEvent(new Event("petropolys:intro-fin"));
  }

  var cargado = (logo.decode ? logo.decode() : new Promise(function (ok, no) { logo.onload = ok; logo.onerror = no; }))
    .then(function () { return true; }, function () { return false; });

  // la primera imagen pintada marca el segundo cero
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      caja.classList.add("va"); // fase 1: la P
      Promise.all([
        // con internet lento se espera el logo, pero nunca más de 2 segundos
        Promise.race([cargado, espera(2900).then(function () { return false; })]),
        espera(900)
      ]).then(function (r) {
        if (!r[0]) return; // sin logo: se abre la página y ya
        caja.classList.add("logo"); // fase 2
        return espera(800).then(function () {
          caja.classList.add("sale"); // fase 3: se va el logo
          raiz.classList.remove("intro-espera"); // la portada empieza a moverse detrás
          return espera(330);
        });
      }).then(function () {
        raiz.classList.remove("intro-espera");
        if (tema) tema.content = color;
        caja.classList.add("telon"); // ya sin logo, sube el telón
        return espera(440);
      }).then(termina, termina);
    });
  });
})();
