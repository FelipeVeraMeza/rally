# Rally

Simulador de rally en 3D para el navegador: una vuelta de ripio contra el reloj.

## Jugar

**En el navegador, sin instalar nada: https://felipeverameza.github.io/rally/**

Para jugarlo en tu computador sin internet necesitas [Node.js](https://nodejs.org). Haz doble clic en `jugar.bat`, o ejecuta `npm start`.
No hay que instalar nada más. Abrir `index.html` con doble clic no sirve: el navegador bloquea el juego.

| Acción | Teclado | Mando de PS5 o PS4 |
| --- | --- | --- |
| Acelerar y frenar | ↑ ↓ o W S | R2 y L2 |
| Doblar | ← → o A D | Palanca izquierda |
| Freno de mano | Espacio | ✕ |
| Subir y bajar cambio (manual) | E y Q | R1 y L1 |
| Volver al camino | R | △ |
| Cambiar cámara | C | □ |
| Telemetría | T | Create o Share |
| Silenciar | M | Cruceta abajo |
| Pausa | Esc | Options |

El mando se conecta por cable o Bluetooth. Si no aparece, presiona cualquier botón: el navegador no lo
muestra hasta entonces. También sirve uno de Xbox. En el menú se eligen con la cruceta y ✕ las ayudas,
el tipo de cambios y la vibración. El récord se guarda en el navegador, separado con y sin ayudas.

## Cómo funciona

El auto es un cuerpo rígido con cuatro ruedas independientes, calculado mil veces por segundo.

- `src/ficha.js`: datos del auto (peso, motor, suspensión, frenos). Indica cuáles son publicados y cuáles estimados.
- `src/simulador.js`: neumáticos, suspensión, motor, caja, diferenciales y choques.
- `src/mandos.js`: el conductor. Convierte teclas o mando en volante, pedales y cambios, con o sin ayudas.
- `src/entrada.js` y `src/vibracion.js`: teclado, mandos de PlayStation y Xbox, y vibración.
- `src/pista.js`: trazado, relieve y agarre del camino.
- `src/telemetria.js`: panel de fuerzas por rueda.
- `src/auto3d.js`, `src/mundo.js`, `src/polvo.js`, `src/sonido.js`: imagen y sonido.

`npm test` compara el simulador con resultados teóricos. Con `?piloto` al final de la dirección,
el auto maneja solo. El avance está en [REQUISITOS.md](REQUISITOS.md).

La versión arcade anterior está en `respaldo-arcade/`. Con el juego abierto, entra a
`/respaldo-arcade/index.html`.

Usa [Three.js](https://threejs.org) (licencia MIT, incluida en `lib/`).
