# Empezá acá

Este kit hace los reels para vender **tu** ebook. Vos ponés el PDF y hablás con Claude Code en castellano; Claude escribe los guiones, arma los videos y los controla. No hace falta saber programar.

Salen en dos tamaños: **9:16** (reels, historias, TikTok, Shorts) y **4:5** (feed).

## 1. Instalar (una sola vez, entre 15 y 30 minutos)

Necesitás una Mac con unos 3 GB libres y [Claude Code](https://claude.com/claude-code) ya andando.

1. Abrí la **Terminal** (Cmd + Espacio, escribí «Terminal», Enter).
2. Si no tenés **Homebrew** (el instalador de programas de la Mac), entrá a [brew.sh](https://brew.sh), copiá la línea que aparece arriba, pegala en la Terminal y seguí lo que pide. Al final te muestra dos o tres líneas bajo «Next steps»: pegalas también.
3. Pegá estas líneas, de a una:

```bash
brew install gh
gh auth login
gh repo clone ttomisanchezz/kit-editor-reels
cd kit-editor-reels
bash instalar.sh
```

En `gh auth login` elegí **GitHub.com → HTTPS → Yes → Login with a web browser**. Tiene que ser la cuenta de GitHub a la que le dieron acceso al kit.

Al final, el instalador hace un video de ejemplo. Abrilo: `ejemplo/reel/salida-prueba/ejemplo-PRUEBA-9x16.mp4`. Si se ve, está todo bien. La voz son tonos: es una prueba gratis, no un error.

Si algo falla, volvé a correr `bash instalar.sh`: sigue desde donde quedó. Si vuelve a fallar, abrí Claude Code en la carpeta y pegale el error.

## 2. Tus cuentas (las pagás vos, directo a cada una)

| Para qué | Dónde | Cuánto, más o menos |
|---|---|---|
| La voz | [ElevenLabs](https://elevenlabs.io) | US$ 0,05 por reel de 30 segundos. **El plan gratis no permite uso comercial**: para publicar anuncios hace falta uno pago |
| Fotos, clips y la persona que habla (opcional) | [ApiMart](https://apimart.ai) | foto US$ 0,02 · clip de 5 s US$ 0,09 · persona que habla, 5 s US$ 0,17 |

Todo lo demás es gratis y corre en tu Mac. Un reel con voz y páginas del libro, sin imágenes de IA, cuesta solo la voz. Son precios de diciembre de 2026 y pueden cambiar.

**Las claves:** en cada sitio creá una «API key». Después, en la Terminal y parado en la carpeta del kit, escribí `open -e .env`, pegá cada clave después de su signo `=`, guardá y cerrá.

**Nunca pegues una clave en el chat de Claude**, ni la mandes por WhatsApp, ni le saques captura. Si se te escapa una, borrala en el sitio y creá otra.

## 3. Tu libro

1. Copiá el PDF a la carpeta del kit con el nombre `mi-libro.pdf`.
2. Abrí Claude Code ahí: `cd kit-editor-reels` y después `claude`.
3. Decile: **«quiero hacer los reels de mi ebook»**.

Claude te va a preguntar el nombre, a quién le habla, si va de vos, tú o usted, y qué cosas no se pueden decir. Después lee el libro y te propone cinco ideas distintas.

## 4. Cómo se trabaja

1. Claude te propone **5 conceptos** y vos elegís.
2. Escribe el guion y hace la **prueba gratis**: el video completo con voz simulada. Mirás textos, ritmo y páginas.
3. Cuando te gusta, te dice cuánto sale la voz real. **Nada se paga hasta que decís que sí.**
4. Hace el video final y pasa los controles: volumen, que la voz diga lo que dice el guion y que nada quede tapado por los botones de la app.
5. Lo mirás con sonido, entero, y lo publicás.

Los finales quedan en `reels/<nombre>/salida/`.

**El tope de gasto** está en `config/ebook.json` → `"tope_usd"` (viene en 5 dólares). Es lo máximo que el kit puede gastar en total entre las dos cuentas. Si se llega, frena, y lo subís solo vos. Para ver lo gastado: `./kit gastos`. El kit calcula con precios estimados: lo que manda es lo que dice cada cuenta, así que conviene cargar poco saldo al principio.

## 5. Antes de publicar

- Si el video tiene personas o escenas hechas con IA, el kit ya escribe la etiqueta. Al subirlo, marcá también la opción de contenido hecho con IA de la plataforma.
- Nada de testimonios inventados, precios tachados que nunca existieron ni promesas de resultados. Aparte de que está mal, hace que te bajen los anuncios.
- El kit viene sin música: cómo sumarla está en `musica/LEEME.txt`.

## Actualizar el kit

```bash
cd kit-editor-reels
git pull
bash instalar.sh
```

Tu libro, tus reels, tus claves y tu configuración no están en git, así que actualizar no los toca. Por lo mismo, **nadie más tiene una copia**: guardá de vez en cuando las carpetas `reels`, `ia/medios` y `config`, y el archivo `gastos.jsonl`.

## Qué hay en cada carpeta

| Carpeta | Qué es |
|---|---|
| `config/` | los datos de tu libro, la voz, los colores y el tope de gasto |
| `reels/` | tus videos |
| `formatos/` | los 5 moldes para copiar, y `ESCENAS.md` con todo lo que se puede poner en pantalla |
| `ejemplo/` | un libro inventado de 6 páginas y su reel |
| `ia/` · `voz/` | lo que usa ApiMart y ElevenLabs |
| `controles/` · `motor/` | lo que revisa y lo que arma los videos |
| `musica/` | tu música, si querés |

`./kit ayuda` muestra todos los comandos, por si querés usarlo sin Claude. Las licencias están en `LICENCIAS.md`.
