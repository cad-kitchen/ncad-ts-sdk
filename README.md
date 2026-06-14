# @ncad/sdk

Reusable TypeScript SDK for the ncad server.

This package is extracted into the standalone `ncad-ts-sdk` repository. It can
be consumed directly from GitHub until it is published to npm:

```json
{
  "dependencies": {
    "@ncad/sdk": "github:your-org/ncad-ts-sdk#v0.0.1-aplha"
  }
}
```

The SDK has two layers:

- `NcadClient` is the low-level typed HTTP/RPC client.
- `NcadDocument` and object handles are the high-level API intended for
  playground scripts.

Generated OpenAPI wire types live in `src/generated.ts`.

## Import

```ts
import {
  NcadClient,
  NcadDocument,
  type Point3,
  math,
} from '@ncad/sdk';
```

In the example client, `document`, `client`, `doc`, `math`, and `log` are
already available as globals in script files.

## Core Types

```ts
type Point3 = [number, number, number];
type NcadId = string | { id: string };
type Matrix4Input = number[][];
```

Object handles wrap server object ids:

- `PointHandle`
- `CurveHandle`
- `CompositeCurveHandle` (server kind `polyline`)
- `PlaneHandle`
- `RegionHandle`
- `SolidHandle`
- `GroupHandle`
- `BlockDefinitionHandle`
- `BlockInstanceHandle`

Every handle has:

```ts
handle.id;
handle.kind;
await handle.setVisual({ color: [0, 0, 0], opacity: 0.5, hidden: false });
await handle.delete();
await handle.getNode();
await handle.bbox();
await handle.transform(matrix);
await handle.translate([10, 0, 0]);
```

## Document Lifecycle

Low-level:

```ts
const client = new NcadClient(); // empty base URL uses current origin/proxy
const view = await client.createDocument();
const document = new NcadDocument(client, view.id);
```

Inside playground scripts you normally start from the global `document`.

## Sketch Geometry

### Points And Planes

```ts
const p = await document.point([0, 0, 0]);
const plane = await document.plane([0, 0, 0], [0, 0, 1], [1, 0, 0]);
```

Aliases:

- `document.addPoint(point)`
- `document.addPlane(origin, normal, xDir)`

### Curves

All curve helpers map to the unified server `make_curve` command.

```ts
const line = await document.line([0, 0, 0], [1, 0, 0]);
const ray = await document.ray([0, 0, 0], [1, 0, 0]);
const segment = await document.segment([0, 0, 0], [100, 0, 0]);

const circle = await document.circle([0, 0, 0], [0, 0, 1], 50);
const arc = await document.arc([0, 0, 0], [0, 0, 1], 50, 0, Math.PI);
const arc2 = await document.arcThrough([0, 0, 0], [20, 20, 0], [40, 0, 0]);

const ellipse = await document.ellipse(
  [0, 0, 0],
  [0, 0, 1],
  [1, 0, 0],
  80,
  40,
);

const ellipseArc = await document.ellipseArc(
  [0, 0, 0],
  [0, 0, 1],
  [1, 0, 0],
  80,
  40,
  0,
  Math.PI,
);

const spline = await document.bspline(points, { continuity: 'C1' });
const bezier = await document.bezier([
  [0, 0, 0],
  [30, 0, 0],
  [30, 40, 10],
  [60, 40, 10],
]);

const chain = await document.bezierChain([
  [[0, 0, 0], [20, 0, 0], [40, 10, 0], [60, 10, 0]],
  [[60, 10, 0], [80, 10, 0], [100, 30, 5], [120, 30, 5]],
]);
```

Lower-level form:

```ts
const c = await document.addCurve({
  geometry: {
    kind: 'circle',
    center: [0, 0, 0],
    normal: [0, 0, 1],
    radius: 50,
  },
  range: { kind: 'bounded', start: 0, end: Math.PI },
});
```

`CurveRange`:

- `{ kind: 'unbounded' }`
- `{ kind: 'bounded', start, end }`
- `{ kind: 'from', start }`
- `{ kind: 'to', end }`

For line/ray/segment and collinear composites, pass `{ plane }` when an
operation such as offset needs an explicit sketch plane.

## Curve Operations

Available on `CurveHandle`:

```ts
await curve.sampleAt(u);          // { point, tangent }
await curve.pointAt(u);           // Point3
await curve.tangentAt(u);         // Point3 | null
await curve.tangentSampleAt(u);   // { point, tangent }

await curve.parameterAt(point);
await curve.projectPoint(point);

await curve.tangentLineAt(u);
await curve.tangentRayAt(u);
await curve.tangentSegmentAt(u, 20);

await curve.offset(10, { join: 'arc' });
await curve.trim(start, end);
await curve.trimBetween(pointA, pointB);
await curve.reverse();

await curve.intersect(other);
await curve.intersections(other);
await curve.commonTangents(other, [0, 0, 1]);
await curve.closestPointsToLine(other);

await curve.pipe(10, { keepAxis: true });
await curve.sweepCircle(10);
```

Document-level equivalents:

```ts
await document.offset(curve, 10);
await document.trim(curve, start, end);
await document.trimBetween(curve, pointA, pointB);
await document.reverse(curve);
await document.closestPointsBetweenLines(a, b);
```

## Composite Curves

Composite curves are ordered bounded curves. The server kind is `polyline`,
but the SDK exposes them as `CompositeCurveHandle`.

Create from points:

```ts
const contour = await document.polyline(points, { closed: true, plane });
```

Create from line/arc segments:

```ts
const path = await document.composite([
  { kind: 'line', a: [0, 0, 0], b: [100, 0, 0] },
  { kind: 'arc', a: [100, 0, 0], via: [120, 20, 0], b: [100, 40, 0] },
]);
```

Join existing curves:

```ts
const joined = await document.join([a, b, c], {
  continuity: 'G1',
  angleTol: 1e-4,
});
```

Available on `CompositeCurveHandle`:

```ts
await composite.sampleAt(u);
await composite.pointAt(u);
await composite.tangentAt(u);
await composite.parameterAt(point);
await composite.projectPoint(point);

await composite.trim(start, end);
await composite.trimBetween(pointA, pointB, { direction: 'forward' });
await composite.reverse();
await composite.offset(10);

await composite.setPoint(index, point);
await composite.translatePoint(index, vector);

await composite.region();
await composite.analyticEdges();
await composite.pipe(10, { keepAxis: true });
```

Negative point indices are accepted where the server supports them; `-1`
means the last point.

## Path Builder

`PathBuilder` is a fluent way to assemble composite curves:

```ts
const axis = await document.path()
  .startAt([0, 0, 0])
  .lineTo([100, 0, 0])
  .arcTo([100, 40, 0], { via: [120, 20, 0] })
  .build({ continuity: 'C0' });
```

Methods:

- `add(item)` / `addCurve(item)`
- `startAt(point)` / `startPoint(point)`
- `lineTo(point)` / `addLine(point)`
- `arcTo(point, { via })` / `addArc(point, { via })`
- `trim(curve, start, end)` / `arcOn(curve, start, end)`
- `follow(curve, startPointOrId, endPointOrId, opts)`
- `trimBetween(curve, startPointOrId, endPointOrId, opts)`
- `tangentSegment(curve, u, length)`
- `liftEnd(vector, { hideSource })`
- `smoothLiftEnd(vector, { hideSource, sampleCount })` - lifts the previous path gradually across its full length
- `build(joinOptions)`

## Regions And Solids

```ts
const region = await document.region(closedContour, [hole1, hole2]);
const disk = await document.circleRegion([0, 0, 0], [0, 0, 1], 20);

const boxLike = await region.extrude([0, 0, 100]);
const swept = await region.sweep(spine);

const pipe = await spine.pipe(10, { keepAxis: true });
const cylinder = await document.cylinder([0, 0, 0], [0, 0, 1], 20, 100);

const cut = await a.cut(b);
const fused = await a.fuse(b);
const normalized = await document.fuseMany([a, b, c], { tolerance: 0.01 });
const components = await document.fuseMany([a, b, c], {
  tolerance: 0.01,
  splitComponents: true,
});
const exploded = await normalized.explodeComponents();
const common = await a.common(b);
```

`fuseMany` uses OpenCascade boolean fuse over the supplied solids. The
optional `tolerance` is passed to OCC boolean/healing setup in document units;
it is not an application-level wall/door/opening heuristic. With
`splitComponents: true`, disconnected fused solids are returned as separate
`SolidHandle`s.

Document-level equivalents:

```ts
await document.extrude(region, [0, 0, 100]);
await document.sweep(region, spine);
await document.sweepCircle(spine, 10, { keepAxis: true });
await document.pipe(spine, 10);
await document.cut(a, b);
await document.fuse(a, b);
await document.fuseMany([a, b, c]);
await document.explodeComponents(normalized);
await document.common(a, b);
```

## Blocks, Groups, Sections

```ts
const group = await document.group([a, b, c]);

const definition = await document.block(root, {
  origin: [0, 0, 0],
});

const instance = await definition.insert([100, 0, 0], {
  rotationDeg: [0, 0, 90],
});

const anchor = await instance.anchor('origin');

const section = await document.section(solid, [0, 0, 50], [0, 0, 1]);

const filteredSection = await document.section({
  targets: {
    include: [group],
    kinds: ['solid', 'group'],
  },
  plane: {
    origin: [0, 0, 50],
    normal: [0, 0, 1],
    xAxis: [1, 0, 0],
  },
});

const sectionWithDepth = await document.section({
  targets: { include: [solid] },
  plane: {
    origin: [0, 0, 0],
    normal: [0, 0, 1],
  },
  depth: {
    mode: 'projection',
    front: 500,
    back: 100,
    hiddenLine: true,
  },
});
```

Sections are read-only query results (`SectionJson`), not graph objects.
They contain the section plane and 2D edges tagged by source object id. A
plain section returns the exact plane intersection (`Cut`). With
`depth.mode: 'projection'`, the server projects target edges inside the finite
front/back depth onto the section plane. `hiddenLine: true` switches that
projection to OCC HLR visible edges.

## Graph And Query API

```ts
await document.setVisual(target, { hidden: true });
await document.delete(target);
await document.recompute();

const node = await document.getNode(target);
const bbox = await document.bbox(target);
const edges = await document.getAnalyticEdges(target);
const sectionJson = await document.sectionJson({
  targets: { include: [solid] },
  plane: { origin: [0, 0, 50], normal: [0, 0, 1] },
});
```

Low-level client queries:

```ts
await client.health();
await client.projectTree(document.id);
await client.sceneGlb(document.id, { include: 'leaves' });
await client.sectionJson(document.id, {
  targets: { include: [solid.id] },
  plane: { origin: [0, 0, 50], normal: [0, 0, 1] },
});
```

## Math Helpers

`math` is a frozen namespace exported from `src/math.ts` and injected into
playground scripts.

```ts
const p = math.add([1, 2, 3], [10, 0, 0]);
const v = math.unit([3, 4, 0]);
const a = math.degToRads(90);
const rotated = math.rotateZ([1, 0, 0], a);
```

Functions:

- `add(a, b)`, `sub(a, b)`, `mul(v, k)`, `scale(v, k)`
- `dot(a, b)`, `cross(a, b)`
- `len(v)`, `unit(v)`, `strictUnit(v)`
- `distance(a, b)`, `withZ(p, z)`
- `degToRads(value)`
- `rotateX(point, angleRad)`, `rotateY(point, angleRad)`, `rotateZ(point, angleRad)`
- `rotateEulerDeg(point, rotationDeg)`
- `placePoint(point, insertion, rotationDeg)`
- `rotateAroundAxis(v, axis, angleRad)`
- `closestPointsBetweenAxes(a, b)`

## Low-Level Client

Use `NcadClient` directly when you need the raw command surface:

```ts
const client = new NcadClient();
const doc = await client.createDocument();

const created = await client.makeCurve(doc.id, {
  geometry: {
    kind: 'circle',
    center: [0, 0, 0],
    normal: [0, 0, 1],
    radius: 50,
  },
});

await client.setVisual(doc.id, created.id, { color: [0, 0, 0] });
```

The raw client exposes document lifecycle, build commands, control commands,
and HTTP queries. Normal scripts should prefer `NcadDocument` because it
returns typed handles and hides document ids.
