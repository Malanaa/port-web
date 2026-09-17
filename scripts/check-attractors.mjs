import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
const source = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const math = source.slice(source.indexOf('  const systems = {'), source.indexOf('  let scene = null;'));
const { systems, integrateAttractor } = runInNewContext(`${math}\n({ systems, integrateAttractor });`);
for (const [name, system] of Object.entries(systems)) {
  const result = integrateAttractor(system);
  assert.equal(result.points.length, 9600, `${name}: incorrect sample count`);
  assert.equal(result.raw.length, 9600);
  assert.ok(result.points.every(Number.isFinite), `${name}: non-finite projected coordinates`);
  assert.ok(result.raw.every(Number.isFinite), `${name}: unstable integration`);
  assert.ok(result.points.every(n => Math.abs(n) <= 1.000001), `${name}: incorrect normalization`);
  const spans = [0, 1, 2].map(axis => {
    const values = result.points.filter((_, index) => index % 3 === axis);
    return Math.max(...values) - Math.min(...values);
  });
  assert.ok(spans.every(span => span > .05), `${name}: trajectory collapsed`);
  assert.deepEqual(result.points, integrateAttractor(system).points, `${name}: nondeterministic integration`);
  console.log(`${name}: 3,200 finite, normalized, reproducible 3D samples.`);
}
