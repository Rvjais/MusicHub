import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const APP = path.resolve(import.meta.dirname, '../apps/app');
const require = createRequire(import.meta.url);

test('the update fingerprint changes with native code only, and is the same on every computer', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fingerprint-'));
  const file = (name) => path.join(dir, name);
  const edit = (name, change) => {
    const before = fs.readFileSync(file(name), 'utf8');
    const after = change(before);
    assert.notEqual(after, before, `${name} was not changed`);
    fs.writeFileSync(file(name), after);
    const result = version();
    fs.writeFileSync(file(name), before);
    return result;
  };
  const version = () => {
    delete require.cache[file('native-version.js')];
    return require(file('native-version.js')).nativeVersion();
  };
  const kotlin =
    'modules/call-screen/android/src/main/java/expo/modules/callscreen/CallScreenModule.kt';

  try {
    for (const name of ['native-version.js', 'app.json', 'package-lock.json', 'modules']) {
      fs.cpSync(path.join(APP, name), file(name), {
        recursive: true,
        filter: (source) => path.basename(source) !== 'build',
      });
    }
    const now = version();
    assert.match(now, /^[a-f0-9]{16}$/);
    assert.equal(now, require(path.join(APP, 'native-version.js')).nativeVersion());

    // Line endings, the version number and JavaScript-only packages don't matter.
    const unix = fs.readFileSync(file(kotlin), 'utf8').replace(/\r\n/g, '\n');
    fs.writeFileSync(file(kotlin), unix);
    assert.equal(version(), now);
    fs.writeFileSync(file(kotlin), unix.replace(/\n/g, '\r\n'));
    assert.equal(version(), now);
    assert.equal(edit('app.json', (t) => t.replace('"version": "1.0.0"', '"version": "9.0.0"')), now);
    const bump = (name) => (t) => {
      const lock = JSON.parse(t);
      lock.packages[`node_modules/${name}`].version = '999.0.0';
      return JSON.stringify(lock);
    };
    assert.equal(edit('package-lock.json', bump('nativewind')), now);

    assert.notEqual(edit('package-lock.json', bump('react-native')), now);
    assert.notEqual(edit(kotlin, (t) => `${t}\n// changed`), now);
    assert.notEqual(edit('app.json', (t) => t.replace('android.permission.VIBRATE', 'x')), now);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
