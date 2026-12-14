import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Box3, BoxGeometry, BufferGeometry, Float32BufferAttribute, Line3, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { MeshBVH } from 'three-mesh-bvh';
import { createWalker } from '../src/viewer/walk.js';

function box(w, h, d, x, y, z) {
  const geometry = new BoxGeometry(w, h, d);
  geometry.translate(x, y, z);
  geometry.deleteAttribute('normal'); geometry.deleteAttribute('uv');
  return geometry;
}
function scene(...pieces) {
  const geometry = mergeGeometries(pieces);
  pieces.forEach(piece => piece.dispose());
  geometry.computeBoundingBox();
  return geometry;
}
function walkerFor(geometry, entry) { return createWalker(geometry, geometry.boundingBox, entry); }
function advance(walker, velocity, seconds, dt = 1 / 60) {
  for (let elapsed = 0; elapsed < seconds - 1e-8; elapsed += dt) walker.step(velocity, Math.min(dt, seconds - elapsed));
}
function clearance(geometry, eye, bvh = new MeshBVH(geometry.clone(), { maxLeafTris: 12 })) {
  const capsule = new Line3(new Vector3(eye.x, eye.y - 1.7 + .28, eye.z), new Vector3(eye.x, eye.y - 1.7 + 1.8 - .28, eye.z));
  const bounds = new Box3().makeEmpty().expandByPoint(capsule.start).expandByPoint(capsule.end).expandByScalar(.28);
  let minimum = Infinity;
  bvh.shapecast({ intersectsBounds: box => box.intersectsBox(bounds), intersectsTriangle: triangle => { minimum = Math.min(minimum, triangle.closestPointToSegment(capsule)); return false; } });
  assert.ok(minimum >= .269, `Capsule penetrates geometry: closest distance ${minimum}`);
  assert.ok(eye.y >= 1.699, `Feet crossed virtual ground: ${eye.y - 1.7}`);
  return minimum;
}

test('walking stops at a thin wall, slides along it, and preserves caller objects', () => {
  const geometry = scene(box(.05, 4, 12, 0, 2, 0));
  const indexBefore = [...geometry.index.array];
  const walker = walkerFor(geometry, [-2, 0, 0]);
  const eyeReference = walker.eye;
  const velocity = new Vector3(3, 88, 0);
  advance(walker, velocity, 2);
  assert.ok(walker.eye.x <= -.30 && walker.eye.x > -.34, `Stopped at x=${walker.eye.x}`);
  assert.equal(walker.eye, eyeReference);
  assert.deepEqual(velocity.toArray(), [3, 88, 0]);
  advance(walker, new Vector3(2, 0, 2), 1);
  assert.ok(walker.eye.z > 1.5, `Wall slide should advance: ${walker.eye.z}`);
  assert.ok(walker.eye.x < -.29);
  clearance(geometry, walker.eye);
  assert.deepEqual([...geometry.index.array], indexBefore);
  walker.dispose(); geometry.dispose();
});

test('fast movement and long frames cannot tunnel through a thin wall', () => {
  const geometry = scene(box(.012, 5, 8, 0, 2.5, 0));
  const walker = walkerFor(geometry, [-4, 0, 0]);
  walker.step(new Vector3(1000, 0, 0), 2);
  assert.ok(walker.eye.x < -.27, `Tunneled to x=${walker.eye.x}`);
  clearance(geometry, walker.eye);
  walker.dispose();
  const reverse = walkerFor(geometry, [4, 0, 0]);
  reverse.step(new Vector3(-1000, 0, 0), 2);
  assert.ok(reverse.eye.x > .27, `Reverse-side collision tunneled: ${reverse.eye.x}`);
  clearance(geometry, reverse.eye);
  reverse.dispose(); geometry.dispose();
});

test('capsule ascends real risers within the step limit and descends under control', () => {
  const geometry = scene(box(1, .18, 3, .5, .09, 0), box(1, .36, 3, 1.5, .18, 0), box(1.8, .54, 3, 2.9, .27, 0));
  const walker = walkerFor(geometry, [-1.3, 0, 0]);
  advance(walker, new Vector3(1.6, 0, 0), 2.7);
  assert.ok(walker.eye.x > 2.5, `Stuck on stairs at ${walker.eye.toArray()}`);
  assert.ok(walker.eye.y > 2.22 && walker.eye.y < 2.26, `Expected .54m landing: ${walker.eye.y}`);
  clearance(geometry, walker.eye);
  advance(walker, new Vector3(-1.6, 0, 0), 2.7);
  assert.ok(walker.eye.x < -.8);
  advance(walker, new Vector3(), .5);
  assert.ok(Math.abs(walker.eye.y - 1.7) < .01);
  walker.dispose(); geometry.dispose();
});

test('step-up cannot climb a tall barrier or push the head through a ceiling', () => {
  for (const lowCeiling of [false, true]) {
    const pieces = [box(2, lowCeiling ? .3 : .75, 4, 1, lowCeiling ? .15 : .375, 0)];
    if (lowCeiling) pieces.push(box(5, .12, 4, 0, 1.96, 0));
    const geometry = scene(...pieces);
    const walker = walkerFor(geometry, [-1.2, 0, 0]);
    advance(walker, new Vector3(2, 0, 0), 2);
    assert.ok(walker.eye.x < .1, `${lowCeiling ? 'Ceiling' : 'Tall barrier'} bypassed: ${walker.eye.toArray()}`);
    if (lowCeiling) assert.ok(walker.eye.y + .1 < 1.914, 'Capsule head crossed ceiling');
    clearance(geometry, walker.eye);
    walker.dispose(); geometry.dispose();
  }
});

test('walking off an elevated floor falls to virtual ground without hovering', () => {
  const geometry = scene(box(3, 2, 3, 0, 1, 0));
  const walker = walkerFor(geometry, [0, 2, 0]);
  assert.ok(Math.abs(walker.eye.y - 3.7) < .01);
  advance(walker, new Vector3(2, 0, 0), 2.1);
  advance(walker, new Vector3(), 1);
  assert.ok(walker.eye.x > 3);
  assert.ok(Math.abs(walker.eye.y - 1.7) < .01, `Did not land: ${walker.eye.y}`);
  clearance(geometry, walker.eye);
  walker.dispose(); geometry.dispose();
});

test('diagonal corner, invalid updates, and disposal remain stable', () => {
  const geometry = scene(box(.04, 4, 5, 0, 2, -1.5), box(5, 4, .04, -1.5, 2, 0));
  const walker = walkerFor(geometry, [-1, 0, -1]);
  advance(walker, new Vector3(7, 0, 7), .7);
  assert.ok(walker.eye.x <= -.295 && walker.eye.z <= -.295);
  clearance(geometry, walker.eye);
  const previous = walker.eye.clone();
  walker.step(new Vector3(Infinity, NaN, NaN), NaN);
  walker.step(new Vector3(2, 0, 2), -1);
  assert.ok(walker.eye.equals(previous));
  walker.dispose(); walker.dispose();
  walker.step(new Vector3(2, 0, 2), 1);
  assert.ok(walker.eye.equals(previous));
  geometry.dispose();
});

async function loadModel(number) {
  await MeshoptDecoder.ready;
  const buffer = await readFile(new URL(`../public/models/LIFTA_${number}.glb`, import.meta.url));
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.parseAsync(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength), '');
  gltf.scene.updateMatrixWorld(true);
  const pieces = [];
  gltf.scene.traverse(object => {
    if (!object.isMesh) return;
    const input = object.geometry.getAttribute('position');
    const array = new Float32Array(input.count * 3), point = new Vector3();
    // Read normalized quantized components before applying the node transform.
    for (let i = 0; i < input.count; i++) point.fromBufferAttribute(input, i).applyMatrix4(object.matrixWorld).toArray(array, i * 3);
    const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(array, 3));
    if (object.geometry.index) geometry.setIndex(object.geometry.index.clone());
    else geometry.setIndex(Array.from({ length: input.count }, (_, i) => i));
    pieces.push(geometry);
  });
  const geometry = mergeGeometries(pieces);
  pieces.forEach(piece => piece.dispose());
  geometry.computeBoundingBox();
  const center = geometry.boundingBox.getCenter(new Vector3());
  geometry.translate(-center.x, -geometry.boundingBox.min.y, -center.z);
  geometry.computeBoundingBox();
  return geometry;
}

const modelRecords = JSON.parse(await readFile(new URL('../src/data/models.json', import.meta.url), 'utf8'));
const entries = Array.from({ length: 8 }, (_, i) => modelRecords.find(model => model.id === i + 1)?.entry);
for (let number = 1; number <= 8; number++) {
  test(`Lifta ${number}: automatic and surveyed entries fit, walking never enters geometry`, async () => {
    const geometry = await loadModel(number);
    const checkBVH = new MeshBVH(geometry.clone(), { maxLeafTris: 12 });
    for (const entry of [undefined, entries[number - 1]]) {
      const walker = walkerFor(geometry, entry);
      assert.ok(walker.eye.toArray().every(Number.isFinite));
      assert.ok(walker.target.toArray().every(Number.isFinite));
      assert.ok(walker.eye.distanceTo(walker.target) > .5);
      if (entry) {
        assert.ok(Math.abs(walker.eye.x - entry[0]) < .005 && Math.abs(walker.eye.z - entry[2]) < .005, 'Surveyed entry was silently replaced');
        assert.ok(Math.abs(walker.eye.y - 1.7 - entry[1]) < .05, 'Surveyed entry did not reach its intended floor');
      }
      clearance(geometry, walker.eye, checkBVH);
      const direction = walker.target.clone().sub(walker.eye).setY(0).normalize();
      const sideways = new Vector3(-direction.z, 0, direction.x);
      // Walk toward the structure, along the first obstruction, then reverse.
      for (const velocity of [direction.clone().multiplyScalar(2.4), sideways.multiplyScalar(2), direction.clone().multiplyScalar(-2.4)]) {
        for (let frame = 0; frame < 90; frame++) {
          walker.step(velocity, 1 / 45);
          if (frame % 15 === 0) clearance(geometry, walker.eye, checkBVH);
        }
      }
      walker.step(direction.multiplyScalar(120), .15);
      clearance(geometry, walker.eye, checkBVH);
      walker.dispose();
    }
    geometry.dispose();
  });
}
