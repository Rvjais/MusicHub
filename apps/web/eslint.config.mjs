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
    // Built Expo web app, copied in by scripts/build-with-app.mjs.
    "public/app/**",
    // Liquid Glass UI kit, copied unchanged from its repository.
    "src/components/liquid-glass/**",
  ]),
]);

export default eslintConfig;
