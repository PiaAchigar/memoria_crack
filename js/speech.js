// Voz en castellano con la Web Speech API. Las voces cambian según el dispositivo.

let voz = null;

function elegirVoz() {
  if (!('speechSynthesis' in window)) return null;
  const voces = speechSynthesis.getVoices();
  const orden = ['es-AR', 'es-419', 'es-US', 'es-MX', 'es-ES', 'es'];
  for (const tag of orden) {
    const v = voces.find((x) => x.lang && x.lang.replace('_', '-').toLowerCase().startsWith(tag.toLowerCase()));
    if (v) return v;
  }
  return null;
}

export function hayVoz() {
  return 'speechSynthesis' in window;
}

export function prepararVoz() {
  if (!hayVoz()) return;
  voz = elegirVoz();
  speechSynthesis.onvoiceschanged = () => { voz = elegirVoz(); };
}

export function nombreVoz() {
  return voz ? `${voz.name} (${voz.lang})` : 'la voz que traiga el dispositivo';
}

export function decir(texto, { rate = 0.9 } = {}) {
  return new Promise((resolve) => {
    if (!hayVoz()) { setTimeout(resolve, 600); return; }
    const u = new SpeechSynthesisUtterance(texto);
    u.lang = voz ? voz.lang : 'es-AR';
    if (voz) u.voice = voz;
    u.rate = rate;
    let listo = false;
    const fin = () => { if (!listo) { listo = true; resolve(); } };
    u.onend = fin;
    u.onerror = fin;
    // por si el navegador no avisa que terminó
    setTimeout(fin, 2500 + texto.length * 120);
    speechSynthesis.speak(u);
  });
}

export function callar() {
  if (hayVoz()) speechSynthesis.cancel();
}

export const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
