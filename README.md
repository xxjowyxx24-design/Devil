# Imperios: Oleadas (v0.4, prototipo)

## Obtener el APK
1. Crea un repositorio en GitHub y sube TODO el contenido de esta carpeta (incluida `.github`).
2. Pestaña **Actions** → workflow **APK** → al terminar, descarga `app-debug.apk` desde la release `imperios-apk`.

## Probar en el navegador
Abre `www/index.html`.

## Multijugador
Solo nombre y código de 5 dígitos. Usa brokers MQTT públicos y gratuitos (EMQX / HiveMQ) como repetidor:
no hay garantías de servicio ni privacidad (no escribas datos personales en el chat).
El móvil del creador ejecuta la partida: no debe salir de la app.

## Controles
Toque: seleccionar / mover / atacar. Arrastrar: mover cámara (también sobre el minimapa). Pellizco: zoom.
Mantener y arrastrar: selección múltiple.

## Arte
`www/art4/` son recortes de las láminas de diseño (6 imperios, menú e interfaz). Las tropas usan las vistas
de cada dirección (algunas reflejadas) y las animaciones son transformaciones del sprite.
Provisionales, sin lámina: Molino/Granja, Herrería, Templo y Sacerdote (compuestos a partir de la casa y el aldeano).
La música es una composición original sintetizada en `www/sound.js`.
Las torres están retiradas del juego (sus recortes siguen en `www/art4/`).

## Reglas
- Antes de empezar cada jugador elige imperio (se pueden repetir).
- Tregua de 10 minutos con oleadas cada 2 minutos y comercio. Después: sin oleadas ni comercio, todos contra todos; gana el último en pie.
- Población máxima 50. Los edificios suben a nivel 2 y 3 cada 3 minutos (+25 % y +50 % de vida, producción, daño y velocidad de entrenamiento).
- Comida: la Granja produce 6/s; la gastan aldeanos y tropas.
- Herrería: 3 niveles de daño y de defensa. Templo: sacerdotes que curan.
- Cada jugador elige su color.
- Héroe: Cuartel, 1,5 veces la vida y el daño del soldado de espada. Entrenar uno desbloquea la Mina de Uranio (20/min).
- Puentes: CONSTRUIR → Puente y toca una isla vecina (200 madera, 100 piedra). A la central solo después del minuto 10.
- Comercio (con Mercado): cambio justo según valor, con el banco o proponiéndolo a otro jugador.

## Pendiente
Subir tropas a muros, rutas que rodeen edificios, equilibrio probado con jugadores, reconexión.
