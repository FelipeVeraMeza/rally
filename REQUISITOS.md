# Requerimientos del simulador

Son 268 requerimientos. 172 están implementados y 96 pendientes.

| Estado | Cantidad | Qué significa |
| --- | --- | --- |
| Probado | 86 | Una prueba automática lo comprueba. El código indica cuál (`npm test`). |
| Revisado | 33 | Se vio funcionando en Edge el 26-12-2026, sin prueba automática. |
| Hecho | 53 | Está programado, pero nadie lo ha comprobado por separado. |
| Pendiente | 96 | Falta hacerlo. |

Fases propuestas para lo pendiente:

- **Fase 2, física fina** (35): calibración, daños, temperaturas, más superficies y ajustes del auto.
- **Fase 3, sensación de manejo** (27): volante, vibración, copiloto completo, sonido y cámaras.
- **Fase 4, gráficos** (10): modelo del auto, texturas, luz y vegetación.
- **Fase 5, contenido** (15): más tramos, clima, fantasma y rally por etapas.
- **Fase 6, publicación** (9): versión para Windows y todo lo que pide Steam.

## Carrocería y movimiento

| N.º | Requerimiento | Estado | Prueba |
| --- | --- | --- | --- |
| 001 | El auto se mueve como un cuerpo rígido en 3D: avanza, sube, se desliza, cabecea, se inclina y gira | Probado | S10, S29 |
| 002 | Los 1.420 kg del auto se apoyan en las cuatro ruedas | Probado | S01 |
| 003 | El 55 % del peso va en el eje delantero | Probado | S01 |
| 004 | Detenido en plano, no se mueve solo | Probado | S01 |
| 005 | Al frenar, el peso se traslada a las ruedas delanteras según la fórmula teórica | Probado | S02 |
| 006 | En curva, el peso se traslada a las ruedas de afuera según la fórmula teórica | Probado | S03 |
| 007 | En el aire cae con la gravedad real | Probado | S09 |
| 008 | En el aire mantiene el giro que traía | Probado | S10 |
| 009 | En subida pierde velocidad según la pendiente | Probado | S27 |
| 010 | En bajada y en neutro, rueda solo | Probado | S26 |
| 011 | Puede volcar | Probado | S29 |
| 012 | Volcado, queda apoyado en el techo sin atravesar el suelo | Probado | S29 |
| 013 | Un choque frontal contra un árbol lo detiene | Probado | S30 |
| 014 | Un choque de costado lo hace girar | Probado | S31 |
| 015 | El aire frena y aplasta el auto según el cuadrado de la velocidad | Probado | S32 |
| 016 | Se comporta igual hacia la izquierda y hacia la derecha | Probado | S40 |
| 017 | El piso del auto golpea el suelo si la suspensión no alcanza | Hecho |  |
| 018 | Puede pasar por encima de una roca baja si va saltando | Hecho |  |
| 019 | Un choque alto o bajo también inclina el auto, no solo lo gira | Pendiente (fase 2) |  |
| 020 | Los carteles y postes de curva se pueden chocar y se caen | Pendiente (fase 2) |  |
| 021 | El combustible se gasta y el auto se aliviana | Pendiente (fase 2) |  |
| 022 | Un golpe fuerte desalinea la dirección | Pendiente (fase 2) |  |
| 023 | Un golpe fuerte daña la suspensión de esa rueda | Pendiente (fase 2) |  |
| 024 | Un golpe frontal daña el radiador y el motor pierde fuerza | Pendiente (fase 2) |  |
| 025 | Las inercias y la altura del centro de gravedad usan mediciones reales | Pendiente (fase 2) |  |

## Suspensión

| N.º | Requerimiento | Estado | Prueba |
| --- | --- | --- | --- |
| 026 | Cada resorte se comprime lo que corresponde a su carga | Probado | S23 |
| 027 | Los amortiguadores calman el rebote en menos de 2 segundos | Probado | S24 |
| 028 | Tras una caída fuerte, la suspensión llega a su tope y se siente el golpe | Probado | S25 |
| 029 | Cae parado después de un salto recto | Probado | S25 |
| 030 | A alta velocidad, las lomas despegan el auto | Probado | C07 |
| 031 | Cada rueda tiene su propio peso y se mueve por separado | Hecho |  |
| 032 | El amortiguador es más blando en golpes rápidos que en movimientos lentos | Hecho |  |
| 033 | El amortiguador frena más al estirarse que al comprimirse | Hecho |  |
| 034 | Las barras estabilizadoras reducen la inclinación en curva | Hecho |  |
| 035 | El neumático también se aplasta como un resorte | Hecho |  |
| 036 | Una rueda puede quedar en el aire mientras las otras apoyan | Hecho |  |
| 037 | Las ruedas cambian de inclinación (caída) al moverse la suspensión | Pendiente (fase 2) |  |
| 038 | La convergencia de las ruedas afecta la estabilidad | Pendiente (fase 2) |  |
| 039 | La geometría reduce el hundimiento al frenar | Pendiente (fase 2) |  |
| 040 | El jugador puede ajustar la altura del auto | Pendiente (fase 2) |  |
| 041 | El jugador puede ajustar resortes y amortiguadores | Pendiente (fase 2) |  |
| 042 | El jugador puede ajustar las barras estabilizadoras | Pendiente (fase 2) |  |

## Neumáticos y agarre

| N.º | Requerimiento | Estado | Prueba |
| --- | --- | --- | --- |
| 043 | La fuerza en curva nunca supera el agarre disponible | Probado | S08 |
| 044 | La distancia de frenado coincide con la teórica | Probado | S06 |
| 045 | Con menos agarre, frena en más distancia | Probado | S07 |
| 046 | Con las ruedas bloqueadas, el auto no dobla | Probado | S22 |
| 047 | Frenado en una pendiente, queda quieto | Probado | S26 |
| 048 | La huella compacta agarra más que el borde suelto | Probado | C05 |
| 049 | El pasto agarra menos que el camino | Probado | C05 |
| 050 | El pasto y el borde frenan más el auto que la huella | Probado | C05 |
| 051 | En ripio el agarre se aplana al deslizar, sin un punto máximo marcado | Hecho |  |
| 052 | Acelerar, frenar y doblar se reparten el mismo agarre | Hecho |  |
| 053 | El agarre por kilo baja cuando la rueda va muy cargada | Hecho |  |
| 054 | El neumático tarda unos centímetros en reaccionar al volante | Hecho |  |
| 055 | Una rueda que desliza mucho escarba el ripio y frena un poco más | Hecho |  |
| 056 | El agarre está calibrado con mediciones reales de neumáticos de ripio | Pendiente (fase 2) |  |
| 057 | Los neumáticos se calientan y cambian su agarre | Pendiente (fase 2) |  |
| 058 | Los neumáticos se gastan durante el tramo | Pendiente (fase 2) |  |
| 059 | Se puede elegir compuesto blando o duro | Pendiente (fase 2) |  |
| 060 | La presión del neumático cambia su comportamiento | Pendiente (fase 2) |  |
| 061 | Un golpe contra una roca puede pinchar una rueda | Pendiente (fase 2) |  |
| 062 | Hay asfalto, con su propia curva de agarre | Pendiente (fase 2) |  |
| 063 | Hay barro, con su propia curva de agarre | Pendiente (fase 2) |  |
| 064 | Hay nieve y hielo, con su propia curva de agarre | Pendiente (fase 2) |  |

## Motor

| N.º | Requerimiento | Estado | Prueba |
| --- | --- | --- | --- |
| 065 | Acelera de 0 a 100 km/h en ripio entre 3,8 y 6 segundos | Probado | S04 |
| 066 | La velocidad máxima queda entre 175 y 200 km/h | Probado | S05 |
| 067 | El limitador corta el motor cerca de 7.500 rpm | Probado | S12 |
| 068 | El turbo tarda en cargar | Probado | S13 |
| 069 | En neutro, el motor sube de vueltas sin mover el auto | Probado | S14 |
| 070 | Al soltar el acelerador, el motor frena el auto | Probado | S15 |
| 071 | El motor frena más en marcha corta que en marcha larga | Probado | S15 |
| 072 | En la largada se puede acelerar el motor y cargar el turbo sin moverse | Probado | S37 |
| 073 | La fuerza sigue una curva con máximos de 430 Nm y 214 kW | Hecho |  |
| 074 | El motor mantiene su ralentí | Hecho |  |
| 075 | La transmisión pierde parte de la potencia | Hecho |  |
| 076 | El sistema antirretardo mantiene cargado el turbo al soltar el acelerador | Pendiente (fase 2) |  |
| 077 | El motor se calienta y pierde fuerza si se exige de más | Pendiente (fase 2) |  |
| 078 | El motor consume combustible según la carga | Pendiente (fase 2) |  |
| 079 | El jugador puede elegir un mapa de motor | Pendiente (fase 2) |  |
| 080 | El motor se puede calar en modo sin ayudas | Pendiente (fase 2) |  |

## Transmisión

| N.º | Requerimiento | Estado | Prueba |
| --- | --- | --- | --- |
| 081 | Las vueltas del motor corresponden a la velocidad y la marcha | Probado | S11 |
| 082 | La caja corta la fuerza mientras cambia | Probado | S17 |
| 083 | No deja bajar a una marcha que rompería el motor | Probado | S16 |
| 084 | No deja poner reversa andando | Probado | S16 |
| 085 | Sin diferencial central, los dos ejes giran a la misma velocidad media | Probado | S18 |
| 086 | Los autoblocantes mandan fuerza a la rueda que tiene agarre | Probado | S21 |
| 087 | En automático, sube de marcha al acelerar | Probado | S34 |
| 088 | En automático, baja de marcha al frenar | Probado | S34 |
| 089 | En automático, mantener el freno detenido pone reversa | Probado | S35 |
| 090 | En automático, acelerar desde reversa vuelve a primera | Probado | S35 |
| 091 | En manual, no cambia solo | Probado | S36 |
| 092 | En manual, E sube y Q baja de marcha | Revisado |  |
| 093 | La caja tiene cinco marchas, neutro y reversa | Hecho |  |
| 094 | El embrague patina al partir y después queda acoplado | Hecho |  |
| 095 | Hay control de largada | Pendiente (fase 2) |  |
| 096 | El embrague se puede manejar con un pedal | Pendiente (fase 2) |  |
| 097 | El jugador puede ajustar los autoblocantes | Pendiente (fase 2) |  |
| 098 | El jugador puede elegir relaciones cortas o largas | Pendiente (fase 2) |  |
| 099 | Cambiar mal muchas veces daña la caja | Pendiente (fase 2) |  |

## Frenos

| N.º | Requerimiento | Estado | Prueba |
| --- | --- | --- | --- |
| 100 | Frena de 100 a 0 km/h en unos 53 metros sobre ripio | Probado | S06 |
| 101 | El freno de mano bloquea las ruedas traseras | Probado | S19 |
| 102 | El freno de mano desconecta el eje trasero de la transmisión | Probado | S19 |
| 103 | El freno de mano hace rotar el auto en curvas cerradas | Probado | S20 |
| 104 | Sin ayudas, frenar a fondo bloquea las ruedas | Probado | S22 |
| 105 | El freno se reparte 58 % adelante y 42 % atrás | Hecho |  |
| 106 | Se puede acelerar y frenar al mismo tiempo | Hecho |  |
| 107 | Los frenos se calientan y pierden eficacia | Pendiente (fase 2) |  |
| 108 | El jugador puede ajustar el reparto de frenos | Pendiente (fase 2) |  |
| 109 | El freno de mano es progresivo con un mando analógico | Pendiente (fase 2) |  |

## Dirección y ayudas

| N.º | Requerimiento | Estado | Prueba |
| --- | --- | --- | --- |
| 110 | Al soltar las teclas en un derrape, el auto contravolantea y se endereza | Probado | S33 |
| 111 | El manejo es igual a 30 y a 144 cuadros por segundo | Probado | S38 |
| 112 | Con ayudas, se puede frenar y doblar a la vez | Probado | S22 |
| 113 | Las ayudas se activan y desactivan desde el menú | Revisado |  |
| 114 | Las ayudas no se pueden cambiar a mitad de carrera | Revisado |  |
| 115 | Con ayudas, el acelerador se modera si las ruedas patinan demasiado | Hecho |  |
| 116 | Con ayudas, el volante gira menos a alta velocidad | Hecho |  |
| 117 | Las teclas aplican volante y pedales de forma gradual | Hecho |  |
| 118 | Sin ayudas, las órdenes pasan directo al auto | Hecho |  |
| 119 | La rueda interior gira más que la exterior al doblar | Hecho |  |
| 120 | Cada ayuda se activa por separado | Pendiente (fase 3) |  |
| 121 | El jugador puede ajustar la sensibilidad del volante | Pendiente (fase 3) |  |
| 122 | Hay una escuela de manejo que enseña a frenar, derrapar y usar el freno de mano | Pendiente (fase 3) |  |

## Controles

| N.º | Requerimiento | Estado | Prueba |
| --- | --- | --- | --- |
| 123 | Las flechas manejan el auto | Revisado |  |
| 124 | W, A, S y D también manejan el auto | Hecho |  |
| 125 | Espacio aplica el freno de mano | Revisado |  |
| 126 | R devuelve el auto al camino | Revisado |  |
| 127 | Al volver al camino, el auto queda derecho y apoyado en cualquier punto | Probado | C13 |
| 128 | C cambia la cámara | Revisado |  |
| 129 | T muestra y oculta la telemetría | Revisado |  |
| 130 | Escape pausa la carrera | Revisado |  |
| 131 | Enter larga la carrera desde el menú | Revisado |  |
| 132 | M apaga y enciende el sonido | Hecho |  |
| 133 | Reconoce los mandos de PS5, PS4 y Xbox | Probado | M01 |
| 134 | Los gatillos aceleran y frenan de forma gradual | Probado | M02, M11 |
| 135 | La palanca izquierda dobla de forma gradual y no se mueve sola | Probado | M03, M11 |
| 136 | El mando permite cambiar marcha, cámara, telemetría y volver al camino | Probado | M04 |
| 137 | La equis del mando de PlayStation es el freno de mano | Probado | M05 |
| 138 | El mando permite pausar y volver a la carrera | Probado | M06 |
| 139 | El menú se maneja completo con el mando | Revisado |  |
| 140 | Teclado y mando funcionan a la vez | Probado | M07 |
| 141 | La pantalla muestra los botones del mando o teclado que se está usando | Probado | M10 |
| 142 | Si el mando se desconecta, el auto deja de acelerar | Probado | M08 |
| 143 | Si el mando se desconecta, la carrera se pausa y lo explica | Revisado |  |
| 144 | El mando vibra con el terreno, los derrapes y los golpes | Probado | M09 |
| 145 | La vibración se puede apagar | Revisado |  |
| 146 | Si el navegador no reconoce un mando, avisa qué hacer | Probado | M12 |
| 147 | Al cambiar de ventana, la carrera se pausa | Hecho |  |
| 148 | Funciona con volante y pedales | Pendiente (fase 3) |  |
| 149 | El volante devuelve fuerza según el agarre | Pendiente (fase 3) |  |
| 150 | Está comprobado con un mando real de PS5 y uno de PS4 | Pendiente (fase 3) |  |
| 151 | Los gatillos del mando de PS5 oponen resistencia al frenar y acelerar | Pendiente (fase 3) |  |
| 152 | El jugador puede reasignar teclas y botones | Pendiente (fase 3) |  |
| 153 | El jugador puede calibrar los ejes del mando o volante | Pendiente (fase 3) |  |
| 154 | Se puede jugar en una pantalla táctil | Pendiente (fase 3) |  |

## Circuito

| N.º | Requerimiento | Estado | Prueba |
| --- | --- | --- | --- |
| 155 | El circuito es cerrado, cabe en el mapa y no se cruza | Probado | C01 |
| 156 | No hay árboles ni rocas sobre el camino | Probado | C02 |
| 157 | El camino no tiene escalones artificiales | Probado | C06 |
| 158 | El camino tiene irregularidades de pocos centímetros que mueven la suspensión | Probado | C06 |
| 159 | El circuito se puede completar sin salirse | Probado | C03 |
| 160 | El circuito mide 2,3 km | Hecho |  |
| 161 | El camino mide 7,5 metros de ancho | Hecho |  |
| 162 | Las lomas se ubican solas en los tramos más rectos | Hecho |  |
| 163 | El auto no puede salir del borde del mapa | Hecho |  |
| 164 | El camino tiene inclinación lateral en las curvas | Pendiente (fase 5) |  |
| 165 | Hay cunetas y bordes que atrapan la rueda | Pendiente (fase 5) |  |
| 166 | Hay baches y huellas profundas | Pendiente (fase 5) |  |
| 167 | El camino se deteriora con cada pasada | Pendiente (fase 5) |  |
| 168 | Hay cruces de agua | Pendiente (fase 5) |  |
| 169 | Hay al menos cinco tramos distintos | Pendiente (fase 5) |  |
| 170 | Hay al menos un tramo de más de 5 km | Pendiente (fase 5) |  |
| 171 | Hay un tramo basado en un camino real, con su relieve | Pendiente (fase 5) |  |
| 172 | Hay un editor para dibujar tramos propios | Pendiente (fase 5) |  |

## Carrera y tiempos

| N.º | Requerimiento | Estado | Prueba |
| --- | --- | --- | --- |
| 173 | La largada tiene cuenta regresiva de 3 segundos | Revisado |  |
| 174 | El cronómetro corre hasta cruzar la meta | Probado | C03 |
| 175 | La vuelta se divide en ocho tramos con tiempo propio | Probado | C03 |
| 176 | El tiempo no depende de la velocidad del computador | Probado | C04 |
| 177 | Detecta si el jugador se salta un tramo | Probado | C09 |
| 178 | Al volver al camino después de cortar, reaparece antes del tramo saltado | Probado | C09 |
| 179 | El récord solo cambia si se mejora | Probado | C10 |
| 180 | Los tiempos se muestran en minutos, segundos y centésimas | Probado | C11 |
| 181 | El récord queda guardado al cerrar el juego | Revisado |  |
| 182 | La meta muestra el tiempo final y los parciales | Revisado |  |
| 183 | Cada parcial se compara con el récord | Hecho |  |
| 184 | El récord con ayudas y sin ayudas se guarda por separado | Hecho |  |
| 185 | Un récord dañado se ignora sin romper el juego | Hecho |  |
| 186 | Volver al camino suma una penalización | Pendiente (fase 3) |  |
| 187 | Partir antes de tiempo suma una penalización | Pendiente (fase 3) |  |
| 188 | Se puede correr contra el fantasma del récord | Pendiente (fase 5) |  |
| 189 | Se puede ver la repetición de la carrera | Pendiente (fase 5) |  |
| 190 | Hay un rally de varios tramos con tiempo acumulado | Pendiente (fase 5) |  |
| 191 | Entre tramos hay asistencia para reparar el auto | Pendiente (fase 5) |  |
| 192 | Hay una tabla con los mejores tiempos | Pendiente (fase 5) |  |
| 193 | Hay lluvia, neblina y noche que cambian el manejo | Pendiente (fase 5) |  |

## Copiloto

| N.º | Requerimiento | Estado | Prueba |
| --- | --- | --- | --- |
| 194 | Cada curva se avisa en pantalla con sentido y dificultad del 1 al 5 | Revisado |  |
| 195 | El aviso coincide con el sentido real de la curva | Probado | C14 |
| 196 | Las curvas muy cerradas se avisan en rojo | Revisado |  |
| 197 | El aviso aparece antes mientras más rápido va el auto | Hecho |  |
| 198 | El copiloto dice las curvas en voz alta en español | Hecho |  |
| 199 | El copiloto avisa las lomas y los saltos | Pendiente (fase 3) |  |
| 200 | El copiloto avisa si la curva es larga o se cierra | Pendiente (fase 3) |  |
| 201 | El copiloto encadena curvas seguidas y dice la distancia entre ellas | Pendiente (fase 3) |  |
| 202 | El jugador puede ajustar cuánto antes avisa el copiloto | Pendiente (fase 3) |  |

## Cámaras

| N.º | Requerimiento | Estado | Prueba |
| --- | --- | --- | --- |
| 203 | Hay una cámara exterior que sigue al auto | Revisado |  |
| 204 | Hay una cámara sobre el capó | Revisado |  |
| 205 | La cámara del capó cabecea y se inclina con el auto | Hecho |  |
| 206 | La cámara exterior sigue parte del derrape | Hecho |  |
| 207 | El campo visual se abre con la velocidad | Hecho |  |
| 208 | La cámara no atraviesa el suelo | Hecho |  |
| 209 | Hay una cámara dentro de la cabina | Pendiente (fase 3) |  |
| 210 | Se puede mirar hacia atrás y a los lados | Pendiente (fase 3) |  |
| 211 | El jugador puede ajustar el campo visual | Pendiente (fase 3) |  |

## Información en pantalla

| N.º | Requerimiento | Estado | Prueba |
| --- | --- | --- | --- |
| 212 | Muestra velocidad y marcha | Revisado |  |
| 213 | Muestra las vueltas del motor en una barra | Revisado |  |
| 214 | La barra cambia de color al acercarse al corte | Hecho |  |
| 215 | Muestra la posición en un mapa del circuito | Revisado |  |
| 216 | La telemetría muestra peso y uso del agarre de cada rueda | Revisado |  |
| 217 | La telemetría muestra las fuerzas G | Revisado |  |
| 218 | La telemetría muestra acelerador, freno y turbo | Revisado |  |
| 219 | Avisa si el auto volcó y cómo seguir | Revisado |  |
| 220 | Avisa si el jugador se saltó un tramo | Hecho |  |
| 221 | La telemetría se puede guardar en un archivo | Pendiente (fase 3) |  |
| 222 | Se pueden comparar dos vueltas en un gráfico | Pendiente (fase 3) |  |

## Sonido

| N.º | Requerimiento | Estado | Prueba |
| --- | --- | --- | --- |
| 223 | El motor suena según sus vueltas reales y la carga | Hecho |  |
| 224 | El ripio suena más cuando las ruedas deslizan | Hecho |  |
| 225 | El viento aumenta con la velocidad | Hecho |  |
| 226 | Los choques y aterrizajes suenan según su fuerza | Hecho |  |
| 227 | El motor usa grabaciones de un auto real | Pendiente (fase 3) |  |
| 228 | Se escuchan el turbo y las explosiones del escape | Pendiente (fase 3) |  |
| 229 | Cada superficie suena distinto | Pendiente (fase 3) |  |
| 230 | El volumen de motor, efectos y copiloto se ajusta por separado | Pendiente (fase 3) |  |

## Gráficos

| N.º | Requerimiento | Estado | Prueba |
| --- | --- | --- | --- |
| 231 | Las ruedas se mueven con la suspensión y giran con la dirección | Revisado |  |
| 232 | Las ruedas levantan más polvo cuando deslizan | Revisado |  |
| 233 | El auto y los árboles proyectan sombra | Revisado |  |
| 234 | Las luces de freno se encienden al frenar | Hecho |  |
| 235 | El auto es un modelo 3D detallado | Pendiente (fase 4) |  |
| 236 | La cabina tiene volante, tablero y manos que se mueven | Pendiente (fase 4) |  |
| 237 | El camino tiene textura realista de ripio con relieve | Pendiente (fase 4) |  |
| 238 | Los árboles y el pasto son realistas | Pendiente (fase 4) |  |
| 239 | La luz y los reflejos son realistas | Pendiente (fase 4) |  |
| 240 | Las ruedas dejan huellas en el camino | Pendiente (fase 4) |  |
| 241 | El auto se ensucia durante el tramo | Pendiente (fase 4) |  |
| 242 | Los golpes se ven en la carrocería | Pendiente (fase 4) |  |
| 243 | Hay público, cintas y banderas al borde del camino | Pendiente (fase 4) |  |
| 244 | El jugador puede elegir la calidad gráfica | Pendiente (fase 4) |  |

## Funcionamiento general

| N.º | Requerimiento | Estado | Prueba |
| --- | --- | --- | --- |
| 245 | Corre a unos 60 cuadros por segundo en este computador | Revisado |  |
| 246 | El simulador calcula al menos 40 veces más rápido que el tiempo real | Probado | S39 |
| 247 | El resultado no depende de la precisión del cálculo | Probado | S28 |
| 248 | Aguanta un minuto de manejo errático sin errores | Probado | C08 |
| 249 | Un cuadro de duración cero no rompe el juego | Probado | C12 |
| 250 | El navegador no muestra errores durante la carrera | Revisado |  |
| 251 | La versión arcade anterior sigue disponible | Revisado |  |
| 252 | Este documento tiene al menos 200 requerimientos y sus pruebas existen | Probado | D01 |
| 253 | Funciona sin internet | Hecho |  |
| 254 | El servidor solo acepta conexiones de este computador | Hecho |  |
| 255 | Se abre con doble clic en jugar.bat | Hecho |  |
| 256 | Si el navegador no puede mostrar 3D, explica qué revisar | Hecho |  |
| 257 | Los ajustes quedan guardados | Hecho |  |
| 258 | Está probado en Chrome y Firefox además de Edge | Pendiente (fase 3) |  |
| 259 | Se puede instalar como aplicación | Pendiente (fase 3) |  |

## Publicación en Steam

| N.º | Requerimiento | Estado | Prueba |
| --- | --- | --- | --- |
| 260 | Existe una versión para Windows que se abre sin navegador ni Node.js | Pendiente (fase 6) |  |
| 261 | El juego tiene un nombre propio y un ícono | Pendiente (fase 6) |  |
| 262 | El juego está disponible en español e inglés | Pendiente (fase 6) |  |
| 263 | Los mandos de PlayStation funcionan también al abrir el juego desde Steam | Pendiente (fase 6) |  |
| 264 | El récord se guarda en la nube de Steam | Pendiente (fase 6) |  |
| 265 | Hay logros de Steam | Pendiente (fase 6) |  |
| 266 | El contenido hecho con IA está declarado en la ficha | Pendiente (fase 6) |  |
| 267 | Las licencias de todo el arte y sonido permiten distribuirlo | Pendiente (fase 6) |  |
| 268 | Otras personas lo probaron antes de publicarlo en Steam | Pendiente (fase 6) |  |
