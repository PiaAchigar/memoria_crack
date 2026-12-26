import * as L from './logic.js';
import * as S from './storage.js';
import { NOMBRE_LETRA } from './words.js';
import { decir, callar, esperar, prepararVoz, hayVoz, nombreVoz } from './speech.js';

const app = document.getElementById('app');
const r = L.rng(Date.now());
let pantalla = 0; // cambia cada vez que se dibuja otra pantalla; corta animaciones viejas

const META_MINUTOS = 20;
const RANGOS = [
  [0, 'Juvenil'], [300, 'Reserva'], [1000, 'Titular'], [2500, 'Capitán'], [5000, 'Crack'], [10000, 'Leyenda'],
];

// ---------- utilidades ----------
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function dibujar(html) {
  callar();
  cerrarAyuda();
  pantalla += 1;
  app.innerHTML = html;
  window.scrollTo(0, 0);
  return pantalla;
}
const vigente = (id) => id === pantalla;

function on(sel, ev, fn) {
  app.querySelectorAll(sel).forEach((el) => el.addEventListener(ev, fn));
}

function rango(puntos) {
  let actual = RANGOS[0][1];
  let siguiente = null;
  for (let i = 0; i < RANGOS.length; i++) {
    if (puntos >= RANGOS[i][0]) { actual = RANGOS[i][1]; siguiente = RANGOS[i + 1] || null; }
  }
  return { actual, siguiente };
}

function finDeSemana() {
  const d = new Date().getDay();
  return d === 0 || d === 6;
}

function barraHoy() {
  const min = S.minutosDelDia();
  const pct = Math.min(100, Math.round((min / META_MINUTOS) * 100));
  const nota = finDeSemana()
    ? 'Hoy es fin de semana: es día de descanso. Si tenés ganas de jugar, dale.'
    : min >= META_MINUTOS ? '¡Cumpliste los 20 minutos de hoy!' : `Meta de hoy: ${META_MINUTOS} minutos entre ejercicios y lectura.`;
  return `
    <div class="card hoy">
      <div class="fila"><strong>Hoy: ${min} min</strong><span class="suave">${pct}%</span></div>
      <div class="barra"><div style="width:${pct}%"></div></div>
      <p class="suave chico">${nota}</p>
    </div>`;
}

function encabezado(titulo, extra = '') {
  return `
    <header class="top">
      <button class="volver" data-ir="inicio" aria-label="Volver al inicio">← Inicio</button>
      <h1>${titulo}</h1>
      <div class="top-extra">${extra}</div>
    </header>`;
}

function conectarVolver() {
  on('[data-ir="inicio"]', 'click', inicio);
  conectarAyuda();
}

// ---------- AYUDA ----------
const AYUDA = {
  memoria: {
    titulo: '🧠 Memoria',
    objetivo: 'Recordar una serie de números, letras o palabras y repetirla sin equivocarte. Cuanto más larga es la serie que recordás, más fuerte está tu memoria.',
    pasos: [
      'Elegí un juego armado (Memoria 1, 2, 3 o 4) o armá el tuyo.',
      'Tocá <b>¡Empezar!</b> y prestá atención: la serie aparece (o suena) de a uno.',
      'Cuando termina, respondé: <b>igual</b> es en el mismo orden; <b>al revés</b> es del último al primero.',
      'Te mostramos la respuesta correcta y seguís con la próxima vuelta.',
      'Cada serie es una <b>vuelta</b>. Cuando completás todas, ves cómo te fue.',
    ],
    niveles: 'El nivel es la cantidad de elementos de la serie: va de 2 a 12 y arranca en 6. Con 2 aciertos seguidos subís uno; con 2 errores seguidos bajás uno. Cada forma de jugar (por ejemplo, números escuchados al revés) guarda su propio nivel.',
    truco: 'Agrupá de a dos o tres: 7-3 · 9-1 · 5-8 es más fácil que 7, 3, 9, 1, 5, 8.',
  },
  deletreo: {
    titulo: '🔤 Al revés',
    objetivo: 'Deletrear una palabra del final al principio, guardándola en la cabeza mientras la das vuelta.',
    pasos: [
      'Elegí si querés ver la palabra, escucharla o que te la diga un adulto.',
      'Tocá <b>¡Empezar!</b>: aparece (o suena) una palabra.',
      'Escribila (o decila) letra por letra, <b>empezando por la última</b>. Ejemplo: GOL → L, O, G.',
      'No hace falta poner tildes.',
    ],
    niveles: 'El nivel es la cantidad de letras de la palabra: va de 3 a 10 y arranca en 5. Con 2 aciertos seguidos subís uno; con 2 errores seguidos bajás uno.',
    truco: 'Antes de escribir, mirá la palabra en tu cabeza y leela desde atrás.',
  },
  lancha: {
    titulo: '🚤 Lancha al pique',
    objetivo: 'Llevar la lancha hasta el pique 🐟 con la menor cantidad de movidas posible. Es un juego de <b>planificar</b>: pensar el camino antes de moverte.',
    pasos: [
      'Mové la lancha con las flechas, el teclado o deslizando el dedo.',
      'La lancha <b>no frena</b> hasta chocar con una piedra 🪨 o con el borde.',
      'Tiene que quedar parada justo en el pique. Si pasa de largo, no cuenta.',
      'Arriba ves cuántas movidas llevás y el mínimo posible.',
      'Si te trabás, tocá <b>Empezar de nuevo</b>. Después de 2 veces aparece una 💡 pista.',
    ],
    niveles: 'Hay 12 niveles. En cada uno el mapa es más grande y el camino más largo. Si llegás en el mínimo de movidas ganás ⭐⭐⭐ y pasás al nivel siguiente; con un par de movidas de más ganás ⭐⭐, y si no, ⭐.',
    truco: 'Empezá a pensar desde el pique: ¿contra qué piedra o borde puede frenar la lancha ahí?',
  },
  lectura: {
    titulo: '📖 Anotar lectura',
    objetivo: 'Llevar la cuenta de lo que leés cada día. La meta es juntar <b>20 minutos por día</b> entre ejercicios y lectura.',
    pasos: [
      'Escribí el nombre del libro que estás leyendo (queda guardado).',
      'Tocá cuántos minutos leíste.',
      'Se suman a la barra de hoy y ganás 5 puntos por minuto.',
    ],
    niveles: 'Acá no hay niveles: cada minuto de lectura suma puntos para subir de rango.',
  },
};

let dialogo = null;
function cerrarAyuda() {
  if (dialogo) { dialogo.close(); dialogo.remove(); dialogo = null; }
}
function botonAyuda(k) {
  return `<button type="button" class="ayuda" data-ayuda="${k}" aria-label="Cómo se juega">?</button>`;
}
function abrirAyuda(k) {
  const a = AYUDA[k];
  if (!a) return;
  cerrarAyuda();
  dialogo = document.createElement('dialog');
  dialogo.className = 'modal';
  dialogo.setAttribute('aria-labelledby', 'ayuda-titulo');
  dialogo.innerHTML = `
    <div class="modal-cab">
      <h2 id="ayuda-titulo">${a.titulo}</h2>
      <button type="button" class="cerrar" aria-label="Cerrar">✕</button>
    </div>
    <h3>🎯 Objetivo</h3>
    <p>${a.objetivo}</p>
    <h3>🕹️ Cómo se juega</h3>
    <ol>${a.pasos.map((x) => `<li>${x}</li>`).join('')}</ol>
    <h3>📈 Niveles</h3>
    <p>${a.niveles}</p>
    ${a.truco ? `<p class="truco">💡 ${a.truco}</p>` : ''}
    <button type="button" class="primario" data-cerrar>¡Entendido!</button>`;
  document.body.appendChild(dialogo);
  dialogo.querySelectorAll('.cerrar, [data-cerrar]').forEach((b) => b.addEventListener('click', cerrarAyuda));
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) cerrarAyuda(); });
  dialogo.addEventListener('cancel', (e) => { e.preventDefault(); cerrarAyuda(); });
  dialogo.showModal();
}
function conectarAyuda() {
  on('[data-ayuda]', 'click', (e) => abrirAyuda(e.currentTarget.dataset.ayuda));
}

function mostrarItem(tipo, x) {
  return tipo === 'letras' ? x.toUpperCase() : x;
}
function decirItem(tipo, x) {
  return tipo === 'letras' ? NOMBRE_LETRA[x] || x : x;
}

function puntosPorAcierto(nivel, racha) {
  return 10 * nivel + Math.min(25, 5 * Math.max(0, racha - 1));
}

function relojSesion(inicioMs, id) {
  const el = app.querySelector('.reloj');
  if (!el) return;
  const tick = () => {
    if (!vigente(id)) return;
    const s = Math.floor((Date.now() - inicioMs) / 1000);
    el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    setTimeout(tick, 1000);
  };
  tick();
}

// ---------- NOMBRE ----------
const nombre = () => S.getAjuste('nombre', '');

function pedirNombre(alTerminar = inicio) {
  const actual = nombre();
  dibujar(`
    <header class="portada">
      <h1>Memoria Crack</h1>
      <p class="suave">Entrenamiento de memoria y planificación</p>
    </header>
    <form class="card" id="form-nombre">
      <label for="nombre"><b>${actual ? '¿Cómo te llamás?' : '¡Hola! ¿Cómo te llamás?'}</b></label>
      <input id="nombre" class="entrada chica" maxlength="20" autocomplete="off" value="${esc(actual)}" placeholder="Tu nombre" />
      <p class="suave chico">Se guarda solo en este dispositivo.</p>
      <button class="primario" type="submit">${actual ? 'Guardar' : 'Empezar'}</button>
    </form>
  `);
  const input = app.querySelector('#nombre');
  input.focus();
  on('#form-nombre', 'submit', (e) => {
    e.preventDefault();
    const n = input.value.trim().replace(/\s+/g, ' ');
    if (!n) { input.focus(); return; }
    S.setAjuste('nombre', n);
    alTerminar();
  });
}

// ---------- INICIO ----------
function inicio() {
  if (!nombre()) { pedirNombre(); return; }
  const d = S.getDatos();
  const { actual, siguiente } = rango(d.puntos || 0);
  dibujar(`
    <header class="portada">
      <h1>Memoria Crack</h1>
      <p class="saludo">¡Hola, ${esc(nombre())}!</p>
      <p class="suave">Entrenamiento de memoria y planificación</p>
      <div class="chips">
        <span class="chip">⭐ ${d.puntos || 0} puntos</span>
        <span class="chip">Rango: ${actual}</span>
      </div>
      ${siguiente ? `<p class="suave chico">Te faltan ${siguiente[0] - (d.puntos || 0)} puntos para ${siguiente[1]}</p>` : ''}
    </header>
    ${barraHoy()}
    <nav class="menu">
      <button class="grande azul" data-ir="memoria"><span class="ico">🧠</span><span><b>Memoria</b><small>Números, letras y palabras. Igual o al revés.</small></span></button>
      <button class="grande violeta" data-ir="deletreo"><span class="ico">🔤</span><span><b>Al revés</b><small>Una palabra, deletreada del final al principio.</small></span></button>
      <button class="grande verde" data-ir="lancha"><span class="ico">🚤</span><span><b>Lancha al pique</b><small>Pensá el camino antes de mover.</small></span></button>
      <button class="grande naranja" data-ir="lectura"><span class="ico">📖</span><span><b>Anotar lectura</b><small>¿Cuánto leíste hoy?</small></span></button>
    </nav>
    <button class="link" data-ir="progreso">Ver progreso (para adultos)</button>
  `);
  on('[data-ir="memoria"]', 'click', memoriaElegir);
  on('[data-ir="deletreo"]', 'click', deletreoElegir);
  on('[data-ir="lancha"]', 'click', () => lanchaJugar());
  on('[data-ir="lectura"]', 'click', lectura);
  on('[data-ir="progreso"]', 'click', progreso);
}

// ---------- MEMORIA ----------
const OPC = {
  tipo: [['numeros', 'Números'], ['letras', 'Letras'], ['palabras', 'Palabras']],
  tema: [['futbol', '⚽ Fútbol'], ['pesca', '🎣 Pesca'], ['mezcla', 'Mezcla']],
  canal: [['ver', '👀 Ver'], ['oir', '🎧 Escuchar'], ['adulto', '🗣️ Me lo dice un adulto']],
  orden: [['igual', 'Igual'], ['reves', 'Al revés']],
};

function grupo(nombre, titulo, valor) {
  return `
    <fieldset class="grupo" data-grupo="${nombre}">
      <legend>${titulo}</legend>
      <div class="opciones">
        ${OPC[nombre].map(([v, t]) => `<button type="button" class="opc ${v === valor ? 'sel' : ''}" data-v="${v}">${t}</button>`).join('')}
      </div>
    </fieldset>`;
}

const claveMemoria = (c) => `mem-${c.tipo}-${c.orden}-${c.canal === 'ver' ? 'ver' : 'oir'}`;

const VUELTAS_MIN = 6;
const VUELTAS_MAX = 20;

// Juegos armados. Comparten el nivel con la misma combinación armada a mano.
const PRESETS = [
  { nombre: 'Memoria 1', tipo: 'numeros', tema: 'mezcla', canal: 'oir', orden: 'igual', vueltas: 8 },
  { nombre: 'Memoria 2', tipo: 'palabras', tema: 'mezcla', canal: 'ver', orden: 'igual', vueltas: 10 },
  { nombre: 'Memoria 3', tipo: 'numeros', tema: 'mezcla', canal: 'oir', orden: 'reves', vueltas: 8 },
  { nombre: 'Memoria 4', tipo: 'letras', tema: 'mezcla', canal: 'ver', orden: 'reves', vueltas: 10 },
];

const etiqueta = (grupoOpc, v) => OPC[grupoOpc].find(([k]) => k === v)?.[1] || v;
const describir = (c) => `${etiqueta('canal', c.canal)} · ${etiqueta('tipo', c.tipo)} · ${c.orden === 'reves' ? 'al revés' : 'igual'}`;

let armarAbierto = false;

function memoriaElegir() {
  const c = { tipo: 'numeros', tema: 'futbol', canal: 'oir', orden: 'igual', vueltas: VUELTAS_MIN, ...S.getAjuste('memoria', {}) };
  c.vueltas = Math.min(VUELTAS_MAX, Math.max(VUELTAS_MIN, Number(c.vueltas) || VUELTAS_MIN));
  const pintar = () => {
    const est = S.getNivel(claveMemoria(c), L.NIVEL_INICIAL);
    dibujar(`
      ${encabezado('Memoria', botonAyuda('memoria'))}
      <h2 class="seccion">Juegos armados</h2>
      <div class="presets">
        ${PRESETS.map((pr, i) => `
          <button class="preset" data-preset="${i}">
            <b>${pr.nombre}</b>
            <span>${describir(pr)}</span>
            <small>${pr.vueltas} vueltas · nivel ${S.getNivel(claveMemoria(pr), L.NIVEL_INICIAL).nivel}</small>
          </button>`).join('')}
      </div>
      ${!hayVoz() ? '<p class="aviso chico">Este dispositivo no tiene voz: los juegos con 🎧 no van a sonar.</p>' : ''}
      <button class="armar ${armarAbierto ? 'abierto' : ''}" id="armar" aria-expanded="${armarAbierto}">⚙️ Armar el mío <span>${armarAbierto ? '▲' : '▼'}</span></button>
      ${armarAbierto ? `
        ${grupo('tipo', '¿Qué vas a recordar?', c.tipo)}
        ${c.tipo === 'palabras' ? grupo('tema', 'Tema de las palabras', c.tema) : ''}
        ${grupo('canal', '¿Cómo te lo damos?', c.canal)}
        ${grupo('orden', '¿En qué orden lo decís?', c.orden)}
        <fieldset class="grupo">
          <legend>¿Cuántas vueltas?</legend>
          <div class="contador">
            <button type="button" class="opc" id="menos" aria-label="Menos vueltas" ${c.vueltas <= VUELTAS_MIN ? 'disabled' : ''}>−</button>
            <span><b class="enorme">${c.vueltas}</b> vueltas</span>
            <button type="button" class="opc" id="mas" aria-label="Más vueltas" ${c.vueltas >= VUELTAS_MAX ? 'disabled' : ''}>+</button>
          </div>
        </fieldset>
        <div class="card centro">
          <p>Nivel actual: <b class="enorme">${est.nivel}</b> elementos</p>
          <p class="suave chico">Mejor nivel: ${est.mejor}. Sube con 2 aciertos seguidos y baja con 2 errores seguidos.</p>
          ${c.canal === 'oir' && !hayVoz() ? '<p class="aviso">Este dispositivo no tiene voz. Elegí "Ver" o que te lo diga un adulto.</p>' : ''}
        </div>
        <button class="primario" id="jugar">Jugar</button>` : ''}
    `);
    conectarVolver();
    const guardar = () => { const y = window.scrollY; S.setAjuste('memoria', c); pintar(); window.scrollTo(0, y); };
    app.querySelectorAll('.grupo[data-grupo]').forEach((g) => {
      g.querySelectorAll('.opc').forEach((b) => b.addEventListener('click', () => {
        c[g.dataset.grupo] = b.dataset.v;
        guardar();
      }));
    });
    on('#menos', 'click', () => { c.vueltas = Math.max(VUELTAS_MIN, c.vueltas - 1); guardar(); });
    on('#mas', 'click', () => { c.vueltas = Math.min(VUELTAS_MAX, c.vueltas + 1); guardar(); });
    on('#armar', 'click', () => { const y = window.scrollY; armarAbierto = !armarAbierto; pintar(); window.scrollTo(0, y); });
    on('[data-preset]', 'click', (e) => memoriaJugar({ ...PRESETS[Number(e.currentTarget.dataset.preset)] }));
    on('#jugar', 'click', () => memoriaJugar({ ...c, nombre: 'Mi juego' }));
  };
  pintar();
}

function memoriaJugar(cfg) {
  const sesion = { inicio: Date.now(), racha: 0, aciertos: 0, intentos: 0, avisoDiez: false };
  const clave = claveMemoria(cfg);
  const total = cfg.vueltas || VUELTAS_MIN;
  let vuelta = 1;
  const reves = cfg.orden === 'reves';
  let ultima = [];

  const cabecera = (est) => `
    <header class="top">
      <button class="volver" data-salir>← Salir</button>
      <h1>Nivel ${est.nivel}<small class="vuelta">Vuelta ${vuelta} de ${total}</small></h1>
      <div class="top-extra"><span class="reloj">0:00</span> · ⭐ ${S.getDatos().puntos || 0}</div>
    </header>`;
  const conectarSalir = (id) => {
    on('[data-salir]', 'click', memoriaElegir);
    relojSesion(sesion.inicio, id);
  };

  function previa() {
    const est = S.getNivel(clave, L.NIVEL_INICIAL);
    const instr = reves ? 'Después lo vas a decir <b>al revés</b>: del último al primero.' : 'Después lo vas a decir <b>en el mismo orden</b>.';
    const cuantos = `${est.nivel} ${cfg.tipo === 'numeros' ? 'números' : cfg.tipo === 'letras' ? 'letras' : 'palabras'}`;
    const id = dibujar(`
      ${cabecera(est)}
      <div class="card centro">
        <p class="grande-txt">Vas a ${cfg.canal === 'ver' ? 'ver' : 'escuchar'} <b>${cuantos}</b>.</p>
        <p>${instr}</p>
        ${sesion.intentos ? `<p class="suave">En esta tanda: ${sesion.aciertos} de ${sesion.intentos} · racha ${sesion.racha}</p>` : `<p class="suave">${esc(cfg.nombre || 'Memoria')}: ${total} vueltas</p>`}
        ${sesion.avisoDiez ? '<p class="ok">¡Ya hiciste 10 minutos! Podés seguir o terminar.</p>' : ''}
      </div>
      <button class="primario" id="empezar">${cfg.canal === 'adulto' ? 'Mostrar al adulto' : '¡Empezar!'}</button>
    `);
    conectarSalir(id);
    on('#empezar', 'click', () => {
      let sec = L.crearSecuencia(cfg.tipo, est.nivel, r, cfg.tema);
      for (let k = 0; k < 3 && sec.join() === ultima.join(); k++) sec = L.crearSecuencia(cfg.tipo, est.nivel, r, cfg.tema);
      ultima = sec;
      presentar(sec, est, Date.now());
    });
  }

  async function presentar(sec, est, t0) {
    if (cfg.canal === 'adulto') {
      const id = dibujar(`
        ${cabecera(est)}
        <div class="card">
          <p class="suave">Para el adulto: leelo en voz alta, despacio, uno por segundo.</p>
          <p class="secuencia">${sec.map((x) => mostrarItem(cfg.tipo, x)).join(' · ')}</p>
          <p class="suave">${esc(nombre())} lo tiene que decir ${reves ? '<b>al revés</b>' : '<b>igual</b>'}.</p>
        </div>
        <button class="primario" id="listo">Ya lo dije</button>
      `);
      conectarSalir(id);
      on('#listo', 'click', () => responder(sec, est, t0));
      return;
    }
    const id = dibujar(`
      ${cabecera(est)}
      <div class="escenario"><div class="item" id="item">${cfg.canal === 'oir' ? '🎧' : ''}</div></div>
      <p class="centro suave" id="paso">${cfg.canal === 'oir' ? 'Escuchá con atención…' : 'Mirá con atención…'}</p>
    `);
    conectarSalir(id);
    const el = app.querySelector('#item');
    const paso = app.querySelector('#paso');
    if (cfg.canal === 'oir') {
      await decir('Atento');
      for (let i = 0; i < sec.length; i++) {
        if (!vigente(id)) return;
        paso.textContent = `${i + 1} de ${sec.length}`;
        el.classList.add('pulso');
        await decir(decirItem(cfg.tipo, sec[i]));
        el.classList.remove('pulso');
        await esperar(550);
      }
    } else {
      await esperar(600);
      const dur = cfg.tipo === 'palabras' ? 1300 : 1000;
      for (let i = 0; i < sec.length; i++) {
        if (!vigente(id)) return;
        el.textContent = mostrarItem(cfg.tipo, sec[i]);
        el.classList.toggle('largo', String(sec[i]).length > 7);
        paso.textContent = `${i + 1} de ${sec.length}`;
        await esperar(dur);
        el.textContent = '';
        await esperar(300);
      }
    }
    if (vigente(id)) responder(sec, est, t0);
  }

  function responder(sec, est, t0) {
    const titulo = reves ? '¿Cuál era? Ponelo <b>al revés</b> (del último al primero)' : '¿Cuál era? Ponelo <b>en el mismo orden</b>';
    if (cfg.canal === 'adulto') {
      const esp = L.respuestaEsperada(sec, reves);
      const id = dibujar(`
        ${cabecera(est)}
        <div class="card">
          <p class="suave">Respuesta correcta${reves ? ' (al revés)' : ''}:</p>
          <p class="secuencia">${esp.map((x) => mostrarItem(cfg.tipo, x)).join(' · ')}</p>
          <p>¿Cómo le fue?</p>
        </div>
        <div class="dos">
          <button class="primario" id="bien">Lo dijo bien</button>
          <button class="secundario" id="mal">Se equivocó</button>
        </div>
      `);
      conectarSalir(id);
      on('#bien', 'click', () => corregir(sec, est, t0, null, true));
      on('#mal', 'click', () => corregir(sec, est, t0, null, false));
      return;
    }

    const resp = [];
    if (cfg.tipo === 'numeros') {
      const id = dibujar(`
        ${cabecera(est)}
        <p class="pregunta">${titulo}</p>
        <div class="casillas" id="cas"></div>
        <div class="teclado">
          ${['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => `<button class="tecla" data-n="${n}">${n}</button>`).join('')}
          <button class="tecla gris" id="borrar">⌫</button>
          <button class="tecla" data-n="0">0</button>
          <button class="tecla verde" id="ok" disabled>Listo</button>
        </div>
      `);
      conectarSalir(id);
      const pintarCas = () => {
        app.querySelector('#cas').innerHTML = sec.map((_, i) => `<span class="casilla ${resp[i] != null ? 'llena' : ''}">${resp[i] ?? ''}</span>`).join('');
        app.querySelector('#ok').disabled = resp.length !== sec.length;
      };
      pintarCas();
      on('[data-n]', 'click', (e) => { if (resp.length < sec.length) { resp.push(e.currentTarget.dataset.n); pintarCas(); } });
      on('#borrar', 'click', () => { resp.pop(); pintarCas(); });
      on('#ok', 'click', () => corregir(sec, est, t0, resp, L.esCorrecta(sec, resp, reves)));
      return;
    }

    const opciones = L.crearOpciones(cfg.tipo, sec, r, cfg.tema);
    const id = dibujar(`
      ${cabecera(est)}
      <p class="pregunta">${titulo}</p>
      <p class="centro suave" id="cuenta">0 de ${sec.length}</p>
      <div class="fichas ${cfg.tipo}">
        ${opciones.map((x, i) => `<button class="ficha" data-i="${i}"><span class="orden"></span>${esc(mostrarItem(cfg.tipo, x))}</button>`).join('')}
      </div>
      <div class="dos">
        <button class="secundario" id="borrar">⌫ Borrar</button>
        <button class="primario" id="ok" disabled>Listo</button>
      </div>
    `);
    conectarSalir(id);
    const elegidos = [];
    const pintar = () => {
      app.querySelectorAll('.ficha').forEach((b) => {
        const pos = elegidos.indexOf(Number(b.dataset.i));
        b.classList.toggle('elegida', pos >= 0);
        b.querySelector('.orden').textContent = pos >= 0 ? pos + 1 : '';
      });
      app.querySelector('#cuenta').textContent = `${elegidos.length} de ${sec.length}`;
      app.querySelector('#ok').disabled = elegidos.length !== sec.length;
    };
    on('.ficha', 'click', (e) => {
      const i = Number(e.currentTarget.dataset.i);
      if (elegidos.includes(i) || elegidos.length >= sec.length) return;
      elegidos.push(i);
      pintar();
    });
    on('#borrar', 'click', () => { elegidos.pop(); pintar(); });
    on('#ok', 'click', () => {
      const r2 = elegidos.map((i) => opciones[i]);
      corregir(sec, est, t0, r2, L.esCorrecta(sec, r2, reves));
    });
  }

  function corregir(sec, est, t0, resp, ok) {
    const ms = Math.min(Date.now() - t0, 120000);
    const { estado, cambio } = L.actualizarNivel(est, ok);
    S.setNivel(clave, estado);
    sesion.intentos += 1;
    let ganados = 0;
    if (ok) {
      sesion.aciertos += 1;
      sesion.racha += 1;
      ganados = puntosPorAcierto(est.nivel, sesion.racha);
      S.sumarPuntos(ganados);
    } else {
      sesion.racha = 0;
    }
    S.registrar({ ej: 'memoria', sub: `${cfg.tipo}-${cfg.orden}-${cfg.canal}`, nivel: est.nivel, ok, ms });
    if (!sesion.avisoDiez && Date.now() - sesion.inicio >= 10 * 60000) sesion.avisoDiez = true;

    const esp = L.respuestaEsperada(sec, reves);
    const id = dibujar(`
      ${cabecera(estado)}
      <div class="card centro resultado ${ok ? 'bien' : 'mal'}">
        <p class="enorme">${ok ? '¡Bien!' : 'Casi'}</p>
        ${ok ? `<p>+${ganados} puntos${sesion.racha > 1 ? ` · racha de ${sesion.racha}` : ''}</p>` : '<p>La próxima sale. Probá agrupar de a dos o tres.</p>'}
        <p class="suave">Era${reves ? ' (al revés)' : ''}:</p>
        <p class="secuencia">${esp.map((x) => esc(mostrarItem(cfg.tipo, x))).join(' · ')}</p>
        ${resp && !ok ? `<p class="suave">Pusiste: ${resp.map((x) => esc(mostrarItem(cfg.tipo, x))).join(' · ') || '(nada)'}</p>` : ''}
        ${cambio > 0 ? `<p class="ok">¡Subiste al nivel ${estado.nivel}!</p>` : ''}
        ${cambio < 0 ? `<p class="aviso">Bajamos a ${estado.nivel} para afirmar. Ya vas a volver a subir.</p>` : ''}
      </div>
      ${vuelta >= total ? `
        <button class="primario" id="fin">Ver cómo me fue</button>` : `
        <div class="dos">
          <button class="secundario" id="fin">Terminar</button>
          <button class="primario" id="sig">Siguiente</button>
        </div>`}
    `);
    conectarSalir(id);
    on('#sig', 'click', () => { vuelta += 1; previa(); });
    on('#fin', 'click', () => resumenTanda(sesion, memoriaElegir, () => memoriaJugar(cfg)));
  }

  previa();
}

function resumenTanda(sesion, volver, repetir = null) {
  const min = Math.round((Date.now() - sesion.inicio) / 60000);
  dibujar(`
    ${encabezado('Fin de la tanda')}
    <div class="card centro">
      <p class="enorme">${sesion.aciertos} / ${sesion.intentos}</p>
      <p>aciertos en ${min} min</p>
      <p class="suave">⭐ Total: ${S.getDatos().puntos || 0} puntos</p>
    </div>
    ${repetir ? `
      <button class="primario" id="repetir">Jugar otra vez</button>
      <button class="link" id="otra">Elegir otro juego</button>` : '<button class="primario" id="otra">Otra tanda</button>'}
  `);
  conectarVolver();
  on('#otra', 'click', volver);
  on('#repetir', 'click', repetir);
}

// ---------- AL REVÉS (deletreo) ----------
const claveDeletreo = (canal) => `deletreo-${canal === 'ver' ? 'ver' : 'oir'}`;

function deletreoElegir() {
  const c = S.getAjuste('deletreo', { canal: 'oir' });
  const pintar = () => {
    const est = S.getNivel(claveDeletreo(c.canal), 5);
    dibujar(`
      ${encabezado('Al revés', botonAyuda('deletreo'))}
      <div class="card">
        <p>Te damos <b>una palabra</b> y la tenés que deletrear <b>al revés</b>.</p>
        <p class="suave">Ejemplo: GOL → L, O, G</p>
      </div>
      ${grupo('canal', '¿Cómo te la damos?', c.canal)}
      <div class="card centro">
        <p>Nivel: palabras de <b class="enorme">${est.nivel}</b> letras</p>
        <p class="suave chico">Mejor nivel: ${est.mejor}</p>
      </div>
      <button class="primario" id="jugar">Jugar</button>
    `);
    conectarVolver();
    app.querySelectorAll('.grupo .opc').forEach((b) => b.addEventListener('click', () => { c.canal = b.dataset.v; S.setAjuste('deletreo', c); pintar(); }));
    on('#jugar', 'click', () => deletreoJugar({ ...c }));
  };
  pintar();
}

function deletreoJugar(cfg) {
  const clave = claveDeletreo(cfg.canal);
  const sesion = { inicio: Date.now(), racha: 0, aciertos: 0, intentos: 0 };
  const usadas = [];
  const cab = (est) => `
    <header class="top">
      <button class="volver" data-salir>← Salir</button>
      <h1>${est.nivel} letras</h1>
      <div class="top-extra"><span class="reloj">0:00</span> · ⭐ ${S.getDatos().puntos || 0}</div>
    </header>`;
  const salir = (id) => { on('[data-salir]', 'click', deletreoElegir); relojSesion(sesion.inicio, id); };

  function previa() {
    const est = S.getNivel(clave, 5);
    const id = dibujar(`
      ${cab(est)}
      <div class="card centro">
        <p class="grande-txt">Una palabra de <b>${est.nivel} letras</b>.</p>
        <p>Deletreala del final al principio.</p>
        ${sesion.intentos ? `<p class="suave">${sesion.aciertos} de ${sesion.intentos} en esta tanda</p>` : ''}
      </div>
      <button class="primario" id="empezar">${cfg.canal === 'adulto' ? 'Mostrar al adulto' : '¡Empezar!'}</button>
    `);
    salir(id);
    on('#empezar', 'click', () => {
      const palabra = L.palabraParaNivel(est.nivel, r, usadas.slice(-15));
      usadas.push(palabra);
      presentar(palabra, est, Date.now());
    });
  }

  async function presentar(palabra, est, t0) {
    if (cfg.canal === 'adulto') {
      const id = dibujar(`
        ${cab(est)}
        <div class="card centro">
          <p class="suave">Para el adulto: decile esta palabra.</p>
          <p class="secuencia">${esc(palabra.toUpperCase())}</p>
          <p class="suave">${esc(nombre())} la deletrea en voz alta al revés:</p>
          <p class="secuencia">${L.alReves(palabra).toUpperCase().split('').join(' - ')}</p>
        </div>
        <div class="dos">
          <button class="primario" id="bien">Lo dijo bien</button>
          <button class="secundario" id="mal">Se equivocó</button>
        </div>
      `);
      salir(id);
      on('#bien', 'click', () => corregir(palabra, est, t0, null, true));
      on('#mal', 'click', () => corregir(palabra, est, t0, null, false));
      return;
    }
    const id = dibujar(`
      ${cab(est)}
      <div class="escenario"><div class="item largo" id="item">${cfg.canal === 'oir' ? '🎧' : ''}</div></div>
    `);
    salir(id);
    const el = app.querySelector('#item');
    if (cfg.canal === 'oir') {
      el.classList.add('pulso');
      await decir(palabra);
      await esperar(700);
      if (!vigente(id)) return;
      await decir(palabra);
      el.classList.remove('pulso');
    } else {
      await esperar(500);
      if (!vigente(id)) return;
      el.textContent = palabra.toUpperCase();
      await esperar(1800);
      el.textContent = '';
      await esperar(300);
    }
    if (vigente(id)) escribir(palabra, est, t0);
  }

  function escribir(palabra, est, t0) {
    const n = L.largo(palabra);
    const id = dibujar(`
      ${cab(est)}
      <p class="pregunta">Escribila <b>al revés</b></p>
      <p class="centro rayas">${'_ '.repeat(n).trim()}</p>
      <input id="resp" class="entrada" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" inputmode="text" maxlength="14" />
      ${cfg.canal === 'oir' ? '<button class="link" id="otravez">Escucharla otra vez</button>' : ''}
      <button class="primario" id="ok">Listo</button>
    `);
    salir(id);
    const inp = app.querySelector('#resp');
    inp.focus();
    const enviar = () => corregir(palabra, est, t0, inp.value, L.deletreoCorrecto(palabra, inp.value));
    on('#ok', 'click', enviar);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') enviar(); });
    on('#otravez', 'click', () => decir(palabra));
  }

  function corregir(palabra, est, t0, resp, ok) {
    const ms = Math.min(Date.now() - t0, 120000);
    const { estado, cambio } = L.actualizarNivel(est, ok, { min: 3, max: 10 });
    S.setNivel(clave, estado);
    sesion.intentos += 1;
    let ganados = 0;
    if (ok) { sesion.aciertos += 1; sesion.racha += 1; ganados = puntosPorAcierto(est.nivel, sesion.racha); S.sumarPuntos(ganados); } else sesion.racha = 0;
    S.registrar({ ej: 'deletreo', sub: cfg.canal, nivel: est.nivel, ok, ms });
    const id = dibujar(`
      ${cab(estado)}
      <div class="card centro resultado ${ok ? 'bien' : 'mal'}">
        <p class="enorme">${ok ? '¡Bien!' : 'Casi'}</p>
        ${ok ? `<p>+${ganados} puntos</p>` : ''}
        <p>${esc(palabra.toUpperCase())} al revés es</p>
        <p class="secuencia">${L.alReves(palabra).toUpperCase()}</p>
        ${resp != null && !ok ? `<p class="suave">Pusiste: ${esc(String(resp).toUpperCase()) || '(nada)'}</p>` : ''}
        ${cambio > 0 ? `<p class="ok">¡Subiste a palabras de ${estado.nivel} letras!</p>` : ''}
        ${cambio < 0 ? `<p class="aviso">Bajamos a ${estado.nivel} letras para afirmar.</p>` : ''}
      </div>
      <div class="dos">
        <button class="secundario" id="fin">Terminar</button>
        <button class="primario" id="sig">Siguiente</button>
      </div>
    `);
    salir(id);
    on('#sig', 'click', previa);
    on('#fin', 'click', () => resumenTanda(sesion, deletreoElegir));
  }

  previa();
}

// ---------- LANCHA AL PIQUE ----------
function lanchaJugar(puzzle = null) {
  const est = S.getNivel('lancha', 1);
  const p = puzzle || L.generarPuzzle(est.nivel, r);
  const n = p.mapa.length;
  let pos = p.inicio.slice();
  let movs = 0;
  let reinicios = 0;
  let terminado = false;
  const t0 = Date.now();

  const id = dibujar(`
    ${encabezado(`Lancha al pique · Nivel ${est.nivel}`, botonAyuda('lancha'))}
    <p class="centro chico suave">La lancha va derecho hasta chocar con una piedra o el borde. Tiene que <b>frenar justo</b> en el pique 🐟.</p>
    <div class="marcador">
      <span>Movidas: <b id="movs">0</b></span>
      <span>Mínimo posible: <b>${p.minimo}</b></span>
    </div>
    <div class="tablero" id="tab" style="--n:${n}">
      ${p.mapa.map((fila, i) => fila.map((c, j) => {
        const meta = i === p.meta[0] && j === p.meta[1];
        return `<div class="celda ${c ? 'roca' : 'agua'} ${meta ? 'meta' : ''}">${c ? '🪨' : meta ? '🐟' : ''}</div>`;
      }).join('')).join('')}
      <div class="lancha" id="lancha">🚤</div>
    </div>
    <div class="flechas">
      <span></span><button class="flecha" data-d="arriba" aria-label="Arriba">▲</button><span></span>
      <button class="flecha" data-d="izquierda" aria-label="Izquierda">◀</button>
      <button class="flecha" data-d="abajo" aria-label="Abajo">▼</button>
      <button class="flecha" data-d="derecha" aria-label="Derecha">▶</button>
    </div>
    <div class="dos">
      <button class="secundario" id="reiniciar">↺ Empezar de nuevo</button>
      <button class="secundario" id="pista" hidden>💡 Pista</button>
    </div>
    <button class="link" id="otro">Otro mapa del mismo nivel</button>
    <div id="fin"></div>
  `);
  conectarVolver();

  const lancha = app.querySelector('#lancha');
  const ubicar = () => {
    lancha.style.transform = `translate(${pos[1] * 100}%, ${pos[0] * 100}%)`;
  };
  lancha.style.transition = 'none';
  ubicar();
  requestAnimationFrame(() => { lancha.style.transition = ''; });

  function mover(dir) {
    if (terminado || !vigente(id)) return;
    const q = L.deslizar(p.mapa, pos, dir);
    if (q[0] === pos[0] && q[1] === pos[1]) {
      lancha.classList.remove('choque'); void lancha.offsetWidth; lancha.classList.add('choque');
      return;
    }
    pos = q;
    movs += 1;
    app.querySelector('#movs').textContent = movs;
    ubicar();
    if (pos[0] === p.meta[0] && pos[1] === p.meta[1]) setTimeout(ganar, 350);
  }

  function ganar() {
    if (!vigente(id)) return;
    terminado = true;
    const st = L.estrellas(movs, p.minimo);
    const ganados = st * 10 * est.nivel;
    S.sumarPuntos(ganados);
    let nuevo = { ...est };
    if (st === 3 && est.nivel < 12) nuevo = { ...est, nivel: est.nivel + 1 };
    nuevo.mejor = Math.max(nuevo.mejor || 0, nuevo.nivel);
    S.setNivel('lancha', nuevo);
    S.registrar({ ej: 'lancha', sub: `${movs}/${p.minimo}`, nivel: est.nivel, ok: st === 3, ms: Math.min(Date.now() - t0, 600000) });
    app.querySelector('#fin').innerHTML = `
      <div class="card centro resultado bien">
        <p class="enorme">${'⭐'.repeat(st)}${'☆'.repeat(3 - st)}</p>
        <p>¡Llegaste al pique en ${movs} movidas! (el mínimo era ${p.minimo})</p>
        <p>+${ganados} puntos</p>
        ${st === 3 ? (est.nivel < 12 ? `<p class="ok">¡Pasás al nivel ${nuevo.nivel}!</p>` : '<p class="ok">¡Nivel máximo!</p>') : '<p class="suave">Con 3 estrellas pasás de nivel. Antes de mover, pensá todo el camino.</p>'}
      </div>
      <button class="primario" id="siguiente">Siguiente mapa</button>`;
    app.querySelector('#siguiente').addEventListener('click', () => lanchaJugar());
    app.querySelector('#fin').scrollIntoView({ behavior: 'smooth' });
  }

  on('.flecha', 'click', (e) => mover(e.currentTarget.dataset.d));
  on('#reiniciar', 'click', () => {
    if (terminado) return;
    pos = p.inicio.slice(); movs = 0; reinicios += 1;
    app.querySelector('#movs').textContent = 0;
    ubicar();
    if (reinicios >= 2) app.querySelector('#pista').hidden = false;
  });
  on('#pista', 'click', () => {
    const sol = L.resolver(p.mapa, pos, p.meta);
    if (!sol || !sol.camino.length) return;
    const flecha = app.querySelector(`.flecha[data-d="${sol.camino[0]}"]`);
    flecha.classList.add('brilla');
    setTimeout(() => flecha.classList.remove('brilla'), 1500);
  });
  on('#otro', 'click', () => lanchaJugar());

  // teclado y deslizar el dedo
  const teclas = { ArrowUp: 'arriba', ArrowDown: 'abajo', ArrowLeft: 'izquierda', ArrowRight: 'derecha' };
  const onKey = (e) => {
    if (!vigente(id)) { window.removeEventListener('keydown', onKey); return; }
    if (teclas[e.key]) { e.preventDefault(); mover(teclas[e.key]); }
  };
  window.addEventListener('keydown', onKey);
  const tab = app.querySelector('#tab');
  let ini = null;
  tab.addEventListener('touchstart', (e) => { ini = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  tab.addEventListener('touchend', (e) => {
    if (!ini) return;
    const dx = e.changedTouches[0].clientX - ini[0];
    const dy = e.changedTouches[0].clientY - ini[1];
    ini = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 25) return;
    mover(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'derecha' : 'izquierda') : (dy > 0 ? 'abajo' : 'arriba'));
  });
}

// ---------- LECTURA ----------
function lectura() {
  const libro = S.getAjuste('libro', '');
  const hoy = L.diaLocal();
  const leidoHoy = S.getDatos().registros.filter((x) => x.dia === hoy && x.ej === 'lectura').reduce((s, x) => s + x.ms, 0) / 60000;
  dibujar(`
    ${encabezado('Lectura', botonAyuda('lectura'))}
    ${barraHoy()}
    <div class="card">
      <label class="suave" for="libro">Libro que estás leyendo</label>
      <input id="libro" class="entrada chica" value="${esc(libro)}" placeholder="Nombre del libro" />
      <p>¿Cuántos minutos leíste? ${leidoHoy ? `<span class="suave">(hoy ya anotaste ${Math.round(leidoHoy)})</span>` : ''}</p>
      <div class="opciones">
        ${[10, 15, 20, 30].map((m) => `<button class="opc" data-m="${m}">${m} min</button>`).join('')}
      </div>
    </div>
    <p id="hecho" class="centro ok"></p>
  `);
  conectarVolver();
  on('[data-m]', 'click', (e) => {
    const m = Number(e.currentTarget.dataset.m);
    const nombre = app.querySelector('#libro').value.trim();
    S.setAjuste('libro', nombre);
    S.registrar({ ej: 'lectura', sub: nombre, nivel: 0, ok: true, ms: m * 60000 });
    S.sumarPuntos(m * 5);
    lectura();
    app.querySelector('#hecho').textContent = `¡Anotado! ${m} minutos de lectura (+${m * 5} puntos).`;
  });
}

// ---------- PROGRESO ----------
const NOMBRES = {
  numeros: 'Números', letras: 'Letras', palabras: 'Palabras', igual: 'igual', reves: 'al revés', ver: 'viendo', oir: 'escuchando',
};

function etiquetaNivel(clave) {
  const p = clave.split('-');
  if (p[0] === 'mem') return `Memoria · ${NOMBRES[p[1]]} ${NOMBRES[p[2]]} (${NOMBRES[p[3]]})`;
  if (p[0] === 'deletreo') return `Al revés (${NOMBRES[p[1]]}) · letras`;
  if (p[0] === 'lancha') return 'Lancha al pique';
  return clave;
}

function resumenDias(dias = 14) {
  const regs = S.getDatos().registros;
  const out = [];
  for (let k = 0; k < dias; k++) {
    const d = new Date();
    d.setDate(d.getDate() - k);
    const dia = L.diaLocal(d);
    const delDia = regs.filter((x) => x.dia === dia);
    const ej = delDia.filter((x) => x.ej !== 'lectura');
    const lect = delDia.filter((x) => x.ej === 'lectura').reduce((s, x) => s + x.ms, 0) / 60000;
    const minEj = ej.reduce((s, x) => s + (x.ms || 0), 0) / 60000;
    const ok = ej.filter((x) => x.ok).length;
    out.push({ dia, fecha: d, intentos: ej.length, ok, minEj: Math.round(minEj), lect: Math.round(lect) });
  }
  return out;
}

function textoResumen() {
  const d = S.getDatos();
  const lineas = [`Progreso de ${nombre()} (Memoria Crack)`, ''];
  lineas.push('Niveles actuales:');
  Object.entries(d.niveles).forEach(([k, e]) => lineas.push(`- ${etiquetaNivel(k)}: ${e.nivel} (mejor ${e.mejor})`));
  lineas.push('', 'Últimos 14 días:');
  resumenDias().filter((x) => x.intentos || x.lect).forEach((x) => {
    lineas.push(`- ${x.dia}: ${x.minEj} min ejercicios, ${x.ok}/${x.intentos} aciertos, ${x.lect} min lectura`);
  });
  return lineas.join('\n');
}

function progreso() {
  const d = S.getDatos();
  const dias = resumenDias();
  const fmt = new Intl.DateTimeFormat('es-AR', { weekday: 'short', day: 'numeric', month: 'numeric' });
  const niveles = Object.entries(d.niveles);
  const ultimos = d.registros.slice(-15).reverse();
  dibujar(`
    ${encabezado('Progreso')}
    <div class="card">
      <h2>Niveles actuales</h2>
      ${niveles.length ? `<table class="tabla"><tr><th>Ejercicio</th><th>Nivel</th><th>Mejor</th></tr>
        ${niveles.map(([k, e]) => `<tr><td>${etiquetaNivel(k)}</td><td>${e.nivel}</td><td>${e.mejor}</td></tr>`).join('')}</table>`
        : '<p class="suave">Todavía no hay ejercicios hechos.</p>'}
    </div>
    <div class="card">
      <h2>Últimos 14 días</h2>
      <table class="tabla">
        <tr><th>Día</th><th>Ejerc.</th><th>Aciertos</th><th>Lectura</th></tr>
        ${dias.map((x) => `<tr class="${x.intentos || x.lect ? '' : 'vacio'}"><td>${fmt.format(x.fecha)}</td><td>${x.minEj ? x.minEj + ' min' : '-'}</td><td>${x.intentos ? `${x.ok}/${x.intentos}` : '-'}</td><td>${x.lect ? x.lect + ' min' : '-'}</td></tr>`).join('')}
      </table>
      <p class="suave chico">Los minutos de ejercicios cuentan el tiempo de cada intento (desde que empieza hasta que responde).</p>
    </div>
    <div class="card">
      <h2>Últimos intentos</h2>
      ${ultimos.length ? `<table class="tabla"><tr><th>Cuándo</th><th>Qué</th><th>Nivel</th><th></th></tr>
        ${ultimos.map((x) => `<tr><td>${new Date(x.t).toLocaleString('es-AR', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(x.ej)}${x.sub && x.ej !== 'lectura' ? ` <span class="suave">${esc(x.sub)}</span>` : ''}</td><td>${x.ej === 'lectura' ? Math.round(x.ms / 60000) + ' min' : x.nivel}</td><td>${x.ok ? '✅' : '❌'}</td></tr>`).join('')}</table>`
        : '<p class="suave">Sin intentos todavía.</p>'}
    </div>
    <div class="card">
      <h2>Para compartir</h2>
      <p class="suave chico">Copia un resumen en texto, por ejemplo para mandárselo a la maestra o a quien lo acompañe.</p>
      <button class="secundario" id="copiar">Copiar resumen</button>
      <p id="copiado" class="ok chico"></p>
    </div>
    <div class="card">
      <h2>Nombre</h2>
      <p class="suave chico">El juego lo llama <b>${esc(nombre())}</b>.</p>
      <button class="secundario" id="cambiar-nombre">Cambiar nombre</button>
    </div>
    <div class="card">
      <h2>Voz</h2>
      <p class="suave chico">Se usa ${esc(nombreVoz())}. Las voces dependen del dispositivo y del navegador.</p>
      <button class="secundario" id="probar">Probar voz</button>
    </div>
    <p class="suave chico centro">Todo se guarda solo en este dispositivo. Si cambia de celu o borra los datos del navegador, el progreso arranca de cero.</p>
    <button class="link peligro" id="borrar">Borrar todo (progreso y nombre)</button>
  `);
  conectarVolver();
  on('#copiar', 'click', async () => {
    const t = textoResumen();
    try { await navigator.clipboard.writeText(t); app.querySelector('#copiado').textContent = 'Copiado.'; } catch {
      app.querySelector('#copiado').textContent = 'No se pudo copiar automáticamente.';
    }
  });
  on('#cambiar-nombre', 'click', () => pedirNombre(progreso));
  on('#probar', 'click', () => decir(`Hola ${nombre()}, vamos a entrenar la memoria. Siete, tres, nueve.`));
  let armado = false;
  on('#borrar', 'click', (e) => {
    const b = e.currentTarget;
    if (!armado) {
      armado = true;
      b.textContent = '¿Seguro? Tocá otra vez para borrar niveles, puntos, registros y nombre';
      setTimeout(() => { armado = false; if (b.isConnected) b.textContent = 'Borrar todo (progreso y nombre)'; }, 5000);
      return;
    }
    S.borrarTodo();
    inicio();
  });
}

// ---------- arranque ----------
prepararVoz();
inicio();
