// Listas de palabras por tema. Se usan en "Memoria" (palabras) y en "Al revés".

export const FUTBOL = [
  // equipos
  'Boca', 'River', 'Racing', 'Vélez', 'Huracán', 'Lanús', 'Talleres', 'Belgrano',
  'Banfield', 'Central', 'Newells', 'Barcelona', 'Liverpool', 'Juventus', 'Milan',
  'Bayern', 'Chelsea', 'Arsenal', 'Flamengo', 'Santos', 'Peñarol', 'Nacional',
  // jugadores
  'Messi', 'Dibu', 'Lautaro', 'Julián', 'Enzo', 'Otamendi', 'Maradona', 'Riquelme',
  'Batistuta', 'Mbappé', 'Haaland', 'Neymar', 'Ronaldo', 'Palermo', 'Kempes',
  // campeonatos
  'Mundial', 'Libertadores', 'Sudamericana', 'Champions', 'Premier', 'Recopa', 'Copa',
  // cancha
  'gol', 'penal', 'córner', 'arquero', 'tribuna', 'camiseta', 'árbitro', 'hinchada',
  'clásico', 'botines', 'pelota', 'offside', 'golazo', 'estadio', 'capitán', 'banderín',
];

export const PESCA = [
  'anzuelo', 'caña', 'reel', 'carnada', 'lombriz', 'boya', 'plomada', 'línea',
  'dorado', 'tararira', 'pejerrey', 'surubí', 'bagre', 'boga', 'mojarra', 'pacú',
  'río', 'laguna', 'muelle', 'lancha', 'bote', 'remo', 'red', 'pique', 'orilla',
  'mediomundo', 'balde', 'linterna', 'cebo', 'corriente', 'arroyo', 'delta',
];

// Palabras comunes para deletrear al revés (sin nombres propios).
export const DELETREO = [
  'gol', 'red', 'río', 'pez',
  'boya', 'caña', 'reel', 'remo', 'bote', 'arco', 'boga', 'cebo', 'copa', 'pase',
  'penal', 'lancha', 'pelota', 'bagre', 'carpa', 'pique', 'balde', 'campo', 'falta',
  'arquero', 'tribuna', 'anzuelo', 'carnada', 'lombriz', 'muelle', 'dorado', 'cancha',
  'hincha', 'torneo', 'corner', 'golazo', 'mojarra', 'laguna', 'orilla', 'estadio',
  'camiseta', 'botines', 'plomada', 'pejerrey', 'tararira', 'delantero', 'defensor',
  'partido', 'campeón', 'árbitro', 'hinchada', 'banderín', 'corriente', 'pescador',
  'linterna', 'mediocampo', 'campeonato', 'mediomundo', 'goleador', 'entrenador',
];

// Letras que no se confunden al oído (sin B/V, C/S/Z, G/J, LL/Y).
export const LETRAS = ['B', 'D', 'F', 'H', 'J', 'K', 'L', 'M', 'N', 'P', 'R', 'S', 'T'];

// Cómo se dice cada letra, para la voz.
export const NOMBRE_LETRA = {
  B: 'be', D: 'de', F: 'efe', H: 'hache', J: 'jota', K: 'ka', L: 'ele', M: 'eme',
  N: 'ene', P: 'pe', R: 'erre', S: 'ese', T: 'te',
};

export function poolPalabras(tema) {
  if (tema === 'futbol') return FUTBOL;
  if (tema === 'pesca') return PESCA;
  return [...FUTBOL, ...PESCA];
}
