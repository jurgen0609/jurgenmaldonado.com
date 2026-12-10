// Propósito : prueba los artículos (ADR 0012): que cada artículo tenga su inglés y su español con la misma estructura
//             (frontmatter común, títulos, bloques de código, marcadores y enlaces), que cada marcador sea una cifra de
//             P1, que ninguna cifra de P1 se escriba a mano y que la vista arme pares, orden, lectura y vecinos.
// Entradas  : src/content/articulos/<slug>/{en,es}.md y src/datos/p1.json del repo; artículos de prueba en el código.
// Salidas   : el resultado de node --test; falla si un par diverge o si un artículo escribe una cifra de P1 a mano.
// Ejecución : npm test; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

import {
  armarArticulos,
  datosEstructurados,
  estructuraDe,
  formatearFecha,
  minutosDeLectura,
  problemasDeParidad,
  prosaDe,
  rutasDeArticulo,
  vecinosDe,
} from "../src/i18n/articulos.mjs";
import { formatearCifra } from "../src/i18n/cifras.mjs";
import { idiomaDeArticulo } from "../src/markdown/marcadores.mjs";
import { claseDeEstilo, leerFuente, permalinkDeFuente } from "../src/markdown/resaltado.mjs";
import { COMMIT_P1, RUTA_DATOS_P1, problemasDeFragmentos } from "./datos-p1.mjs";

const DATOS_P1 = JSON.parse(readFileSync(RUTA_DATOS_P1, "utf8"));
const CARPETA_ARTICULOS = new URL("../src/content/articulos/", import.meta.url);
const SEPARADOR_FRONTMATTER = "---";
const PATRON_MARCADOR = /\{(\w+)\}/g;
// El destino de un enlace se quita antes de buscar cifras: un hash de commit trae dígitos sueltos.
const PATRON_DESTINO_ENLACE = /\]\([^)]*\)/g;
// Un fragmento muestra la idea; lo demás queda en el enlace al commit (ADR 0012).
const LINEAS_MAXIMAS_FRAGMENTO = 25;
const SALTO = "\n";
const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Une en una sola entrada cada clave del frontmatter con sus líneas de continuación: Prettier parte en varias líneas
 * sangradas una lista que no entra en el ancho, y le deja una coma final que JSON no admite.
 * @param {string} frontmatter - el frontmatter, sin los separadores.
 * @returns {string[]} una entrada «clave: valor» por clave.
 */
function entradasDeFrontmatter(frontmatter) {
  const entradas = [];
  for (const linea of frontmatter.trim().split("\n")) {
    if (/^\s/.test(linea) && entradas.length > 0) {
      entradas[entradas.length - 1] += ` ${linea.trim()}`;
    } else {
      entradas.push(linea);
    }
  }
  return entradas.map((entrada) => entrada.replace(/,\s*\]$/, "]"));
}

/**
 * Lee un artículo: su frontmatter y su cuerpo. Cada clave del frontmatter lleva un valor JSON (cadena entre comillas,
 * número o lista), un subconjunto de YAML que Astro lee igual y que no admite dos lecturas.
 * @param {string} texto - el contenido del archivo Markdown.
 * @param {string} nombre - el nombre del archivo, para los mensajes.
 * @returns {{ data: Record<string, unknown>, body: string }} el frontmatter y el cuerpo.
 * @throws {Error} si falta el frontmatter o una entrada no tiene esa forma.
 */
function leerArticulo(texto, nombre) {
  const [vacio, frontmatter, ...resto] = texto.replace(/\r\n/g, "\n").split(`${SEPARADOR_FRONTMATTER}\n`);
  if (vacio !== "" || frontmatter === undefined) {
    throw new Error(`Frontmatter inválido en ${nombre}: el archivo empieza con ${SEPARADOR_FRONTMATTER}`);
  }
  const data = Object.fromEntries(
    entradasDeFrontmatter(frontmatter).map((entrada) => {
      const separador = entrada.indexOf(":");
      if (separador < 0) {
        throw new Error(`Frontmatter inválido en ${nombre}: ${entrada}`);
      }
      return [entrada.slice(0, separador), JSON.parse(entrada.slice(separador + 1))];
    }),
  );
  return { data, body: resto.join(`${SEPARADOR_FRONTMATTER}\n`) };
}

const ARTICULOS = readdirSync(CARPETA_ARTICULOS, { withFileTypes: true })
  .filter((entrada) => entrada.isDirectory())
  .map(({ name: slug }) => {
    const leer = (idioma) =>
      leerArticulo(readFileSync(new URL(`${slug}/${idioma}.md`, CARPETA_ARTICULOS), "utf8"), `${slug}/${idioma}.md`);
    return { slug, en: leer("en"), es: leer("es") };
  });

/**
 * Arma un artículo de prueba con la forma mínima de la colección.
 * @param {string} cuerpo - el Markdown del cuerpo.
 * @param {Record<string, unknown>} [cambios] - campos del frontmatter que cambian.
 * @returns {{ data: Record<string, unknown>, body: string }} el artículo.
 */
function articuloDePrueba(cuerpo, cambios = {}) {
  const data = {
    titulo: "Título",
    entradilla: "Entradilla.",
    fecha: "2026-12-06",
    orden: 1,
    capacidad: "data-engineering",
    proyecto: "itsm-analytics-e2e",
    adrs: ["docs/adr/0002-x.md"],
    codigo: ["ingesta/x.py"],
    ...cambios,
  };
  return { data, body: cuerpo };
}

const CUERPO_EN = [
  "## One",
  "",
  "With {eventos} events and [the code](https://github.com/x/y).",
  "",
  '```python fuente="ingesta/x.py#L1-L2"',
  "a = 1",
  "```",
  "",
  "### Two",
].join("\n");
const CUERPO_ES = CUERPO_EN.replace("One", "Uno")
  .replace("With {eventos} events and [the code]", "Con {eventos} eventos y [el código]")
  .replace("Two", "Dos");

test("la colección tiene artículos y cada uno su inglés y su español", () => {
  assert.ok(ARTICULOS.length > 0, "src/content/articulos no tiene artículos");
});

for (const { slug, en, es } of ARTICULOS) {
  test(`el artículo ${slug} tiene la misma estructura en inglés y en español`, () => {
    assert.deepEqual(problemasDeParidad(en, es), []);
  });

  test(`cada marcador del artículo ${slug} es una cifra de P1`, () => {
    for (const [idioma, { data, body }] of Object.entries({ en, es })) {
      const textos = [data.titulo, data.entradilla, prosaDe(body)].join("\n");
      for (const [, id] of textos.matchAll(PATRON_MARCADOR)) {
        assert.ok(id in DATOS_P1.cifras, `{${id}} no es una cifra de P1, en ${slug}/${idioma}.md`);
      }
    }
  });

  test(`cada fragmento del artículo ${slug} nombra sus líneas en P1 y no pasa de 25`, () => {
    for (const { meta, codigo } of estructuraDe(en.body).bloques) {
      const fuente = leerFuente(meta);
      assert.ok(fuente, `bloque sin fuente="ruta#Lx-Ly" en ${slug}: ${meta}`);
      const lineas = codigo.split(SALTO).length;
      assert.equal(lineas, fuente.hasta - fuente.desde + 1, `el rango no cuadra con el bloque en ${slug}: ${meta}`);
      assert.ok(lineas <= LINEAS_MAXIMAS_FRAGMENTO, `fragmento de ${lineas} líneas en ${slug}: ${meta}`);
    }
  });

  test(`el artículo ${slug} no escribe a mano una cifra de P1 de dos o más dígitos`, () => {
    const valores = Object.values(DATOS_P1.cifras)
      .map(({ valor }) => valor)
      .filter((valor) => String(valor).replace(".", "").length > 1);
    for (const [idioma, { data, body }] of Object.entries({ en, es })) {
      const texto = [data.titulo, data.entradilla, prosaDe(body)].join("\n").replace(PATRON_DESTINO_ENLACE, "]");
      for (const forma of valores.map((valor) => formatearCifra(valor, idioma))) {
        const patron = new RegExp(`(^|[^\\d.,])${escaparRegex(forma)}(?![\\d.,]\\d|\\d)`);
        assert.ok(!patron.test(texto), `${forma} a mano en ${slug}/${idioma}.md: va como marcador`);
      }
    }
  });
}

test("la paridad acepta un par traducido con la misma estructura", () => {
  assert.deepEqual(problemasDeParidad(articuloDePrueba(CUERPO_EN), articuloDePrueba(CUERPO_ES)), []);
});

test("la paridad detecta un título que falta, un marcador distinto y un fragmento que cambia", () => {
  const en = articuloDePrueba(CUERPO_EN);
  const sinTitulo = articuloDePrueba(CUERPO_ES.replace("### Dos", "Dos"));
  assert.deepEqual(problemasDeParidad(en, sinTitulo), ["los titulos difieren entre idiomas"]);
  const otroMarcador = articuloDePrueba(CUERPO_ES.replace("{eventos}", "{incidentes}"));
  assert.deepEqual(problemasDeParidad(en, otroMarcador), ["los marcadores difieren entre idiomas"]);
  const otroFragmento = articuloDePrueba(CUERPO_ES.replace("a = 1", "a = 2"));
  assert.deepEqual(problemasDeParidad(en, otroFragmento), ["los bloques difieren entre idiomas"]);
  const otroEnlace = articuloDePrueba(CUERPO_ES.replace("https://github.com/x/y", "https://github.com/x/z"));
  assert.deepEqual(problemasDeParidad(en, otroEnlace), ["los enlaces difieren entre idiomas"]);
});

test("la paridad detecta un campo común distinto en el frontmatter", () => {
  const en = articuloDePrueba(CUERPO_EN);
  const es = articuloDePrueba(CUERPO_ES, { capacidad: "data-quality" });
  assert.deepEqual(problemasDeParidad(en, es), ["el campo capacidad difiere entre idiomas"]);
});

test("la vista arma los pares en orden y exige los dos idiomas", () => {
  const entrada = (id, orden) => ({ id, data: { orden }, body: "uno dos tres" });
  const entradas = [entrada("b/en", 2), entrada("b/es", 2), entrada("a/en", 1), entrada("a/es", 1)];
  const articulos = armarArticulos(entradas, "es");
  assert.deepEqual(
    articulos.map((articulo) => articulo.slug),
    ["a", "b"],
  );
  assert.equal(articulos[0].entrada.id, "a/es");
  assert.deepEqual(articulos[0].rutas, { en: "/en/writing/a/", es: "/articulos/a/" });
  assert.throws(() => armarArticulos([entrada("a/en", 1)], "en"), /le falta es\.md/);
  assert.throws(() => armarArticulos([...entradas, entrada("c/en", 1), entrada("c/es", 1)], "en"), /comparten orden/);
  assert.throws(() => armarArticulos([entrada("a/pt", 1)], "en"), /Artículo inválido/);
});

test("el tiempo de lectura cuenta la prosa sin el código y redondea hacia arriba", () => {
  const prosa = Array.from({ length: 221 }, () => "palabra").join(" ");
  assert.equal(minutosDeLectura(prosa), 2);
  assert.equal(minutosDeLectura(`corta\n\n\`\`\`sql\n${prosa}\n\`\`\``), 1);
  assert.equal(minutosDeLectura(""), 1);
});

test("los vecinos de un artículo son el anterior y el siguiente de la lista", () => {
  const lista = [{ slug: "a" }, { slug: "b" }, { slug: "c" }];
  assert.deepEqual(vecinosDe(lista, "a"), { anterior: null, siguiente: { slug: "b" } });
  assert.deepEqual(vecinosDe(lista, "c"), { anterior: { slug: "b" }, siguiente: null });
  assert.throws(() => vecinosDe(lista, "z"), /Artículo inválido/);
});

test("las rutas de un artículo traducen la carpeta y conservan el slug", () => {
  assert.deepEqual(rutasDeArticulo("one-go-no-go-verdict"), {
    en: "/en/writing/one-go-no-go-verdict/",
    es: "/articulos/one-go-no-go-verdict/",
  });
});

test("el plugin de marcadores reconoce el idioma de un artículo y deja fuera lo demás", () => {
  assert.equal(idiomaDeArticulo(String.raw`C:\sitio\src\content\articulos\a-b\es.md`), "es");
  assert.equal(idiomaDeArticulo("src/content/articulos/a-b/en.md"), "en");
  assert.equal(idiomaDeArticulo("src/content/articulos/a-b/pt.md"), undefined);
  assert.equal(idiomaDeArticulo("README.md"), undefined);
});

test("el resaltado cambia el color de un token por su clase y rechaza otro estilo", () => {
  assert.equal(claseDeEstilo("color:var(--color-codigo-clave)"), "tono-codigo-clave");
  assert.equal(claseDeEstilo("color: var(--color-tinta-tenue);"), "tono-tinta-tenue");
  assert.throws(() => claseDeEstilo("color:var(--color-codigo-clave);font-style:italic"), /Estilo inválido/);
  assert.throws(() => claseDeEstilo("color:#ff0000"), /Estilo inválido/);
});

test("la fuente de un bloque se lee con su rango y da el enlace permanente del commit fijado", () => {
  assert.deepEqual(leerFuente('fuente="dw/040_raw.sql#L67-L75"'), { ruta: "dw/040_raw.sql", desde: 67, hasta: 75 });
  assert.equal(leerFuente('fuente="dw/040_raw.sql#L75-L67"'), null);
  assert.equal(leerFuente("title=x"), null);
  assert.equal(leerFuente(undefined), null);
  assert.equal(
    permalinkDeFuente({ ruta: "dw/040_raw.sql", desde: 67, hasta: 75 }),
    `https://github.com/jurgen0609/itsm-analytics-e2e/blob/${COMMIT_P1}/dw/040_raw.sql#L67-L75`,
  );
});

test("los fragmentos se comparan con P1: iguales pasan; distintos, fuera de rango o sin fuente fallan", () => {
  const archivo = ["uno", "dos", "tres"].join(SALTO);
  const leer = () => archivo;
  const articulo = (meta, codigo) => ({ nombre: "a/en.md", texto: ["```sql " + meta, codigo, "```"].join(SALTO) });
  const igual = ["dos", "tres"].join(SALTO);
  const distinto = ["dos", "TRES"].join(SALTO);
  assert.deepEqual(problemasDeFragmentos([articulo('fuente="x.sql#L2-L3"', igual)], leer), []);
  assert.match(problemasDeFragmentos([articulo('fuente="x.sql#L2-L3"', distinto)], leer)[0], /no es igual a P1/);
  assert.match(problemasDeFragmentos([articulo('fuente="x.sql#L2-L4"', "dos")], leer)[0], /pasa del final/);
  assert.match(problemasDeFragmentos([articulo("", "dos")], leer)[0], /bloque sin fuente/);
});

test("la fecha de un artículo sale con el formato largo de cada idioma, sin correrse por la zona", () => {
  assert.equal(formatearFecha("2026-12-06", "en"), "December 6, 2026");
  assert.equal(formatearFecha("2026-12-06", "es"), "6 de diciembre de 2026");
  assert.equal(formatearFecha("2026-09-06", "es"), "6 de setiembre de 2026");
  assert.throws(() => formatearFecha("2026-12-06", "pt"), /Idioma inválido/);
});

test("los datos estructurados son un Article que parsea y no pueden cerrar el script", () => {
  const json = datosEstructurados({
    titulo: "Uno </script> dos",
    entradilla: "Entradilla.",
    fecha: "2026-12-06",
    idioma: "es",
    url: "https://jurgenmaldonado.com/es/articulos/a/",
    sitio: "https://jurgenmaldonado.com/es/",
  });
  assert.ok(!json.includes("</script>"));
  const datos = JSON.parse(json);
  assert.equal(datos["@type"], "Article");
  assert.equal(datos.headline, "Uno </script> dos");
  assert.equal(datos.author.name, "Jurgen Maldonado");
  // La misma persona que el inicio y Sobre mí, aunque el artículo esté en español.
  assert.equal(datos.author["@id"], "https://jurgenmaldonado.com/#persona");
  assert.equal(datos.author.url, "https://jurgenmaldonado.com/es/");
});
