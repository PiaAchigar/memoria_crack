# Memoria Crack

Web en línea, gratuita y sin registro, para que chicos y chicas de **8 a 14 años** ejerciten la **memoria de trabajo** y la **planificación** jugando.

Son ejercicios cortos que se adaptan solos al nivel de cada chico: si le va bien, se ponen más difíciles; si le cuesta, se ponen más fáciles. Sirve para practicar en casa, en vacaciones o como complemento de lo que se trabaja con la maestra o con un profesional.

Al entrar por primera vez pide el nombre del chico y lo usa durante el juego. Se puede cambiar desde *Progreso*.

## Por qué está armada así

- **Sin build:** es una página estática (HTML, CSS y JavaScript con módulos). Vercel la sirve tal cual.
- **Sin servidor ni cuentas:** el nombre y el progreso se guardan en el navegador del dispositivo (localStorage). No se manda nada a ningún lado.
- **Mobile first:** botones y letra grandes, para usarla en celu, tablet o compu.

## Qué tiene

1. **Memoria** (memoria de trabajo): series de números, letras o palabras (fútbol, pesca o mezcla).
   - **Juegos armados:** Memoria 1 (escuchar números, igual, 8 vueltas), Memoria 2 (ver palabras, igual, 10 vueltas), Memoria 3 (escuchar números, al revés, 8 vueltas) y Memoria 4 (ver letras, al revés, 10 vueltas). Se cambian en `PRESETS`, en `js/main.js`.
   - **Armar el mío:** se elige todo a mano, incluida la cantidad de vueltas (de 6 a 20). Una vuelta es una serie; al completar todas, la tanda termina y muestra el resultado.
   - Se pueden *ver* (aparecen de a una), *escuchar* (voz del dispositivo) o que las *diga un adulto* (la pantalla le muestra la serie al adulto y después la respuesta correcta para marcar Bien / Mal).
   - Orden *igual* o *al revés*.
   - Nivel adaptativo: arranca en 6, sube 1 con 2 aciertos seguidos y baja 1 con 2 errores seguidos (entre 2 y 12). Cada combinación (tipo + orden + ver/escuchar) tiene su propio nivel.
   - Las letras usadas no se confunden al oído (no hay B/V, C/S/Z, G/J, LL/Y).
2. **Al revés** (memoria de trabajo): una palabra (vista o escuchada) para deletrear del final al principio. El nivel es la cantidad de letras (de 3 a 10). Acepta respuestas sin tildes.
3. **Lancha al pique** (planificación): un puzzle. La lancha avanza derecho hasta chocar con una piedra o el borde y tiene que frenar justo en el pique. Cada mapa se genera al azar y se calcula el mínimo de movidas (búsqueda en anchura). Con 3 estrellas (llegar en el mínimo) pasa de nivel. Después de reiniciar 2 veces aparece una pista.
4. **Anotar lectura:** suma los minutos de lectura del libro a la meta diaria de 20 minutos.
5. **Progreso (para adultos):** niveles actuales y mejores, resumen de los últimos 14 días, últimos intentos, botón para copiar un resumen en texto, cambiar el nombre y borrar todo.

Cada actividad tiene un botón **?** arriba a la derecha que abre una ayuda pensada para el chico: el objetivo, cómo se juega paso a paso y cómo funcionan los niveles. Los textos están en `AYUDA`, en `js/main.js`.

## Probarla en tu compu

Los módulos de JavaScript no andan abriendo el archivo con doble clic (`file://`). Hace falta un servidor local:

```bash
cd memoria_crack
npx serve .
```

Y abrir la dirección que muestra (por ejemplo http://localhost:3000).

## Publicarla en Vercel

Opción A, con la CLI:

```bash
cd memoria_crack
npx vercel        # la primera vez te pide loguearte y crear el proyecto
npx vercel --prod
```

Opción B, desde GitHub: subí la carpeta a un repo, en Vercel elegí *Add New → Project*, importá el repo y dejá:

- Framework Preset: **Other**
- Build Command: vacío
- Output Directory: vacío (la raíz)

## Archivos

```
index.html        página
css/styles.css    estilos
js/main.js        pantallas y juego
js/logic.js       lógica pura (niveles, secuencias, puzzle); se puede probar con Node
js/storage.js     guardado en localStorage
js/speech.js      voz (Web Speech API)
js/words.js       listas de palabras por tema
```

## Para tener en cuenta

- La voz depende del dispositivo y del navegador. En *Progreso → Probar voz* se escucha cuál usa. Si no suena, usar "Ver" o "Me lo dice un adulto".
- El progreso queda en cada dispositivo por separado. Si el chico usa el celu y la compu, cada uno tiene sus propios niveles. Para que lo usen dos hermanos, lo mejor es un dispositivo (o un navegador) para cada uno.
- No reemplaza una evaluación ni un tratamiento: es práctica para complementar.
- Para cambiar o sumar palabras, editar `js/words.js`.
