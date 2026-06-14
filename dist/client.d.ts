export type ObjectKind = 'polyline' | 'region' | 'solid' | 'group' | 'block_definition' | 'block_instance' | 'point' | 'curve' | 'plane';
/** Strict 3D point tuple used by server wire contracts. */
export type Point3 = [number, number, number];
/** Straight segment used in composite curve creation. */
export type LineSegment = {
    kind: 'line';
    a: Point3;
    b: Point3;
};
/** Circular arc segment through three points used in composite curve creation. */
export type ArcSegment = {
    kind: 'arc';
    a: Point3;
    via: Point3;
    b: Point3;
};
/** Segment accepted by `makePolylineSegments`. */
export type PolylineSegment = LineSegment | ArcSegment;
/** Server curve parameter range spec. */
export type CurveRangeSpec = {
    kind: 'unbounded';
} | {
    kind: 'bounded';
    start: number;
    end: number;
} | {
    kind: 'from';
    start: number;
} | {
    kind: 'to';
    end: number;
};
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
export type Geometry2D = {
    kind: 'line';
    p0: [number, number];
    p1: [number, number];
} | {
    kind: 'circle';
    center: [number, number];
    radius: number;
} | {
    kind: 'arc';
    center: [number, number];
    radius: number;
    start_angle: number;
    end_angle: number;
} | {
    kind: 'bezier_path';
    segments: {
        points: [number, number][];
    }[];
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
export declare class RpcError extends Error {
    detail: RpcErrorDetail;
    command?: unknown | undefined;
    /** Create an error thrown when the server returns a JSON-RPC error payload. */
    constructor(detail: RpcErrorDetail, command?: unknown | undefined);
}
export declare class NcadClient {
    private baseUrl;
    /** Create an HTTP client. Empty `baseUrl` uses the current origin/proxy. */
    constructor(baseUrl?: string);
    private json;
    /** Create a new empty CAD document on the server. */
    createDocument(): Promise<DocumentView>;
    /** List live server-side documents available to remote viewers. */
    listDocuments(): Promise<DocumentSummary[]>;
    /** Read revision metadata used by remote viewers for polling. */
    documentStatus(id: string): Promise<DocumentStatus>;
    /** Clear all objects from an existing document while preserving its id. */
    clearDocument(id: string): Promise<DocumentView>;
    /** Delete a server-side document. */
    deleteDocument(id: string): Promise<void>;
    /** Execute a raw document-scoped JSON-RPC command. */
    rpc<TResult>(docId: string, method: string, params: Record<string, unknown>): Promise<TResult>;
    /** Create an analytic curve through the unified `make_curve` command. */
    makeCurve(docId: string, params: MakeCurveParams): Promise<ObjectCreated>;
    /** Offset an existing curve or composite curve. */
    makeOffset(docId: string, params: MakeOffsetParams): Promise<ObjectCreated>;
    /** Trim a curve/composite curve between two parameters. */
    trimCurve(docId: string, params: TrimCurveParams): Promise<ObjectCreated>;
    /** Reverse a curve/composite curve parameter direction. */
    reverseCurve(docId: string, params: ReverseCurveParams): Promise<ObjectCreated>;
    /** Move one point in a polyline/composite curve by value or vector. */
    movePolylinePoint(docId: string, params: MovePolylinePointParams): Promise<ObjectCreated>;
    /** Join ordered curve-like objects into one composite curve. */
    join(docId: string, items: string[], opts?: {
        tol?: number;
        continuity?: 'C0' | 'G1';
        angleTol?: number;
    }): Promise<ObjectCreated>;
    /** Build a point polyline, optionally closed and attached to a plane. */
    makePolyline(docId: string, points: Array<[number, number] | [number, number, number]>, opts?: {
        closed?: boolean;
        plane?: string;
    }): Promise<ObjectCreated>;
    /**
     * Build a polyline from typed segments.
     *
     * Each `line` is a straight segment, each `arc` is a circular arc through
     * three points. Adjacent segments must share an endpoint.
     */
    makePolylineSegments(docId: string, segments: PolylineSegment[], opts?: {
        closed?: boolean;
        plane?: string;
    }): Promise<ObjectCreated>;
    /** Create a planar region from a closed outer contour and optional holes. */
    makeRegion(docId: string, outer: string, holes?: string[]): Promise<ObjectCreated>;
    /** Disc-shaped region from a true OCC circle (analytic, not approximated). */
    makeCircleRegion(docId: string, center: [number, number, number], normal: [number, number, number], radius: number): Promise<ObjectCreated>;
    /** Intersection of two polyline curves (line/arc/ray).
     *  Returns the point, or `null` if curves don't meet within tolerance. */
    intersect(docId: string, a: string, b: string, opts?: {
        tolMm?: number;
    }): Promise<[number, number, number] | null>;
    /** Extrude a planar region by a vector into a solid. */
    extrude(docId: string, region: string, vector: [number, number, number]): Promise<ObjectCreated>;
    /** Analytic 3D point. */
    makePoint(docId: string, p: [number, number, number]): Promise<ObjectCreated>;
    /** Analytic infinite plane (gp_Pln). */
    makePlane(docId: string, origin: [number, number, number], normal: [number, number, number], xDir: [number, number, number]): Promise<ObjectCreated>;
    /** Solid cylinder around an arbitrary axis. */
    makeCylinder(docId: string, axisOrigin: [number, number, number], axisDir: [number, number, number], radius: number, height: number): Promise<ObjectCreated>;
    /** Sample a sketch curve at parameter `u`. */
    sampleCurve(docId: string, curve: string, u: number): Promise<{
        point: [number, number, number];
        tangent: [number, number, number] | null;
    }>;
    /** First-derivative tangent at parameter `u`. */
    tangentAt(docId: string, curve: string, u: number, opts?: {
        normalize?: boolean;
    }): Promise<{
        point: [number, number, number];
        tangent: [number, number, number] | null;
    }>;
    /** Project a point onto a curve/polyline and return the nearest parameter. */
    projectPoint(docId: string, curve: string, point: Point3 | string): Promise<CurveProjection>;
    /** Return nearest points and parameters between two line-like curves. */
    closestPointsBetweenLines(docId: string, a: string, b: string): Promise<ClosestPointsBetweenLinesResult>;
    /** Common tangents between two analytic curves (Newton-Raphson). */
    commonTangent(docId: string, a: string, b: string, planeNormal: [number, number, number], opts?: {
        startsN?: number;
        tol?: number;
    }): Promise<{
        solutions: Array<{
            u_a: number;
            u_b: number;
            point_a: [number, number, number];
            point_b: [number, number, number];
        }>;
    }>;
    /**
     * Sweep a region along a spine.
     *
     * `smooth=true` fits a B-spline through the spine points before sweeping.
     * Defaults to false so polyline angles stay sharp.
     */
    sweep(docId: string, region: string, spine: string, opts?: {
        smooth?: boolean;
    }): Promise<ObjectCreated>;
    /** Sweep a circular profile along a spine without creating a profile node. */
    sweepCircle(docId: string, spine: string, diameter: number, opts?: {
        smooth?: boolean;
    }): Promise<ObjectCreated>;
    /** Boolean cut: subtract solid `b` from solid `a`. */
    cut(docId: string, a: string, b: string): Promise<ObjectCreated>;
    /** Boolean fuse/union of two solids. */
    fuse(docId: string, a: string, b: string): Promise<ObjectCreated>;
    /** Boolean fuse/union of many solids, optionally split into connected components. */
    fuseMany(docId: string, targets: string[], opts?: {
        tolerance?: number;
        splitComponents?: boolean;
    }): Promise<ObjectCreated | ObjectsCreated>;
    /** Split a shape-like object into connected solid components. */
    explodeComponents(docId: string, target: string, opts?: {
        kind?: 'solid';
    }): Promise<ObjectsCreated>;
    /** Boolean common/intersection of two solids. */
    common(docId: string, a: string, b: string): Promise<ObjectCreated>;
    /** Group multiple graph nodes under one group object. */
    group(docId: string, members: string[]): Promise<ObjectCreated>;
    /** Create a reusable block definition from a root object and named anchors. */
    makeBlock(docId: string, root: string, anchors: Record<string, Point3>, opts?: {
        insertion?: Point3;
    }): Promise<ObjectCreated>;
    /** Insert a block definition at a point with optional Euler rotation in degrees. */
    insertBlock(docId: string, definition: string, insertion: Point3, opts?: {
        rotationDeg?: Point3;
    }): Promise<ObjectCreated>;
    /** Resolve a named block anchor in a definition or inserted instance. */
    blockAnchor(docId: string, target: string, name: string): Promise<Point3>;
    /** Extract analytic edges from a built shape (solid/polyline/region/group).
     *  Used by the IFC pipeline: takes a server-side sweep result and exposes
     *  its line/arc/circle edges so the client can write an `IfcCompositeCurve`
     *  + `IfcSweptDiskSolid` representation. */
    getAnalyticEdges(docId: string, target: string): Promise<AnalyticEdge[]>;
    /** Tessellate a solid into a 0-based indexed triangle mesh in document units. */
    triangulateSolid(docId: string, target: string, opts?: TriangulateSolidOptions): Promise<TriangleMesh>;
    /** Transform an object by a 4x4 matrix. */
    transform(docId: string, target: string, matrix: number[][]): Promise<ObjectCreated>;
    /** Update a graph node's command params and recompute dependents lazily. */
    update(docId: string, target: string, params: Record<string, unknown>): Promise<ObjectCreated>;
    /** Delete a graph node when no other node depends on it. */
    delete(docId: string, target: string): Promise<{
        ok: true;
    }>;
    /** Set render-only attributes on a node (no recompute, no geometry change).
     *  Any of `opacity` / `color` / `hidden` may be omitted to leave unchanged. */
    setVisual(docId: string, target: string, attrs: {
        opacity?: number;
        color?: [number, number, number];
        hidden?: boolean;
    }): Promise<{
        ok: true;
    }>;
    recompute(docId: string, target?: string): Promise<{
        ok: true;
    }>;
    /** Read graph metadata for a node. */
    getNode(docId: string, target: string): Promise<ObjectInfo>;
    /** Render the document scene as binary GLB. */
    sceneGlb(docId: string, opts?: {
        linear?: number;
        angular?: number;
        include?: 'leaves' | 'all';
    }): Promise<ArrayBuffer>;
    /** Fetch an axis-aligned bounding box for an object. */
    bbox(docId: string, objectId: string): Promise<BBox>;
    /** Fetch dependency tree data for all document graphs. */
    projectTree(docId: string): Promise<ProjectTree>;
    /** Run a read-only section query and fetch structured 2D geometry JSON. */
    sectionJson(docId: string, request: SectionRequest): Promise<SectionJson>;
    /** Check server health. */
    health(): Promise<{
        status: string;
    }>;
}
//# sourceMappingURL=client.d.ts.map