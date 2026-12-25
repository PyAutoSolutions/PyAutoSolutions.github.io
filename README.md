# PyAutoSolutions

Página de https://pyautosolutions.github.io

HTML, CSS y JavaScript sin compilar. Lo que se sube a `main` se publica solo.

## Cambiar un precio o un texto de un servicio

1. Abre `servicios.js` y cambia el dato en la lista.
2. Corre `node actualizar.mjs`. También hay que correrlo después de cambiar un archivo `.js` o `.css`, porque les pone su versión. Copia los nombres y precios al HTML, para Google y para quien no tenga JavaScript.
3. Sube los cambios.

## Archivos

- `servicios.js`: todos los servicios y precios
- `catalogo.js`: buscador, filtros y enlaces directos, como `#servicio-citas`
- `demos.js`: tablero, inventario, citas, cotizador, cobranza y la prueba de 120 ventas
- `pagina.js`: vista de muestra, cotizador, menú
- `herramientas.js`: Excel, QR, diagnóstico, zonas GPS, horas perdidas, precio y ganancia
- `historia.js`: movimiento ligado al scroll
- `vida.js`: vapor, estrellas, nubes y peatones
- `juego.js`: minijuego
- `contacto.js`: botones de mensaje. `NUMERO` vacío abre Messenger
- `fuente/`: escenas en 3D antes de juntarlas en `3d/` con esbuild

`pipajunta/` y `anuncios/` son aparte y no se tocan desde aquí.
Los créditos de modelos, texturas y letras están en `creditos.html`.
