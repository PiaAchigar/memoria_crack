// Todo se guarda en este dispositivo (localStorage). No se manda nada a ningún lado.
import { diaLocal, nuevoEstado } from './logic.js';

const KEY = 'memoria-crack-v1';

function vacio() {
  return { puntos: 0, niveles: {}, registros: [], ajustes: {} };
}

export function cargar() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    return d && typeof d === 'object' ? { ...vacio(), ...d } : vacio();
  } catch {
    return vacio();
  }
}

let datos = cargar();

function guardar() {
  try { localStorage.setItem(KEY, JSON.stringify(datos)); } catch { /* sin espacio o modo privado */ }
}

export function getDatos() { return datos; }

export function getNivel(clave, inicial) {
  return datos.niveles[clave] || nuevoEstado(inicial);
}
export function setNivel(clave, estado) {
  datos.niveles[clave] = estado;
  guardar();
}

export function sumarPuntos(p) {
  datos.puntos = (datos.puntos || 0) + p;
  guardar();
  return datos.puntos;
}

// registro: { ej, sub, nivel, ok, ms, extra }
export function registrar(reg) {
  const ahora = new Date();
  datos.registros.push({ t: ahora.getTime(), dia: diaLocal(ahora), ...reg });
  if (datos.registros.length > 3000) datos.registros = datos.registros.slice(-3000);
  guardar();
}

export function getAjuste(k, def) { return k in datos.ajustes ? datos.ajustes[k] : def; }
export function setAjuste(k, v) { datos.ajustes[k] = v; guardar(); }

export function minutosDelDia(dia = diaLocal()) {
  const regs = datos.registros.filter((r) => r.dia === dia);
  const ms = regs.reduce((s, r) => s + (r.ms || 0), 0);
  return Math.round(ms / 60000);
}

export function borrarTodo() {
  datos = vacio();
  guardar();
}
