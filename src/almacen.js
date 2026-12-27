// Guarda datos en este navegador. Si no hay espacio, esta bloqueado o el dato quedo dañado, el juego sigue igual.
const PREFIJO = 'rally2.';

export function crearAlmacen(deposito = globalThis.localStorage) {
  const memoria = new Map(); // respaldo cuando el navegador no deja guardar
  let falla = false;
  const bruto = (k) => { try { return deposito?.getItem(PREFIJO + k) ?? memoria.get(k) ?? null; } catch { return memoria.get(k) ?? null; } };
  const a = {
    get falla() { return falla; },
    // valida(dato) devuelve el dato corregido, o undefined si no sirve
    leer(k, valida = (d) => d, defecto = null) {
      const t = bruto(k); if (t == null) return defecto;
      try { return valida(JSON.parse(t)) ?? defecto; } catch { return defecto; }
    },
    guardar(k, dato) {
      const t = JSON.stringify(dato); memoria.set(k, t);
      try { deposito.setItem(PREFIJO + k, t); falla = false; return true; } catch { falla = true; return false; }
    },
    borrar(k) { memoria.delete(k); try { deposito?.removeItem(PREFIJO + k); } catch { /* nada que borrar */ } },
    claves() {
      const s = new Set(memoria.keys());
      try { for (let i = 0; i < (deposito?.length ?? 0); i++) { const k = deposito.key(i); if (k?.startsWith(PREFIJO)) s.add(k.slice(PREFIJO.length)); } } catch { /* sin acceso */ }
      return [...s].sort();
    },
    // Copia de seguridad: todo en un solo texto, para pasarlo a otro computador.
    exportar() { return JSON.stringify({ juego: 'rally', version: 2, datos: Object.fromEntries(a.claves().map((k) => [k, a.leer(k)])) }); },
    importar(texto) {
      let d; try { d = JSON.parse(texto); } catch { return false; }
      if (d?.juego !== 'rally' || d.version !== 2 || typeof d.datos !== 'object' || !d.datos) return false;
      for (const [k, v] of Object.entries(d.datos)) if (/^[\w.|-]{1,80}$/.test(k)) a.guardar(k, v);
      return true;
    },
    vaciar() { for (const k of a.claves()) a.borrar(k); },
  };
  return a;
}
