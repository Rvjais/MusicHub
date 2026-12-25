// Builds the marketing website AND the Expo web app into one deployment:
//   /        -> Next.js website (apps/web)
//   /app/... -> Expo web app (apps/app), copied into public/app
//   /app-update -> updates for installed Android apps, in public/updates
// Used by Vercel (see vercel.json). Run locally with `npm run build:vercel`.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { publishAppUpdate } from "./publish-app-update.mjs";

const BASE = "/app";
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const appDir = path.resolve(webDir, "../app");
const outDir = path.join(webDir, "public", BASE.slice(1));

function run(cmd, cwd, env) {
  console.log(`\n> ${cmd}  (in ${path.relative(process.cwd(), cwd) || "."})`);
  const result = spawnSync(cmd, { cwd, env, stdio: "inherit", shell: true });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

// One set of Supabase variables is enough: reuse the website's for the app.
const appEnv = { ...process.env, EXPO_WEB_BASE_URL: BASE };
for (const name of ["SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEY"]) {
  appEnv[`EXPO_PUBLIC_${name}`] ??= process.env[`NEXT_PUBLIC_${name}`];
  if (appEnv[`EXPO_PUBLIC_${name}`] === undefined) delete appEnv[`EXPO_PUBLIC_${name}`];
}

// 1. Export the app for the web, straight into public/app.
fs.rmSync(outDir, { recursive: true, force: true });
run(`npx expo export --platform web --output-dir "${outDir}"`, appDir, appEnv);

// 2. Expo puts fonts under assets/node_modules/, and some hosts drop any
//    folder named node_modules. Rename it and update the references.
const vendored = path.join(outDir, "assets", "node_modules");
if (fs.existsSync(vendored)) {
  fs.renameSync(vendored, path.join(outDir, "assets", "vendor"));
  const patch = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) patch(file);
      else if (/\.(js|html|json|css|map)$/.test(entry.name)) {
        const text = fs.readFileSync(file, "utf8");
        const next = text.replaceAll("/assets/node_modules/", "/assets/vendor/");
        if (next !== text) fs.writeFileSync(file, next);
      }
    }
  };
  patch(outDir);
}

// 3. The same app code, as an update for the Android apps people have installed.
const androidEnv = { ...appEnv };
delete androidEnv.EXPO_WEB_BASE_URL;
publishAppUpdate({ appDir, publicDir: path.join(webDir, "public"), env: androidEnv });

// 4. Build the website; its "Open the app" links point at /app unless
//    NEXT_PUBLIC_APP_URL says otherwise.
run("npx next build", webDir, {
  ...process.env,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || BASE,
});
