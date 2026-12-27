// Simulador del auto. Cuerpo rigido con 6 grados de libertad, 4 ruedas con masa y suspension propias,
// neumatico con deslizamiento combinado y transmision completa. Paso de integracion: 1 ms.
//
// Ejes del auto: x = izquierda, y = arriba, z = adelante. Ruedas: 0 DI, 1 DD, 2 TI, 3 TD.
import { COMPUESTOS, FICHA, MAPAS } from './ficha.js';
import { limitar, suave } from './util.js';

const G = 9.81, RPM = 60 / (2 * Math.PI), PASO = 0.001, VUELTAS = 12;
const ASF_C = 1.45, ASF_B = Math.tan(Math.PI / (2 * ASF_C)); // curva del asfalto, con maximo en deslizamiento 1
const ANCHO = 0.91, FRENTE = 1.9, COLA = -2.1; // caja de choque, desde el centro de gravedad

function interpolar(tabla, x) {
  if (x <= tabla[0][0]) return tabla[0][1];
  for (let i = 1; i < tabla.length; i++) if (x < tabla[i][0]) {
    const [a, b] = tabla[i - 1], [c, d] = tabla[i];
    return b + ((x - a) / (c - a)) * (d - b);
  }
  return tabla[tabla.length - 1][1];
}

// suelo: { altura(x, z), superficie(x, z, indice, salida) -> salida.{mu, rodadura, relieve} }
export function crearSimulador(suelo, ficha = FICHA, paso = PASO) {
  const F = ficha, S = F.suspension, N = F.neumatico, M = F.motor;
  const masaS0 = F.masa - 4 * F.masaRueda;
  // Centro de gravedad de la parte suspendida: las ruedas pesan igual adelante que atras y no cuentan.
  const a1 = F.entreEjes * (1 - (F.masa * F.pesoDelante - 2 * F.masaRueda) / masaS0), b1 = F.entreEjes - a1;
  const cargaEst = [0, 1, 2, 3].map((i) => (F.masa * G * (i < 2 ? F.pesoDelante : 1 - F.pesoDelante)) / 2);
  const mapa = MAPAS[M.mapa] ?? MAPAS.normal, goma = COMPUESTOS[N.compuesto] ?? COMPUESTOS.medio;
  const cargaRef = (F.masa * G) / 4;
  const puntosCasco = [];
  for (const s of [-1, 1]) puntosCasco.push([0.8 * s, -0.27, 1.75], [0.8 * s, -0.3, 0], [0.8 * s, -0.27, -1.9], [0.85 * s, 0.4, 1.6], [0.85 * s, 0.45, -1.9], [0.62 * s, 0.98, 0.1], [0.62 * s, 0.98, -1.1]);

  const ruedas = [0, 1, 2, 3].map((i) => ({
    i, x: (F.trocha / 2) * (i % 2 ? -1 : 1), z: i < 2 ? a1 : -b1, eje: i < 2 ? 0 : 1,
    altoCubo: -F.alturaCG + F.radio - cargaEst[i] / (S.neumatico * (N.presion / 2)),
    sus: 0, vCubo: 0, w: 0, u: 0, v: 0, giro: 0,
    carga: cargaEst[i], fx: 0, fy: 0, uso: 0, desliz: 0, deriva: 0, patina: 0, toca: true, fSus: 0,
    px: 0, py: 0, pz: 0, mu: 0, jFreno: 0, agua: 0, tipo: 0, temp: 60, desgaste: 0, presion: N.presion, pinchada: false, util: 1,
  }));
  const s = {
    ficha: F, ruedas, centroEjes: (a1 - b1) / 2, px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0,
    q: [0, 0, 0, 1], wx: 0, wy: 0, wz: 0, // velocidad angular en ejes del auto
    motor: { w: M.ralenti / RPM, rpm: M.ralenti, turbo: 0, par: 0, cortado: false, acoplado: false },
    marcha: 1, cambio: 0, embrague: 0, masa: F.masa, combustible: F.combustible, tempMotor: 85, tempFreno: [120, 120], ambiente: 18, adherencia: 1, // adherencia: 1 = real; mas, en el manejo agil
    danios: true, calado: false, embragueManual: false, golpes: [],
    danio: { direccion: 0, suspension: [0, 0, 0, 0], radiador: 0, motor: 0, caja: 0, carroceria: 0 },
    // Datos derivados que usa el resto del juego
    x: 0, y: 0, z: 0, yaw: 0, adelante: 0, lateral: 0, rapidez: 0, giro: 0, volante: 0, arribaY: 1,
    enSuelo: true, enRuta: true, indice: 0, distancia: 0, golpe: 0, caida: 0, gLong: 0, gLat: 0,
  };
  const R = new Float64Array(9); // columnas: izquierda, arriba, adelante
  const sup = { mu: 0.8, rodadura: 0.02, relieve: 0, forma: 0, agua: 0, tipo: 0 };
  let jEmb = 0, jCentro = 0, jDif = [0, 0], tEje = [0, 0];

  function rotacion() {
    const [x, y, z, w] = s.q;
    R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y + w * z); R[2] = 2 * (x * z - w * y);
    R[3] = 2 * (x * y - w * z); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z + w * x);
    R[6] = 2 * (x * z + w * y); R[7] = 2 * (y * z - w * x); R[8] = 1 - 2 * (x * x + y * y);
  }

  // Deja el auto como nuevo. Reaparecer en el camino no repara nada.
  s.reparar = () => {
    Object.assign(s, { masa: F.masa, combustible: F.combustible, tempMotor: 85, tempFreno: [120, 120], calado: false, golpes: [], danio: { direccion: 0, suspension: [0, 0, 0, 0], radiador: 0, motor: 0, caja: 0, carroceria: 0 } });
    for (const r of ruedas) Object.assign(r, { temp: 60, desgaste: 0, presion: N.presion, pinchada: false });
  };
  s.pinchar = (i) => { if (s.danios && !ruedas[i].pinchada) { ruedas[i].pinchada = true; s.golpes.push({ tipo: 'pinchazo', rueda: i }); } };

  s.colocar = (x, z, yaw, indice = 0) => {
    const e = 0.6, fx = Math.sin(yaw), fz = Math.cos(yaw), h = suelo.altura(x, z);
    const cab = Math.atan2(suelo.altura(x + fx * e, z + fz * e) - suelo.altura(x - fx * e, z - fz * e), 2 * e);
    const ala = Math.atan2(suelo.altura(x + fz * e, z - fx * e) - suelo.altura(x - fz * e, z + fx * e), 2 * e);
    // q = guinada * cabeceo * alabeo
    const [cy, sy, cx, sx, cz, sz] = [Math.cos(yaw / 2), Math.sin(yaw / 2), Math.cos(-cab / 2), Math.sin(-cab / 2), Math.cos(ala / 2), Math.sin(ala / 2)];
    s.q = [cy * sx * cz + sy * cx * sz, sy * cx * cz - cy * sx * sz, cy * cx * sz - sy * sx * cz, cy * cx * cz + sy * sx * sz];
    rotacion();
    Object.assign(s, {
      px: x + R[3] * F.alturaCG, py: h + R[4] * F.alturaCG, pz: z + R[5] * F.alturaCG,
      vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, marcha: 1, cambio: 0, embrague: 0, volante: 0, golpe: 0, caida: 0, gLong: 0, gLat: 0, indice,
    });
    Object.assign(s.motor, { w: M.ralenti / RPM, rpm: M.ralenti, turbo: 0, par: 0, cortado: false, acoplado: false }); s.calado = false;
    for (const r of ruedas) Object.assign(r, { sus: 0, vCubo: 0, w: 0, u: 0, v: 0, carga: cargaEst[r.i], fx: 0, fy: 0, uso: 0, jFreno: 0, giro: 0, patina: 0, desliz: 0, deriva: 0 });
    jEmb = jCentro = 0; jDif = [0, 0]; tEje = [0, 0]; derivar();
  };

  s.cambiar = (m) => {
    m = limitar(m, -1, F.caja.relaciones.length);
    if (m === s.marcha || s.cambio > 0) return false;
    // Proteccion: no deja engranar una marcha que pase de vueltas el motor, ni reversa andando.
    if (m > 0 && Math.abs(s.adelante / F.radio) * F.caja.relaciones[m - 1] * RPM > M.corte + 500) { if (s.danios) s.danio.caja = Math.min(1, s.danio.caja + 0.04); return false; }
    if (m < 0 && s.adelante > 1.5) return false;
    s.marcha = m; s.cambio = F.caja.tiempoCambio * (1 + 4 * s.danio.caja); jEmb = 0; return true;
  };
  s.relacion = (m = s.marcha) => (m === 0 ? 0 : m < 0 ? F.caja.reversa : F.caja.relaciones[m - 1]);

  // --- Un paso. c: { gas, freno, mano: 0..1, direccion (rad, + izquierda), retenido }
  function integrar(c, dt, obstaculos) {
    rotacion();
    const lx = R[0], ly = R[1], lz = R[2], ux = R[3], uy = R[4], uz = R[5], fx = R[6], fy = R[7], fz = R[8];
    // Velocidad angular en ejes del mundo
    const ox = lx * s.wx + ux * s.wy + fx * s.wz, oy = ly * s.wx + uy * s.wy + fy * s.wz, oz = lz * s.wx + uz * s.wy + fz * s.wz;
    const masa = s.masa, masaS = masa - 4 * F.masaRueda;
    let Fx = 0, Fy = 0, Fz = 0, Tx = 0, Ty = 0, Tz = 0, sumaSus = 0; // Fx.. masa total; sumaSus solo masa suspendida
    const fuerza = (rx, ry, rz, x, y, z) => { Tx += ry * z - rz * y; Ty += rz * x - rx * z; Tz += rx * y - ry * x; };

    // Plano del suelo bajo el auto (pendiente suave)
    const e = 0.5, h0 = suelo.altura(s.px, s.pz);
    let nx = -(suelo.altura(s.px + e, s.pz) - suelo.altura(s.px - e, s.pz)) / (2 * e), nz = -(suelo.altura(s.px, s.pz + e) - suelo.altura(s.px, s.pz - e)) / (2 * e);
    const nn = 1 / Math.hypot(nx, 1, nz), ny = nn; nx *= nn; nz *= nn;

    // Angulos de las ruedas delanteras, con Ackermann parcial
    const d = limitar(c.direccion + s.danio.direccion, -F.direccion, F.direccion), t = Math.tan(d);
    s.volante = d;
    for (const r of ruedas) {
      const l = r.x > 0 ? -1 : 1; // convergencia: las puntas apuntan hacia adentro. Una suspension doblada desalinea su rueda.
      r.giro = (r.eje ? 0 : Math.atan(t / (1 - (0.5 * t * r.x) / F.entreEjes))) + l * N.convergencia - l * 0.05 * s.danio.suspension[r.i];
    }

    for (const r of ruedas) {
      const eje = r.eje, yb = r.altoCubo + r.sus;
      const cx = lx * r.x + ux * yb + fx * r.z, cy = ly * r.x + uy * yb + fy * r.z, cz = lz * r.x + uz * yb + fz * r.z;
      const wxp = s.px + cx, wzp = s.pz + cz;
      const vmx = s.vx + oy * cz - oz * cy, vmy = s.vy + oz * cx - ox * cz, vmz = s.vz + ox * cy - oy * cx;
      const vMontaje = vmx * ux + vmy * uy + vmz * uz, velSus = r.vCubo - vMontaje;

      // Suspension: resorte, amortiguador, barra estabilizadora y topes
      const otra = ruedas[r.i ^ 1];
      const roto = s.danio.suspension[r.i];
      let fs = (cargaEst[r.i] - F.masaRueda * G + S.resorte[eje] * r.sus) * (1 - 0.3 * roto);
      if (fs < 0) fs = 0;
      const vs = Math.abs(velSus), codo = 0.35; // amortiguacion mas blanda en golpes rapidos
      const vEf = Math.sign(velSus) * (vs < codo ? vs : codo + (vs - codo) * 0.45);
      fs += vEf * (velSus > 0 ? S.compresion[eje] : S.extension[eje]) * (1 - 0.7 * roto);
      fs += S.barra[eje] * (r.sus - otra.sus) * 0.5;
      if (r.sus > S.tope) { const k = r.sus - S.tope; fs += 60000 * k + 4.5e6 * k * k + (velSus > 0 ? 1500 * velSus : 0); }
      if (r.sus > S.subida) { s.caida = Math.max(s.caida, velSus); if (s.danios && velSus > 3.2) s.danio.suspension[r.i] = Math.min(1, roto + (velSus - 3.2) * 0.02); }
      if (r.sus < -S.bajada) fs += 150000 * (r.sus + S.bajada) + 1800 * Math.min(0, velSus);
      r.fSus = fs;

      // Contacto con el suelo
      sup.forma = sup.agua = 0; suelo.superficie(wxp, wzp, s.indice, sup);
      const rigido = S.neumatico * Math.max(0.25, r.presion / 2);
      if (r.pinchada && r.presion > 0) r.presion = Math.max(0, r.presion - dt * 1.2);
      const hs = suelo.altura(wxp, wzp) + sup.relieve;
      const hund = F.radio - (s.py + cy - hs) * ny;
      let carga = 0, fcx = 0, fcy = 0, fcz = 0;
      r.toca = hund > 0; r.mu = sup.mu; r.agua = sup.agua; r.tipo = sup.tipo;
      if (hund > 0.105 && !r.pinchada && s.danios) s.pinchar(r.i); // la llanta golpea el piso
      r.px = wxp - nx * F.radio; r.py = hs; r.pz = wzp - nz * F.radio;
      // Velocidad del cubo: la del cuerpo mas el recorrido de la suspension
      const hx = vmx + ux * velSus, hy = vmy + uy * velSus, hz = vmz + uz * velSus;
      const brazo = Math.min(F.radio, F.radio - hund);
      const kx = cx - nx * brazo, ky = cy - ny * brazo, kz = cz - nz * brazo;
      if (hund > 0) carga = Math.max(0, rigido * hund - S.amortNeumatico * (hx * nx + hy * ny + hz * nz));
      if (carga > 0) {
        // Direccion de rodadura (ax) y lateral (bx, izquierda) sobre el plano del suelo
        const sg = Math.sin(r.giro), cg = Math.cos(r.giro);
        let ax = fx * cg + lx * sg, ay = fy * cg + ly * sg, az = fz * cg + lz * sg;
        const pn = ax * nx + ay * ny + az * nz; ax -= pn * nx; ay -= pn * ny; az -= pn * nz;
        const m = 1 / Math.max(1e-6, Math.hypot(ax, ay, az)); ax *= m; ay *= m; az *= m;
        const bx = ny * az - nz * ay, by = nz * ax - nx * az, bz = nx * ay - ny * ax;
        const cvx = s.vx + oy * kz - oz * ky, cvy = s.vy + oz * kx - ox * kz, cvz = s.vz + ox * ky - oy * kx;
        const Vx = cvx * ax + cvy * ay + cvz * az, Vy = cvx * bx + cvy * by + cvz * bz;
        const roda = r.w * F.radio, Vs = roda - Vx, Vr = Math.max(Math.abs(Vx), Math.abs(roda));
        // Deformacion del neumatico: da deslizamiento con retardo real y permite quedar detenido.
        r.u = (r.u + dt * Vs) / (1 + (dt * Vr) / N.relajX);
        r.v = (r.v - dt * Vy) / (1 + (dt * Vr) / N.relajY);
        let dx = r.u / N.relajX, dy = r.v / N.relajY;
        const refX = N.deslizRef + (N.deslizAsf - N.deslizRef) * sup.forma, refY = N.derivaRef + (N.derivaAsf - N.derivaRef) * sup.forma;
        r.util = refX / N.deslizRef; // en asfalto el maximo llega con menos deslizamiento
        let rho = Math.hypot(dx / refX, dy / refY);
        if (rho > 4) { const k = 4 / rho; r.u *= k; r.v *= k; dx *= k; dy *= k; rho = 4; }
        // Estado de la goma: temperatura, desgaste, presion y compuesto
        const optima = 1.9 + 0.35 * sup.forma, estado = goma.mu * (1 - 0.1 * (1 - suave(goma.minimo - 30, goma.minimo, r.temp))) * (1 - 0.18 * suave(goma.maximo, goma.maximo + 45, r.temp))
          * (1 - 0.28 * r.desgaste * r.desgaste) * (r.pinchada ? 0.6 : 1 - 0.18 * (r.presion - optima) ** 2);
        const mu = s.adherencia * sup.mu * estado * (1 - N.sensCarga * limitar(carga / cargaRef - 1, -1, 2.5)); r.mu = mu;
        const suelta = Math.tanh(1.6 * rho) * (1 + N.arado * suave(1, 4, rho));
        const curva = sup.forma > 0 ? suelta + (Math.sin(ASF_C * Math.atan(ASF_B * rho)) - suelta) * sup.forma : suelta;
        let fl = 0, ft = 0;
        if (rho > 1e-9) {
          // Con poco deslizamiento manda la rigidez de cada eje; deslizando, la direccion real del arrastre.
          const n1x = dx / refX / rho, n1y = dy / refY / rho, crudo = Math.hypot(dx, dy), k = suave(1, 3, rho);
          let qx = n1x + (dx / crudo - n1x) * k, qy = n1y + (dy / crudo - n1y) * k;
          const qn = 1 / Math.hypot(qx, qy); fl = mu * carga * curva * qx * qn; ft = mu * carga * curva * qy * qn;
        }
        // Caida: la rueda inclinada empuja hacia adentro. Cambia con la suspension y la inclinacion del auto.
        const l = r.x > 0 ? 1 : -1, alabeo = (ruedas[r.i & 2].sus - ruedas[(r.i & 2) + 1].sus) / F.trocha, caida = N.caida - 0.35 * r.sus + l * alabeo;
        ft += l * 0.55 * caida * carga * (1 - 0.8 * Math.min(1, rho)) + 0; const techo = mu * carga * 1.09, junta = Math.hypot(fl, ft); if (junta > techo) { fl *= techo / junta; ft *= techo / junta; }
        const lento = 1 - suave(0, 1.5, Math.hypot(Vx, Vy) + Math.abs(roda));
        if (lento > 0) {
          fl += 3500 * lento * Vs; ft -= 3500 * lento * Vy;
          const tope = mu * carga * 1.05, f = Math.hypot(fl, ft); if (f > tope) { fl *= tope / f; ft *= tope / f; }
        }
        r.fx = fl; r.fy = ft; r.uso = Math.hypot(fl, ft) / (mu * carga);
        r.desliz = Vr > 0.5 ? Vs / Vr : 0; r.deriva = Vr > 0.5 ? Math.atan2(-Vy, Math.abs(Vx)) : 0; r.patina = Math.hypot(Vs, Vy);
        fcx = ax * fl + bx * ft + nx * carga; fcy = ay * fl + by * ft + ny * carga; fcz = az * fl + bz * ft + nz * carga;
        const rod = (sup.rodadura * (1 + 0.3 * (2 - r.presion)) + (r.pinchada ? 0.06 : 0) + sup.agua * Math.min(Math.abs(Vx), 20) * 0.06) * carga * F.radio * Math.tanh(roda * 8);
        // El roce calienta y gasta la goma; el aire y el agua la enfrian
        const calor = Math.hypot(fl, ft) * r.patina;
        r.temp += dt * (calor * 1.25e-4 - (r.temp - s.ambiente) * (0.006 + 0.0011 * s.rapidez + sup.agua));
        if (s.danios) r.desgaste = Math.min(1, r.desgaste + dt * calor * 1.3e-7 * goma.desgaste * (1 + sup.forma));
        r.w += (dt * (-fl * F.radio - rod)) / F.inerciaRueda;
      } else { r.fx = r.fy = r.uso = r.desliz = r.deriva = r.patina = 0; r.u *= 0.98; r.v *= 0.98; }
      r.carga = carga;

      // Geometria: parte de la fuerza de freno y traccion sostiene el auto sin comprimir el resorte.
      fs += (eje ? 1 : -1) * r.fx * S.anti;
      // Lo vertical pasa por la suspension; el resto llega directo al chasis.
      const fv = fcx * ux + fcy * uy + fcz * uz;
      const gx = fcx - fv * ux, gy = fcy - fv * uy, gz = fcz - fv * uz;
      Fx += gx; Fy += gy; Fz += gz; fuerza(kx, ky, kz, gx, gy, gz);
      sumaSus += fs; fuerza(cx, cy, cz, ux * fs, uy * fs, uz * fs);
      r.vCubo += dt * ((fv - fs) / F.masaRueda - G * uy);
      r.sus += dt * (r.vCubo - vMontaje);
    }

    // Aire
    const v2 = s.vx * s.vx + s.vy * s.vy + s.vz * s.vz, v = Math.sqrt(v2), q = 0.6 * v2;
    if (v > 0.1) {
      const k = (q * F.aero.arrastre) / v; Fx -= k * s.vx; Fy -= k * s.vy; Fz -= k * s.vz;
      const va = Math.max(0, s.vx * fx + s.vy * fy + s.vz * fz), qa = 0.6 * va * va;
      for (const [cl, z] of [[F.aero.cargaDelante, a1], [F.aero.cargaDetras, -b1]]) {
        const f = -qa * cl; Fx += ux * f; Fy += uy * f; Fz += uz * f; fuerza(fx * z, fy * z, fz * z, ux * f, uy * f, uz * f);
      }
    }

    // Golpes del casco contra el suelo (panzazos y volcamientos)
    for (const [x, y, z] of puntosCasco) {
      const rx = lx * x + ux * y + fx * z, ry = ly * x + uy * y + fy * z, rz = lz * x + uz * y + fz * z;
      const hondo = -(rx * nx + (s.py + ry - h0) * ny + rz * nz);
      if (hondo <= 0) continue;
      const wx = s.vx + oy * rz - oz * ry, wy = s.vy + oz * rx - ox * rz, wz = s.vz + ox * ry - oy * rx;
      const vn = wx * nx + wy * ny + wz * nz, f = Math.max(0, 130000 * hondo - 7000 * vn);
      if (vn < -1) s.caida = Math.max(s.caida, -vn);
      const tx = wx - vn * nx, ty = wy - vn * ny, tz = wz - vn * nz, k = (-0.45 * f) / (Math.hypot(tx, ty, tz) + 0.25);
      const gx = nx * f + tx * k, gy = ny * f + ty * k, gz = nz * f + tz * k;
      Fx += gx; Fy += gy; Fz += gz; fuerza(rx, ry, rz, gx, gy, gz);
    }

    transmision(c, dt);

    // Integracion del cuerpo
    const ax = Fx / masa + (ux * sumaSus) / masaS, ay = Fy / masa + (uy * sumaSus) / masaS - G, az = Fz / masa + (uz * sumaSus) / masaS;
    s.vx += ax * dt; s.vy += ay * dt; s.vz += az * dt;
    const f1 = 1 - Math.exp(-dt / 0.08);
    s.gLong += ((ax * fx + (ay + G) * fy + az * fz) / G - s.gLong) * f1;
    s.gLat += (-(ax * lx + (ay + G) * ly + az * lz) / G - s.gLat) * f1;
    const I = F.inercia, tx = Tx * lx + Ty * ly + Tz * lz, ty = Tx * ux + Ty * uy + Tz * uz, tz = Tx * fx + Ty * fy + Tz * fz;
    const { wx, wy, wz } = s;
    s.wx += (dt * (tx - (I.alabeo - I.guinada) * wy * wz)) / I.cabeceo;
    s.wy += (dt * (ty - (I.cabeceo - I.alabeo) * wz * wx)) / I.guinada;
    s.wz += (dt * (tz - (I.guinada - I.cabeceo) * wx * wy)) / I.alabeo;
    if (obstaculos) for (const o of obstaculos) chocar(o);

    s.px += s.vx * dt; s.py += s.vy * dt; s.pz += s.vz * dt;
    const [qx, qy, qz, qw] = s.q, h = dt / 2, w1 = s.wx * h, w2 = s.wy * h, w3 = s.wz * h;
    let A = qx + qw * w1 + qy * w3 - qz * w2, B = qy + qw * w2 + qz * w1 - qx * w3, C = qz + qw * w3 + qx * w2 - qy * w1, D = qw - qx * w1 - qy * w2 - qz * w3;
    const k = 1 / Math.hypot(A, B, C, D); s.q[0] = A * k; s.q[1] = B * k; s.q[2] = C * k; s.q[3] = D * k;
  }

  // --- Motor, embrague, caja, diferenciales y frenos.
  // Cada union se resuelve como una restriccion con par limitado, por eso patinan solo cuando deben.
  function transmision(c, dt) {
    const m = s.motor, Iw = F.inerciaRueda, Ie = M.inercia;
    m.rpm = m.w * RPM;
    if (s.cambio > 0) s.cambio -= dt;
    const cambiando = s.cambio > 0;
    const corte = c.retenido && c.largada ? 4900 : M.corte; // control de largada
    if (m.rpm > corte) m.cortado = true; else if (m.rpm < corte - 180) m.cortado = false;
    const gas = m.cortado || cambiando || s.calado || s.combustible <= 0 ? 0 : c.gas;
    const obj = c.gas * suave(1500, 3200, m.rpm);
    m.turbo += (obj - m.turbo) * Math.min(1, dt / (obj > m.turbo ? M.turboSube : mapa.cae));
    const roce = 18 + m.rpm * 0.0075;
    const salud = (1 - 0.5 * suave(112, 135, s.tempMotor)) * (1 - 0.45 * s.danio.motor);
    m.par = gas * mapa.par * salud * interpolar(M.curva, m.rpm) * (M.sinTurbo + (1 - M.sinTurbo) * m.turbo) - roce * (1 - gas);
    // Combustible y temperatura
    const pot = Math.max(0, m.par * m.w) / 214000, usado = s.calado ? 0 : dt * (0.0003 + 0.0178 * pot) * mapa.consumo;
    if (s.danios) { const q = Math.min(usado, s.combustible); s.combustible -= q; s.masa -= q; }
    const aire = 0.5 + 0.95 * Math.min(1, s.rapidez / 25), termostato = suave(78, 92, s.tempMotor);
    s.tempMotor += dt * ((1.1 * pot + (s.calado ? 0 : 0.12)) * mapa.calor - ((s.tempMotor - s.ambiente) / 100) * aire * termostato * (1 - 0.88 * s.danio.radiador));
    if (s.danios && s.tempMotor > 125) s.danio.motor = Math.min(1, s.danio.motor + dt * 0.012);
    if (s.calado) { m.par = -40; if (c.embrague > 0.7 || s.marcha === 0 || !s.embragueManual) { m.arranque = (m.arranque ?? 0) + dt; if (m.arranque > 0.7) { s.calado = false; m.arranque = 0; m.w = M.ralenti / RPM; } } }
    else if (m.rpm < M.ralenti) m.par += Math.min(120, (M.ralenti - m.rpm) * 0.35 + roce);
    m.w = Math.max(0, m.w + (dt * (m.par > 0 ? m.par * M.rendimiento : m.par)) / Ie);

    // Embrague automatico de competicion: acopla segun las vueltas, solo trabaja al partir.
    const rel = s.relacion(), atras = !(c.mano > 0.1), n = atras ? 4 : 2;
    const giroCaja = rel * (atras ? (ruedas[0].w + ruedas[1].w + ruedas[2].w + ruedas[3].w) / 4 : (ruedas[0].w + ruedas[1].w) / 2);
    if (m.rpm < M.ralenti + 200) m.acoplado = false; else if (Math.abs(m.w - giroCaja) < 6) m.acoplado = true;
    s.embrague = cambiando || rel === 0 || c.retenido ? 0 : s.embragueManual ? 1 - suave(0.1, 0.9, c.embrague ?? 0) : m.acoplado ? 1 : suave(2600, 5200, m.rpm);
    if (s.embragueManual && !s.calado && s.embrague > 0.5 && m.rpm < 650) { s.calado = true; m.arranque = 0; }
    const topeEmb = s.embrague * F.embrague * dt, [r0, r1, r2, r3] = ruedas;
    const topeDif = [0, 1].map((e) => (dt * (F.autoblocante.precarga[e] + F.autoblocante.bloqueo[e] * Math.abs(tEje[e]))) / 2);
    const topeFreno = ruedas.map((r) => {
      const fade = 1 - 0.4 * suave(480, 760, s.tempFreno[r.eje]);
      const pedal = (fade * c.freno * F.frenos.total * (r.eje ? 1 - F.frenos.delante : F.frenos.delante)) / 2;
      return dt * (c.retenido ? 4000 : pedal + (r.eje ? (c.mano * F.frenos.mano) / 2 : 0));
    });

    const apEmb = (j) => { m.w -= j / Ie; const k = (rel * j) / n / Iw; r0.w += k; r1.w += k; if (atras) { r2.w += k; r3.w += k; } };
    const apCen = (j) => { const k = j / 2 / Iw; r0.w -= k; r1.w -= k; r2.w += k; r3.w += k; };
    const apDif = (e, j) => { const k = j / Iw; ruedas[e * 2].w -= k; ruedas[e * 2 + 1].w += k; };
    // Parte de la solucion del paso anterior: converge en pocas vueltas.
    jEmb = limitar(jEmb, -topeEmb, topeEmb); apEmb(jEmb);
    if (!atras) jCentro = 0; else apCen(jCentro);
    for (let e = 0; e < 2; e++) { jDif[e] = limitar(jDif[e], -topeDif[e], topeDif[e]); apDif(e, jDif[e]); }
    for (const r of ruedas) { const t = topeFreno[r.i]; r.jFreno = limitar(r.jFreno, -t, t); r.w -= r.jFreno / Iw; }

    const kEmb = 1 / (1 / Ie + (rel * rel) / (n * Iw));
    for (let i = 0; i < VUELTAS; i++) {
      for (const r of ruedas) { const t = topeFreno[r.i]; if (t > 0) { const j = limitar(r.jFreno + r.w * Iw, -t, t); r.w -= (j - r.jFreno) / Iw; r.jFreno = j; } }
      for (let e = 0; e < 2; e++) {
        const j = limitar(jDif[e] + ((ruedas[e * 2].w - ruedas[e * 2 + 1].w) * Iw) / 2, -topeDif[e], topeDif[e]);
        apDif(e, j - jDif[e]); jDif[e] = j;
      }
      if (topeEmb > 0) {
        const media = atras ? (r0.w + r1.w + r2.w + r3.w) / 4 : (r0.w + r1.w) / 2;
        const j = limitar(jEmb + (m.w - rel * media) * kEmb, -topeEmb, topeEmb); apEmb(j - jEmb); jEmb = j;
      }
      if (atras) { const j = ((r0.w + r1.w - r2.w - r3.w) / 2) * Iw; apCen(j); jCentro += j; }
    }
    tEje[0] = ((rel * jEmb * 2) / n - jCentro) / dt; tEje[1] = (atras ? (rel * jEmb) / 2 + jCentro : 0) / dt;
    if (m.w < 0) m.w = 0;
    m.rpm = m.w * RPM;
    for (let e = 0; e < 2; e++) {
      const p = (Math.abs(ruedas[e * 2].jFreno * ruedas[e * 2].w) + Math.abs(ruedas[e * 2 + 1].jFreno * ruedas[e * 2 + 1].w)) / dt;
      s.tempFreno[e] += dt * (p / 7000 - (s.tempFreno[e] - s.ambiente) * (0.004 + 0.0007 * s.rapidez));
    }
  }

  // --- Choque contra un tronco, roca o cartel: impulso en el punto de contacto, con giro en los tres ejes.
  function chocar(o) {
    if (o.caido) return;
    const dx = o.x - s.px, dz = o.z - s.pz, cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
    const lx = dx * cy - dz * sy, lz = dx * sy + dz * cy; // en ejes del auto (planta)
    if (Math.abs(lx) > ANCHO + o.r || lz > FRENTE + o.r || lz < COLA - o.r) return;
    const pie = o.y ?? suelo.altura(o.x, o.z), alto = o.alto ?? 3;
    if (s.py - F.alturaCG + 0.12 > alto + pie) return;
    let qx = limitar(lx, -ANCHO, ANCHO), qz = limitar(lz, COLA, FRENTE), nx = qx - lx, nz = qz - lz, d = Math.hypot(nx, nz), hondo;
    if (d > 1e-6) { if (d >= o.r) return; nx /= d; nz /= d; hondo = o.r - d; }
    else { // centro dentro de la caja: sale por la cara mas cercana
      const caras = [[ANCHO - lx, -1, 0], [lx + ANCHO, 1, 0], [FRENTE - lz, 0, -1], [lz - COLA, 0, 1]].sort((a, b) => a[0] - b[0])[0];
      hondo = caras[0] + o.r; nx = caras[1]; nz = caras[2];
    }
    const wnx = nx * cy + nz * sy, wnz = -nx * sy + nz * cy, rx = qx * cy + qz * sy, rz = -qx * sy + qz * cy;
    // Altura del golpe: una roca baja pega bajo el centro de gravedad y levanta el auto.
    const ry = limitar(pie + Math.min(alto * 0.7, 0.75) - s.py, -0.45, 0.5);
    const ox = R[0] * s.wx + R[3] * s.wy + R[6] * s.wz, oy = R[1] * s.wx + R[4] * s.wy + R[7] * s.wz, oz = R[2] * s.wx + R[5] * s.wy + R[8] * s.wz;
    const vcx = s.vx + oy * rz - oz * ry, vcz = s.vz + ox * ry - oy * rx, vn = vcx * wnx + vcz * wnz;
    if (o.blando) { // cartel: se cae y casi no frena el auto
      if (vn < -0.5) { o.caido = { vx: s.vx, vz: s.vz }; const j = Math.min(-vn * 12, 260); s.vx += (wnx * j) / s.masa; s.vz += (wnz * j) / s.masa; s.golpe = Math.max(s.golpe, 1.5); s.golpes.push({ tipo: 'cartel' }); }
      return;
    }
    s.px += wnx * hondo; s.pz += wnz * hondo;
    if (vn >= 0) return;
    const I = F.inercia;
    // Aplica un impulso horizontal (dirX, dirZ) y devuelve la masa efectiva inversa en esa direccion.
    const brazo = (dirX, dirZ) => { const tx = ry * dirZ, ty = rz * dirX - rx * dirZ, tz = -ry * dirX; return [(tx * R[0] + ty * R[1] + tz * R[2]) / I.cabeceo, (tx * R[3] + ty * R[4] + tz * R[5]) / I.guinada, (tx * R[6] + ty * R[7] + tz * R[8]) / I.alabeo]; };
    const inversa = (b) => 1 / s.masa + b[0] * b[0] * I.cabeceo + b[1] * b[1] * I.guinada + b[2] * b[2] * I.alabeo;
    const aplicar = (dirX, dirZ, b, j) => { s.vx += (dirX * j) / s.masa; s.vz += (dirZ * j) / s.masa; s.wx += b[0] * j; s.wy += b[1] * j; s.wz += b[2] * j; };
    const bn = brazo(wnx, wnz), j = (-1.12 * vn) / inversa(bn), tx = -wnz, tz = wnx, bt = brazo(tx, tz), jt = limitar(-(vcx * tx + vcz * tz) / inversa(bt), -0.4 * j, 0.4 * j);
    aplicar(wnx, wnz, bn, j); aplicar(tx, tz, bt, jt);
    s.golpe = Math.max(s.golpe, -vn);
    if (s.danios) daniar(qx, qz, -vn);
  }

  function daniar(x, z, v) {
    const e = limitar((v - 2.5) / 14, 0, 1), D = s.danio, mas = (k, q) => { D[k] = Math.min(1, D[k] + q); };
    if (e <= 0) return;
    mas('carroceria', e * 0.6); s.golpes.push({ tipo: 'choque', x, z, fuerza: e });
    if (z > 1.2) { mas('radiador', e * 0.9); mas('motor', e * 0.15); }
    for (const r of ruedas) if (Math.sign(r.x) === Math.sign(x) && Math.abs(x) > 0.45 && Math.abs(r.z - z) < 0.85) {
      D.suspension[r.i] = Math.min(1, D.suspension[r.i] + e * 0.8);
      if (r.eje === 0) D.direccion = limitar(D.direccion - Math.sign(x) * e * 0.05, -0.09, 0.09);
      if (e > 0.45) s.pinchar(r.i);
    }
  }

  function derivar() {
    rotacion();
    s.arribaY = R[4]; s.yaw = Math.atan2(R[6], R[8]);
    s.x = s.px - R[3] * F.alturaCG; s.y = s.py - R[4] * F.alturaCG; s.z = s.pz - R[5] * F.alturaCG;
    s.adelante = s.vx * R[6] + s.vy * R[7] + s.vz * R[8]; s.lateral = -(s.vx * R[0] + s.vy * R[1] + s.vz * R[2]);
    s.rapidez = Math.hypot(s.vx, s.vy, s.vz); s.giro = s.wy;
    s.enSuelo = ruedas.some((r) => r.toca);
  }

  s.avanzar = (c, dtTotal, obstaculos = null) => {
    if (!(dtTotal > 0)) return;
    const pasos = Math.max(1, Math.ceil(dtTotal / paso - 1e-6));
    for (let i = 0; i < pasos; i++) { integrar(c, dtTotal / pasos, obstaculos); }
    derivar();
  };
  s.colocar(0, 0, 0);
  return s;
}
