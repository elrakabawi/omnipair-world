import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { strict as assert } from 'node:assert';

const asset = file => readFileSync(new URL('../public/' + file, import.meta.url));
for (const [file, expected] of Object.entries({
  'figure/starter-man.glb': '450089ce3fd70c1a30e775cb1454a987cbaf3ff71ca53cf8581e74f9163e637e',
  'figure/starter-man-clips.glb': 'e9ba35438da0fe0a5259207c279802b0182689da1b5a9474baf925353756a178',
})) {
  const actual = createHash('sha256').update(asset(file)).digest('hex');
  assert.equal(actual, expected, file + ' is missing or incomplete. Run git lfs pull or use a hydrated transfer ZIP.');
}
const cast = JSON.parse(asset('voices/index.json'));
assert.equal(Object.keys(cast).length, 6);
for (const file of Object.values(cast)) assert.ok(asset('voices/' + file).length > 10000, file);
for (const file of ['brand/pilot-rose.jpg', 'brand/sea-stamps.jpg', 'murals/brim.webp', 'murals/builders.webp', 'murals/isles.webp']) {
  assert.ok(asset(file).length > 10000, file);
}
console.log('Player, animations, chart, murals and six dialogue clips present.');
