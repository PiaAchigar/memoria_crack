// Lógica pura (sin DOM): se puede probar con Node.
import { LETRAS, DELETREO, poolPalabras } from './words.js';

export const NIVEL_MIN = 2;
export const NIVEL_MAX = 12;
export const NIVEL_INICIAL = 6;

// ---------- Azar ----------
export function rng(seed = Date.now()) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function pick(arr, r) { return arr[Math.floor(r() * arr.length)]; }
export function shuffle(arr, r) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- Escalera adaptativa ----------
// 2 aciertos seguidos: sube 1. 2 errores seguidos: baja 1.
export function nuevoEstado(nivel = NIVEL_INICIAL) {
  return { nivel, seguidasBien: 0, seguidasMal: 0, mejor: nivel };
}
export function actualizarNivel(estado, acierto, { min = NIVEL_MIN, max = NIVEL_MAX } = {}) {
  const e = { ...estado };
  let cambio = 0;
  if (acierto) {
    e.seguidasBien += 1;
    e.seguidasMal = 0;
    if (e.seguidasBien >= 2 && e.nivel < max) { e.nivel += 1; e.seguidasBien = 0; cambio = 1; }
  } else {
    e.seguidasMal += 1;
    e.seguidasBien = 0;
    if (e.seguidasMal >= 2 && e.nivel > min) { e.nivel -= 1; e.seguidasMal = 0; cambio = -1; }
  }
  e.mejor = Math.max(e.mejor || 0, e.nivel);
  return { estado: e, cambio };
}

// ---------- Secuencias ----------
export function crearSecuencia(tipo, n, r, tema = 'mezcla') {
  if (tipo === 'numeros') {
    const out = [];
    while (out.length < n) {
      const d = String(Math.floor(r() * 10));
      // sin repetir el anterior ni el de dos atrás, para que sea más claro
      if (d === out[out.length - 1] || d === out[out.length - 2]) continue;
      out.push(d);
    }
    return out;
  }
  if (tipo === 'letras') return shuffle(LETRAS, r).slice(0, Math.min(n, LETRAS.length));
  const pool = poolPalabras(tema);
  return shuffle(pool, r).slice(0, Math.min(n, pool.length));
}

// Opciones para tocar: la secuencia más distractores, mezcladas.
export function crearOpciones(tipo, secuencia, r, tema = 'mezcla') {
  const pool = tipo === 'letras' ? LETRAS : poolPalabras(tema);
  const total = Math.min(pool.length, Math.max(secuencia.length + 4, tipo === 'letras' ? 9 : 8), 12);
  const extras = shuffle(pool.filter((x) => !secuencia.includes(x)), r)
    .slice(0, Math.max(0, total - secuencia.length));
  return shuffle([...secuencia, ...extras], r);
}

export function respuestaEsperada(secuencia, alReves) {
  return alReves ? secuencia.slice().reverse() : secuencia.slice();
}
export function esCorrecta(secuencia, respuesta, alReves) {
  const esp = respuestaEsperada(secuencia, alReves);
  return esp.length === respuesta.length && esp.every((x, i) => x === respuesta[i]);
}

// ---------- Deletreo al revés ----------
// Saca tildes pero deja la ñ, pasa a minúsculas y quita espacios.
export function normalizar(s) {
  return String(s)
    .toLowerCase()
    .replace(/ñ/g, '\u0001')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0001/g, 'ñ')
    .replace(/[^a-zñ]/g, '');
}
export function largo(palabra) { return normalizar(palabra).length; }
export function alReves(palabra) { return [...normalizar(palabra)].reverse().join(''); }
export function deletreoCorrecto(palabra, respuesta) { return normalizar(respuesta) === alReves(palabra); }

export function palabraParaNivel(nivel, r, evitar = []) {
  const n = Math.max(3, Math.min(10, nivel));
  let cands = DELETREO.filter((w) => largo(w) === n && !evitar.includes(w));
  if (!cands.length) cands = DELETREO.filter((w) => largo(w) === n);
  if (!cands.length) {
    // el largo más cercano
    const ord = DELETREO.slice().sort((a, b) => Math.abs(largo(a) - n) - Math.abs(largo(b) - n));
    return ord[0];
  }
  return pick(cands, r);
}

// ---------- Lancha al pique (puzzle original) ----------
// La lancha avanza en línea recta hasta chocar con una roca o el borde.
// Hay que frenar justo en el lugar del pique. Celdas: 0 agua, 1 roca.
export const DIRS = { arriba: [-1, 0], abajo: [1, 0], izquierda: [0, -1], derecha: [0, 1] };

export function deslizar(mapa, pos, dir) {
  const [dr, dc] = DIRS[dir];
  const n = mapa.length;
  let [r, c] = pos;
  while (true) {
    const nr = r + dr, nc = c + dc;
    if (nr < 0 || nc < 0 || nr >= n || nc >= n || mapa[nr][nc] === 1) break;
    r = nr; c = nc;
  }
  return [r, c];
}

// BFS: devuelve la cantidad mínima de movimientos y el camino de direcciones.
export function resolver(mapa, inicio, meta) {
  const n = mapa.length;
  const key = (p) => p[0] * n + p[1];
  const prev = new Map([[key(inicio), null]]);
  const cola = [inicio];
  while (cola.length) {
    const p = cola.shift();
    if (p[0] === meta[0] && p[1] === meta[1]) {
      const camino = [];
      let k = key(p);
      while (prev.get(k)) { const { desde, dir } = prev.get(k); camino.unshift(dir); k = desde; }
      return { movimientos: camino.length, camino };
    }
    for (const dir of Object.keys(DIRS)) {
      const q = deslizar(mapa, p, dir);
      const kq = key(q);
      if (!prev.has(kq)) { prev.set(kq, { desde: key(p), dir }); cola.push(q); }
    }
  }
  return null;
}

export function objetivoMovimientos(nivel) { return Math.min(2 + nivel, 14); }
export function tamanoParaNivel(nivel) { return nivel <= 3 ? 6 : nivel <= 7 ? 7 : 8; }

export function generarPuzzle(nivel, r) {
  const n = tamanoParaNivel(nivel);
  const obj = objetivoMovimientos(nivel);
  let mejor = null;
  for (let intento = 0; intento < 4000; intento++) {
    const densidad = 0.14 + r() * 0.12;
    const mapa = Array.from({ length: n }, () => Array.from({ length: n }, () => (r() < densidad ? 1 : 0)));
    const libres = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!mapa[i][j]) libres.push([i, j]);
    if (libres.length < 6) continue;
    const inicio = pick(libres, r);
    const meta = pick(libres, r);
    if (inicio[0] === meta[0] && inicio[1] === meta[1]) continue;
    const sol = resolver(mapa, inicio, meta);
    if (!sol) continue;
    const p = { mapa, inicio, meta, minimo: sol.movimientos, nivel };
    if (sol.movimientos >= obj && sol.movimientos <= obj + 1) return p;
    if (!mejor || Math.abs(sol.movimientos - obj) < Math.abs(mejor.minimo - obj)) mejor = p;
  }
  return mejor;
}

export function estrellas(movs, minimo) {
  if (movs <= minimo) return 3;
  if (movs <= minimo + 2) return 2;
  return 1;
}

// ---------- Fechas ----------
export function diaLocal(d = new Date()) {
  const p = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
