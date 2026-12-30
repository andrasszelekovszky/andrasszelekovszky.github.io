// Draws every place once and writes it to img/scenes. Run: node src/scenes/build.mjs [place …]
import { writeFileSync, mkdirSync } from 'node:fs';
import { reset, dump, INK, W } from './iso.mjs';
import { scene, DEFS, W0, H0 } from './scene.mjs';
import { PLACES } from './places.mjs';
const dir = new URL('../../img/scenes/', import.meta.url); mkdirSync(dir, { recursive: true });
// the ink and the usual line width are said once, on the svg itself
const slim = s => s.replace(/<(path|circle|ellipse|rect)\b[^>]*>/g, t => (/ stroke="/.test(t) ? t.replace(` stroke="${INK}"`, '').replace(` stroke-width="${W}"`, '') : t.replace(/\/>$/, ' stroke="none"/>')));
let total = 0; const only = process.argv.slice(2);
for (const [k, o] of Object.entries(PLACES)) { if (only.length && !only.includes(k)) continue; reset(); scene(o); const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W0} ${H0}" fill="none" stroke="${INK}" stroke-width="${W}" stroke-linejoin="round" stroke-linecap="round">${DEFS}${slim(dump())}</svg>`; if (/NaN|undefined/.test(svg)) console.log('bad number in', k); writeFileSync(new URL(`${k}.svg`, dir), svg); total += svg.length; }
console.log(only.length || Object.keys(PLACES).length, 'pictures,', Math.round(total / 1024), 'KB');
