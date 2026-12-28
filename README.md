# Imperios: Oleadas (v0.1, prototipo)

## Obtener el APK
1. Crea un repositorio en GitHub y sube TODO el contenido de esta carpeta (incluida `.github`).
2. Pestaña **Actions** → workflow **APK** → al terminar, descarga `app-debug.apk` desde la release `imperios-apk`.

## Probar en el navegador
Abre `www/index.html` (modo Un Jugador).

## Multijugador
En un PC con Node 22: `node server/server.js`. En el juego escribe `ws://IP_DEL_PC:8080` (misma Wi-Fi).
Para jugar por internet hay que alojar el servidor (idealmente con `wss://`).
El móvil del creador ejecuta la partida: no debe salir de la app.

## Controles
Toque: seleccionar / mover / atacar. Arrastrar: mover cámara. Pellizco: zoom.
Mantener y arrastrar: selección múltiple. Subir a un barco: selecciona tropas y toca el barco.

## Estado
Hecho: 6 islas + central, recursos, edificios, tropas en 8 direcciones, barco, mina de uranio, portal y Super Dios,
4 enemigos por oleadas, tregua, eliminación y bonusPop, IA compañera básica, sala con código, HUD y minimapa.

Pendiente:
- Arte final por imperio (hoy es dibujo procedural; tropas distinguidas sobre todo por color).
- Animaciones de muerte; animaciones más ricas.
- Puentes y caminos; subir tropas a muros y torreones; guarecerse en edificios.
- Iconos dorados en botones, estados encadenado y recarga radial.
- Rutas que rodeen obstáculos (hoy las tropas van en línea recta).
- Equilibrio de juego y reconexión en multijugador.

## Decisiones asumidas (cámbialas si quieres)
- Mejora de Héroe: 300 oro en el Ayuntamiento.
- Población inicial máxima 10; cada Casa +5, hasta 30.
- Mina de Piedra: 5/s. Oleada cada 75 s.
- El Super Dios tarda 1 minuto en invocarse.
