"use strict";
/* Movimiento ligado al scroll. Si la persona pide "reducir movimiento" o GSAP no carga,
   la página se queda con todo el contenido a la vista y sin animaciones. */

/* ---------- Mostrador: funciona con o sin animaciones ---------- */
{
  const $ = (id) => document.getElementById(id);
  const GIROS = {
    panaderia: ["Panadería", "Fotos de tu pan, precios, horario y pedidos que llegan por mensaje.", "panaderia", [190, 95]],
    taller: ["Taller", "Servicios con precio desde, solicitud de cita con los datos del coche y cómo llegar.", "taller", [620, 1480]],
    estetica: ["Estética", "Cortes y precios, fotos de tus trabajos y solicitud de cita.", "estetica", [1240, 2090]],
    papeleria: ["Papelería", "Lista de útiles, precios de copias e impresiones y pedidos por mensaje.", "papeleria", [150, 210]],
  };
  const SISTEMAS = { panaderia: ["costos", "punto-venta", "produccion"], taller: ["citas", "portal", "mantenimiento"], estetica: ["citas", "comisiones", "inventario-web"], papeleria: ["punto-venta", "inventario-web", "pronostico"] };
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mesa = document.querySelector(".mesa"), lienzo = $("mostrador");
  let escena3d = null, audio = null, conSonido = true;

  // Sonido corto hecho en el momento. Solo suena después de un toque.
  const sonar = (notas) => {
    if (!conSonido) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
      notas.forEach((f, i) => {
        const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.06;
        o.type = "sine"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.86, t + 0.25);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.11, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
        o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.3);
      });
    } catch { /* Sin audio la sección funciona igual. */ }
  };
  window.sonar = sonar;
  // Ruidos hechos con aire filtrado: la cortina de metal que sube y el ticket que se imprime.
  window.ruido = (cual) => {
    if (!conSonido) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
      const [golpes, cada, tono, fuerza] = cual === "cortina" ? [22, 0.045, 1500, 0.16] : [9, 0.03, 3800, 0.05];
      const largo = Math.ceil(audio.sampleRate * golpes * cada), b = audio.createBuffer(1, largo, audio.sampleRate), d = b.getChannelData(0), uno = Math.floor(audio.sampleRate * cada);
      for (let i = 0; i < largo; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-(i % uno) / (uno * 0.18)) * (1 - i / largo) ** 0.5;
      const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
      s.buffer = b; f.type = "bandpass"; f.frequency.value = tono; f.Q.value = 1.1; g.gain.value = fuerza;
      s.connect(f).connect(g).connect(audio.destination); s.start();
    } catch { /* Sin audio todo funciona igual. */ }
  };
  const elegir = (n) => {
    const [titulo, texto, giro, notas] = GIROS[n];
    $("g-titulo").textContent = titulo;
    $("g-texto").textContent = texto;
    $("g-sistemas").replaceChildren("También le sirve: ", ...SISTEMAS[n].flatMap((id, i, l) => {
      const a = document.createElement("a"); a.href = "#servicio-" + id; a.textContent = SERVICIOS.find((s) => s.id === id).nombre.toLowerCase();
      return [a, i === l.length - 1 ? "." : i === l.length - 2 ? " y " : ", "];
    }));
    $("g-enlace").hidden = false;
    $("g-enlace").dataset.giro = giro;
    document.querySelectorAll("[data-pieza]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.pieza === n));
    sonar(notas);
    if (escena3d) escena3d.tocar(n);
  };
  document.querySelectorAll("[data-pieza]").forEach((b) => b.addEventListener("click", () => elegir(b.dataset.pieza)));
  $("g-enlace").addEventListener("click", () => {
    $("m-giro").value = $("g-enlace").dataset.giro;
    $("m-giro").dispatchEvent(new Event("change"));
  });
  // Timbre de la bicicleta
  $("timbre").addEventListener("click", () => {
    sonar([1480, 1480, 1860, 1480]);
    if (!quieto) $("timbre").parentElement.querySelector(".cuerpo").animate([{ transform: "none" }, { transform: "translateY(-3.5%) rotate(-1.5deg)" }, { transform: "none" }], { duration: 320, easing: "ease-out" });
  });
  $("lampara").addEventListener("click", () => escena3d && escena3d.lampara());
  $("sonido").addEventListener("click", () => {
    conSonido = !conSonido;
    $("sonido").setAttribute("aria-pressed", conSonido);
    $("sonido").textContent = conSonido ? "Sonido activado" : "Sonido apagado";
  });

  // El 3D se baja al acercarse. Si no hay WebGL o falla, se queda la foto.
  const hayWebGL = () => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } };
  const ahorra = navigator.connection && navigator.connection.saveData;
  if ("IntersectionObserver" in window && !ahorra && hayWebGL()) {
    let pedido = false, cerca = false;
    new IntersectionObserver(([e]) => {
      cerca = e.isIntersecting;
      if (escena3d) escena3d.seguir(cerca && !document.hidden);
      if (!cerca || pedido) return;
      pedido = true;
      import("./3d/mostrador3d.js?v=dd96b655").then((m) => m.iniciar(lienzo, { alTocar: elegir, alLampara: (si) => sonar([si ? 1900 : 1300]), quieto, noche: document.documentElement.classList.contains("noche") })).then((x) => {
        escena3d = x;
        $("lampara").hidden = false;
        mesa.classList.add("lista");
        escena3d.seguir(cerca);
      }).catch((e) => console.info("Se queda la foto del mostrador:", e.message));
    }, { rootMargin: "500px 0px" }).observe(mesa);
    document.addEventListener("visibilitychange", () => { if (escena3d) escena3d.seguir(cerca && !document.hidden); });

    // Anaquel de la demostración de inventario
    const caja = $("bodega");
    let pide = false, ve = false;
    new IntersectionObserver(([e]) => {
      ve = e.isIntersecting;
      if (bodega.escena) bodega.escena.seguir(ve && !document.hidden);
      if (!ve || pide) return;
      pide = true;
      import("./3d/bodega3d.js?v=08aa801e").then((m) => m.iniciar($("b-lienzo"), { piezas: bodega.piezas, quieto, alTocar: (i) => $("i-piezas").children[i].querySelector("button").click() })).then((x) => {
        bodega.escena = x; caja.classList.add("lista"); x.seguir(ve);
      }).catch((e) => console.info("Se queda la foto del anaquel:", e.message));
    }, { rootMargin: "300px 0px" }).observe(caja);
  }
}

/* ---------- Escenas ---------- */
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const uno = (s) => document.querySelector(s), todos = (s) => gsap.utils.toArray(s);

  // matchMedia limpia todo solo cuando cambia el tamaño, el giro del celular o la preferencia de movimiento.
  const mm = gsap.matchMedia(), montar = () => mm.add({
    mueve: "(prefers-reduced-motion: no-preference)",
    ancha: "(min-width: 900px)",
    parada: "(orientation: portrait)",
  }, (ctx) => {
    const { mueve, ancha } = ctx.conditions;
    // Una pantalla acostada y muy baja no tiene lugar para las escenas fijas.
    if (!mueve || innerHeight < 480) return;
    const raiz = document.documentElement;
    raiz.classList.add("anima");

    const limpieza = [];   // Lo que hay que limpiar a mano
    gsap.to(".avance", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });

    // 1. Portada en capas
    gsap.timeline({ scrollTrigger: { trigger: ".portada", start: "top top", end: "bottom top", scrub: 0.5 } })
      .to("[data-capa=fondo]", { yPercent: 14, scale: 1.05, ease: "none" }, 0)
      .to("[data-capa=bici]", { yPercent: 7, xPercent: 7, scale: 1.05, ease: "none" }, 0)
      .to("[data-capa=charola]", { yPercent: -28, scale: 1.08, ease: "none" }, 0)
      .to(".portada .dicho", { yPercent: 34, opacity: 0, ease: "none", duration: 0.7 }, 0);

    // El objeto del catálogo gira conforme avanza la lista
    {
      const gira = uno("#gira");
      ScrollTrigger.create({ trigger: ".catalogo", start: "top 80%", end: "bottom 30%", onUpdate: (s) => { const v = (s.progress * 5) % 2, f = Math.round((v > 1 ? 2 - v : v) * 15); gira.style.backgroundPositionX = (f / 15) * 100 + "%"; } });
    }

    // De los papeles al sistema: una secuencia de imágenes 3D que avanza con el dedo
    {
      const lienzo = uno("#r-lienzo"), x = lienzo.getContext("2d"), angosta = innerWidth < 700, TOTAL = angosta ? 34 : 40, carpeta = angosta ? "m" : "d", d = todos(".dichos li");
      const imgs = new Array(TOTAL), p = { f: 0 };
      let pedidas = false, ultimo = -1;
      // Si el cuadro exacto no ha bajado, se usa el más cercano que ya esté.
      const pintar = () => {
        const f = Math.round(p.f);
        let c = -1;
        for (let k = 0; k < TOTAL && c < 0; k++) for (const q of [f - k, f + k]) if (imgs[q] && imgs[q].listo) { c = q; break; }
        if (c < 0 || c === ultimo) return;
        ultimo = c;
        const im = imgs[c], w = lienzo.width, h = lienzo.height, k = Math.max(w / im.width, h / im.height), a = im.width * k, b = im.height * k;
        x.drawImage(im, (w - a) / 2, (h - b) / 2, a, b);
        lienzo.style.opacity = 1;
      };
      const medirL = () => { const k = Math.min(devicePixelRatio || 1, 1.5); lienzo.width = Math.round(lienzo.clientWidth * k); lienzo.height = Math.round(lienzo.clientHeight * k); ultimo = -1; pintar(); };
      const pedir = () => {
        if (pedidas) return;
        pedidas = true; medirL();
        // Primero uno de cada cuatro, para que se vea completa cuanto antes.
        const orden = [...Array(TOTAL).keys()].sort((a, b) => (a % 4 ? 1 : 0) - (b % 4 ? 1 : 0) || a - b);
        orden.forEach((i) => { const im = new Image(); im.decoding = "async"; im.onload = () => { im.listo = true; pintar(); }; im.src = "img/rollo/" + carpeta + String(i).padStart(2, "0") + ".webp"; imgs[i] = im; });
      };
      ScrollTrigger.create({ trigger: ".sistema", start: "top 260%", onEnter: pedir, onEnterBack: pedir });
      gsap.set(d.slice(1), { autoAlpha: 0, y: 34 });
      const t = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: ".sistema .fija", start: "top top", end: "+=300%", pin: true, scrub: 0.5, anticipatePin: 1, onRefresh: () => { if (pedidas) medirL(); }, onEnter: pedir, onEnterBack: pedir } });
      t.to(p, { f: TOTAL - 1, duration: 3, onUpdate: pintar }, 0);
      [1, 2].forEach((i) => t.to(d[i - 1], { autoAlpha: 0, y: -30, duration: 0.18 }, i * 1.02 - 0.16).to(d[i], { autoAlpha: 1, y: 0, duration: 0.24 }, i * 1.02 + 0.06));
      t.to(d[2], { autoAlpha: 0, duration: 0.15 }, 2.62).to({}, { duration: 0.12 }, 3);
      limpieza.push(() => { lienzo.style.opacity = 0; pedidas = false; });
    }

    // Las barras de los niveles y pruebas suben al llegar
    todos(".pruebas > div,.acuerdos li").forEach((e) => gsap.from(e, { y: 60, scale: 0.94, transformOrigin: "left bottom", ease: "none", scrollTrigger: { trigger: e, start: "top 98%", end: "top 74%", scrub: 0.4 } }));

    // 2. Historia fija: cuatro momentos y cuatro pantallas
    {
      const m = todos(".momentos li"), q = todos(".telefono .cuadro");
      gsap.set(m.slice(1), { autoAlpha: 0, y: 34 });
      gsap.set(q.slice(1), { autoAlpha: 0 });
      gsap.set(".telefono", { y: ancha ? 60 : 22, rotation: ancha ? 3 : 0 });
      const t = gsap.timeline({ defaults: { ease: "power1.inOut" }, scrollTrigger: { trigger: ".historia .fija", start: "top top", end: "+=330%", pin: true, scrub: 0.5, anticipatePin: 1 } });
      t.to(".telefono", { y: 0, rotation: 0, duration: 0.6 }, 0).from(".pista", { autoAlpha: 0, duration: 0.3 }, 0.45).to(".interior", { scale: 1.12, duration: 4.2, ease: "none" }, 0)
        .fromTo(".busca .uno", { scale: 1 }, { scale: 1.05, duration: 0.3 }, 0.55);
      [1, 2, 3].forEach((i) => {
        t.to(m[i - 1], { autoAlpha: 0, y: -34, duration: 0.22 }, i - 0.12).to(m[i], { autoAlpha: 1, y: 0, duration: 0.26 }, i + 0.08)
          .to(q[i - 1], { autoAlpha: 0, duration: 0.2 }, i - 0.02).fromTo(q[i], { autoAlpha: 0, yPercent: 6 }, { autoAlpha: 1, yPercent: 0, duration: 0.24 }, i);
      });
      t.to(".pagina img", { yPercent: -38, duration: 0.65 }, 1.22)
        .from(".pedido p", { opacity: 0, x: 24, stagger: 0.1, duration: 0.2 }, 2.18).from(".pedido em", { scale: 0.86, opacity: 0, duration: 0.2 }, 2.55)
        .from(".chat p", { opacity: 0, y: 26, scale: 0.94, stagger: 0.3, duration: 0.24 }, 3.14).to({}, { duration: 0.35 }, 3.85);
    }

    // 3. La bicicleta recorre la calle y pasa por los cuatro pasos
    {
      const calle = uno(".calle"), marco = uno(".escenario"), bici = uno(".ruta .bici"), p = todos(".pasos li");
      const largo = () => calle.offsetWidth - marco.clientWidth;
      const lugar = (a) => (0.125 + 0.75 * a) * calle.offsetWidth - a * largo() - bici.offsetWidth / 2;
      gsap.set(p.slice(1), { autoAlpha: 0, y: 26 });
      // El ciclista da un pedalazo cada 2.44 vueltas de rueda, como la cadena de la bicicleta.
      const cuerpo = uno(".ruta .cuerpo"), pedal = { r: 0 };
      let puesto = -1;
      const pedalear = () => { const f = Math.floor((pedal.r / 360 / 2.44) * 12) % 12; if (f !== puesto) { puesto = f; cuerpo.style.backgroundPositionX = (f / 11) * 100 + "%"; } };
      const t = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: ".ruta .fija", start: "top top", end: "+=360%", pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true } });
      t.fromTo(calle, { x: 0 }, { x: () => -largo(), duration: 3 }, 0.15).fromTo(bici, { x: () => lugar(0) }, { x: () => lugar(1), duration: 3 }, 0.15)
        .to(".rueda", { rotation: 2700, duration: 3 }, 0.15).to(pedal, { r: 2700, duration: 3, onUpdate: pedalear }, 0.15);
      [1, 2, 3].forEach((i) => t.to(p[i - 1], { autoAlpha: 0, y: -26, duration: 0.16 }, i - 0.47).to(p[i], { autoAlpha: 1, y: 0, duration: 0.2 }, i - 0.3));
      t.to({}, { duration: 0.2 }, 3.15);
    }

    // 4. La foto crece hasta llenar la pantalla
    gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: ".crece .fija", start: "top top", end: "+=170%", pin: true, scrub: 0.5, anticipatePin: 1 } })
      .fromTo(".marco-foto", { scale: ancha ? 0.62 : 0.8, borderRadius: 44 }, { scale: 1, borderRadius: 0, duration: 1 }, 0)
      .fromTo(".marco-foto img", { scale: 1.35 }, { scale: 1, duration: 1 }, 0)
      .fromTo(".crece .ancho", { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.35 }, 0.88).to({}, { duration: 0.25 });

    // 5. Cifras y barras, al ritmo del scroll
    todos("[data-cuenta]").forEach((e) => {
      const fin = +e.dataset.cuenta, n = { v: 0 };
      gsap.to(n, { v: fin, ease: "none", onUpdate: () => { e.textContent = Math.round(n.v); }, scrollTrigger: { trigger: ".cifras .mayor", start: "top 88%", end: "top 35%", scrub: 0.4 } });
    });
    gsap.from(".barras i", { scaleX: 0, ease: "none", stagger: 0.12, scrollTrigger: { trigger: ".cifras .mayor", start: "top 88%", end: "top 35%", scrub: 0.4 } });

    // 6. Títulos palabra por palabra. La portada y las escenas fijas llevan su propio ritmo.
    const partidos = todos("section h2").filter((h) => !h.closest(".fija"));
    partidos.forEach((h) => {
      h.dataset.texto = h.textContent;
      h.replaceChildren(...h.textContent.split(" ").flatMap((w, i) => {
        const s = document.createElement("span"); s.className = "pal"; s.textContent = w;
        return i ? [" ", s] : [s];
      }));
      gsap.from(h.children, { opacity: 0.62, y: 34, stagger: 0.14, ease: "power2.out", scrollTrigger: { trigger: h, start: "top 94%", end: "top 62%", scrub: 0.4 } });
    });

    // 7. Cinta: avanza sola y acelera con el scroll
    const tira = uno(".tira"), mover = gsap.quickSetter(tira, "xPercent");
    let x = 0, empuje = 0, visible = false;
    const st = ScrollTrigger.create({ trigger: ".cinta", start: "top bottom", end: "bottom top", onToggle: (s) => { visible = s.isActive; }, onUpdate: (s) => { empuje = gsap.utils.clamp(-9, 9, s.getVelocity() / 260); } });
    visible = st.isActive;
    const cinta = (t, dt) => {
      if (!visible) return;
      empuje *= 0.94;
      x = gsap.utils.wrap(-50, 0, x - (dt / 1000) * (1.6 + empuje));
      mover(x);
    };
    gsap.ticker.add(cinta);

    // 8. Panes que flotan
    todos(".flotan img").forEach((o, i) => {
      gsap.fromTo(o, { yPercent: 40 + i * 18 }, { yPercent: -50 - i * 14, ease: "none", scrollTrigger: { trigger: ".cifras", start: "top bottom", end: "bottom top", scrub: 0.8 } });
      gsap.to(o, { rotation: i % 2 ? -14 : 14, duration: 5 + i, yoyo: true, repeat: -1, ease: "sine.inOut", scrollTrigger: { trigger: ".cifras", start: "top bottom", end: "bottom top", toggleActions: "play pause resume pause" } });
    });

    // Las fotos de servicios se acercan un poco al pasar
    todos(".foto-s img,.foto-yo img").forEach((im) => gsap.fromTo(im, { scale: 1.16, yPercent: -4 }, { scale: 1, yPercent: 4, ease: "none", scrollTrigger: { trigger: im.parentElement, start: "top bottom", end: "bottom top", scrub: 0.5 } }));

    // 10. Cierre: las luces del local se encienden al llegar
    gsap.fromTo(".cierre .luces", { opacity: 0 }, { opacity: 1, ease: "none", scrollTrigger: { trigger: ".cierre", start: "top 45%", end: "bottom bottom", scrub: 0.4 } });
    gsap.fromTo("[data-capa=noche]", { yPercent: -9, scale: 1.12 }, { yPercent: 0, scale: 1, ease: "none", scrollTrigger: { trigger: ".cierre", start: "top bottom", end: "bottom bottom", scrub: 0.5 } });

    // Al abrir una pregunta o cambiar de pestaña cambia el alto: se vuelve a medir.
    let espera;
    const medir = () => { clearTimeout(espera); espera = setTimeout(() => (ScrollTrigger.isScrolling() ? medir() : ScrollTrigger.refresh()), 180); };
    document.addEventListener("toggle", medir, true);
    const cambios = (e) => { if (e.target.closest("[role=tab],[data-filtro],[data-abrir],#ex-ejemplo,#ex-borrar")) medir(); };
    document.addEventListener("click", cambios);
    document.addEventListener("alto", medir);

    return () => {
      limpieza.forEach((f) => f());
      document.removeEventListener("alto", medir);
      raiz.classList.remove("anima");
      gsap.ticker.remove(cinta);
      clearTimeout(espera);
      document.removeEventListener("toggle", medir, true);
      document.removeEventListener("click", cambios);
      partidos.forEach((h) => { h.textContent = h.dataset.texto; });
      todos("[data-cuenta]").forEach((e) => { e.textContent = e.dataset.cuenta; });
    };
  });

  // Botón para pausar el movimiento. Se recuerda en este aparato.
  const boton = document.getElementById("mov");
  let pausa = false;
  try { pausa = localStorage.getItem("movimiento") === "no"; } catch { /* sin memoria */ }
  const poner = () => { boton.textContent = pausa ? "Activar el movimiento" : "Pausar el movimiento"; boton.setAttribute("aria-pressed", pausa); };
  boton.addEventListener("click", () => {
    pausa = !pausa;
    try { localStorage.setItem("movimiento", pausa ? "no" : "si"); } catch { /* sin memoria */ }
    if (pausa) mm.revert(); else montar();
    poner();
    boton.scrollIntoView({ block: "center", behavior: "instant" });
  });
  poner();
  if (!pausa) montar();
} else document.getElementById("mov").hidden = true;
