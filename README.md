# Rally

Simulador de rally en 3D para el navegador: seis tramos contra el reloj, con daños, clima y copiloto.

## Jugar

**En el navegador, sin instalar nada: https://felipeverameza.github.io/rally/**

En tu computador necesitas [Node.js](https://nodejs.org). Haz doble clic en `jugar.bat`, o ejecuta `npm start`.
Abrir `index.html` con doble clic no sirve: el navegador bloquea el juego.

| Acción | Teclado | Mando de PS5 o PS4 |
| --- | --- | --- |
| Acelerar y frenar | ↑ ↓ o W S | R2 y L2 |
| Doblar | ← → o A D | Palanca izquierda |
| Freno de mano | Espacio | ✕, o palanca derecha para dosificarlo |
| Subir y bajar cambio (manual) | E y Q | R1 y L1 |
| Embrague (manual) | Shift izquierdo | ○ |
| Volver al camino (+5 s) | R | △ |
| Cambiar cámara | C | □ |
| Mirar atrás | B | R3 |
| Telemetría | T | Create o Share |
| Silenciar | M | Cruceta abajo |
| Reiniciar (mantener) | Retroceso | Cruceta arriba |
| Pausa | Esc o P | Options |

Todo se puede cambiar en Ajustes. El mando se conecta por cable o Bluetooth; si no aparece, presiona
cualquier botón. También sirven los de Xbox, y un volante USB después de configurarlo en el menú.

## Qué trae

- **Conducción:** física calculada mil veces por segundo, con gomas, frenos y motor que se calientan, combustible y daños.
- **Manejo:** Ágil, que agarra y dobla más, o Realista, con el agarre de un auto de verdad. Se cambia en Ajustes.
- **Ayudas:** cada una se apaga por separado.
- **Ajuste del auto:** gomas, presión, altura, suspensión, frenos, caja, diferenciales y mapa de motor.
- **Tramos:** seis propios, cuatro horas del día y tres climas, más un editor para dibujar y compartir los tuyos.
- **Modos:** contrarreloj con fantasma, dos rallies con asistencia, y una escuela de seis lecciones.
- **Después de correr:** repetición, foto, comparación de vueltas y telemetría en CSV.

Los tiempos y ajustes se guardan solo en tu navegador. En Ajustes se pueden exportar y borrar.

## Cómo está hecho

JavaScript sin compilación ni librerías que instalar.

| Parte | Archivos |
| --- | --- |
| Física | `src/simulador.js`, `src/superficies.js`, `src/ficha.js` (datos del auto: publicados o estimados) |
| Conducción | `src/mandos.js` (ayudas), `src/entrada.js` (teclado y mandos), `src/piloto.js` (piloto automático) |
| Tramos | `src/tramos.js`, `src/pista.js`, `src/decorado.js`, `src/clima.js`, `src/trazado.js` |
| Reglas | `src/sesion.js`, `src/carrera.js`, `src/rally.js`, `src/escuela.js`, `src/copiloto.js`, `src/logros.js` |
| Datos | `src/ajustes.js`, `src/almacen.js`, `src/marcas.js`, `src/grabacion.js` |
| Imagen | `src/mundo.js`, `src/terreno.js`, `src/camino.js`, `src/bosque.js`, `src/cielo.js`, `src/auto3d.js`, `src/efectos.js` |
| Sonido | `src/sonido.js` |
| Pantallas | `src/juego.js` (une todo), `src/pantallas.js`, `src/menu.js`, `src/hud.js`, `src/editor.js` |
| Idiomas | `src/idioma.js`, `src/ingles.js` |

La física y las reglas no usan la pantalla, así que se prueban sin navegador.

## Pruebas

- `npm test`: física, reglas, seguridad y textos. Toma cerca de un minuto.
- `npm run navegador`: abre el juego completo en Edge o Chrome, sin mostrarlo. Toma unos dos minutos.

Los 200 requerimientos y la prueba de cada uno están en [REQUISITOS.md](REQUISITOS.md).
Con `?piloto` al final de la dirección, el auto maneja solo.

## Créditos

Usa [Three.js](https://threejs.org) (licencia MIT, incluida en `lib/`).
La versión arcade anterior está en [respaldo-arcade/](respaldo-arcade/).
