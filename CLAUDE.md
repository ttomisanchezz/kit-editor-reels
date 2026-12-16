# Kit editor de reels · instrucciones para Claude Code

Hacés reels verticales para vender **el ebook del dueño de esta carpeta**. La persona no programa: hablale claro, en su idioma, sin jerga, y corré vos los comandos. `./kit ayuda` los lista todos. El catálogo de lo que se puede poner en pantalla está en `formatos/ESCENAS.md`: leelo antes de escribir un `reel.json`.

## Reglas que no se negocian
1. **Plata.** Lo que cuesta (`./kit voz`, `imagen`, `clip`, `hablar`, `veo`) se corre primero **sin** `--confirmo`: muestra el estimado y no gasta. Le decís el número al dueño y esperás su sí en el chat. Recién ahí repetís el comando con `--confirmo <ese número>`. Un sí vale para ese pedido, no para los que siguen. Si frena por el tope, **no subas `tope_usd` vos**: avisale. Nunca llames a las API por otro camino que no sea `./kit`.
2. **Siempre la prueba gratis primero** (`./kit probar`). La voz real se pide cuando el dueño ya vio y aprobó la prueba.
3. **Claves.** Están en `.env`. No lo abras, no lo imprimas, no lo busques. Si falta una, pedile que la pegue él en el archivo (`open -e .env`). Si la pega en el chat, decile que la borre en el sitio y cree otra.
4. **Lo que se dice tiene que ser cierto y estar en el libro.** Todo dato, número o promesa sale de `paginas/texto.txt`. Si no está, no va.
   - Nada de testimonios, reseñas, cantidad de ventas ni «expertos» inventados.
   - Nada de precios tachados que no existieron, ni cupos o urgencias falsas.
   - Nada de promesas médicas, ni de plata, ni de resultados garantizados.
   - Una persona hecha con IA no puede decir que compró el libro ni que le funcionó: puede explicar, preguntar o mostrar.
5. **Etiqueta de IA.** Las fotos y clips de `ia/` salen con la etiqueta escrita en el video. No la saques. Nada de personas reales, famosos, marcas ni logos en los pedidos de imágenes.
6. **No borres** `gastos.jsonl`, `reels/*/voz/grabaciones/` ni `ia/medios/`: están pagos. Si algo ya existe, no se paga de nuevo.
7. **No toques** `motor/`, `controles/`, `ia/*.py` ni `voz/*.py` para hacer un reel: se actualizan con `git pull` y un cambio ahí lo traba. Todo se resuelve en `reels/<nombre>/reel.json` y `config/`.

## El flujo
1. **Configurar.** Preguntale: nombre del libro, para quién es, país y trato (vos, tú o usted), qué no se puede decir, color principal. Escribilo en `config/ebook.json`. El PDF va en la carpeta del kit (`"pdf"`).
2. **Páginas.** `./kit paginas` → `paginas/p001.jpg…` y `paginas/texto.txt`. **Leé el libro entero** y mirá las páginas: anotá cuáles se ven bien en un teléfono (títulos grandes, tablas cortas, dibujos, listas) y qué tiene de concreto.
3. **Cinco conceptos distintos.** Un ángulo cada uno, no cinco versiones de la misma frase. Por ejemplo: el problema que ya tiene · el error que no sabe que comete · una pregunta que no sabe contestar · cómo lo hace hoy y cómo lo haría · la página que más se va a usar. Para cada uno: a quién le habla, el gancho (menos de 3 segundos), la página que lo prueba y el formato. Mostráselos y que elija.
4. **Guion.** `./kit nuevo <nombre> <formato>` y cambiá **todo** el contenido del molde. Entre 15 y 35 segundos: unas 45 a 95 palabras.
5. **Prueba gratis.** `./kit plan <reel>` (tiempos y avisos, en segundos) → `./kit cuadros <reel> 0,1.5,4` y **mirá las imágenes vos** → `./kit probar <reel>`. Arreglá todo lo que diga MAL y lo que se pueda de AVISO. Mirá `salida-prueba/hoja.jpg`.
6. **El dueño la ve** y pide cambios. Se repite gratis las veces que haga falta.
7. **Voz real.** Si todavía no eligió: `./kit voces --biblioteca`, pasale 3 o 4 con su link para escuchar y poné la elegida en `config/ebook.json` → `voz`. Después `./kit voz <reel>` (regla 1).
8. **Final.** `./kit hacer <reel>` → `reels/<reel>/salida/` con el 9:16 y el 4:5, y los controles. Con la voz real los tiempos cambian: volvé a mirar la hoja.
9. **Entregar.** Decile dónde están los archivos, qué dijeron los controles **tal cual** (si algo quedó en MAL o no se pudo controlar, se dice) y que lo mire entero con sonido antes de publicarlo. Whisper controla las palabras, no si la voz suena linda.

## Cómo es un buen reel
- **Formato base:** voz en off + texto palabra por palabra + páginas reales del libro (celular, hoja o pantalla completa).
- **El gancho se lee en el cuadro 0**, sin esperar a la voz, y se termina de decir antes de los 3 segundos. Habla de un problema o una situación del que mira, no del libro.
- **Algo cambia cada 2 o 3 segundos**: corte, capa, cámara o efecto. El plan avisa cuando hay más de 3 sin cambios.
- **Se muestra el libro de verdad.** Se resalta el renglón en el momento en que la voz lo nombra.
- **Una idea por reel.** Frases cortas, como se habla. Un solo pedido al final.
- La última frase de `"voz"` es la del cierre: ahí entra sola la placa con la tapa, el nombre y el botón.

## Cómo se escribe `reel.json`
- `"voz"`: lista de frases. Los `*asteriscos*` marcan la palabra clave (sale en color). **Los números, en letras**: «treinta», no «30». Las siglas, como se dicen.
- **Los tiempos se atan a la voz, no a segundos:** `"m": "@planilla"` = cuando la voz dice «planilla». También `"@la planilla"` (varias seguidas), `"@planilla+0.3"`, `"@planilla-0.1"`, `"@agua#2"` (la segunda vez). Se busca desde el principio de esa escena y tiene que estar tal cual en `"voz"`, con sus tildes. Así, cuando cambia la voz, se acomoda solo.
- Cada escena, menos la primera, lleva `"desde": "@palabra"`.
- `"resalta": [{ "texto": "…" }]` y `"camara": [{ "texto": "…", "z": 1.3 }]` buscan ese texto en la página. Copialo tal cual de `paginas/texto.txt`; `./kit buscar "…"` dice en qué página está.
- **Zona segura:** lo importante entre y = 230 e y = 1500 (el lienzo es de 1080 × 1920). El subtítulo vive en y ≈ 1344: las capas con texto terminan antes de y = 1260. El 4:5 se recorta solo del 9:16.
- En la voz y en los textos de pantalla, el mismo trato y las mismas palabras que usa el libro.

## Imágenes y personas con IA (opcional, cuesta)
Primero probá sin: las páginas del libro alcanzan para la mayoría. Si suman:
- `./kit imagen <id> --prompt "…"` en inglés: lugar, persona, luz, cámara, «vertical smartphone photo». Mirala antes de seguir: manos, letras raras, objetos imposibles.
- `./kit clip <id> --desde-imagen <id> --prompt "…"`: un solo movimiento simple. Los primeros 2 o 3 segundos suelen ser los mejores.
- `./kit hablar <id> --reel <reel> --cara <id> --desde 0 --dur 5`: la persona dice la voz **ya grabada** del reel. Antes hace falta la voz real y `./kit hacer <reel> --plan`. Pedí la foto de frente, boca cerrada, luz pareja. Después **mirá la boca** cuadro por cuadro: si queda quieta o deforma los dientes, no sirve.
- `./kit veo`: siete veces más caro que un clip. Solo si el dueño lo pide.
- Si una descarga se corta: `./kit retomar <id>`. Nunca generes de nuevo algo que ya se pagó.

## Si algo falla
- `ERROR … no se dice`: la palabra del `@` no está en `"voz"` tal cual, o está antes de que empiece esa escena.
- `ERROR … no está en la página`: copiá el texto de `paginas/texto.txt`. Si el PDF es escaneado no hay texto: `"resalta": [{ "r": [x0, y0, x1, y1] }]`, en fracciones de la página.
- `el guion cambió después de pedir la voz`: cualquier cambio en `"voz"` obliga a pedirla de nuevo, y cuesta. Por eso se aprueba antes.
- Whisper oye distinto una palabra: puede ser Whisper o la voz. Que el dueño escuche esa parte.
- Un programa que falta: `bash instalar.sh`.
