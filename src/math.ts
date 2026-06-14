/** A strict 3D vector/point tuple used by SDK helpers. */
export type Vec3 = [number, number, number];

/** Readonly or mutable 3D-like input accepted by math helpers. */
export type Vec3Input = readonly [number, number, number] | readonly number[];

/** Infinite 3D axis represented by an origin and direction. */
export type Axis3 = {
  origin: Vec3Input;
  direction: Vec3Input;
};

/** Nearest-point solution for two non-parallel infinite axes. */
export type ClosestPointsBetweenAxesResult = {
  uA: number;
  uB: number;
  onA: Vec3;
  onB: Vec3;
  distance: number;
};

/** Add two 3D vectors component-wise. */
export function add(a: Vec3Input, b: Vec3Input): Vec3 {
  const aa = vec3(a);
  const bb = vec3(b);
  return [aa[0] + bb[0], aa[1] + bb[1], aa[2] + bb[2]];
}

/** Subtract vector `b` from vector `a` component-wise. */
export function sub(a: Vec3Input, b: Vec3Input): Vec3 {
  const aa = vec3(a);
  const bb = vec3(b);
  return [aa[0] - bb[0], aa[1] - bb[1], aa[2] - bb[2]];
}

/** Multiply a 3D vector by scalar `k`. */
export function mul(v: Vec3Input, k: number): Vec3 {
  const vv = vec3(v);
  return [vv[0] * k, vv[1] * k, vv[2] * k];
}

/** Alias for {@link mul}. */
export const scale = mul;

/** Return the 3D dot product of two vectors. */
export function dot(a: Vec3Input, b: Vec3Input): number {
  const aa = vec3(a);
  const bb = vec3(b);
  return aa[0] * bb[0] + aa[1] * bb[1] + aa[2] * bb[2];
}

/** Return the right-handed 3D cross product `a x b`. */
export function cross(a: Vec3Input, b: Vec3Input): Vec3 {
  const aa = vec3(a);
  const bb = vec3(b);
  return [
    aa[1] * bb[2] - aa[2] * bb[1],
    aa[2] * bb[0] - aa[0] * bb[2],
    aa[0] * bb[1] - aa[1] * bb[0],
  ];
}

/** Convert degrees to radians. */
export function degToRads(value: number): number {
  return value * Math.PI / 180;
}

/** Return the same XY coordinates as `p` with a replaced Z coordinate. */
export function withZ(p: Vec3Input, z: number): Vec3 {
  const pp = vec3(p);
  return [pp[0], pp[1], z];
}

/** Return Euclidean length of a 3D vector. */
export function len(v: Vec3Input): number {
  const vv = vec3(v);
  return Math.hypot(vv[0], vv[1], vv[2]);
}

/** Normalize a vector; returns `[1, 0, 0]` for near-zero input. */
export function unit(v: Vec3Input): Vec3 {
  const vv = vec3(v);
  const length = len(vv);
  return length > 1e-9
    ? [vv[0] / length, vv[1] / length, vv[2] / length]
    : [1, 0, 0];
}

/** Normalize a vector and throw when it is near zero. */
export function strictUnit(v: Vec3Input, message = 'zero-length vector'): Vec3 {
  if (len(v) < 1e-9) throw new Error(message);
  return unit(v);
}

/** Return Euclidean distance between two 3D points. */
export function distance(a: Vec3Input, b: Vec3Input): number {
  return len(sub(a, b));
}

/** Rotate a point/vector around the global X axis by radians. */
export function rotateX(point: Vec3Input, angleRad: number): Vec3 {
  const [x, y, z] = vec3(point);
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  return [x, y * c - z * s, y * s + z * c];
}

/** Rotate a point/vector around the global Y axis by radians. */
export function rotateY(point: Vec3Input, angleRad: number): Vec3 {
  const [x, y, z] = vec3(point);
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  return [x * c + z * s, y, -x * s + z * c];
}

/** Rotate a point/vector around the global Z axis by radians. */
export function rotateZ(point: Vec3Input, angleRad: number): Vec3 {
  const [x, y, z] = vec3(point);
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  return [x * c - y * s, x * s + y * c, z];
}

/** Apply X, then Y, then Z Euler rotations expressed in degrees. */
export function rotateEulerDeg(point: Vec3Input, rotationDeg: Vec3Input): Vec3 {
  const [rx, ry, rz] = vec3(rotationDeg);
  return rotateZ(
    rotateY(
      rotateX(point, degToRads(rx)),
      degToRads(ry),
    ),
    degToRads(rz),
  );
}

/** Rotate a local point by Euler degrees, then translate it by `insertion`. */
export function placePoint(point: Vec3Input, insertion: Vec3Input, rotationDeg: Vec3Input): Vec3 {
  return add(rotateEulerDeg(point, rotationDeg), insertion);
}

/** Rotate vector `v` around an arbitrary axis by radians using Rodrigues' formula. */
export function rotateAroundAxis(v: Vec3Input, axis: Vec3Input, angleRad: number): Vec3 {
  const k = unit(axis);
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  return add(
    add(mul(v, c), mul(cross(k, v), s)),
    mul(k, dot(k, v) * (1 - c)),
  );
}

/** Return nearest points and parameters for two non-parallel infinite axes. */
export function closestPointsBetweenAxes(a: Axis3, b: Axis3): ClosestPointsBetweenAxesResult {
  const p1 = vec3(a.origin);
  const d1 = strictUnit(a.direction);
  const p2 = vec3(b.origin);
  const d2 = strictUnit(b.direction);
  const w0 = sub(p1, p2);
  const bb = dot(d1, d2);
  const d = dot(d1, w0);
  const e = dot(d2, w0);
  const denom = 1 - bb * bb;
  if (Math.abs(denom) < 1e-9) {
    throw new Error('axes are parallel');
  }

  const uA = (bb * e - d) / denom;
  const uB = (e - bb * d) / denom;
  const onA = add(p1, mul(d1, uA));
  const onB = add(p2, mul(d2, uB));
  return {
    uA,
    uB,
    onA,
    onB,
    distance: len(sub(onA, onB)),
  };
}

/** Frozen namespace object convenient for playground globals (`math.add`, etc.). */
export const math = Object.freeze({
  add,
  sub,
  mul,
  scale,
  dot,
  cross,
  degToRads,
  withZ,
  len,
  unit,
  strictUnit,
  distance,
  rotateX,
  rotateY,
  rotateZ,
  rotateEulerDeg,
  placePoint,
  rotateAroundAxis,
  closestPointsBetweenAxes,
});

function vec3(value: Vec3Input): Vec3 {
  if (value.length !== 3) {
    throw new Error(`expected [x, y, z], got ${value.length} values`);
  }
  return [Number(value[0]), Number(value[1]), Number(value[2])];
}
