// Propósito : fija las reglas de ESLint del sitio para los .mjs y los componentes .astro.
// Entradas  : ninguna; la leen ESLint (npm run lint) y verificar.py.
// Salidas   : la configuración plana que ESLint aplica al repo.

import js from "@eslint/js";
import astro from "eslint-plugin-astro";
import globals from "globals";

// Las que concretan el estándar de código: responsabilidad única, sin var, igualdad estricta.
const REGLAS_DEL_NUCLEO = {
  complexity: ["error", 10],
  eqeqeq: "error",
  "no-var": "error",
  "prefer-const": "error",
};

export default [
  { ignores: ["dist/", ".astro/", ".wrangler/", ".lighthouseci/", "node_modules/"] },
  js.configs.recommended,
  ...astro.configs.recommended,
  {
    files: ["**/*.mjs", "**/*.astro"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.node },
    },
    rules: REGLAS_DEL_NUCLEO,
  },
  // Los scripts de un componente y los de src/scripts corren en el navegador del visitante.
  {
    files: ["src/**/*.astro", "src/scripts/**/*.mjs"],
    languageOptions: { globals: { ...globals.browser } },
  },
  // El Worker corre en el runtime de Cloudflare, con las API de un service worker (ADR 0023).
  {
    files: ["worker/**/*.mjs"],
    languageOptions: { globals: { ...globals.serviceworker } },
  },
];
