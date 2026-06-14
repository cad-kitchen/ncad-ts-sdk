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
export declare function add(a: Vec3Input, b: Vec3Input): Vec3;
/** Subtract vector `b` from vector `a` component-wise. */
export declare function sub(a: Vec3Input, b: Vec3Input): Vec3;
/** Multiply a 3D vector by scalar `k`. */
export declare function mul(v: Vec3Input, k: number): Vec3;
/** Alias for {@link mul}. */
export declare const scale: typeof mul;
/** Return the 3D dot product of two vectors. */
export declare function dot(a: Vec3Input, b: Vec3Input): number;
/** Return the right-handed 3D cross product `a x b`. */
export declare function cross(a: Vec3Input, b: Vec3Input): Vec3;
/** Convert degrees to radians. */
export declare function degToRads(value: number): number;
/** Return the same XY coordinates as `p` with a replaced Z coordinate. */
export declare function withZ(p: Vec3Input, z: number): Vec3;
/** Return Euclidean length of a 3D vector. */
export declare function len(v: Vec3Input): number;
/** Normalize a vector; returns `[1, 0, 0]` for near-zero input. */
export declare function unit(v: Vec3Input): Vec3;
/** Normalize a vector and throw when it is near zero. */
export declare function strictUnit(v: Vec3Input, message?: string): Vec3;
/** Return Euclidean distance between two 3D points. */
export declare function distance(a: Vec3Input, b: Vec3Input): number;
/** Rotate a point/vector around the global X axis by radians. */
export declare function rotateX(point: Vec3Input, angleRad: number): Vec3;
/** Rotate a point/vector around the global Y axis by radians. */
export declare function rotateY(point: Vec3Input, angleRad: number): Vec3;
/** Rotate a point/vector around the global Z axis by radians. */
export declare function rotateZ(point: Vec3Input, angleRad: number): Vec3;
/** Apply X, then Y, then Z Euler rotations expressed in degrees. */
export declare function rotateEulerDeg(point: Vec3Input, rotationDeg: Vec3Input): Vec3;
/** Rotate a local point by Euler degrees, then translate it by `insertion`. */
export declare function placePoint(point: Vec3Input, insertion: Vec3Input, rotationDeg: Vec3Input): Vec3;
/** Rotate vector `v` around an arbitrary axis by radians using Rodrigues' formula. */
export declare function rotateAroundAxis(v: Vec3Input, axis: Vec3Input, angleRad: number): Vec3;
/** Return nearest points and parameters for two non-parallel infinite axes. */
export declare function closestPointsBetweenAxes(a: Axis3, b: Axis3): ClosestPointsBetweenAxesResult;
/** Frozen namespace object convenient for playground globals (`math.add`, etc.). */
export declare const math: Readonly<{
    add: typeof add;
    sub: typeof sub;
    mul: typeof mul;
    scale: typeof mul;
    dot: typeof dot;
    cross: typeof cross;
    degToRads: typeof degToRads;
    withZ: typeof withZ;
    len: typeof len;
    unit: typeof unit;
    strictUnit: typeof strictUnit;
    distance: typeof distance;
    rotateX: typeof rotateX;
    rotateY: typeof rotateY;
    rotateZ: typeof rotateZ;
    rotateEulerDeg: typeof rotateEulerDeg;
    placePoint: typeof placePoint;
    rotateAroundAxis: typeof rotateAroundAxis;
    closestPointsBetweenAxes: typeof closestPointsBetweenAxes;
}>;
//# sourceMappingURL=math.d.ts.map