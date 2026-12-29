# Pila dei libri

L'immagine della sezione Letture è un render 3D fatto con Blender. I dati stanno in
`src/data/books.json` (dal basso verso l'alto); la build del sito non ha bisogno di Blender.

Per aggiungere o cambiare un libro, modifica il JSON e rigenera l'immagine:

```sh
cd tools/letture
npm i --no-save --prefix . playwright @fontsource/{eb-garamond,oswald,playfair-display,space-grotesk,libre-baskerville,bodoni-moda}
npx playwright install chromium
node art.cjs
uv venv -p 3.11 .venv && uv pip install -p .venv/bin/python bpy==4.5.17 "numpy<2"
.venv/bin/python pile.py 1200 64 ../../src/assets/letture/pila.png
```

Il render richiede qualche minuto. Per una prova veloce: `pile.py 560 16 prova.png`.

Misure in cm: `L` altezza del libro, `T` spessore, `D` profondità. `kind`: `hard` (tela) o `soft` (brossura).
`rot` e `x` sono rotazione e spostamento nella pila, `creases` le pieghe del dorso.
