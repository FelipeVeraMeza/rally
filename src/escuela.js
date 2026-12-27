// Lecciones de manejo. Cada una dice donde parte y revisa cuadro a cuadro si se cumplio.
import { angulo } from './util.js';

const kmh = (v) => v * 3.6;
const curva = (pista, si) => pista.notas.find((q) => q.tipo === 'curva' && si(q)) ?? pista.notas.find((q) => q.tipo === 'curva');
const fuera = (a, pista) => a.distancia > pista.mitad + 2;

export const LECCIONES = [
  { id: 'acelerar', nombre: 'Acelerar', texto: 'Llega a 80 km/h sin salirte del camino. En ripio, acelerar a fondo en curva saca el auto hacia afuera.', inicio: () => 20,
    crear: () => (a, p) => (fuera(a, p) ? 'Te saliste del camino.' : kmh(a.rapidez) >= 80 ? 'ok' : null) },
  { id: 'frenar', nombre: 'Frenar', texto: 'Pasa los 60 km/h y después detente en menos de 35 metros. Si las ruedas se bloquean, el auto no dobla.', inicio: () => 20,
    crear() { let lista = false, desde = null; return (a, p, c) => {
      if (fuera(a, p)) return 'Te saliste del camino.';
      if (kmh(a.rapidez) > 60) lista = true;
      if (lista && desde == null && c.freno > 0.1) desde = [a.x, a.z];
      if (desde && a.rapidez < 0.5) { const d = Math.hypot(a.x - desde[0], a.z - desde[1]); return d <= 35 ? 'ok' : `Usaste ${Math.round(d)} metros. Frena más fuerte desde el principio.`; }
      return null; }; } },
  { id: 'curva', nombre: 'Tomar una curva', texto: 'Frena antes de la curva, suelta el freno para doblar y acelera a la salida. No te salgas.', inicio: (p) => curva(p, (q) => q.grado <= 3).indice - 90,
    crear(p) { const q = curva(p, (x) => x.grado <= 3); let fin = 0; return (a) => { fin = Math.max(fin, p.mod(a.indice - q.indice + p.n / 2) - p.n / 2); return fuera(a, p) ? 'Te saliste. Entra más lento.' : fin > q.largo + 15 ? 'ok' : null; }; } },
  { id: 'mano', nombre: 'Freno de mano', texto: 'Gira el auto 60 grados con un toque de freno de mano, sin salirte. Sirve para las curvas muy cerradas.', inicio: (p) => curva(p, (q) => q.grado <= 2).indice - 70,
    crear() { let desde = null; return (a, p, c) => { if (fuera(a, p)) return 'Te saliste del camino.'; if (c.mano > 0.5 && desde == null && a.rapidez > 5) desde = a.yaw; return desde != null && Math.abs(angulo(a.yaw - desde)) > Math.PI / 3 ? 'ok' : null; }; } },
  { id: 'loma', nombre: 'Saltar una loma', texto: 'Pasa la loma a más de 70 km/h con el volante derecho y aterriza en el camino.', inicio: (p) => p.lomas[0] - 200,
    crear(p) { const l = p.lomas[0]; let rapido = false; return (a) => { const d = p.mod(a.indice - l + p.n / 2) - p.n / 2; if (fuera(a, p)) return 'Te saliste. Endereza antes de la loma.'; if (Math.abs(d) < 6 && kmh(a.rapidez) >= 70) rapido = true; return d > 45 ? (rapido ? 'ok' : 'Pasaste muy lento. Repite a más de 70 km/h.') : null; }; } },
  { id: 'limpio', nombre: 'Un kilómetro limpio', texto: 'Recorre un kilómetro sin salirte ni chocar.', inicio: () => 20,
    crear() { let antes = null, metros = 0; return (a, p) => { if (antes != null) metros += p.mod(a.indice - antes + p.n / 2) - p.n / 2; antes = a.indice; return a.golpe > 2 ? 'Chocaste.' : fuera(a, p) ? 'Te saliste del camino.' : metros >= 1000 ? 'ok' : null; }; } },
];
