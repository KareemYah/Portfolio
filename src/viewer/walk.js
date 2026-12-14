import {
  Box3, BufferGeometry, DoubleSide, Line3, Ray, Vector3,
} from 'three';
import { MeshBVH } from 'three-mesh-bvh';

// Metres, Y-up. A capsule's lower tip is the feet position.
const RADIUS = .28;
const HEIGHT = 1.8;
const EYE_HEIGHT = 1.7;
const STEP_HEIGHT = .34;
const SKIN = .0015;
const GRAVITY = 20;
const WALKABLE_Y = .62;
const MAX_ADVANCE = RADIUS * .28;
const DOWN = new Vector3(0, -1, 0);

/**
 * Collision-aware walking in baked, indexed, Y-up geometry measured in metres.
 * `velocity` is a desired world-space horizontal velocity in m/s; its Y component
 * is deliberately ignored because gravity owns vertical movement. Input vectors
 * and geometry are not mutated. Long frames are capped at 100ms; pathological
 * velocities are time-capped to 12m per call, then still swept in small substeps.
 */
export function createWalker(geometry, bounds, entry) {
  if (!geometry?.getAttribute('position') || !geometry.index) {
    throw new TypeError('createWalker needs indexed BufferGeometry');
  }
  const position = geometry.getAttribute('position');
  if (position.itemSize !== 3 || position.count < 3 || !bounds?.isBox3 || bounds.isEmpty()) {
    throw new TypeError('createWalker needs non-empty bounds and 3D positions');
  }
  // Share immutable vertex data, but let BVH construction reorder its own index.
  const collider = new BufferGeometry();
  collider.setAttribute('position', position);
  collider.setIndex(geometry.index.clone());
  collider.boundingBox = bounds.clone();
  let bvh = new MeshBVH(collider, { maxLeafTris: 12 });
  let disposed = false;
  const capsule = new Line3();
  const queryBox = new Box3();
  const trianglePoint = new Vector3();
  const capsulePoint = new Vector3();
  const normal = new Vector3();
  const midpoint = new Vector3();
  const previousCenter = new Vector3();
  const ray = new Ray(new Vector3(), DOWN.clone());
  const extent = bounds.getSize(new Vector3());
  const floorRayTop = Math.max(bounds.max.y + 3, HEIGHT + 3);

  function setCapsule(feet) {
    capsule.start.set(feet.x, feet.y + RADIUS, feet.z);
    capsule.end.set(feet.x, feet.y + HEIGHT - RADIUS, feet.z);
    queryBox.makeEmpty().expandByPoint(capsule.start).expandByPoint(capsule.end).expandByScalar(RADIUS + SKIN * 2);
  }

  function clear(feet, tolerance = .002) {
    if (feet.y < -SKIN || !Number.isFinite(feet.lengthSq())) return false;
    setCapsule(feet);
    let blocked = false;
    bvh.shapecast({
      intersectsBounds: box => box.intersectsBox(queryBox),
      intersectsTriangle: triangle => {
        if (triangle.closestPointToSegment(capsule, trianglePoint, capsulePoint) < RADIUS - tolerance) {
          blocked = true;
          return true;
        }
        return false;
      },
    });
    return !blocked;
  }

  function floorLevels(x, z, fromY = floorRayTop, toY = -SKIN) {
    ray.origin.set(x, fromY, z);
    ray.direction.copy(DOWN);
    const hits = bvh.raycast(ray, DoubleSide, 0, Math.max(0, fromY - toY));
    const levels = hits.filter(hit => hit.face.normal.y >= WALKABLE_Y && hit.point.y >= -SKIN)
      .map(hit => Math.max(0, hit.point.y)).sort((a, b) => a - b);
    return levels.filter((y, i) => i === 0 || y - levels[i - 1] > .015);
  }

  function resolve(from, delta) {
    const result = from.clone().add(delta);
    let grounded = false, ceiling = false, collided = false;
    if (result.y < 0) { result.y = 0; grounded = true; }
    previousCenter.copy(from); previousCenter.y += HEIGHT * .5;
    for (let pass = 0; pass < 7; pass++) {
      setCapsule(result);
      let correction = 0;
      bvh.shapecast({
        intersectsBounds: box => box.intersectsBox(queryBox),
        intersectsTriangle: triangle => {
          const distance = triangle.closestPointToSegment(capsule, trianglePoint, capsulePoint);
          if (distance >= RADIUS + SKIN) return false;
          if (distance > 1e-8) normal.subVectors(capsulePoint, trianglePoint).multiplyScalar(1 / distance);
          else {
            triangle.getNormal(normal);
            if (normal.lengthSq() < .5) return false;
            triangle.getMidpoint(midpoint);
            // Both triangle sides collide. At an exact intersection, preserve
            // the side we approached from rather than relying on winding.
            midpoint.subVectors(previousCenter, midpoint);
            if (normal.dot(midpoint) < 0) normal.negate();
          }
          const depth = RADIUS + SKIN - distance;
          capsule.start.addScaledVector(normal, depth);
          capsule.end.addScaledVector(normal, depth);
          result.addScaledVector(normal, depth);
          correction = Math.max(correction, depth);
          collided = true;
          if (normal.y >= WALKABLE_Y) grounded = true;
          if (normal.y < -.4) ceiling = true;
          return false;
        },
      });
      if (result.y < 0) { result.y = 0; grounded = true; }
      if (correction < SKIN * .25) break;
    }
    return { position: result, grounded, ceiling, collided };
  }

  function snapToFloor(feet, drop) {
    // A small support disk lets the feet bridge a stair nosing instead of
    // forcing the capsule's round lower end back off every short riser.
    const probe = RADIUS * .97;
    const levels = [];
    for (const [dx, dz] of [[0, 0], [probe, 0], [-probe, 0], [0, probe], [0, -probe]]) {
      levels.push(...floorLevels(feet.x + dx, feet.z + dz, feet.y + .025, feet.y - drop));
    }
    if (feet.y <= drop) levels.push(0);
    levels.sort((a, b) => b - a);
    for (const level of levels) {
      if (level > feet.y + .008) continue;
      const candidate = feet.clone(); candidate.y = level + SKIN;
      if (clear(candidate)) return candidate;
    }
    return null;
  }

  function tryStep(from, horizontal, ordinary) {
    const direction = horizontal.clone().setY(0).normalize();
    const ahead = from.clone().add(horizontal).addScaledVector(direction, RADIUS * .97);
    const levels = floorLevels(ahead.x, ahead.z, from.y + STEP_HEIGHT + .01, from.y + .015);
    const ordinaryAdvance = ordinary.position.clone().sub(from).dot(direction);
    for (const level of levels) {
      const rise = level + SKIN - from.y;
      if (rise <= .008 || rise > STEP_HEIGHT + SKIN) continue;
      const raised = from.clone();
      const liftSteps = Math.max(1, Math.ceil(rise / MAX_ADVANCE));
      let headroom = true;
      for (let i = 1; i <= liftSteps; i++) {
        raised.y = from.y + rise * i / liftSteps;
        if (!clear(raised)) { headroom = false; break; }
      }
      if (!headroom) continue;
      const trial = resolve(raised, horizontal);
      if (trial.ceiling || !clear(trial.position)) continue;
      const steppedAdvance = trial.position.clone().sub(from).dot(direction);
      if (steppedAdvance > ordinaryAdvance + .0005) {
        trial.grounded = true;
        return trial;
      }
    }
    return null;
  }

  // Derive a useful building footprint from upper geometry rather than a wide
  // topographic plinth. Percentiles ignore distant survey points and railings.
  const xs = [], zs = [];
  const threshold = bounds.min.y + extent.y * .27;
  const stride = Math.max(1, Math.floor(position.count / 16000));
  for (let i = 0; i < position.count; i += stride) {
    if (position.getY(i) > threshold) { xs.push(position.getX(i)); zs.push(position.getZ(i)); }
  }
  xs.sort((a, b) => a - b); zs.sort((a, b) => a - b);
  const quantile = (array, q, fallback) => array.length ? array[Math.floor((array.length - 1) * q)] : fallback;
  const footprint = {
    minX: quantile(xs, .025, bounds.min.x), maxX: quantile(xs, .975, bounds.max.x),
    minZ: quantile(zs, .025, bounds.min.z), maxZ: quantile(zs, .975, bounds.max.z),
  };
  const center = new Vector3((footprint.minX + footprint.maxX) * .5, 0, (footprint.minZ + footprint.maxZ) * .5);

  function placeAt(x, z, desiredY) {
    let levels = floorLevels(x, z);
    // A virtual floor is valid under a suspended ceiling, but not inside a
    // closed topographic solid. From inside such a solid its first upper exit
    // has an upward normal; an overhead ceiling is entered through its underside.
    ray.origin.set(x, HEIGHT * .5, z); ray.direction.set(0, 1, 0);
    const upperHit = bvh.raycastFirst(ray, DoubleSide, 0, floorRayTop);
    ray.direction.copy(DOWN);
    if (!upperHit || upperHit.face.normal.y <= 0) levels.unshift(0);
    if (Number.isFinite(desiredY)) levels.sort((a, b) => Math.abs(a - desiredY) - Math.abs(b - desiredY));
    for (const y of levels) {
      if (!Number.isFinite(desiredY) && y > Math.max(1, extent.y * .65)) continue;
      const feet = new Vector3(x, y + SKIN, z);
      // A capsule resting on a slope has its lower tip slightly above the
      // center ray's surface height. Lift vertically (never sideways) until
      // its round base clears, within the walkable-slope geometric allowance.
      const allowance = RADIUS * (1 / WALKABLE_Y - 1) + SKIN;
      for (let lift = 0; lift <= allowance; lift += .005) {
        feet.y = y + SKIN + lift;
        if (clear(feet)) return feet.clone();
      }
    }
    return null;
  }

  let feet;
  if (Array.isArray(entry) && entry.length === 3 && entry.every(Number.isFinite)) {
    feet = placeAt(entry[0], entry[2], entry[1]);
  }
  if (!feet) {
    let best = null, bestScore = Infinity;
    const halfX = Math.max(.5, (footprint.maxX - footprint.minX) * .5);
    const halfZ = Math.max(.5, (footprint.maxZ - footprint.minZ) * .5);
    for (const margin of [2.8, 1.2, 4.5]) {
      for (let i = 0; i < 16; i++) {
        const angle = i * Math.PI / 8;
        const sx = Math.sin(angle), sz = -Math.cos(angle);
        // Rectangle perimeter, rather than an ellipse cutting building corners.
        const scale = 1 / Math.max(Math.abs(sx), Math.abs(sz));
        const x = center.x + sx * scale * (halfX + margin);
        const z = center.z + sz * scale * (halfZ + margin);
        const candidate = placeAt(x, z);
        if (!candidate) continue;
        ray.origin.copy(candidate).add(new Vector3(0, EYE_HEIGHT, 0));
        const distance = ray.origin.distanceTo(new Vector3(center.x, ray.origin.y, center.z));
        ray.direction.set(center.x - x, 0, center.z - z).normalize();
        const hit = bvh.raycastFirst(ray, DoubleSide, 0, distance);
        ray.direction.copy(DOWN);
        const sightDistance = hit?.distance ?? distance;
        if (sightDistance < RADIUS * 2.8) continue;
        const score = Math.abs(margin - 2.8) + candidate.y * .055 + (1 - Math.cos(angle)) * .7 + (hit ? 0 : 1.5);
        if (score < bestScore) { bestScore = score; best = candidate; }
      }
    }
    feet = best;
  }
  if (!feet) {
    // Outside the complete mesh there is always an unobstructed virtual ground.
    feet = new Vector3(bounds.max.x + 2, SKIN, bounds.max.z + 2);
  }
  const eye = feet.clone().add(new Vector3(0, EYE_HEIGHT, 0));
  const target = new Vector3(center.x, eye.y + Math.min(.6, extent.y * .035), center.z);
  let verticalVelocity = 0;
  let grounded = !!snapToFloor(feet, .04);
  const horizontal = new Vector3();
  const movement = new Vector3();

  function step(velocity, dtSeconds) {
    if (disposed || !Number.isFinite(dtSeconds) || dtSeconds <= 0) return;
    const vx = Number.isFinite(velocity?.x) ? velocity.x : 0;
    const vz = Number.isFinite(velocity?.z) ? velocity.z : 0;
    const speed = Math.hypot(vx, vz);
    const dt = Math.min(dtSeconds, .1, 12 / Math.max(speed, .001));
    const count = Math.max(1, Math.ceil(dt * 120), Math.ceil(speed * dt / MAX_ADVANCE));
    const slice = dt / count;
    horizontal.set(vx * slice, 0, vz * slice);
    for (let i = 0; i < count; i++) {
      const wasGrounded = grounded;
      verticalVelocity = Math.max(-32, verticalVelocity - GRAVITY * slice);
      movement.copy(horizontal).setY(verticalVelocity * slice);
      const old = feet.clone();
      let result = resolve(old, movement);
      const intended = horizontal.length();
      if (wasGrounded && intended > 1e-7 && !result.ceiling) {
        const advance = result.position.clone().sub(old).dot(horizontal) / intended;
        if (advance < intended - .0005) result = tryStep(old, horizontal, result) || result;
      }
      if (!clear(result.position, .008)) {
        // A pathological corner must not teleport the capsule through a wall.
        feet.copy(old); grounded = wasGrounded; verticalVelocity = 0; continue;
      }
      feet.copy(result.position); grounded = result.grounded;
      if ((grounded && verticalVelocity < 0) || (result.ceiling && verticalVelocity > 0)) verticalVelocity = 0;
      if (wasGrounded && !grounded && verticalVelocity <= 0) {
        const snapped = snapToFloor(feet, STEP_HEIGHT + .015);
        if (snapped) { feet.copy(snapped); grounded = true; verticalVelocity = 0; }
      }
    }
    eye.copy(feet); eye.y += EYE_HEIGHT;
  }

  return {
    eye, target, step,
    dispose() {
      if (disposed) return;
      disposed = true;
      bvh = null;
      collider.dispose();
    },
  };
}
