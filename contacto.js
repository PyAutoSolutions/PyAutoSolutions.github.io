"use strict";
// Cuando tengas el chip, escribe aquí tus 10 dígitos, sin espacios.
// Ejemplo: const NUMERO = "5512345678";
// Mientras esté vacío, los botones abren el Messenger de la página de Facebook.
const NUMERO = "";

const MENSAJE = "Hola, vi tu página y quiero preguntar por un servicio. En mi negocio pasa esto: ";
const HAY_NUMERO = /^\d{10}$/.test(NUMERO);

function avisoCorto(texto) {
  const a = document.getElementById("aviso");
  a.textContent = texto;
  a.hidden = false;
  clearTimeout(avisoCorto.reloj);
  avisoCorto.reloj = setTimeout(() => { a.hidden = true; }, 4500);
}

async function copiar(texto, listo) {
  try {
    await navigator.clipboard.writeText(texto);
    avisoCorto(listo);
  } catch {
    // Respaldo para navegadores que no dan permiso de copiar.
    const t = document.createElement("textarea");
    t.value = texto;
    t.style.cssText = "position:fixed;opacity:0";
    document.body.append(t);
    t.select();
    const bien = document.execCommand("copy");
    t.remove();
    avisoCorto(bien ? listo : "Tu navegador no dejó copiar. Selecciona el texto y cópialo.");
  }
}

const enlaceWhatsApp = (mensaje) => "https://wa.me/52" + NUMERO + "?text=" + encodeURIComponent(mensaje);

// Pone un mensaje en un botón. Con WhatsApp va escrito; con Messenger se copia para pegarlo.
function ponerMensaje(boton, mensaje) {
  boton.dataset.mensaje = mensaje;
  if (HAY_NUMERO) boton.href = enlaceWhatsApp(mensaje);
}

document.querySelectorAll("[data-escribir]").forEach((b) => ponerMensaje(b, MENSAJE));
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-enviar]");
  if (b && !HAY_NUMERO) copiar(b.dataset.mensaje, "Mensaje copiado. Pégalo en el chat.");
});

if (HAY_NUMERO) {
  document.getElementById("pie-whatsapp").hidden = false;
  document.querySelector(".fijo .boton").textContent = "Mándame WhatsApp";
  document.querySelectorAll("[data-nota-chat]").forEach((n) => { n.textContent = "Se abre WhatsApp con el mensaje ya escrito. Tú decides si lo mandas."; });
}
