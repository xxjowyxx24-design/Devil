# Imperios: Oleadas (v0.2, prototipo)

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
Primera oleada a los 2:00 y luego cada 75 s. Victoria al resistir 10:00, con opción de seguir en modo infinito.

## Pendiente
Puentes y caminos, subir tropas a muros, guarecerse en edificios, rutas que rodeen obstáculos, equilibrio, reconexión.
