// Propósito : configura el build estático del sitio y sus idiomas por ruta (EN en /, ES en /es/).
// Entradas  : ninguna; la leen astro build, astro check y astro dev.
// Salidas   : la configuración que Astro usa para generar dist/.

import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://jurgenmaldonado.com",
  output: "static",
  build: { format: "directory" },
  i18n: {
    locales: ["en", "es"],
    defaultLocale: "en",
    // El inglés, idioma principal, vive en la raíz sin prefijo; el español, en /es/.
    routing: { prefixDefaultLocale: false },
  },
});
