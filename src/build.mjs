// Packs the scene and the parts of three.js that it uses into one script, puts in the still pictures used where 3D can't
// run, and writes everything into index.html, so that the finished page is a single file beside its pictures.
import fs from 'fs';
import { build } from 'esbuild';
const alts = [
  'Old trees and a path in a garden at evening',
  'Men with torches coming through the olive trees at night',
  'The gate of the city at first light, with people going in',
  'A crown of thorns lying on a stone in the paved court',
  'The shadow of a cross on the paving of a narrow street',
  'The shadow of the cross lying along the stones',
  'A woman standing in a lit doorway where the street begins to bend',
  'Two shadows under one cross on the steps of the street',
  'A white cloth hung across the street, with steps going up under it',
  'The shadow of the cross on the ground, and a small chapel across the market with an old pillar in it',
  'Women standing along a narrow lane, and one small green tree',
  'The shadow of the cross in a lane, with a domed church above the wall at the end',
  'The front court of the Church of the Holy Sepulchre, with its two arched doors, one of them walled up',
  'A coat lying folded on a stone, near the foot of a low hill of rock',
  'Three crosses on the rock against a pale sky, seen from below, with His mother and a few others at the foot',
  'The crosses, almost lost in the darkness at noon',
  'A crack running down through the rock below the cross',
  'The cross on the rock in the dark, seen only by a thin line of light',
  'Two men with a lamp at the door of a tomb cut in the rock',
  'Inside the tomb: a figure in white sitting on the stone bench, and the garden in sunlight through the door',
  'An open gate, a river running down the middle of a street, and the tree of life growing over it',
];
let h = fs.readFileSync('src/index.src.html', 'utf8');
alts.forEach((t, i) => { const mark = `<!--still${i}-->`; if (!h.includes(mark)) throw Error('no place for picture ' + i); h = h.replace(mark, `<img class="still" loading="lazy" width="1000" height="750" src="stills/${String(i).padStart(2, '0')}.jpg" alt="${t}">`); });
const out = await build({ entryPoints: ['src/scene/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, legalComments: 'none', nodePaths: process.env.NODE_PATH ? [process.env.NODE_PATH] : [], plugins: [{ name: 'glsl', setup(b) {
  // the shaders are plain text to the bundler: take out their comments and line starts, which the browser doesn't need
  b.onLoad({ filter: /src\/scene\/.*\.js$/ }, a => ({ contents: fs.readFileSync(a.path, 'utf8').replace(/`[^`]*void main\(\)[^`]*`/g, t => t.replace(/[ \t]*\/\/[^\n]*/g, '').replace(/\n[ \t]+/g, '\n')), loader: 'js' }));
} }] });
h = h.replace('/*scene*/', () => '// three.js, MIT License, https://threejs.org/license. Readable source: src/scene/\n' + out.outputFiles[0].text);
fs.writeFileSync('index.html', h); console.log(`index.html: ${(h.length / 1024).toFixed(0)} KB`);
