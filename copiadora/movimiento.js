// Movimiento ligado a la carga y al scroll. Solo cambia transform, opacity y clip-path.
{
  const $ = (s) => document.querySelector(s);
  const mueve = document.documentElement.classList.contains("mueve");
  const h1 = $("h1");

  /* El título entra por líneas. Se mide dónde corta cada línea, se anima y se deja el texto como estaba. */
  async function titulo() {
    const texto = h1.textContent;
    await Promise.race([document.fonts?.ready, new Promise((si) => setTimeout(si, 500))]);
    if (document.body.classList.contains("con-archivos")) return h1.classList.add("lista");
    h1.setAttribute("aria-label", texto);
    h1.replaceChildren(...texto.split(" ").flatMap((p) => {
      const s = document.createElement("span");
      s.textContent = p;
      return [s, " "];
    }));
    const lineas = [];
    for (const s of h1.children) {
      const y = Math.round(s.offsetTop);
      if (lineas.at(-1)?.y === y) lineas.at(-1).t += ` ${s.textContent}`;
      else lineas.push({ y, t: s.textContent });
    }
    h1.replaceChildren(...lineas.map(({ t }, i) => {
      const l = document.createElement("span");
      const d = document.createElement("span");
      l.className = "linea";
      l.style.setProperty("--i", i);
      d.textContent = t;
      l.append(d);
      return l;
    }));
    h1.classList.add("lista");
    await Promise.allSettled([...h1.querySelectorAll(".linea > span")].flatMap((s) => s.getAnimations().map((a) => a.finished)));
    h1.textContent = texto;
    h1.removeAttribute("aria-label");
  }
  if (mueve) titulo();

  /* Lo que se descubre al llegar */
  if (mueve) {
    const enFila = matchMedia("(min-width: 721px)").matches;
    document.querySelectorAll(".ademas li").forEach((li, i) => li.style.setProperty("--i", enFila ? i : 0));
    const ojo = new IntersectionObserver((vistas) => {
      for (const v of vistas) if (v.isIntersecting) { v.target.classList.add("ya"); ojo.unobserve(v.target); }
    }, { rootMargin: "0px 0px -10%" });
    document.querySelectorAll(".revela").forEach((e) => ojo.observe(e));
  }

  /* Los ciclos descansan fuera de la pantalla. La demo empieza desde el principio cada vez que aparece. */
  const vive = new IntersectionObserver((vistas) => {
    for (const { target, isIntersecting } of vistas) {
      target.classList.toggle("pausa", !isIntersecting);
      if (isIntersecting && target.matches(".demo, .ciclo")) target.getAnimations({ subtree: true }).forEach((a) => { a.currentTime = 0; });
    }
  }, { threshold: 0.15 });
  for (const s of [".demo", ".escena", ".croquis", ".ciclo"]) vive.observe($(s));

  /* Ligado al scroll, con seguimiento suave: el valor persigue a su meta y descansa al alcanzarla. */
  if (mueve) {
    const titular = $(".titular");
    let cae = 0, corre = false;
    const paso = () => {
      const meta = document.body.classList.contains("con-archivos") ? 0 : Math.min(1, Math.max(0, scrollY / 420));
      cae += (meta - cae) * 0.14;
      corre = Math.abs(meta - cae) > 0.001;
      if (!corre) cae = meta;
      titular.style.transform = cae ? `translate3d(0, ${(-20 * cae).toFixed(2)}px, 0)` : "";
      titular.style.opacity = cae ? (1 - 0.15 * cae).toFixed(3) : "";
      if (corre) requestAnimationFrame(paso);
    };
    const anda = () => { if (!corre) { corre = true; requestAnimationFrame(paso); } };
    addEventListener("scroll", anda, { passive: true });
    addEventListener("resize", anda, { passive: true });
    new MutationObserver(anda).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    anda();
  }
}
