// Puts the Android app's latest JavaScript and images on the website, where
// installed apps look for updates (see "App updates" in the README):
//   public/updates/<fingerprint>.json   what the update contains
//   public/updates/files/...            the files themselves
import { spawnSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

const sha256 = (data, encoding) => createHash("sha256").update(data).digest(encoding);

export function publishAppUpdate({ appDir, publicDir, env }) {
  const { nativeVersion } = createRequire(import.meta.url)(path.join(appDir, "native-version.js"));
  const runtimeVersion = nativeVersion();
  const outDir = path.join(publicDir, "updates");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "app-update-"));

  const expo = (args, stdio) => {
    const result = spawnSync(`npx expo ${args}`, {
      cwd: appDir,
      env,
      shell: true,
      encoding: "utf8",
      stdio,
      maxBuffer: 1e8,
    });
    if (result.status !== 0) throw new Error(`expo ${args} failed`);
    return result.stdout;
  };

  try {
    console.log(`\n> App update for Android, fingerprint ${runtimeVersion}`);
    expo(`export --platform android --output-dir "${tmp}"`, "inherit");
    const config = JSON.parse(expo("config --type public --json", ["ignore", "pipe", "inherit"]));
    const { bundle, assets } = JSON.parse(
      fs.readFileSync(path.join(tmp, "metadata.json"), "utf8"),
    ).fileMetadata.android;

    fs.rmSync(outDir, { recursive: true, force: true });
    fs.mkdirSync(path.join(outDir, "files"), { recursive: true });
    const add = (file) => {
      const data = fs.readFileSync(path.join(tmp, file));
      const name = path.basename(file);
      fs.writeFileSync(path.join(outDir, "files", name), data);
      return { hash: sha256(data, "base64url"), key: name, url: `/updates/files/${name}` };
    };

    const launchAsset = { ...add(bundle), contentType: "application/javascript" };
    const assetList = assets
      .map(({ path: file, ext }) => ({
        ...add(file),
        contentType: "application/octet-stream",
        fileExtension: `.${ext}`,
      }))
      .sort((a, b) => (a.key < b.key ? -1 : 1));

    const manifest = {
      // New every time, so undoing a change also reaches phones that had it.
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      runtimeVersion,
      launchAsset,
      assets: assetList,
      metadata: {},
      extra: {
        // The same for two pushes that didn't change the app, so nobody is
        // asked to restart after a website-only change.
        contentId: sha256(JSON.stringify([launchAsset.hash, assetList.map((a) => a.hash)]), "hex"),
        expoClient: config,
      },
    };
    fs.writeFileSync(path.join(outDir, `${runtimeVersion}.json`), JSON.stringify(manifest));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
