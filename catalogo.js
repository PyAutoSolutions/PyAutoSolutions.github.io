"use strict";
/* Catálogo: se arma con servicios.js, se busca, se filtra y cada servicio abre con su propio enlace. */

// Lleva a una parte de la página sin arrastrar a la persona por todo lo de en medio.
function irA(meta) {
  const raiz = document.documentElement, tope = innerWidth >= 900 ? 90 : 16;
  raiz.style.scrollBehavior = "auto";
  const poner = () => scrollTo(0, meta.getBoundingClientRect().top + scrollY - tope);
  poner();
  // Las escenas fijas cambian el alto cuando terminan de medirse: se corrige una vez.
  setTimeout(() => { poner(); raiz.style.scrollBehavior = ""; }, 260);
}

{
  const $ = (id) => document.getElementById(id);
  // Si cambiaste algo en servicios.js, aquí se ve al momento.
  $("s-lista").innerHTML = SERVICIOS.map(renglonHTML).join("");
  const filas = new Map(SERVICIOS.map((s) => [s.id, $("servicio-" + s.id)]));
  SERVICIOS.forEach((s) => ponerMensaje(filas.get(s.id).querySelector("[data-servicio]"), mensajeDe(s)));

  const botones = [...document.querySelectorAll("[data-cat-s]")], campo = $("s-buscar");
  let cat = "todos";
  const cuantos = (c) => (c === "todos" ? SERVICIOS.length : SERVICIOS.filter((s) => s.cat === c).length);
  botones.forEach((b) => b.append(" " + cuantos(b.dataset.catS)));

  const pintar = () => {
    const texto = campo.value, hallados = buscarServicios(texto), vistos = hallados.filter((s) => cat === "todos" || s.cat === cat);
    const orden = new Set(vistos.map((s) => s.id));
    filas.forEach((f, id) => { f.hidden = !orden.has(id); });
    // Con búsqueda, lo más parecido va primero. Sin ella, el orden de la lista.
    $("s-lista").append(...(texto.trim() ? vistos : SERVICIOS).map((s) => filas.get(s.id)));
    botones.forEach((b) => b.setAttribute("aria-pressed", b.dataset.catS === cat));
    $("s-nada").hidden = vistos.length > 0;
    $("s-cuantos").textContent = vistos.length === 0 ? "" : vistos.length + (vistos.length === 1 ? " servicio." : " servicios.") + (texto.trim() ? "" : " Toca uno para ver qué incluye.");
    ponerMensaje($("s-cuenta"), "Hola, no vi esto en tu lista de servicios" + (texto.trim() ? ": " + texto.trim() : "") + ". En mi negocio pasa esto: ");
    girar(cat !== "todos" ? cat : vistos[0] ? vistos[0].cat : "excel");
    document.dispatchEvent(new Event("alto"));
  };
  let espera;
  campo.addEventListener("input", () => { clearTimeout(espera); espera = setTimeout(() => {
    // Una búsqueda se hace en todo, aunque antes hubiera un filtro.
    if (campo.value.trim()) cat = "todos";
    pintar();
  }, 140); });
  botones.forEach((b) => b.addEventListener("click", () => { cat = b.dataset.catS; pintar(); }));
  document.querySelectorAll("[data-busca]").forEach((b) => b.addEventListener("click", () => { campo.value = b.dataset.busca; cat = "todos"; pintar(); }));
  document.querySelectorAll("[data-ir]").forEach((a) => a.addEventListener("click", () => { campo.value = ""; cat = a.dataset.ir; pintar(); }));

  // El objeto de al lado: gira con el scroll y cambia según lo que estés viendo.
  const gira = $("gira");
  function girar(c) {
    if (gira.dataset.obj === c && gira.dataset.puesto) return;
    gira.dataset.obj = c;
    if (gira.dataset.cerca) { gira.dataset.puesto = "1"; gira.style.backgroundImage = "url(img/gira/" + c + ".webp)"; if (gira.animate && document.documentElement.classList.contains("anima")) gira.animate([{ opacity: 0, transform: "translateY(18px) scale(.94)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "ease-out" }); }
  }
  new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); gira.dataset.cerca = "1"; girar(gira.dataset.obj); }, { rootMargin: "600px 0px" }).observe(gira);
  document.addEventListener("pointerover", (e) => { const f = e.pointerType === "mouse" && e.target.closest(".serv"); if (f) girar(f.dataset.cat); });

  // Enlaces directos: #servicio-citas
  $("s-lista").addEventListener("click", (e) => {
    const b = e.target.closest("[data-enlace]");
    if (b) copiar(location.href.split("#")[0] + "#servicio-" + b.dataset.enlace, "Enlace copiado.");
  });
  $("s-lista").addEventListener("toggle", (e) => {
    if (e.target.open) girar(e.target.dataset.cat);
  }, true);
  const deEnlace = () => {
    const m = /^#servicio-([a-z0-9-]{1,40})$/.exec(location.hash), f = m && filas.get(m[1]);
    if (!f) return;
    campo.value = ""; cat = "todos"; pintar();
    f.open = true;
    irA(f);
    f.querySelector("summary").focus({ preventScroll: true });
  };
  addEventListener("hashchange", deEnlace);
  if (location.hash.startsWith("#servicio-")) { deEnlace(); addEventListener("load", () => setTimeout(deEnlace, 350)); }
  pintar();

  // Sistemas dentro del cotizador
  const cas = [...$("cs-lista").children].map((l) => ({ l, s: SERVICIOS.find((x) => x.id === l.firstElementChild.dataset.id) }));
  document.querySelectorAll("#cotizador [data-id]").forEach((c) => {
    const s = SERVICIOS.find((x) => x.id === c.dataset.id);
    c.dataset.precio = s.precio;
    c.closest("label").querySelector("b").textContent = precioDe(s);
  });
  const pintarCas = () => {
    const t = $("cs-buscar").value, h = t.trim() ? new Set(buscarServicios(t).map((s) => s.id)) : null;
    let n = 0;
    cas.forEach(({ l, s }) => {
      const va = h ? h.has(s.id) : s.cat === $("cs-cat").value;
      if (va) n++;
      l.hidden = !va && !l.firstElementChild.checked;
    });
    $("cs-cuantos").textContent = n ? "" : "No lo veo en la lista. Mándame mensaje y te digo si se puede.";
    document.dispatchEvent(new Event("alto"));
  };
  $("cs-buscar").addEventListener("input", pintarCas);
  $("cs-cat").addEventListener("change", () => { $("cs-buscar").value = ""; pintarCas(); });
  document.addEventListener("cotizacion", pintarCas);
  pintarCas();
}
