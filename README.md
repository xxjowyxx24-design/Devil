# Imperios: Oleadas (v0.3, prototipo)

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
`www/art/` son recortes de las láminas de referencia. Las tropas tienen 3 poses por tipo; las 8 direcciones se
obtienen combinándolas y reflejándolas, y las animaciones son transformaciones del sprite (no fotogramas propios).
Sin lámina (dibujados por código): muro, puerta, torreón, torres, MegaTorre, mercado, mina de uranio, recursos del mapa.

## Reglas
- Antes de empezar cada jugador elige imperio (se pueden repetir).
- Tregua de 10 minutos con oleadas cada 2 minutos y comercio. Después: sin oleadas ni comercio, todos contra todos; gana el último en pie.
- Población máxima 50. Los edificios suben a nivel 2 y 3 cada 3 minutos (+25 % y +50 % de vida, producción, daño y velocidad de entrenamiento).
- Héroe: Cuartel, 1,5 veces la vida y el daño del soldado de espada. Entrenar uno desbloquea la Mina de Uranio (20/min).
- Puentes: CONSTRUIR → Puente y toca una isla vecina (200 madera, 100 piedra). A la central solo después del minuto 10.
- Comercio (con Mercado): cambio justo según valor, con el banco o proponiéndolo a otro jugador.

## Pendiente
Subir tropas a muros, guarecerse en edificios, rutas que rodeen edificios, equilibrio probado con jugadores, reconexión.
