// Copies the Kinlingo web app into www/, the folder Capacitor packs into the iPhone and Android apps.
// The web app in ../kinlingo stays the single source: edit there, then run `npm run sync`.
import { cpSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
const src = new URL('../kinlingo/', import.meta.url), out = new URL('./www/', import.meta.url);
rmSync(out, { recursive: true, force: true });
cpSync(src, out, { recursive: true, filter: p => !/bump-version\.sh$|\/sw\.js$|manifest\.webmanifest$/.test(p) });
const html = new URL('index.html', out);
writeFileSync(html, readFileSync(html, 'utf8')
  .replace(/<link rel="manifest"[^>]*>\n?/, '')
  .replace('<html', '<html data-native'));
console.log('Copied the web app into www/');
