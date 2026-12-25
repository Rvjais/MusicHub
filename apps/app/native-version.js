// An update sent over the internet replaces the app's JavaScript and images, never
// its native Android code. This is a fingerprint of the native part, stored in each
// APK. A phone only takes updates with the same fingerprint, so a change that needs
// a new APK can never reach, and crash, an old one.
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const NATIVE_PACKAGE = /^(expo|@expo\/|react-native|@react-native|@[^/]+\/react-native|hermes)/;

const readJson = (file) => JSON.parse(fs.readFileSync(path.join(__dirname, file), 'utf8'));

function nativePackages() {
  return Object.entries(readJson('package-lock.json').packages)
    .filter(([where, info]) => {
      const name = where.split('node_modules/').pop();
      return where && !info.dev && NATIVE_PACKAGE.test(name);
    })
    .map(([where, info]) => `${where}@${info.version}`)
    .sort();
}

function moduleSources(dir = 'modules') {
  return fs
    .readdirSync(path.join(__dirname, dir), { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .flatMap((entry) => {
      const file = `${dir}/${entry.name}`;
      if (entry.isDirectory()) return entry.name === 'build' ? [] : moduleSources(file);
      if (/\.tsx?$/.test(entry.name)) return [];
      // Windows and Linux end lines differently.
      const text = fs.readFileSync(path.join(__dirname, file), 'utf8').replace(/\r\n/g, '\n');
      return [`${file}\n${text}`];
    });
}

function nativeVersion() {
  const { scheme, android, plugins } = readJson('app.json').expo;
  return createHash('sha256')
    .update(JSON.stringify([nativePackages(), moduleSources(), scheme, android, plugins]))
    .digest('hex')
    .slice(0, 16);
}

module.exports = { nativeVersion };
