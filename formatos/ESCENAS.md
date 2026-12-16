# Todo lo que se puede poner en pantalla

Cada molde de esta carpeta es un reel completo del libro de ejemplo. Para verlos: `./kit probar titular` (gratis). Para usar uno: `./kit nuevo mi-reel titular` y cambiarle todo el contenido.

| Molde | Cuándo sirve | Qué tiene de propio |
|---|---|---|
| `base` (está en `ejemplo/reel/`) | un problema y la página que lo resuelve | gancho en banda, páginas con resaltado, celular |
| `titular` | una idea que contradice lo que se cree | el gancho ocupa todo y después queda como cartel arriba |
| `lista-de-3` | tres señales, errores o pasos | número gigante que se achica, página en ventana, resumen |
| `antes-y-despues` | dos maneras de hacer lo mismo | primera mitad en gris; el color vuelve en «Después». El «después» es una forma de hacerlo, nunca un resultado prometido |
| `animacion-2d` | algo que se entiende mejor dibujado | líneas que se trazan solas y la frase entera con la palabra que suena marcada |
| `quiz` | un dato que la gente cree saber | tres opciones, tres segundos de cuenta en silencio y la respuesta |

## El archivo `reel.json`
```json
{
  "voz": ["El gancho.", "Otra frase con la *clave*.", "La última es la del cierre."],
  "duracion": [15, 30],
  "titular": { "texto": "EL GANCHO\n*ESCRITO*", "hasta": "@Otra" },
  "huecos": [{ "nombre": "cuenta", "despues": "gancho", "dura": 3 }],
  "escenas": [
    { "fondo": { "k": "marca" }, "capas": [{ "k": "golpe", "texto": "HOLA" }] },
    { "desde": "@Otra", "fondo": { "k": "pagina", "img": 2 } }
  ],
  "fx": [{ "tipo": "zoom", "en": "@clave" }],
  "boton": "Descargalo hoy",
  "musica": false
}
```
Obligatorios: `voz` y `escenas`. `concepto` es una nota para ustedes. `duracion` solo avisa. `musica: false` la saca de ese reel. En una escena, `"subtitulos": false` esconde el palabra por palabra (para `karaoke`).

**Tiempos:** todo lo que dice «cuándo» acepta `"@palabra"` (también `+0.3`, `-0.1`, `#2`) o segundos desde que empieza la escena. En todas las capas, `m` = cuándo entra y `m2` = cuándo se va. **Sin `m`, la capa ya está entera en el primer cuadro.** Las capas se dibujan en orden: la última queda arriba.

**Medidas:** lienzo de 1080 × 1920; `y` es el centro de la capa, salvo donde dice «arriba». Textos entre y = 250 e y = 1260 (abajo va el subtítulo).

**Textos:** `*clave*` la marca con color y `\n` corta el renglón. El tamaño se ajusta solo al lugar.

**Colores:** `acento`, `fondo`, `boton` (los de `config/ebook.json`), `crema`, `blanco`, `negro`, `rojo`, `verde`, `azul`, `celeste`, `gris`, o un `#RRGGBB`.

## Fondos
| `k` | Campos |
|---|---|
| `marca` | el color de fondo con trama que se mueve · `color` |
| `color` | rayos que giran · `color` |
| `pagina` | la página a pantalla completa · `img` (número de página), `camara`, `resalta`, `ancho` (1000), `yFoco` (a qué altura queda lo enfocado, 800), `desvanece` [1180, 1270] (dónde se funde abajo), `arriba` [330, 400] (se funde arriba: deja lugar a un cartel) |
| `ventana` | la página adentro de un marco · lo mismo, más `caja` [x, y, ancho, alto] y `entra` (cuándo sube) |
| `foto` | `archivo` (`ia/medios/x.png` o una foto tuya), `zoom` [1, 1.05], `velo` (0.18) |
| `clip` | `archivo`, `desde` (segundo del clip en que arranca), `vel`, `zoom`, `espejo`, `velo`, `sincro` (para la persona que habla: lo dice `./kit hablar`). Va sin su sonido |
| `dibujo` | `elementos`, `camara` (`x`, `y`, `z`), `atenuar` [{ `m`, `op` }]. Ver abajo |

`camara` es una lista de pasos: `{ "m": "@palabra", "texto": "lo que hay que enfocar", "z": 1.3 }`, o a mano con `x`, `y` (0 a 1 de la página). En cada paso la cámara salta ahí; con otro `img` es un corte a otra página. El primero no lleva `m`.
`resalta`: `{ "texto": "tal cual está en la página", "m": "@palabra" }` · `estilo: "marco"` (sin relleno) · `color` · `r` [x0, y0, x1, y1] a mano.

Una foto o un video que hiciste vos y no es de IA va en la carpeta del reel. Si una imagen de IA quedó fuera de `ia/`, ponele `"ia": true` para que salga la etiqueta.

## Capas
| `k` | Campos |
|---|---|
| `golpe` | texto enorme · `texto`, `estilo` (`banda`, `lleno` = tapa todo, `sobre` = letras solas), `color`, `y`, `alto` (máximo que ocupa), `tam` |
| `chip` | pastilla de un renglón · `texto`, `icono`, `color`, `y` |
| `nota` | letra a mano que se escribe sola · `texto`, `y`, `tam`, `rot` |
| `contador` | número que sube · `de`, `a`, `antes`, `despues`, `llega` (cuándo), `y`, `tam`. Solo con números que estén en el libro |
| `icono` | `nombre`, `x`, `y`, `tam`, `color`, `rot` · hay: `mail`, `reloj`, `celular`, `cronometro`, `flechas-ud`, `bombilla`, `gota`, `estrella`, `interrogacion`, `tilde`, `flecha`, `chispa`, `regalo` |
| `globo` | globo de conversación · `texto`, `lado` (`izq`, `der`), `y` (arriba), `color`. No lo uses para inventar opiniones de clientes |
| `pagina` | la página como hoja suelta · `img`, `x`, `y`, `ancho`, `rot`, `viene` (`abajo`, `arriba`, `izq`, `der`), `resalta` |
| `celular` | teléfono con el PDF · `paginas` [1, 3, 6], `tiempos` [0, "@a", "@b"], `y` (780), `alto` (1000), `aviso` { `texto`, `m` } |
| `lista` | renglones con tilde · `items` [{ `texto`, `m`, `mal` (true = cruz) }], `y` |
| `portada` · `numero` · `resumen` | los de la lista de 3: ver `lista-de-3/reel.json` |
| `gris` · `cartel` | los de antes y después. `gris` apaga las capas que están **antes** en la lista; `vuelve` = cuándo regresa el color |
| `karaoke` | la frase entera con la palabra que suena marcada · `y` (arriba, 270). Con `"subtitulos": false` |
| `recorte` | un pedazo de la página · `img`, `recorte` [x0, y0, x1, y1] o el texto, `y`, `ancho`, `resalta` |
| `quiz` | `rotulo`, `pregunta` (hasta 2 renglones), `opciones` (3, cortas), `correcta` (0, 1 o 2), `cuenta` ("@hueco.cuenta"), `revela` ("@palabra"), `fuente`. Necesita un hueco de 3 segundos |

## Efectos (`fx`)
`zoom` (golpe de zoom), `sacudida`, `destello` · `en` ("@palabra") · `fuerza`. Con dos o tres por reel alcanza.

## Elementos del dibujo
El lienzo del dibujo mide 940 × 690 y el (0, 0) es su esquina de arriba a la izquierda. Todos aceptan `m` (cuándo empieza a trazarse), `dura`, `fin` (cuándo se borra), `color` (además: `claro`, `tenue`), `ancho` (grosor) y `op`.

`linea` { `pts` [[x, y], …] o `curva` [inicio, control, fin], `guion` } · `rect` { `x`, `y`, `w`, `h`, `r` } · `circulo` { `x`, `y`, `r` } · `flecha` (como `linea`) · `tachado` y `tilde` { `x`, `y`, `s` } · `relleno` { `pts` } · `nivel` { `x`, `y`, `w`, `h`, `de`, `a` } (líquido; `x`, `y` es la esquina) · `gota` { `x`, `y`, `hasta`, `cada` } · `signo` { `x`, `y`, `e` } · `pulso` { `x`, `y`, `r` } · `texto` { `x`, `y`, `texto`, `tam` }

- Para que algo ya esté dibujado cuando entra la escena: `"dura": 0.01`. Para que el primer cuadro del video no salga vacío: `"m": -0.5`.
- Si el dibujo sigue en la escena siguiente, se repiten los elementos.
- Dibujos simples: 5 a 12 líneas. Mirá siempre los cuadros antes de renderizar.

## Escenas para copiar
Gancho con la tapa atrás:
```json
{ "fondo": { "k": "marca" }, "capas": [{ "k": "pagina", "img": 1, "y": 900, "ancho": 470, "rot": -4 }, { "k": "golpe", "texto": "¿TE PASA *ESTO*?", "y": 440 }] }
```
Una página que se lee renglón por renglón:
```json
{ "desde": "@Primero", "fondo": { "k": "pagina", "img": 12, "camara": [{ "y": 0.3 }, { "m": "@clave", "texto": "el renglón del libro", "z": 1.4 }], "resalta": [{ "texto": "el renglón del libro", "m": "@clave" }] } }
```
El libro en el teléfono:
```json
{ "desde": "@Está", "fondo": { "k": "marca" }, "capas": [{ "k": "celular", "paginas": [1, 8, 20], "tiempos": [0, "@capítulos", "@planilla"], "y": 780, "alto": 1000 }] }
```
Una persona que habla (después de `./kit hablar`):
```json
{ "fondo": { "k": "clip", "archivo": "ia/medios/ana-habla.mp4", "sincro": 0 }, "capas": [{ "k": "golpe", "texto": "EL *GANCHO*", "y": 1080, "alto": 200 }] }
```
Con gente en cuadro, ningún texto sobre la cara: la banda va entre y = 980 e y = 1180.
