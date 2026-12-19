/* Imán suave en los botones de la portada: el botón se acerca un poco al mouse.
   Solo con mouse (no en celular) y si el visitante no pidió "reducir movimiento".
   Para quitarlo: borrar este archivo y su <script> en index.html. */
(function () {
  "use strict";
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var btns = document.querySelectorAll(".hero-actions .btn");
  btns.forEach(function (b) {
    b.addEventListener("pointermove", function (e) {
      var r = b.getBoundingClientRect();
      var x = (e.clientX - (r.left + r.width / 2)) / r.width;
      var y = (e.clientY - (r.top + r.height / 2)) / r.height;
      b.style.setProperty("--mx", (x * 8).toFixed(1) + "px");
      b.style.setProperty("--my", (y * 6).toFixed(1) + "px");
    });
    b.addEventListener("pointerleave", function () {
      b.style.removeProperty("--mx");
      b.style.removeProperty("--my");
    });
  });
})();
