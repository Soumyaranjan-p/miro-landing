import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // The original Miro2 desktop app lives in this folder for reference;
    // it is a separate Vite/Tauri project and is never linted or modified.
    "Miro2/**",
    // Installed agent skills carry their own example code and scripts;
    // they are documentation, not part of this app.
    ".agents/**",
    ".claude/**",
  ]),
]);

export default eslintConfig;
