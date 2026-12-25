"use strict";
/* Minijuego: un turno de 40 segundos en la panadería, con y sin página web.
   Sin página, cada cliente pregunta algo antes de pedir. Con página, llega sabiendo qué quiere. */
{
  const $ = (id) => document.getElementById(id);
  const DURA = 40, CADA = 1.5, PACIENCIA = 10, CONTESTAR = 2.2, LLEGAR = 1.35;
  const PREGUNTAS = ["¿Cuánto cuesta la concha?", "¿A qué hora cierran?", "¿Aceptan tarjeta?", "¿Tienen bolillo?", "¿Abren los domingos?", "¿Hacen pedidos?"];
  const PANES = { concha: "Una concha", cuernito: "Un cuernito", bolillo: "Un bolillo" };
  const QUIENES = ["ana", "luis", "don", "dona"];
  const globos = [...document.querySelectorAll(".globo")], caja = $("local"), lienzo = $("clientes");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mejores = { sin: null, con: null }, PRECIO = { concha: 14, cuernito: 16, bolillo: 4 };
  // Mejor turno de este aparato. Si la memoria trae algo raro, se ignora.
  let record = 0;
  try { const g = Number(localStorage.getItem("juego-record")); if (Number.isInteger(g) && g > 0 && g < 200) record = g; } catch { /* sin memoria */ }
  let e = null, d3 = null, cuadro = 0, antes = 0, cerca = false;
  const alAzar = (l) => l[Math.floor(Math.random() * l.length)];

  const ubicar = () => globos.forEach((g, i) => {
    const [x, y] = d3 ? d3.cabeza(i) : [18 + i * 32, 30];
    g.style.left = Math.min(84, Math.max(16, x)) + "%";
    g.style.top = Math.max(caja.clientWidth < 700 ? 37 : 27, y) + "%";
  });
  const marcador = () => {
    $("j-tiempo").textContent = Math.ceil(Math.max(0, e.resta));
    $("j-ventas").textContent = e.ventas;
    $("j-perdidos").textContent = e.perdidos;
  };
  const pintarGlobo = (i) => {
    const c = e.puestos[i], g = globos[i];
    g.hidden = !c || c.fase === "llega";
    if (g.hidden) return;
    g.dataset.fase = c.fase;
    const t = g.querySelector("span"), im = g.querySelector("img");
    im.hidden = c.fase !== "pide";
    if (c.fase === "pregunta") t.textContent = c.pregunta;
    if (c.fase === "contesta") t.textContent = "Contestando…";
    if (c.fase === "pide") { t.textContent = PANES[c.pan]; im.src = "img/" + { concha: "o_rosa", cuernito: "o_cuer", bolillo: "o_bol" }[c.pan] + ".webp"; }
    g.setAttribute("aria-label", c.fase === "pregunta" ? "Contestar: " + c.pregunta : t.textContent);
  };
  const avisar = (t) => { $("j-aviso").textContent = t; };
  const irse = (i, contento) => {
    e.puestos[i] = null;
    globos[i].hidden = true;
    if (d3) d3.sale(i, contento);
    if (contento) {
      e.ventas++;
      e.racha++;
      if (window.sonar) window.sonar([880, 1320]);
      if (!quieto) $("j-ventas").animate([{ transform: "scale(1.7)" }, { transform: "none" }], { duration: 260 });
    } else { e.perdidos++; e.racha = 0; avisar("Se fue sin comprar."); }
  };
  const contestar = (i) => {
    const c = e && e.puestos[i];
    if (!c || c.fase !== "pregunta") return;
    if (e.ocupado > 0) return avisar("Termina de contestar primero.");
    c.fase = "contesta";
    e.ocupado = CONTESTAR;
    e.con = i;
    e.contestadas++;
    if (d3) d3.gesto(i, "espera");
    pintarGlobo(i);
  };
  const servir = (pan, boton) => {
    if (!e) return;
    const lista = e.puestos.map((c, i) => ({ c, i })).filter((x) => x.c && x.c.fase === "pide" && x.c.pan === pan).sort((a, b) => a.c.llego - b.c.llego);
    if (!lista.length) {
      avisar("Nadie ha pedido eso todavía.");
      if (!quieto) boton.animate([{ transform: "translateX(-5px)" }, { transform: "translateX(5px)" }, { transform: "none" }], { duration: 160 });
      return;
    }
    const i = lista[0].i;
    volar(boton.querySelector("img"), globos[i], PRECIO[pan]);
    irse(i, true);
    avisar(e.racha > 2 ? "Racha de " + e.racha + " ventas." : "Vendido.");
  };
  // El pan sale volando del mostrador a la mano del cliente y sube lo que pagó.
  const volar = (de, a, precio) => {
    if (quieto || !de.animate) return;
    const o = de.getBoundingClientRect(), d = a.getBoundingClientRect(), c = caja.getBoundingClientRect(), im = de.cloneNode(), n = document.createElement("b");
    const dx = d.left + d.width / 2 - o.left - o.width / 2, dy = Math.min(d.bottom + 60, c.bottom - 60) - o.top - o.height / 2;
    im.className = "vuela";
    im.style.cssText = "left:" + o.left + "px;top:" + o.top + "px;width:" + o.width + "px;height:" + o.height + "px";
    document.body.append(im);
    im.animate([
      { transform: "none", opacity: 1 },
      { transform: "translate(" + dx * 0.5 + "px," + (dy * 0.5 - 90) + "px) rotate(190deg) scale(1.15)", opacity: 1, offset: 0.5, easing: "ease-in" },
      { transform: "translate(" + dx + "px," + dy + "px) rotate(360deg) scale(.62)", opacity: 0.9 },
    ], { duration: 460, easing: "ease-out" }).finished.finally(() => im.remove());
    n.className = "pago";
    n.textContent = "+$" + precio;
    n.style.left = ((d.left + d.width / 2 - c.left) / c.width) * 100 + "%";
    n.style.top = ((d.bottom - c.top) / c.height) * 100 + "%";
    caja.append(n);
    n.animate([{ transform: "translate(-50%,40%) scale(.6)", opacity: 0 }, { transform: "translate(-50%,-20%) scale(1.1)", opacity: 1, offset: 0.25 }, { transform: "translate(-50%,-190%)", opacity: 0 }], { duration: 1100, delay: 380, fill: "backwards", easing: "ease-out" }).finished.finally(() => n.remove());
  };
  const paso = (t) => {
    cuadro = requestAnimationFrame(paso);
    const dt = Math.min(0.1, (t - antes) / 1000);
    antes = t;
    if (!e || !cerca || document.hidden) return;   // Si no se ve, el turno espera.
    e.t += dt;
    e.resta -= dt;
    e.sigue -= dt;
    if (e.ocupado > 0 && (e.ocupado -= dt) <= 0) {
      const c = e.puestos[e.con];
      if (c && c.fase === "contesta") { c.fase = "pide"; c.queda = Math.max(c.queda, 5); pintarGlobo(e.con); }
    }
    if (e.sigue <= 0 && e.resta > 3) {
      const libres = [0, 1, 2].filter((i) => !e.puestos[i]);
      e.sigue = CADA;
      if (libres.length) {
        const i = alAzar(libres);
        e.puestos[i] = { fase: "llega", falta: LLEGAR, llego: e.t, queda: PACIENCIA, pan: alAzar(Object.keys(PANES)), pregunta: PREGUNTAS[e.n++ % PREGUNTAS.length] };
        if (d3) d3.llega(i, QUIENES[e.n % 4]);
      }
    }
    e.puestos.forEach((c, i) => {
      if (!c) return;
      if (c.fase === "llega") { if ((c.falta -= dt) <= 0) { c.fase = e.modo === "con" ? "pide" : "pregunta"; pintarGlobo(i); } return; }
      if (c.fase !== "contesta") c.queda -= dt;
      globos[i].style.setProperty("--p", Math.max(0, c.queda / PACIENCIA));
      if (c.queda <= 0) irse(i, false);
    });
    marcador();
    if (e.resta <= 0) terminar();
  };
  const jugar = (modo) => {
    if (d3) d3.vaciar();
    e = { modo, t: 0, resta: DURA, sigue: quieto ? 0.4 : 1, ocupado: 0, racha: 0, con: -1, n: Math.floor(Math.random() * 6), ventas: 0, perdidos: 0, contestadas: 0, puestos: [null, null, null] };
    globos.forEach((g) => { g.hidden = true; });
    $("j-inicio").hidden = true;
    $("j-fin").hidden = true;
    caja.dataset.jugando = modo;
    if (window.ruido) window.ruido("cortina");
    avisar(modo === "con" ? "Tu página ya contestó las preguntas. Dales su pan." : "Toca la pregunta para contestarla. Luego toca el pan.");
    ubicar();
    marcador();
    cancelAnimationFrame(cuadro);
    antes = performance.now();
    cuadro = requestAnimationFrame(paso);
    caja.scrollIntoView({ block: "start", behavior: quieto ? "auto" : "smooth" });
  };
  const terminar = () => {
    cancelAnimationFrame(cuadro);
    const { modo, ventas, contestadas } = e;
    if (d3) d3.vaciar();
    globos.forEach((g) => { g.hidden = true; });
    mejores[modo] = { ventas, contestadas };
    const nuevo = ventas > record;
    if (nuevo) { record = ventas; try { localStorage.setItem("juego-record", String(record)); } catch { /* sin memoria */ } }
    $("j-record").textContent = record ? (nuevo ? "Es tu mejor turno en este aparato." : "Tu mejor turno en este aparato: " + record + (record === 1 ? " venta." : " ventas.")) : "";
    if (window.ruido) window.ruido("cortina");
    e = null;
    delete caja.dataset.jugando;
    const mayor = Math.max(1, mejores.sin?.ventas || 0, mejores.con?.ventas || 0);
    ["sin", "con"].forEach((m) => {
      const r = mejores[m];
      $("j-n-" + m).textContent = r ? r.ventas + (r.ventas === 1 ? " venta" : " ventas") : "Sin jugar";
      $("j-b-" + m).style.transform = "scaleX(" + (r ? r.ventas / mayor : 0) + ")";
    });
    $("j-titulo").textContent = ventas === 1 ? "Hiciste 1 venta" : "Hiciste " + ventas + " ventas";
    $("j-texto").textContent = modo === "sin"
      ? "Contestaste " + contestadas + (contestadas === 1 ? " pregunta" : " preguntas") + " una por una. Prueba el mismo turno con una página que las conteste por ti."
      : mejores.sin ? "Sin página hiciste " + mejores.sin.ventas + ". Esta vez nadie tuvo que preguntar antes de pedir." : "Nadie tuvo que preguntar antes de pedir. Juega ahora sin página y compara.";
    $("j-otra").textContent = modo === "sin" ? "Jugar con página" : mejores.sin ? "Jugar otra vez" : "Jugar sin página";
    $("j-otra").dataset.modo = modo === "sin" ? "con" : mejores.sin ? "con" : "sin";
    $("j-fin").hidden = false;
    $("j-otra").focus({ preventScroll: true });
  };
  document.querySelectorAll("[data-jugar]").forEach((b) => b.addEventListener("click", () => jugar(b.dataset.jugar)));
  $("j-otra").addEventListener("click", () => jugar($("j-otra").dataset.modo));
  globos.forEach((g, i) => g.addEventListener("click", () => contestar(i)));
  document.querySelectorAll("[data-pan]").forEach((b) => b.addEventListener("click", () => servir(b.dataset.pan, b)));

  // Los clientes en 3D se bajan al acercarse. Sin WebGL el juego funciona igual, con la foto de fondo.
  const hayWebGL = () => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } };
  const ahorra = navigator.connection && navigator.connection.saveData;
  let pedido = false;
  new IntersectionObserver(([x]) => {
    cerca = x.isIntersecting;
    if (d3) d3.seguir(cerca && !document.hidden);
    if (!cerca || pedido || ahorra || !hayWebGL()) return;
    pedido = true;
    import("./3d/juego3d.js?v=0ae2a305").then((m) => m.iniciar(lienzo)).then((x) => {
      d3 = x;
      caja.classList.add("lista");
      d3.seguir(cerca);
      if (e) e.puestos.forEach((c, i) => { if (c) d3.llega(i, QUIENES[i]); });
      ubicar();
    }).catch((err) => console.info("El juego sigue sin 3D:", err.message));
  }, { rootMargin: "350px 0px" }).observe(caja);
  document.addEventListener("visibilitychange", () => { if (d3) d3.seguir(cerca && !document.hidden); });
  addEventListener("resize", () => setTimeout(ubicar, 120));
  ubicar();
}
