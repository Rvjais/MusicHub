// Builds the Android APK that people install. Run with `npm run build:apk`.
// Prebuild always goes first: it stores the fingerprint from native-version.js in
// the APK, and without it the app would never receive updates.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const androidDir = path.join(appDir, 'android');
const { nativeVersion } = createRequire(import.meta.url)('../native-version.js');

const stop = (message) => {
  console.error(`\n${message}`);
  process.exit(1);
};
const run = (command, cwd) => {
  console.log(`\n> ${command}`);
  const env = { ...process.env, NODE_ENV: 'production' };
  const { status } = spawnSync(command, { cwd, env, stdio: 'inherit', shell: true });
  if (status !== 0) stop('That step failed; the reason is above.');
};

if (!fs.existsSync(path.join(appDir, 'google-services.json'))) {
  stop('apps/app/google-services.json is missing, so calls could not ring.');
}

// --no-clean keeps the manual edits in the android folder.
run('npx expo prebuild --platform android --no-clean', appDir);

const strings = path.join(androidDir, 'app/src/main/res/values/strings.xml');
if (!fs.readFileSync(strings, 'utf8').includes(`>${nativeVersion()}<`)) {
  stop('The update fingerprint was not stored in the android folder.');
}

const gradle = process.platform === 'win32' ? '.\\gradlew.bat' : './gradlew';
// The default 512 MB of metaspace is too little for this many native packages. Set
// here because android/gradle.properties can be regenerated.
const memory = '"-Dorg.gradle.jvmargs=-Xmx4g -XX:MaxMetaspaceSize=1536m -Dfile.encoding=UTF-8"';
run(
  `${gradle} ${memory} :app:createBundleReleaseJsAndAssets --rerun :app:assembleRelease -PreactNativeArchitectures=arm64-v8a`,
  androidDir
);
console.log(`\nDone: ${path.join(androidDir, 'app/build/outputs/apk/release/app-release.apk')}`);
