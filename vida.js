"use strict";
/* Vida de las escenas: vapor sobre el pan, estrellas y polillas de noche.
   Solo se dibuja lo que está a la vista y nada corre si la persona pidió menos movimiento. */
{
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const activo = () => document.documentElement.classList.contains("anima") && !quieto.matches && !document.hidden;

  // Las animaciones de CSS (nubes y peatones) solo corren cuando su escena está en pantalla.
  const ver = new IntersectionObserver((l) => l.forEach((x) => x.target.classList.toggle("viva", x.isIntersecting)));
  document.querySelectorAll(".portada,.escenario,.local").forEach((e) => ver.observe(e));
  // Las hojas de dibujos pesan: se piden un poco antes de llegar, y la de la portada cuando ya cargó lo demás.
  const pedir = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { x.target.classList.add("cerca"); pedir.unobserve(x.target); } }), { rootMargin: "900px 0px" });
  document.querySelectorAll(".escenario,.local").forEach((e) => pedir.observe(e));
  addEventListener("load", () => setTimeout(() => document.querySelector(".portada").classList.add("lista-p"), 1200));

  // Un enlace a una sección lejana salta directo, sin arrastrar a la persona por toda la página.
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"],[data-saltar]'), id = a && (a.dataset.saltar || a.getAttribute("href")), meta = id && id.length > 1 && document.querySelector(id);
    if (!meta || Math.abs(meta.getBoundingClientRect().top) < innerHeight * 2) return;
    const raiz = document.documentElement;
    raiz.style.scrollBehavior = "auto";
    setTimeout(() => { raiz.style.scrollBehavior = ""; }, 120);
  }, true);

  const lienzo = (c, dibuja) => {
    if (!c) return;
    const x = c.getContext("2d");
    let cuadro = 0, antes = 0, w = 0, h = 0;
    const medir = () => {
      const k = Math.min(devicePixelRatio || 1, 1.5);
      w = c.clientWidth; h = c.clientHeight;
      c.width = Math.round(w * k); c.height = Math.round(h * k);
      x.setTransform(k, 0, 0, k, 0, 0);
    };
    const paso = (t) => {
      cuadro = requestAnimationFrame(paso);
      const dt = Math.min(0.05, (t - antes) / 1000 || 0);
      antes = t;
      if (!activo()) { x.clearRect(0, 0, w, h); return; }
      x.clearRect(0, 0, w, h);
      dibuja(x, w, h, t / 1000, dt);
    };
    new ResizeObserver(medir).observe(c);
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(cuadro);
      if (e.isIntersecting) { medir(); cuadro = requestAnimationFrame(paso); }
    }).observe(c);
  };

  // Una nube suave con bordes irregulares, dibujada una sola vez.
  const nube = document.createElement("canvas");
  nube.width = nube.height = 128;
  {
    const x = nube.getContext("2d");
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, d = 30 * Math.sqrt(i / 26), r = 16 + (i * 7) % 15, cx = 64 + Math.cos(a) * d, cy = 64 + Math.sin(a) * d, g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, "rgba(255,250,240,.3)"); g.addColorStop(1, "rgba(255,250,240,0)");
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    }
  }
  const hilos = Array.from({ length: 20 }, (_, i) => ({ v: i / 20, x: 0.05 + ((i * 0.618) % 1) * 0.9, r: Math.random() * 6 }));
  lienzo(document.querySelector(".vapor"), (x, w, h, t, dt) => {
    for (const p of hilos) {
      p.v += dt * 0.11;
      if (p.v > 1) { p.v -= 1; p.x = 0.05 + Math.random() * 0.9; }
      const tam = Math.min(w, h) * (0.12 + p.v * 0.34), alto = tam * 1.7;
      x.globalAlpha = Math.sin(Math.PI * p.v) ** 1.3 * 0.55;
      x.save();
      x.translate(p.x * w + Math.sin(t * 0.6 + p.r + p.v * 4) * w * 0.03, h * (0.7 - p.v * 0.55));
      x.rotate(p.r + t * 0.08);
      x.drawImage(nube, -tam / 2, -alto / 2, tam, alto);
      x.restore();
    }
    x.globalAlpha = 1;
  });

  const FAROL = { d: [0.855, 0.5], m: [0.5, 0.735] };   // Lugar de la luz dentro de cada imagen, de 0 a 1.
  // Noche: estrellas arriba y polillas alrededor del farol.
  const estrellas = Array.from({ length: 80 }, (_, i) => [((i * 0.61803) % 1), Math.random() ** 1.6 * 0.34, Math.random() * 1.1 + 0.4, Math.random() * 6]);
  const polillas = Array.from({ length: 7 }, () => ({ a: Math.random() * 6, r: 0.4 + Math.random() * 0.7, v: 1.6 + Math.random() * 1.8, f: Math.random() * 6 }));
  lienzo(document.querySelector(".noche-viva"), (x, w, h, t) => {
    x.fillStyle = "#fff";
    for (const [ex, ey, r, f] of estrellas) {
      x.globalAlpha = 0.28 + 0.42 * Math.sin(t * (0.7 + r) + f) ** 2;
      x.beginPath(); x.arc(ex * w, ey * h, r, 0, 6.29); x.fill();
    }
    // El farol está pintado en la imagen: se calcula dónde quedó según el recorte.
    const ang = innerWidth < 700, iw = ang ? 1000 : 1920, ih = ang ? 1500 : 1200, k = Math.max(w / iw, h / ih), [fx, fy] = ang ? FAROL.m : FAROL.d;
    const cx = w / 2 + (fx - 0.5) * iw * k, cy = h - (1 - fy) * ih * k, R = iw * k * (ang ? 0.075 : 0.04);
    if (cx < -20 || cx > w + 20) { x.globalAlpha = 1; return; }
    if (!ang) {
      const luz = 0.5 + 0.05 * Math.sin(t * 11) * Math.sin(t * 2.7), g = x.createRadialGradient(cx, cy, 0, cx, cy, R * 4.5);
      g.addColorStop(0, "rgba(255,214,140," + luz * 1.5 + ")"); g.addColorStop(0.12, "rgba(255,196,110," + luz * 0.62 + ")"); g.addColorStop(1, "rgba(255,180,90,0)");
      x.globalAlpha = 1;
      x.fillStyle = g;
      x.fillRect(cx - R * 4.5, cy - R * 4.5, R * 9, R * 9);
    }
    x.fillStyle = "#ffe9bd";
    for (const p of polillas) {
      const a = p.a + t * p.v, d = R * (p.r + 0.35 * Math.sin(t * 2.3 + p.f));
      x.globalAlpha = 0.85;
      x.beginPath();
      x.ellipse(cx + Math.cos(a) * d * 1.15, cy + Math.sin(a * 1.4 + p.f) * d * 0.8, 2.1, 0.5 + 1.3 * Math.abs(Math.sin(t * 22 + p.f)), a, 0, 6.29);
      x.fill();
    }
    x.globalAlpha = 1;
  });
}
