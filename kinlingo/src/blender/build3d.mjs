import { build } from 'esbuild';
import fs from 'fs';
const meta = fs.readFileSync('/home/claude/kin3d/kin_meta.json', 'utf8');
const R = '/home/claude/andrasszelekovszky.github.io/kinlingo';
await build({
  entryPoints: [R + '/src/kin3d.src.js'], bundle: true, format: 'esm', minify: true, outfile: R + '/js/kin3d.js',
  nodePaths: ['/home/claude/kin3d/node_modules'], define: { __KIN_META__: JSON.stringify(JSON.parse(meta)), __GLB_V__: JSON.stringify(String(Math.round(fs.statSync('/home/claude/kin3d/kin.glb').mtimeMs))) },
  target: ['safari15', 'chrome100'], legalComments: 'none',
});
fs.copyFileSync('/home/claude/kin3d/kin.glb', R + '/kin.glb');
console.log('built', fs.statSync(R + '/js/kin3d.js').size);
