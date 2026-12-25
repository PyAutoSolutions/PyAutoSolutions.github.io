"use strict";

/* ---------- Muestra al momento ---------- */
{
  const $ = (id) => document.getElementById(id);
  const GIROS = {
    panaderia: { n: "Panadería", t: "Pan recién hecho todos los días", b: "Hacer un pedido", s: ["Concha, $14", "Cuernito, $16", "Bolillo, $4"], c: "#7a3b1d",
      d: '<path d="M8 80C8 42 32 22 60 22s52 20 52 58c0 14-20 20-52 20S8 94 8 80z"/><path d="M60 24v62M40 30C30 46 26 64 27 82M80 30c10 16 14 34 13 52" class="r"/>' },
    taller: { n: "Taller mecánico", t: "Tu coche listo y con precio claro", b: "Pedir una cita", s: ["Afinación, desde $1,400", "Frenos, desde $900", "Revisión, $250"], c: "#b3261e",
      d: '<path d="M8 74c0-10 7-15 18-17l12-19c3-5 7-7 13-7h22c6 0 10 2 14 7l13 18c9 2 13 8 13 16v9c0 3-2 5-5 5H13c-3 0-5-2-5-5z"/><path d="M42 54l8-13h9v13M68 41h6l9 13H68" class="r"/><circle cx="33" cy="87" r="13"/><circle cx="88" cy="87" r="13"/><circle cx="33" cy="87" r="5" class="h"/><circle cx="88" cy="87" r="5" class="h"/>' },
    estetica: { n: "Estética", t: "Corte, color y peinado con cita", b: "Agendar", s: ["Corte, $150", "Tinte, desde $600", "Peinado, $300"], c: "#7a2352",
      d: '<circle cx="34" cy="88" r="15"/><circle cx="86" cy="88" r="15"/><circle cx="34" cy="88" r="7" class="h"/><circle cx="86" cy="88" r="7" class="h"/><path d="M40 74L82 14c5 8 4 16 0 23L51 82zM80 74L38 14c-5 8-4 16 0 23l31 45z"/><circle cx="60" cy="57" r="3" class="h"/>' },
    comida: { n: "Comida", t: "Comida casera para llevar", b: "Ver el menú", s: ["Comida corrida, $95", "Tacos, $18", "Agua fresca, $25"], c: "#9a4a00",
      d: '<path d="M12 56h96c0 26-16 44-36 46H48C28 100 12 82 12 56z"/><path d="M6 48h108" class="l"/><path d="M42 36c-6-8 6-12 0-22M60 36c-6-8 6-12 0-22M78 36c-6-8 6-12 0-22" class="l"/>' },
    papeleria: { n: "Papelería", t: "Útiles, copias e impresiones", b: "Preguntar por algo", s: ["Copias, $1", "Impresiones, desde $3", "Engargolado, $35"], c: "#14507a",
      d: '<path d="M24 12h50l22 22v74H24z"/><path d="M38 52h44M38 68h44M38 84h26" class="r"/><path d="M74 12v22h22" class="r"/>' },
    veterinaria: { n: "Veterinaria", t: "Cuidamos a tu mascota", b: "Pedir una cita", s: ["Consulta, $250", "Vacunas, desde $300", "Baño, desde $200"], c: "#0f5c66",
      d: '<ellipse cx="60" cy="80" rx="27" ry="22"/><ellipse cx="25" cy="56" rx="11" ry="15"/><ellipse cx="95" cy="56" rx="11" ry="15"/><ellipse cx="45" cy="32" rx="11" ry="16"/><ellipse cx="75" cy="32" rx="11" ry="16"/>' },
    otro: { n: "Otro negocio", t: "Lo que necesitas, cerca de ti", b: "Escríbenos", s: ["Servicio uno, $100", "Servicio dos, $200", "Servicio tres, $300"], c: "#12263F",
      d: '<path d="M18 52h84v54H18z"/><path d="M12 20h96l6 26c0 8-6 12-13 12s-13-4-14-10c-1 6-7 10-13 10s-13-4-14-10c-1 6-7 10-14 10s-12-4-13-10c-1 6-7 10-14 10S6 54 6 46z"/><path d="M50 106V76h22v30" class="h"/>' },
  };
  // Objetos fotografiados en 3D para los giros que ya lo tienen. Los demás usan un dibujo.
  const FOTOS = { panaderia: "o_rosa", taller: "o_aceite", estetica: "o_espejo", papeleria: "o_libros" };
  const COLORES = ["#12263F", "#7a3b1d", "#b3261e", "#7a2352", "#14507a", "#0f5c66", "#9a4a00", "#3d3a8c"];
  const LETRAS = { clasica: "Fraunces,Georgia,serif", moderna: "Inter,sans-serif", fuerte: "Barlow,Impact,sans-serif" };
  let color = GIROS.panaderia.c, tocados = false;
  $("m-giro").replaceChildren(...Object.entries(GIROS).map(([v, g]) => new Option(g.n, v)));
  COLORES.forEach((c, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.style.background = c; b.dataset.color = c;
    b.setAttribute("aria-label", "Color " + ["azul marino", "café", "rojo", "vino", "azul", "turquesa", "naranja", "violeta"][i]);
    b.addEventListener("click", () => { color = c; pintar(); });
    $("m-colores").append(b);
  });
  function pintar() {
    const g = GIROS[$("m-giro").value], nombre = $("m-nombre").value.trim() || "Tu negocio", v = $("m-vista");
    v.style.setProperty("--c", color);
    $("m-marco").style.setProperty("--c", color);
    v.style.setProperty("--l", LETRAS[document.querySelector("[name=m-letra]:checked").value]);
    $("m-marco").style.setProperty("--l", v.style.getPropertyValue("--l"));
    v.dataset.letra = document.querySelector("[name=m-letra]:checked").value;
    $("v-nombre").textContent = nombre;
    $("v-titulo").textContent = $("m-frase").value.trim() || g.t;
    $("v-boton").textContent = g.b;
    const foto = FOTOS[$("m-giro").value];
    $("v-foto").hidden = !foto;
    $("v-dibujo").toggleAttribute("hidden", !!foto);
    if (foto) $("v-foto").src = "img/" + foto + ".webp";
    $("v-dibujo").innerHTML = g.d; // Dibujos fijos de esta lista, nunca texto de la persona.
    $("v-horario").textContent = $("m-horario").value.trim() || "Pregunta por el horario";
    $("v-zona").textContent = $("m-zona").value.trim() || "Ciudad de México";
    const servicios = $("m-servicios").value.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 6);
    $("v-servicios").replaceChildren(...servicios.map((s) => {
      const li = document.createElement("li"), corte = s.search(/,\s*(desde\s*)?\$/i);
      const a = document.createElement("span"); a.textContent = corte > 0 ? s.slice(0, corte) : s; li.append(a);
      if (corte > 0) { const b = document.createElement("b"); b.textContent = s.slice(corte + 1).trim(); li.append(b); }
      return li;
    }));
    $("m-colores").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.color === color));
    // Cómo se ve el enlace cuando alguien lo manda por chat
    const im = $("e-imagen").querySelector("img");
    im.hidden = !foto;
    if (foto) im.src = $("v-foto").src;
    $("e-grande").textContent = $("e-titulo").textContent = nombre;
    $("e-texto").textContent = $("v-titulo").textContent;
    $("e-direccion").textContent = (nombre.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "") || "tunegocio") + ".pages.dev";
    guardar();
    ponerMensaje($("m-enviar"), ["Hola, quiero una muestra de página web.", "Negocio: " + nombre, "Giro: " + g.n,
      "Servicios: " + (servicios.join("; ") || "por definir"), "Horario: " + ($("m-horario").value.trim() || "por definir"),
      "Zona: " + ($("m-zona").value.trim() || "por definir"), "Color: " + document.querySelector("#m-colores [aria-pressed=true]").getAttribute("aria-label").slice(6)].join("\n"));
  }
  // Lo escrito se guarda en este aparato para no perderlo al recargar.
  const CAMPOS = ["m-nombre", "m-giro", "m-frase", "m-servicios", "m-horario", "m-zona"], LLAVE = "muestra-v1";
  let listo = false;
  function guardar() {
    if (!listo) return;
    try { localStorage.setItem(LLAVE, JSON.stringify({ campos: CAMPOS.map((id) => $(id).value), color, tocados, letra: document.querySelector("[name=m-letra]:checked").value })); } catch { /* sin espacio o en privado */ }
  }
  const recuperar = () => {
    try {
      const d = JSON.parse(localStorage.getItem(LLAVE));
      if (!d || !Array.isArray(d.campos) || !GIROS[d.campos[1]]) return;
      CAMPOS.forEach((id, i) => { $(id).value = String(d.campos[i] ?? "").slice(0, 400); });
      if (COLORES.includes(d.color)) color = d.color;
      tocados = !!d.tocados;
      const l = document.querySelector("[name=m-letra][value=" + (LETRAS[d.letra] ? d.letra : "clasica") + "]");
      l.checked = true;
    } catch { /* datos dañados: se ignoran */ }
  };
  $("m-limpiar").addEventListener("click", () => {
    try { localStorage.removeItem(LLAVE); } catch { /* nada que borrar */ }
    ["m-nombre", "m-frase", "m-zona"].forEach((id) => { $(id).value = ""; });
    $("m-horario").value = $("m-horario").defaultValue;
    $("m-giro").value = "panaderia";
    document.querySelector("[name=m-letra][value=clasica]").checked = true;
    tocados = false;
    cambiarGiro();
    $("m-nombre").focus();
  });
  const cambiarGiro = () => {
    const g = GIROS[$("m-giro").value];
    color = g.c;
    if (!tocados) $("m-servicios").value = g.s.join("\n");
    if (!COLORES.includes(color)) color = COLORES[0];
    pintar();
  };
  $("m-servicios").addEventListener("input", () => { tocados = true; });
  $("m-giro").addEventListener("change", cambiarGiro);
  $("muestra").addEventListener("input", (e) => { if (e.target.id !== "m-giro") pintar(); });
  document.querySelectorAll("[data-vista]").forEach((b) => b.addEventListener("click", () => {
    $("m-marco").dataset.tam = b.dataset.vista;
    document.querySelectorAll("[data-vista]").forEach((x) => x.setAttribute("aria-pressed", x === b));
  }));
  cambiarGiro();
  recuperar();
  listo = true;
  pintar();
}

/* ---------- Filtro de trabajos ---------- */
{
  const botones = [...document.querySelectorAll("[data-filtro]")], tarjetas = [...document.querySelectorAll("[data-tipo]")];
  botones.forEach((b) => {
    const son = (t) => b.dataset.filtro === "todos" || t.dataset.tipo === b.dataset.filtro;
    b.append(" " + tarjetas.filter(son).length);
    b.addEventListener("click", () => {
      botones.forEach((x) => x.setAttribute("aria-pressed", x === b));
      tarjetas.forEach((t) => { t.hidden = !son(t); });
    });
  });
}

/* ---------- Cotizador ---------- */
{
  const $ = (id) => document.getElementById(id);
  const opciones = [...document.querySelectorAll("#cotizador input[type=checkbox]")];
  const pintar = () => {
    document.querySelectorAll("[data-cotizar]").forEach((b) => { const o = opciones.find((x) => x.dataset.id === b.dataset.cotizar); b.textContent = o && o.checked ? "Quitar de mi cotización" : "Agregar a mi cotización"; });
    const elegidas = opciones.filter((o) => o.checked);
    const total = elegidas.reduce((s, o) => s + Number(o.dataset.precio || 0), 0);
    const porCotizar = elegidas.filter((o) => !o.dataset.precio && !("aparte" in o.dataset)), dominio = elegidas.some((o) => "aparte" in o.dataset);
    const desde = elegidas.some((o) => "desde" in o.dataset) || porCotizar.length > 0;
    $("c-total").textContent = total ? (desde ? "Desde " : "") + pesos(total) : porCotizar.length ? "Por cotizar" : "$0";
    $("c-mitad").textContent = total ? (desde ? "Desde " : "") + pesos(total / 2) : "Por definir";
    $("c-resto").textContent = $("c-mitad").textContent;
    $("c-aparte").textContent = [porCotizar.length ? "Falta cotizar: " + porCotizar.map((o) => o.dataset.nombre.toLowerCase()).join(", ") + "." : "", dominio ? "El dominio no entra en el total." : ""].filter(Boolean).join(" ");
    // El ticket: cada renglón se imprime o se borra sin tocar los demás.
    const lista = $("c-lista"), renglones = new Map([...lista.children].map((li) => [li.dataset.nombre, li]));
    opciones.forEach((o) => {
      const viejo = renglones.get(o.dataset.nombre);
      if (!o.checked) { if (viejo) viejo.remove(); return; }
      if (viejo) { lista.append(viejo); return; }
      const li = document.createElement("li"), a = document.createElement("span"), b = document.createElement("b");
      li.dataset.nombre = a.textContent = o.dataset.nombre;
      b.textContent = o.dataset.precio ? ("desde" in o.dataset ? "desde " : "") + pesos(+o.dataset.precio) : "aparte" in o.dataset ? "aparte" : "por cotizar";
      li.append(a, b);
      lista.append(li);
    });
    lista.classList.toggle("vacia", !elegidas.length);
    ponerMensaje($("c-enviar"), elegidas.length
      ? "Hola, quiero una cotización.\nMe interesa: " + elegidas.map((o) => o.dataset.nombre).join("; ") + (total ? "\nEstimado en la página: " + $("c-total").textContent : "")
      : "Hola, quiero una cotización.");
  };
  $("c-fecha").textContent = new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", dateStyle: "long" }).format(new Date());
  $("cotizador").addEventListener("change", (e) => { pintar(); if (e.target.checked && window.ruido) window.ruido("papel"); });
  $("c-copiar").addEventListener("click", () => copiar($("c-enviar").dataset.mensaje, "Cotización copiada."));
  $("c-vaciar").addEventListener("click", () => { opciones.forEach((o) => { o.checked = false; }); pintar(); });
  // El enlace guarda solo los nombres cortos de lo elegido: #cotizacion=citas,crm
  const claveDe = (o) => o.dataset.id || simple(o.dataset.nombre).replace(/ /g, "-");
  $("c-compartir").addEventListener("click", () => {
    const e = opciones.filter((o) => o.checked).map(claveDe);
    if (!e.length) return avisoCorto("Primero elige algo.");
    copiar(location.href.split("#")[0] + "#cotizacion=" + e.join(","), "Enlace de la cotización copiado.");
  });
  const deEnlace = () => {
    const m = /^#cotizacion=([a-z0-9,-]{1,900})$/.exec(location.hash);
    if (!m) return;
    const e = new Set(m[1].split(","));
    opciones.forEach((o) => { o.checked = e.has(claveDe(o)); });
    pintar();
    document.dispatchEvent(new Event("cotizacion"));
    irA(document.getElementById("precios"));
  };
  addEventListener("hashchange", deEnlace);
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cotizar]");
    if (!b) return;
    const o = opciones.find((x) => x.dataset.id === b.dataset.cotizar);
    o.checked = !o.checked;
    pintar();
    document.dispatchEvent(new Event("cotizacion"));
    avisoCorto(o.checked ? "Agregado. Tu cotización va en " + $("c-total").textContent.toLowerCase() + "." : "Lo quité de tu cotización.");
  });
  pintar();
  deEnlace();
  if (location.hash.startsWith("#cotizacion=")) addEventListener("load", () => setTimeout(deEnlace, 350));
}

/* ---------- Hora de la Ciudad de México ---------- */
{
  const reloj = document.getElementById("hora");
  const pintar = () => { reloj.textContent = new Date().toLocaleTimeString("es-MX", { timeZone: "America/Mexico_City", hour: "2-digit", minute: "2-digit", hour12: false }); };
  pintar();
  setInterval(pintar, 15000);
}

/* ---------- Menú, compartir y saltos ---------- */
{
  const $ = (id) => document.getElementById(id), menu = $("menu");
  $("abrir-menu").addEventListener("click", () => menu.showModal());
  $("cerrar-menu").addEventListener("click", () => menu.close());
  menu.addEventListener("click", (e) => { if (e.target === menu || e.target.closest("a")) menu.close(); });
  $("compartir").addEventListener("click", async () => {
    const datos = { title: document.title, url: location.href.split("#")[0] };
    if (navigator.share) { try { await navigator.share(datos); return; } catch (e) { if (e.name === "AbortError") return; } }
    copiar(datos.url, "Enlace copiado.");
  });
  document.querySelectorAll("[data-saltar]").forEach((b) => b.addEventListener("click", () => document.querySelector(b.dataset.saltar).scrollIntoView({ behavior: "instant" })));
}
