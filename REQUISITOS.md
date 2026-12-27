# Requerimientos

Son 200: 139 funcionales (lo que hace el juego) y 61 no funcionales (qué tan bien lo hace).
Los 200 están hechos. Cada uno indica las pruebas automáticas que lo comprueban.

| Pruebas | Qué revisan | Cómo se corren |
| --- | --- | --- |
| S, A, H | Física, daños, ajustes y manejo del auto | `npm test` |
| C, T | Carrera y tramos | `npm test` |
| M, L | Mandos, copiloto, rally, tiempos y editor | `npm test` |
| Q, D | Seguridad, idioma, código y este documento | `npm test` |
| N | El juego completo en Edge y Chrome | `npm run navegador` |

Las pruebas usan un mando simulado y no juzgan si el juego se ve o suena bien.
Lo que falta comprobar o depende de otros está en [Fuera de alcance](#fuera-de-alcance).

## Funcionales

### Movimiento y choques

| Código | Requerimiento | Pruebas |
| --- | --- | --- |
| RF-001 | Los 1.420 kg del auto se apoyan en las cuatro ruedas, y detenido no se mueve solo | S01 |
| RF-002 | Al frenar, el peso pasa a las ruedas delanteras según la fórmula teórica | S02 |
| RF-003 | En curva, el peso pasa a las ruedas de afuera según la fórmula teórica | S03 |
| RF-004 | En el aire cae con la gravedad real y conserva el giro que traía | S09, S10 |
| RF-005 | En subida pierde velocidad según la pendiente | S27 |
| RF-006 | En bajada y en neutro rueda solo; con el freno puesto queda quieto | S26 |
| RF-007 | Puede volcar, y queda apoyado en el techo sin atravesar el suelo | S29 |
| RF-008 | El aire frena el auto y lo aplasta contra el suelo, según el cuadrado de la velocidad | S32 |
| RF-009 | Se comporta igual hacia la izquierda y hacia la derecha | S40 |
| RF-010 | Un choque frontal contra un árbol lo detiene | S30 |
| RF-011 | Un choque de costado lo hace girar | S31 |
| RF-012 | Una roca baja levanta el auto y un golpe alto lo inclina | A09 |
| RF-013 | Los letreros se caen al chocarlos y casi no frenan el auto | A10, N16 |

### Suspensión y neumáticos

| Código | Requerimiento | Pruebas |
| --- | --- | --- |
| RF-014 | Cada resorte se comprime según la carga que recibe | S23 |
| RF-015 | Los amortiguadores calman el rebote | S24 |
| RF-016 | Una caída fuerte llega al tope de la suspensión | S25 |
| RF-017 | A alta velocidad, las lomas despegan el auto | C07 |
| RF-018 | La geometría de la suspensión reduce el hundimiento al frenar | A36 |
| RF-019 | La fuerza en curva nunca supera el agarre disponible | S08 |
| RF-020 | La distancia de frenado se acerca a la teórica, y crece con menos agarre | S06, S07 |
| RF-021 | Con las ruedas bloqueadas, el auto no dobla | S22 |
| RF-022 | El asfalto agarra más que el ripio, y el hielo mucho menos | A25 |
| RF-023 | En asfalto, deslizar de más pierde agarre; en ripio no | A26 |
| RF-024 | Derrapar calienta las gomas, y frías o recalentadas agarran menos | A17, A18 |
| RF-025 | Las gomas se gastan más al derrapar, y gastadas agarran menos | A19, A20 |
| RF-026 | Un golpe muy fuerte pincha la rueda, que pasa a frenar y agarrar menos | A23 |
| RF-027 | El agua del camino frena el auto | A27 |

### Motor, caja y frenos

| Código | Requerimiento | Pruebas |
| --- | --- | --- |
| RF-028 | Acelera de 0 a 100 km/h sobre ripio en el tiempo de un auto de rally | S04 |
| RF-029 | La velocidad máxima queda entre 175 y 200 km/h | S05 |
| RF-030 | El limitador corta el motor cerca de 7.500 rpm | S12 |
| RF-031 | El turbo tarda en cargar | S13 |
| RF-032 | En neutro, el motor sube de vueltas sin mover el auto | S14 |
| RF-033 | Al soltar el acelerador el motor frena el auto, y más en marcha corta | S15 |
| RF-034 | Las vueltas del motor corresponden a la velocidad y la marcha | S11 |
| RF-035 | La caja corta la fuerza mientras cambia | S17 |
| RF-036 | No engrana una marcha que rompería el motor, ni reversa andando | S16 |
| RF-037 | Sin diferencial central, los dos ejes giran a la misma velocidad media | S18 |
| RF-038 | Los autoblocantes mandan fuerza a la rueda que tiene agarre | S21 |
| RF-039 | El combustible se gasta según cuánto se acelera, y el auto se aliviana | A01, A03 |
| RF-040 | Sin combustible, el motor deja de empujar | A02 |
| RF-041 | El control de largada mantiene el motor bajo 5.200 rpm | A39 |
| RF-042 | Con embrague manual, el auto se cala si se suelta sin acelerar, y vuelve a partir | A40 |
| RF-043 | El freno de mano bloquea las ruedas traseras y las suelta de la transmisión | S19 |
| RF-044 | El freno de mano hace rotar el auto en curvas cerradas | S20 |
| RF-045 | Los frenos se calientan al frenar y se enfrían andando | A15 |
| RF-046 | Los frenos muy calientes frenan menos | A16 |

### Daños

| Código | Requerimiento | Pruebas |
| --- | --- | --- |
| RF-047 | Un choque de frente daña el radiador; el motor se recalienta y pierde fuerza | A04, A05 |
| RF-048 | Un golpe en una rueda daña su suspensión y tuerce la dirección | A06 |
| RF-049 | Con la dirección torcida, el auto se va hacia un lado | A07 |
| RF-050 | Un golpe suave o un salto normal no rompen nada | A08, A24 |
| RF-051 | Forzar cambios imposibles daña la caja y la hace más lenta | A13 |
| RF-052 | Los daños se pueden desactivar | A14 |
| RF-053 | Volver al camino no repara los daños; repararlo deja el auto como nuevo | A11, A12, L14 |

### Ajuste del auto

| Código | Requerimiento | Pruebas |
| --- | --- | --- |
| RF-054 | Se puede elegir goma blanda, que agarra más, o dura, que dura más | A21 |
| RF-055 | La presión de las gomas se ajusta, y fuera de lo ideal quita agarre | A22 |
| RF-056 | Se ajusta la altura del auto, que también cambia el centro de gravedad | A28 |
| RF-057 | Se ajustan resortes y barras, y más duros inclinan menos el auto | A29 |
| RF-058 | Se ajustan los amortiguadores, y más duros calman antes el rebote | A30 |
| RF-059 | Se ajusta el reparto de frenos, que decide qué eje se bloquea primero | A31 |
| RF-060 | Se eligen relaciones de caja: cortas aceleran más y corren menos | A32 |
| RF-061 | Se ajusta el bloqueo de los diferenciales | A33 |
| RF-062 | Se ajusta la caída de las ruedas, que mejora el agarre en curva | A34 |
| RF-063 | Se ajusta la convergencia de las ruedas | A35 |
| RF-064 | El mapa de motor de ataque mantiene el turbo cargado al soltar el acelerador | A37 |
| RF-065 | El mapa de motor de ahorro gasta menos y empuja menos | A38 |

### Ayudas al conductor

| Código | Requerimiento | Pruebas |
| --- | --- | --- |
| RF-066 | Cada ayuda se puede apagar por separado | A42 |
| RF-067 | Con ayudas, las ruedas patinan poco, y al soltar las teclas en un derrape el auto se endereza solo | S33, H06 |
| RF-068 | Con ayudas, una persona con teclado o mando se mantiene en el camino en los seis tramos, sin trompos | H04, H05 |
| RF-069 | La caja automática sube al acelerar y baja al frenar; en manual no cambia sola | S34, S36 |
| RF-070 | En automático, mantener el freno detenido pone reversa, y acelerar vuelve a primera | S35 |
| RF-071 | Se elige entre manejo ágil, que agarra y dobla más, y realista, con el agarre de un auto de verdad | H08 |
| RF-072 | La sensibilidad del volante y la zona muerta de la palanca se pueden ajustar | A43, M18 |
| RF-073 | En la largada se puede acelerar el motor sin que el auto se mueva, y al partir sale derecho | S37, H01 |

### Teclado, mando y volante

| Código | Requerimiento | Pruebas |
| --- | --- | --- |
| RF-074 | El teclado acelera, dobla y frena, y un toque corto no descontrola el auto | N03, H02, H03 |
| RF-075 | Reconoce los mandos de PS5, PS4 y Xbox | M01 |
| RF-076 | Los gatillos del mando aceleran y frenan de forma gradual | M02, M11 |
| RF-077 | La palanca izquierda dobla de forma gradual y no se mueve sola | M03, M11 |
| RF-078 | El mando tiene freno de mano en la equis, y uno gradual en la palanca derecha | M05, M17, A41 |
| RF-079 | El mando vibra más al derrapar, fuerte al chocar y nada en reposo | M09, N61 |
| RF-080 | Teclado y mando funcionan a la vez | M07 |
| RF-081 | La pantalla muestra los botones del aparato que se está usando | M10, N61 |
| RF-082 | Cualquier tecla se puede cambiar, y si estaba ocupada se intercambian | M13, M15, N47 |
| RF-083 | Cualquier botón del mando se puede cambiar | M14, M15 |
| RF-084 | Un volante USB que el navegador no reconoce se configura en tres pasos | M16, N70 |
| RF-085 | Los menús se recorren completos con el mando | M06, M20, N62 |
| RF-086 | Los menús se recorren completos con el teclado | N48 |
| RF-087 | En un teléfono aparecen botones para manejar | N63 |

### Tramos, clima y editor

| Código | Requerimiento | Pruebas |
| --- | --- | --- |
| RF-088 | Hay seis tramos distintos, y uno mide más de 5 km | T01, N40 |
| RF-089 | Todos los tramos se pueden completar sin salirse ni chocar | T04, C03 |
| RF-090 | Ningún tramo se cruza consigo mismo ni se sale del mapa | T02, C01 |
| RF-091 | Ningún árbol, roca o letrero queda sobre el camino | T03, C02 |
| RF-092 | Hay seis superficies, y algunos tramos cambian de una a otra | T05 |
| RF-093 | La huella agarra más que el borde, y el borde más que el pasto | C05 |
| RF-094 | El camino es irregular pero no tiene escalones artificiales | C06, T12 |
| RF-095 | Las curvas tienen inclinación hacia adentro | T06 |
| RF-096 | Hay baches y cunetas más bajos que el camino | T07 |
| RF-097 | Hay cruces de agua que salpican al pasar | T08, N16 |
| RF-098 | Cada pasada hunde más la huella | T09 |
| RF-099 | Se puede correr en cuatro horas del día y tres climas | L34, N41 |
| RF-100 | La lluvia quita agarre, sobre todo en asfalto | T10, L35 |
| RF-101 | De noche oscurece y el auto enciende los faros; la niebla acorta la vista | N41 |
| RF-102 | Un editor permite dibujar un tramo propio con el mouse y correrlo | L31, N44, N45 |
| RF-103 | El editor rechaza los trazados imposibles y dice por qué | L32 |
| RF-104 | Un tramo propio se comparte copiando un texto | L33, N44 |

### Carrera y tiempos

| Código | Requerimiento | Pruebas |
| --- | --- | --- |
| RF-105 | La carrera parte con cuenta regresiva y avisa largada, controles y meta | N02, L01 |
| RF-106 | La vuelta se divide en ocho parciales | C03, N31 |
| RF-107 | Detecta si el jugador se salta un control, y permite recuperarlo | C09 |
| RF-108 | Volver al camino suma cinco segundos y deja el auto derecho; también se puede volver manejando | L14, C13, N06, H07 |
| RF-109 | Avisa cuando se maneja en sentido contrario | L13 |
| RF-110 | Entrega medallas según el tiempo, y el oro de cada tramo se puede conseguir | L23, L36, N31 |
| RF-111 | Guarda los diez mejores tiempos, y el récord solo cambia si se mejora | L25, C10, N36 |
| RF-112 | Separa los tiempos por tipo de manejo, ayudas, lluvia y noche | L26 |
| RF-113 | En pausa, el reloj se detiene | N04 |
| RF-114 | Una carrera nueva parte con el auto y el camino como nuevos | L15, N14, N15 |
| RF-115 | Se corre contra el fantasma del récord, con la diferencia en pantalla | L03, N32 |
| RF-116 | Se puede ver la repetición, con varias cámaras y velocidades | N33 |
| RF-117 | Se comparan dos vueltas en un gráfico que muestra dónde se gana tiempo | L06, N34 |
| RF-118 | La telemetría de la vuelta se descarga en un archivo CSV | L07, N35 |
| RF-119 | Se puede guardar una foto de la carrera | N38 |

### Rally, escuela y logros

| Código | Requerimiento | Pruebas |
| --- | --- | --- |
| RF-120 | Un rally suma los tiempos de todas sus etapas | L19 |
| RF-121 | Los daños pasan de una etapa a la siguiente | L21, N39 |
| RF-122 | Entre etapas hay asistencia: reparar cuesta minutos y pasarse suma segundos | L20, N39 |
| RF-123 | La clasificación ordena al jugador entre siete rivales simulados | L22 |
| RF-124 | Hay 16 logros, que se entregan una vez y quedan guardados | L24, N37 |
| RF-125 | Una escuela de seis lecciones enseña a manejar y explica los errores | L17, L18, N43 |

### Copiloto, imagen y sonido

| Código | Requerimiento | Pruebas |
| --- | --- | --- |
| RF-126 | El copiloto dice cada curva una sola vez, antes de llegar y con el sentido correcto | L09, C14, N12 |
| RF-127 | El copiloto encadena curvas seguidas | L10 |
| RF-128 | El copiloto dice si la curva es larga, se cierra o se abre, y avisa lomas y agua | L11, T11 |
| RF-129 | Se puede ajustar cuánto antes avisa el copiloto | L12 |
| RF-130 | Hay cuatro cámaras, y se puede mirar hacia atrás | N07, N08 |
| RF-131 | El ángulo de visión de la cámara se puede ajustar | N23 |
| RF-132 | La telemetría se muestra y se oculta con una tecla | N09 |
| RF-133 | El motor suena según sus vueltas, con el volumen elegido, y se puede silenciar | N11 |
| RF-134 | El derrape deja huellas y levanta tierra | N13 |
| RF-135 | Los choques abollan la carrocería, y el auto se ensucia al correr | N14, N15 |
| RF-136 | El público se aparta cuando el auto se le viene encima | N17 |
| RF-137 | Se puede cambiar el color y el número del auto | N53 |
| RF-138 | La velocidad se muestra en km/h o en millas | N53 |
| RF-139 | En la portada, un piloto automático maneja el auto | L16 |

## No funcionales

### Rendimiento

| Código | Requerimiento | Pruebas |
| --- | --- | --- |
| RNF-001 | Corre a 50 cuadros por segundo o más en el computador de prueba | N18 |
| RNF-002 | El menú aparece en menos de 12 segundos | N01 |
| RNF-003 | Preparar cualquier tramo toma menos de 3 segundos | Q19 |
| RNF-004 | La física se calcula al menos 40 veces más rápido que el tiempo real | S39 |
| RNF-005 | Si el computador no alcanza, baja la nitidez sola y después la recupera | N19 |
| RNF-006 | Tiene tres calidades gráficas | N52 |
| RNF-007 | Cambiar de tramo muchas veces no acumula memoria | N42 |
| RNF-008 | El juego completo pesa menos de 3 MB | Q13 |
| RNF-009 | Una vuelta guardada pesa menos de 60 KB | L04 |

### Exactitud

| Código | Requerimiento | Pruebas |
| --- | --- | --- |
| RNF-010 | El resultado no depende de la precisión del cálculo | S28 |
| RNF-011 | El manejo es igual a 30 y a 144 cuadros por segundo | S38, C04 |
| RNF-012 | La grabación no depende de los cuadros por segundo | L08 |
| RNF-013 | La misma partida da exactamente el mismo resultado | Q18 |
| RNF-014 | Lleva bien la cuenta de metros, velocidad máxima y tiempo fuera del camino | L02 |
| RNF-015 | Los tiempos se muestran en minutos, segundos y centésimas | C11 |

### Confiabilidad

| Código | Requerimiento | Pruebas |
| --- | --- | --- |
| RNF-016 | Aguanta un minuto de manejo errático sin errores numéricos | C08 |
| RNF-017 | Un cuadro de duración cero no rompe nada | C12 |
| RNF-018 | Cualquier ajuste extremo deja un auto manejable | A45 |
| RNF-019 | Un ajuste dañado o ajeno se corrige solo | A44, L30 |
| RNF-020 | Con datos guardados dañados, parte con valores normales | L05, L27, N65 |
| RNF-021 | Sin permiso o sin espacio para guardar, sigue funcionando | L28, N64 |
| RNF-022 | Si la tarjeta de video se reinicia, se pausa y vuelve | N20 |
| RNF-023 | Si el mando se desconecta, suelta el acelerador y se pausa | M08, N61 |
| RNF-024 | Al cambiar de ventana, se pausa solo | N05 |
| RNF-025 | Un mando no reconocido avisa y no mueve el auto | M12 |
| RNF-026 | Si un archivo falla al cargar, explica qué hacer | N68 |
| RNF-027 | Después de la primera visita, funciona sin internet | N66, Q12 |
| RNF-028 | No muestra errores en la consola del navegador | N21, N55, N56 |

### Seguridad y privacidad

| Código | Requerimiento | Pruebas |
| --- | --- | --- |
| RNF-029 | No contacta ningún sitio externo | Q04, N22 |
| RNF-030 | No usa cookies | N22 |
| RNF-031 | La página bloquea el código que venga de otros sitios | Q03 |
| RNF-032 | Lo que escribe el jugador nunca se interpreta como código | Q06 |
| RNF-033 | El servidor local solo entrega los archivos del juego | Q01 |
| RNF-034 | El servidor local solo atiende a este computador | Q02 |
| RNF-035 | El proyecto no contiene datos personales ni claves | Q05 |
| RNF-036 | El jugador puede exportar, borrar e importar todos sus datos | L29 |

### Compatibilidad

| Código | Requerimiento | Pruebas |
| --- | --- | --- |
| RNF-037 | Funciona en Edge y en Chrome | N01, N71 |
| RNF-038 | Funciona publicado en una carpeta, como en GitHub Pages | N67, Q16 |
| RNF-039 | Tiene lo necesario para instalarse como aplicación | Q17 |
| RNF-040 | Los menús caben en teléfono, notebook y monitor ancho | N50 |
| RNF-041 | Se abre en Windows con doble clic, y avisa si falta Node.js | Q22 |
| RNF-042 | Si se abre el archivo equivocado, explica cómo hacerlo bien | N69 |

### Accesibilidad y uso

| Código | Requerimiento | Pruebas |
| --- | --- | --- |
| RNF-043 | Todo el texto está en español y en inglés | Q11, N46 |
| RNF-044 | Los textos tienen contraste suficiente | Q14 |
| RNF-045 | Ninguna letra mide menos de 13 píxeles | Q15 |
| RNF-046 | Hay colores alternativos para personas con daltonismo | N54 |
| RNF-047 | El tamaño de los indicadores se puede cambiar | N54 |
| RNF-048 | Con la opción de movimiento reducido del sistema, la cámara no tiembla | N51 |
| RNF-049 | El copiloto tiene subtítulos | N12 |
| RNF-050 | Todos los controles tienen nombre, y se nota cuál está elegido | N49 |
| RNF-051 | Reiniciar pide mantener el botón, para no perder la vuelta por accidente | M19, N10 |
| RNF-052 | Un botón mantenido actúa una sola vez | M04 |
| RNF-053 | Los ajustes quedan guardados | N46 |

### Mantenimiento

| Código | Requerimiento | Pruebas |
| --- | --- | --- |
| RNF-054 | No depende de librerías que haya que instalar | Q07 |
| RNF-055 | Los módulos no se importan en círculo | Q08 |
| RNF-056 | Cada módulo dice para qué sirve y ninguno pasa de 420 líneas | Q09 |
| RNF-057 | La física y las reglas están separadas de la pantalla | Q10 |
| RNF-058 | Todos los archivos usan el mismo formato de texto | Q20 |
| RNF-059 | Incluye la licencia de la librería que usa | Q21 |
| RNF-060 | El README explica cómo jugar, cómo probar y dónde está cada cosa | Q23 |
| RNF-061 | Cada requerimiento cita pruebas que existen | D01 |

## Fuera de alcance

Esto no está hecho ni se cuenta entre los 200. Depende de equipos, datos, cuentas o personas externas.

**Falta comprobar**

- Un mando real de PS5 y uno de PS4, por cable y Bluetooth.
- Un volante USB real y un teléfono real.
- Firefox y Safari.
- Que el sonido y la voz del copiloto se escuchen bien.

**Necesita datos o equipos**

- Calibrar gomas, inercias y centro de gravedad con mediciones de un auto real. Hoy varios valores son estimados y [src/ficha.js](src/ficha.js) dice cuáles.
- Un tramo copiado de un camino real, con su relieve.
- Grabaciones de un motor real. Hoy el sonido se genera por código.
- Fuerza en el volante y resistencia en los gatillos de PS5: el navegador no lo permite de forma estándar.
- Modelos 3D profesionales. Hoy el auto y el paisaje se generan por código.

**Necesita una cuenta de Steam**

- Versión instalable para Windows, sin navegador.
- Logros, guardado en la nube y Steam Input.
- Nombre definitivo, ficha de la tienda y declaración del contenido hecho con IA.
- Pruebas con otras personas antes de publicar.
