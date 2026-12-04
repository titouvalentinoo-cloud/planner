import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');

const assetFolders = ['lesen', 'exams', 'links'];

fs.mkdirSync(publicDir, { recursive: true });

for (const folder of assetFolders) {
  const src = path.join(rootDir, folder);
  const dest = path.join(publicDir, folder);

  if (!fs.existsSync(src)) {
    console.warn(`[sync-assets] Warning: ${src} does not exist, skipping.`);
    continue;
  }

  fs.cpSync(src, dest, { recursive: true, force: true });
  console.log(`[sync-assets] Synced ${folder}/ -> public/${folder}/`);
}
