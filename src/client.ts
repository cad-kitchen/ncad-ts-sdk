/**
 * Hand-crafted client over the ncad HTTP API.
 *
 * Why hand-rolled instead of generated:
 * - JSON-RPC commands are a discriminated union; the codegen surfaces them
 *   as a single `postRpc(body: DomainCommand)` overload, which loses the
 *   ergonomics of `client.makePolyline(...)`.
 * - Type-safe wrappers per command document the API and give Monaco
 *   autocomplete.
 *
 * Generated `paths`/`components.schemas` from `generated.ts` are imported
 * where possible to keep wire types in sync.
 */
import type { components } from './generated.js';

type SchemaOf<T extends keyof components['schemas']> = components['schemas'][T];

export type ObjectKind =
  | 'polyline' | 'region' | 'solid' | 'group'
  | 'block_definition' | 'block_instance'
  // sketch (analytic geometry) kinds:
  | 'point' | 'curve' | 'plane';

/** Strict 3D point tuple used by server wire contracts. */
export type Point3 = [number, number, number];

/** Straight segment used in composite curve creation. */
export type LineSegment = { kind: 'line'; a: Point3; b: Point3 };

/** Circular arc segment through three points used in composite curve creation. */
export type ArcSegment  = { kind: 'arc';  a: Point3; via: Point3; b: Point3 };

/** Segment accepted by `makePolylineSegments`. */
export type PolylineSegment = LineSegment | ArcSegment;

/** Server curve parameter range spec. */
export type CurveRangeSpec =
  | { kind: 'unbounded' }
  | { kind: 'bounded'; start: number; end: number }
  | { kind: 'from'; start: number }
  | { kind: 'to'; end: number };

/** Raw low-level params for `make_curve`. */
export type MakeCurveParams = {
  geometry: Record<string, unknown>;
  range?: CurveRangeSpec;
  plane?: string;
};

/** Raw low-level params for `make_offset`. */
export type MakeOffsetParams = {
  basis: string;
  distance: number;
  join?: 'arc' | 'round' | 'intersection' | 'miter';
};

/** Raw low-level params for `trim_curve`. */
export type TrimCurveParams = {
  basis: string;
  start: number;
  end: number;
};

/** Raw low-level params for `reverse_curve`. */
export type ReverseCurveParams = {
  basis: string;
};

/** Raw low-level params for `move_polyline_point`. */
export type MovePolylinePointParams = {
  basis: string;
  index: number;
  point?: Point3;
  vector?: Point3;
};

/** Raw low-level params for `join`. */
export type JoinParams = {
  items: string[];
  tol?: number;
  continuity?: 'C0' | 'G1';
  angle_tol?: number;
};

/** Analytic edge extracted via `get_analytic_edges`. See backend
 *  `AnalyticEdge` (commands.py / schemas.py). Fields significant per kind:
 *    line   → a, b
 *    arc    → a, b, center, normal, x_dir, radius, u_start, u_end
 *    circle → center, normal, x_dir, radius  (closed loop)
 *    other  → a, b  (fallback for non-line/arc edges, e.g. B-splines)
 *
 *  For arcs:
 *    • normal — axis of the circle (right-hand rule for CCW direction)
 *    • x_dir  — circle's local X axis (origin of parameter u)
 *    • u_start, u_end — parameters in radians measured CCW from x_dir around
 *      normal. Reversed wire orientation is baked in (u_start can be > u_end). */
export interface AnalyticEdge {
  kind: 'line' | 'arc' | 'circle' | 'other';
  a: Point3 | null;
  b: Point3 | null;
  center: Point3 | null;
  normal: Point3 | null;
  x_dir: Point3 | null;
  radius: number | null;
  u_start: number | null;
  u_end: number | null;
}

export interface CurveParamRange {
  start: number | null;
  end: number | null;
  is_bounded: boolean;
}

export interface EntitySegment {
  kind: string;
  a: Point3;
  b: Point3;
  param_range: CurveParamRange;
  center?: Point3;
  normal?: Point3;
  x_dir?: Point3;
  radius?: number;
  u_start?: number | null;
  u_end?: number | null;
}

export type EntityGeometry = Record<string, unknown>;

export interface ObjectCreated {
  id: string;
  kind: ObjectKind;
  closed?: boolean;
  points?: Point3[];
  segments?: EntitySegment[];
  p?: Point3;
  curve_kind?: string;
  param_range?: CurveParamRange;
  geometry?: EntityGeometry;
  origin?: Point3;
  normal?: Point3;
  x_dir?: Point3;
}

export interface ObjectsCreated {
  ids: string[];
  kind: ObjectKind;
}

export interface CurveProjection {
  u: number;
  point: Point3;
  distance: number;
}

export interface ClosestPointsBetweenLinesResult {
  u_a: number;
  u_b: number;
  point_a: Point3;
  point_b: Point3;
  distance: number;
}

export interface ObjectInfo {
  id: string;
  kind: ObjectKind;
  op: string;
  params: Record<string, unknown>;
  inputs: string[];
  dirty: boolean;
}

export type ProjectGraphKind = 'sketch' | 'solid';

export interface ProjectTreeVisual {
  opacity: number;
  color: [number, number, number] | null;
  hidden: boolean;
}

export interface ProjectTreeNode {
  id: string;
  graph: ProjectGraphKind;
  kind: ObjectKind | null;
  op: string;
  params: Record<string, unknown>;
  inputs: string[];
  dirty: boolean;
  visual: ProjectTreeVisual;
  ref: boolean;
  children: ProjectTreeNode[];
}

export interface ProjectTreeGraph {
  graph: ProjectGraphKind;
  nodes: number;
  roots: ProjectTreeNode[];
}

export interface ProjectTree {
  id: string;
  graphs: ProjectTreeGraph[];
}

export interface BBox {
  min: [number, number, number];
  max: [number, number, number];
}

/** Indexed triangle mesh in document units. Triangle indexes are 0-based. */
export interface TriangleMesh {
  points: Point3[];
  triangles: Array<[number, number, number]>;
  normals?: Point3[] | null;
}

export type TriangulateSolidOptions = {
  linearDeflection?: number;
  angularDeflection?: number;
  relative?: boolean;
};

export type Geometry2D =
  | { kind: 'line'; p0: [number, number]; p1: [number, number] }
  | { kind: 'circle'; center: [number, number]; radius: number }
  | {
      kind: 'arc';
      center: [number, number];
      radius: number;
      start_angle: number;
      end_angle: number;
    }
  | {
      kind: 'bezier_path';
      segments: { points: [number, number][] }[];
    };

export interface SectionEdgeJson {
  source: string;
  geometry: Geometry2D;
}

export interface SectionRequest {
  plane: {
    origin: Point3;
    normal: Point3;
    x_axis?: Point3;
  };
  targets: {
    include: string[];
    exclude?: string[];
    kinds?: ObjectKind[];
  };
  depth?: {
    /** `cut` intersects the plane. `projection` projects edges inside a finite front/back depth. */
    mode?: 'cut' | 'projection' | 'slice';
    /** Distance along the section normal included in depth projection. */
    front?: number;
    /** Distance opposite the section normal included in depth projection. */
    back?: number;
    /** Return only visible projected edges after hidden-line removal. */
    hidden_line?: boolean;
  };
}

export interface SectionJson {
  targets: string[];
  plane: {
    origin: [number, number, number];
    normal: [number, number, number];
    x_axis: [number, number, number];
  };
  edges: SectionEdgeJson[];
}

export interface DocumentView {
  id: string;
  objects: string[];
}

export interface DocumentSummary {
  id: string;
  name: string;
  objects: number;
  revision: number;
  updated_at: string;
}

export interface DocumentStatus {
  id: string;
  revision: number;
  updated_at: string;
  objects: number;
}

export interface RpcErrorDetail {
  code: number;
  message: string;
  data?: unknown;
}

export class RpcError extends Error {
  /** Create an error thrown when the server returns a JSON-RPC error payload. */
  constructor(public detail: RpcErrorDetail, public command?: unknown) {
    super(detail.message);
  }
}

// ---------- transport ----------------------------------------------------

const DEFAULT_BASE = '';   // empty -> proxied by Vite to http://localhost:8080

export class NcadClient {
  /** Create an HTTP client. Empty `baseUrl` uses the current origin/proxy. */
  constructor(private baseUrl: string = DEFAULT_BASE) {}

  private async json<T>(path: string, init?: RequestInit): Promise<T> {
    const r = await fetch(this.baseUrl + path, {
      headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
      ...init,
    });
    if (!r.ok) throw new Error(`HTTP ${r.status} ${r.statusText} for ${path}`);
    if (r.status === 204) return undefined as T;
    return (await r.json()) as T;
  }

  // ---------- documents --------------------------------------------------

  /** Create a new empty CAD document on the server. */
  async createDocument(): Promise<DocumentView> {
    return this.json('/api/v1/documents', { method: 'POST' });
  }

  /** List live server-side documents available to remote viewers. */
  async listDocuments(): Promise<DocumentSummary[]> {
    return this.json('/api/v1/documents');
  }

  /** Read revision metadata used by remote viewers for polling. */
  async documentStatus(id: string): Promise<DocumentStatus> {
    return this.json(`/api/v1/documents/${id}/status`);
  }

  /** Clear all objects from an existing document while preserving its id. */
  async clearDocument(id: string): Promise<DocumentView> {
    return this.json(`/api/v1/documents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ clear: true }),
    });
  }

  /** Delete a server-side document. */
  async deleteDocument(id: string): Promise<void> {
    await this.json(`/api/v1/documents/${id}`, { method: 'DELETE' });
  }

  // ---------- json-rpc ---------------------------------------------------

  /** Execute a raw document-scoped JSON-RPC command. */
  async rpc<TResult>(
    docId: string,
    method: string,
    params: Record<string, unknown>,
  ): Promise<TResult> {
    type RpcResp = SchemaOf<'RpcResponse'>;
    const body = { jsonrpc: '2.0', method, params, id: 1 };
    const resp = (await this.json<RpcResp>(
      `/api/v1/documents/${docId}/rpc`,
      { method: 'POST', body: JSON.stringify(body) },
    )) as RpcResp;
    if (resp.error) {
      throw new RpcError(resp.error as RpcErrorDetail, body);
    }
    return resp.result as TResult;
  }

  // ---------- build commands --------------------------------------------

  /** Create an analytic curve through the unified `make_curve` command. */
  makeCurve(docId: string, params: MakeCurveParams): Promise<ObjectCreated> {
    return this.rpc(docId, 'make_curve', params);
  }

  /** Offset an existing curve or composite curve. */
  makeOffset(docId: string, params: MakeOffsetParams): Promise<ObjectCreated> {
    return this.rpc(docId, 'make_offset', params);
  }

  /** Trim a curve/composite curve between two parameters. */
  trimCurve(docId: string, params: TrimCurveParams): Promise<ObjectCreated> {
    return this.rpc(docId, 'trim_curve', params);
  }

  /** Reverse a curve/composite curve parameter direction. */
  reverseCurve(docId: string, params: ReverseCurveParams): Promise<ObjectCreated> {
    return this.rpc(docId, 'reverse_curve', params);
  }

  /** Move one point in a polyline/composite curve by value or vector. */
  movePolylinePoint(docId: string, params: MovePolylinePointParams): Promise<ObjectCreated> {
    return this.rpc(docId, 'move_polyline_point', params);
  }

  /** Join ordered curve-like objects into one composite curve. */
  join(
    docId: string,
    items: string[],
    opts: { tol?: number; continuity?: 'C0' | 'G1'; angleTol?: number } = {},
  ): Promise<ObjectCreated> {
    const params: JoinParams = { items };
    if (opts.tol !== undefined) params.tol = opts.tol;
    if (opts.continuity !== undefined) params.continuity = opts.continuity;
    if (opts.angleTol !== undefined) params.angle_tol = opts.angleTol;
    return this.rpc(docId, 'join', params);
  }

  /** Build a point polyline, optionally closed and attached to a plane. */
  makePolyline(
    docId: string,
    points: Array<[number, number] | [number, number, number]>,
    opts: { closed?: boolean; plane?: string } = {},
  ): Promise<ObjectCreated> {
    return this.rpc(docId, 'make_polyline', {
      points: points.map((p) => Array.from(p)),
      closed: opts.closed ?? false,
      plane: opts.plane,
    });
  }

  /**
   * Build a polyline from typed segments.
   *
   * Each `line` is a straight segment, each `arc` is a circular arc through
   * three points. Adjacent segments must share an endpoint.
   */
  makePolylineSegments(
    docId: string,
    segments: PolylineSegment[],
    opts: { closed?: boolean; plane?: string } = {},
  ): Promise<ObjectCreated> {
    return this.rpc(docId, 'make_polyline', {
      segments,
      closed: opts.closed ?? false,
      plane: opts.plane,
    });
  }

  /** Create a planar region from a closed outer contour and optional holes. */
  makeRegion(docId: string, outer: string, holes: string[] = []): Promise<ObjectCreated> {
    return this.rpc(docId, 'make_region', { outer, holes });
  }

  /** Disc-shaped region from a true OCC circle (analytic, not approximated). */
  makeCircleRegion(
    docId: string,
    center: [number, number, number],
    normal: [number, number, number],
    radius: number,
  ): Promise<ObjectCreated> {
    return this.rpc(docId, 'make_circle_region', { center, normal, radius });
  }

  /** Intersection of two polyline curves (line/arc/ray).
   *  Returns the point, or `null` if curves don't meet within tolerance. */
  intersect(
    docId: string,
    a: string,
    b: string,
    opts: { tolMm?: number } = {},
  ): Promise<[number, number, number] | null> {
    return this.rpc<{ point: [number, number, number] | null }>(
      docId, 'intersect',
      { a, b, tol_mm: opts.tolMm ?? 1e-3 },
    ).then((r) => r.point);
  }

  /** Extrude a planar region by a vector into a solid. */
  extrude(
    docId: string,
    region: string,
    vector: [number, number, number],
  ): Promise<ObjectCreated> {
    return this.rpc(docId, 'extrude', { region, vector });
  }

  // ---------- sketch analytic commands ----------------------------------

  /** Analytic 3D point. */
  makePoint(docId: string, p: [number, number, number]): Promise<ObjectCreated> {
    return this.rpc(docId, 'make_point', { p });
  }

  /** Analytic infinite plane (gp_Pln). */
  makePlane(
    docId: string,
    origin: [number, number, number],
    normal: [number, number, number],
    xDir: [number, number, number],
  ): Promise<ObjectCreated> {
    return this.rpc(docId, 'make_plane', { origin, normal, x_dir: xDir });
  }

  /** Solid cylinder around an arbitrary axis. */
  makeCylinder(
    docId: string,
    axisOrigin: [number, number, number],
    axisDir: [number, number, number],
    radius: number,
    height: number,
  ): Promise<ObjectCreated> {
    return this.rpc(docId, 'make_cylinder', {
      axis_origin: axisOrigin, axis_dir: axisDir, radius, height,
    });
  }

  /** Sample a sketch curve at parameter `u`. */
  sampleCurve(
    docId: string, curve: string, u: number,
  ): Promise<{ point: [number, number, number]; tangent: [number, number, number] | null }> {
    return this.rpc(docId, 'sample_curve', { curve, u });
  }

  /** First-derivative tangent at parameter `u`. */
  tangentAt(
    docId: string, curve: string, u: number, opts: { normalize?: boolean } = {},
  ): Promise<{ point: [number, number, number]; tangent: [number, number, number] | null }> {
    return this.rpc(docId, 'tangent_at', { curve, u, normalize: opts.normalize ?? true });
  }

  /** Project a point onto a curve/polyline and return the nearest parameter. */
  projectPoint(
    docId: string,
    curve: string,
    point: Point3 | string,
  ): Promise<CurveProjection> {
    return this.rpc(docId, 'project_point', { curve, point });
  }

  /** Return nearest points and parameters between two line-like curves. */
  closestPointsBetweenLines(
    docId: string,
    a: string,
    b: string,
  ): Promise<ClosestPointsBetweenLinesResult> {
    return this.rpc(docId, 'closest_points_between_lines', { a, b });
  }

  /** Common tangents between two analytic curves (Newton-Raphson). */
  commonTangent(
    docId: string,
    a: string,
    b: string,
    planeNormal: [number, number, number],
    opts: { startsN?: number; tol?: number } = {},
  ): Promise<{
    solutions: Array<{
      u_a: number; u_b: number;
      point_a: [number, number, number];
      point_b: [number, number, number];
    }>;
  }> {
    return this.rpc(docId, 'common_tangent', {
      a, b, plane_normal: planeNormal,
      starts_n: opts.startsN ?? 7,
      tol: opts.tol ?? 1e-6,
    });
  }

  /**
   * Sweep a region along a spine.
   *
   * `smooth=true` fits a B-spline through the spine points before sweeping.
   * Defaults to false so polyline angles stay sharp.
   */
  sweep(
    docId: string,
    region: string,
    spine: string,
    opts: { smooth?: boolean } = {},
  ): Promise<ObjectCreated> {
    return this.rpc(docId, 'sweep', { region, spine, smooth: opts.smooth ?? false });
  }

  /** Sweep a circular profile along a spine without creating a profile node. */
  sweepCircle(
    docId: string,
    spine: string,
    diameter: number,
    opts: { smooth?: boolean } = {},
  ): Promise<ObjectCreated> {
    return this.rpc(docId, 'sweep_circle', {
      spine,
      diameter,
      smooth: opts.smooth ?? false,
    });
  }

  /** Boolean cut: subtract solid `b` from solid `a`. */
  cut(docId: string, a: string, b: string): Promise<ObjectCreated> {
    return this.rpc(docId, 'cut', { a, b });
  }

  /** Boolean fuse/union of two solids. */
  fuse(docId: string, a: string, b: string): Promise<ObjectCreated> {
    return this.rpc(docId, 'fuse', { a, b });
  }

  /** Boolean fuse/union of many solids, optionally split into connected components. */
  fuseMany(
    docId: string,
    targets: string[],
    opts: { tolerance?: number; splitComponents?: boolean } = {},
  ): Promise<ObjectCreated | ObjectsCreated> {
    const params: Record<string, unknown> = {
      targets,
      split_components: opts.splitComponents ?? false,
    };
    if (opts.tolerance !== undefined) params.tolerance = opts.tolerance;
    return this.rpc(docId, 'fuse_many', params);
  }

  /** Split a shape-like object into connected solid components. */
  explodeComponents(
    docId: string,
    target: string,
    opts: { kind?: 'solid' } = {},
  ): Promise<ObjectsCreated> {
    return this.rpc(docId, 'explode_components', {
      target,
      kind: opts.kind ?? 'solid',
    });
  }

  /** Boolean common/intersection of two solids. */
  common(docId: string, a: string, b: string): Promise<ObjectCreated> {
    return this.rpc(docId, 'common', { a, b });
  }

  /** Group multiple graph nodes under one group object. */
  group(docId: string, members: string[]): Promise<ObjectCreated> {
    return this.rpc(docId, 'group', { members });
  }

  /** Create a reusable block definition from a root object and named anchors. */
  makeBlock(
    docId: string,
    root: string,
    anchors: Record<string, Point3>,
    opts: { insertion?: Point3 } = {},
  ): Promise<ObjectCreated> {
    return this.rpc(docId, 'make_block', {
      root,
      insertion: opts.insertion ?? [0, 0, 0],
      anchors,
    });
  }

  /** Insert a block definition at a point with optional Euler rotation in degrees. */
  insertBlock(
    docId: string,
    definition: string,
    insertion: Point3,
    opts: { rotationDeg?: Point3 } = {},
  ): Promise<ObjectCreated> {
    return this.rpc(docId, 'insert_block', {
      definition,
      insertion,
      rotation_deg: opts.rotationDeg ?? [0, 0, 0],
    });
  }

  /** Resolve a named block anchor in a definition or inserted instance. */
  blockAnchor(docId: string, target: string, name: string): Promise<Point3> {
    return this.rpc<{ point: Point3 }>(docId, 'block_anchor', { target, name })
      .then((r) => r.point);
  }

  /** Extract analytic edges from a built shape (solid/polyline/region/group).
   *  Used by the IFC pipeline: takes a server-side sweep result and exposes
   *  its line/arc/circle edges so the client can write an `IfcCompositeCurve`
   *  + `IfcSweptDiskSolid` representation. */
  getAnalyticEdges(docId: string, target: string): Promise<AnalyticEdge[]> {
    return this.rpc<{ edges: AnalyticEdge[] }>(docId, 'get_analytic_edges', { target })
      .then((r) => r.edges);
  }

  /** Tessellate a solid into a 0-based indexed triangle mesh in document units. */
  triangulateSolid(
    docId: string,
    target: string,
    opts: TriangulateSolidOptions = {},
  ): Promise<TriangleMesh> {
    const params: Record<string, unknown> = { target };
    if (opts.linearDeflection !== undefined) params.linearDeflection = opts.linearDeflection;
    if (opts.angularDeflection !== undefined) params.angularDeflection = opts.angularDeflection;
    if (opts.relative !== undefined) params.relative = opts.relative;
    return this.rpc(docId, 'triangulate_solid', params);
  }

  /** Transform an object by a 4x4 matrix. */
  transform(
    docId: string,
    target: string,
    matrix: number[][],
  ): Promise<ObjectCreated> {
    return this.rpc(docId, 'transform', { target, matrix });
  }

  // ---------- graph ops --------------------------------------------------

  /** Update a graph node's command params and recompute dependents lazily. */
  update(docId: string, target: string, params: Record<string, unknown>): Promise<ObjectCreated> {
    return this.rpc(docId, 'update', { target, params });
  }

  /** Delete a graph node when no other node depends on it. */
  delete(docId: string, target: string): Promise<{ ok: true }> {
    return this.rpc(docId, 'delete', { target });
  }

  /** Set render-only attributes on a node (no recompute, no geometry change).
   *  Any of `opacity` / `color` / `hidden` may be omitted to leave unchanged. */
  setVisual(
    docId: string,
    target: string,
    attrs: { opacity?: number; color?: [number, number, number]; hidden?: boolean },
  ): Promise<{ ok: true }> {
    const params: Record<string, unknown> = { target };
    if (attrs.opacity !== undefined) params.opacity = attrs.opacity;
    if (attrs.color !== undefined) params.color = attrs.color;
    if (attrs.hidden !== undefined) params.hidden = attrs.hidden;
    return this.rpc(docId, 'set_visual', params);
  }

  recompute(docId: string, target?: string): Promise<{ ok: true }> {
    return this.rpc(docId, 'recompute', target ? { target } : {});
  }

  /** Read graph metadata for a node. */
  getNode(docId: string, target: string): Promise<ObjectInfo> {
    return this.rpc(docId, 'get', { target });
  }

  // ---------- queries ----------------------------------------------------

  /** Render the document scene as binary GLB. */
  async sceneGlb(
    docId: string,
    opts: { linear?: number; angular?: number; include?: 'leaves' | 'all' } = {},
  ): Promise<ArrayBuffer> {
    const qs = new URLSearchParams();
    if (opts.linear !== undefined) qs.set('linear', String(opts.linear));
    if (opts.angular !== undefined) qs.set('angular', String(opts.angular));
    if (opts.include !== undefined) qs.set('include', opts.include);
    const path = `/api/v1/documents/${docId}/scene.glb` + (qs.toString() ? `?${qs}` : '');
    const r = await fetch(this.baseUrl + path);
    if (!r.ok) throw new Error(`HTTP ${r.status} for ${path}`);
    return await r.arrayBuffer();
  }

  /** Fetch an axis-aligned bounding box for an object. */
  async bbox(docId: string, objectId: string): Promise<BBox> {
    return this.json(`/api/v1/documents/${docId}/objects/${objectId}/bbox`);
  }

  /** Fetch dependency tree data for all document graphs. */
  async projectTree(docId: string): Promise<ProjectTree> {
    return this.json(`/api/v1/documents/${docId}/tree`);
  }

  /** Run a read-only section query and fetch structured 2D geometry JSON. */
  async sectionJson(docId: string, request: SectionRequest): Promise<SectionJson> {
    return this.json(`/api/v1/documents/${docId}/section.json`, {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  /** Check server health. */
  async health(): Promise<{ status: string }> {
    return this.json('/health');
  }
}
