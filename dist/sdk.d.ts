import { NcadClient, type AnalyticEdge, type BBox, type ClosestPointsBetweenLinesResult, type CurveProjection, type ObjectCreated, type ObjectInfo, type ObjectKind, type Point3, type PolylineSegment, type SectionJson, type TriangleMesh, type TriangulateSolidOptions } from './client.js';
/** Object id accepted either as a raw string or as an SDK handle-like object. */
export type NcadId = string | {
    id: string;
};
/** 4x4 transformation matrix in row-major form. */
export type Matrix4Input = number[][];
type HandleForKind<K extends ObjectKind> = K extends 'point' ? PointHandle : K extends 'curve' ? CurveHandle : K extends 'polyline' ? CompositeCurveHandle : K extends 'plane' ? PlaneHandle : K extends 'region' ? RegionHandle : K extends 'solid' ? SolidHandle : K extends 'group' ? GroupHandle : K extends 'block_definition' ? BlockDefinitionHandle : K extends 'block_instance' ? BlockInstanceHandle : NcadObjectHandle<K>;
export type CurveSample = {
    point: Point3;
    tangent: Point3 | null;
};
export type { CurveProjection };
export type { ClosestPointsBetweenLinesResult };
export type { TriangleMesh, TriangulateSolidOptions };
export type CommonTangentResult = {
    solutions: Array<{
        u_a: number;
        u_b: number;
        point_a: Point3;
        point_b: Point3;
    }>;
};
/** Render-only visual attributes. Omitted fields keep their current value. */
export type VisualAttrs = {
    opacity?: number;
    color?: Point3;
    hidden?: boolean;
};
/** Options for interpolated B-spline creation. */
export type BsplineOptions = {
    continuity?: 'C0' | 'C1' | 'C2';
    degreeMin?: number;
    degreeMax?: number;
    tol3d?: number;
    plane?: NcadId;
};
/** Options for planar offset operations. */
export type OffsetOptions = {
    join?: 'arc' | 'round' | 'intersection' | 'miter';
};
/** Optional sketch plane for geometry that cannot infer one by itself. */
export type CurvePlaneOptions = {
    plane?: NcadId;
};
/** Direction choice when trimming between projected points. */
export type TrimBetweenOptions = {
    direction?: 'forward' | 'reverse';
};
/** Options for sweeping a circular profile along a spine. */
export type SweepCircleOptions = {
    keepAxis?: boolean;
    smooth?: boolean;
};
export type FuseManyOptions = {
    tolerance?: number;
    splitComponents?: boolean;
};
/** Plane, target filters, and optional front/back depth for a read-only section query. */
export type SectionSpec = {
    plane: {
        origin: Point3;
        normal: Point3;
        xAxis?: Point3;
    };
    targets: {
        include: NcadId[];
        exclude?: NcadId[];
        kinds?: ObjectKind[];
    };
    depth?: {
        /** `cut` returns the plane intersection. `projection` projects edges inside a finite front/back depth. */
        mode?: 'cut' | 'projection' | 'slice';
        /** Distance along the section normal included in depth projection. */
        front?: number;
        /** Distance opposite the section normal included in depth projection. */
        back?: number;
        /** Return only visible projected edges after hidden-line removal. */
        hiddenLine?: boolean;
    };
};
/** Options used when joining curves into one composite curve. */
export type JoinOptions = {
    tol?: number;
    continuity?: 'C0' | 'G1';
    angleTol?: number;
};
/** Arc segment options for {@link PathBuilder.arcTo}. */
export type PathArcOptions = {
    via: Point3;
};
/** Options for {@link PathBuilder.liftEnd}. */
export type PathLiftOptions = {
    hideSource?: boolean;
};
/** Options for {@link PathBuilder.smoothLiftEnd}. */
export type PathSmoothLiftOptions = PathLiftOptions & {
    /** Number of samples used to rebuild the lifted path. Defaults from path segment count. */
    sampleCount?: number;
    /** @deprecated smoothLiftEnd now distributes lift over the whole previous path. */
    transitionLength?: number;
    /** @deprecated smoothLiftEnd now distributes lift over the whole previous path. */
    handleLength?: number;
    /** @deprecated smoothLiftEnd now distributes lift over the whole previous path. */
    handleScale?: number;
    /** Max projection distance when resolving the current endpoint on the source curve. */
    endpointTolerance?: number;
};
/** Parameter range applied to analytic curve geometry. */
export type CurveRange = {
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
/** Unified analytic curve creation spec accepted by {@link NcadDocument.addCurve}. */
export type CurveSpec = {
    geometry: {
        kind: 'line';
        origin: Point3;
        direction: Point3;
    };
    range?: CurveRange;
    plane?: NcadId;
} | {
    geometry: {
        kind: 'circle';
        center: Point3;
        normal: Point3;
        xDir?: Point3;
        radius: number;
    };
    range?: CurveRange;
    plane?: NcadId;
} | {
    geometry: {
        kind: 'arcThrough';
        a: Point3;
        via: Point3;
        b: Point3;
    };
    plane?: NcadId;
} | {
    geometry: {
        kind: 'ellipse';
        center: Point3;
        normal: Point3;
        xDir: Point3;
        majorRadius: number;
        minorRadius: number;
    };
    range?: CurveRange;
    plane?: NcadId;
} | {
    geometry: {
        kind: 'bspline';
        points: Point3[];
    };
    options?: BsplineOptions;
    plane?: NcadId;
} | {
    geometry: {
        kind: 'bezier';
        poles: Point3[];
    };
    plane?: NcadId;
} | {
    geometry: {
        kind: 'bezierChain';
        segments: Point3[][];
    };
    plane?: NcadId;
};
/** High-level document facade used by playground scripts. */
export declare class NcadDocument {
    readonly client: NcadClient;
    readonly id: string;
    /** Wrap an existing server document id with an SDK document handle. */
    constructor(client: NcadClient, id: string);
    /** Create an analytic point. Alias: {@link point}. */
    addPoint(p: Point3): Promise<PointHandle>;
    /** Create an analytic point. */
    point(p: Point3): Promise<PointHandle>;
    /** Create any supported analytic curve through the unified server `make_curve` command. */
    addCurve(spec: CurveSpec): Promise<CurveHandle>;
    addCurve(kind: 'line', origin: Point3, direction: Point3, options?: CurvePlaneOptions): Promise<CurveHandle>;
    addCurve(kind: 'ray', origin: Point3, direction: Point3, options?: CurvePlaneOptions): Promise<CurveHandle>;
    addCurve(kind: 'segment', a: Point3, b: Point3, options?: CurvePlaneOptions): Promise<CurveHandle>;
    addCurve(kind: 'circle', center: Point3, normal: Point3, radius: number): Promise<CurveHandle>;
    addCurve(kind: 'arc', center: Point3, normal: Point3, radius: number, start: number, end: number): Promise<CurveHandle>;
    addCurve(kind: 'arcThrough', a: Point3, via: Point3, b: Point3, options?: CurvePlaneOptions): Promise<CurveHandle>;
    addCurve(kind: 'ellipse', center: Point3, normal: Point3, xDir: Point3, majorRadius: number, minorRadius: number): Promise<CurveHandle>;
    addCurve(kind: 'ellipseArc', center: Point3, normal: Point3, xDir: Point3, majorRadius: number, minorRadius: number, start: number, end: number): Promise<CurveHandle>;
    addCurve(kind: 'bspline', points: Point3[], options?: BsplineOptions): Promise<CurveHandle>;
    addCurve(kind: 'bezier', poles: Point3[], options?: CurvePlaneOptions): Promise<CurveHandle>;
    addCurve(kind: 'bezierChain', segments: Point3[][], options?: CurvePlaneOptions): Promise<CurveHandle>;
    /** Create an unbounded analytic line. */
    line(origin: Point3, direction: Point3, options?: CurvePlaneOptions): Promise<CurveHandle>;
    /** Create a ray: a line bounded from parameter 0 toward `direction`. */
    ray(origin: Point3, direction: Point3, options?: CurvePlaneOptions): Promise<CurveHandle>;
    /** Create a bounded line segment between two points. */
    segment(a: Point3, b: Point3, options?: CurvePlaneOptions): Promise<CurveHandle>;
    /** Create a full analytic circle. */
    circle(center: Point3, normal: Point3, radius: number): Promise<CurveHandle>;
    /** Create a circular arc on a circle parameterized in radians. */
    arc(center: Point3, normal: Point3, radius: number, start: number, end: number): Promise<CurveHandle>;
    /** Create a circular arc through three points. */
    arcThrough(a: Point3, via: Point3, b: Point3, options?: CurvePlaneOptions): Promise<CurveHandle>;
    /** Create a full analytic ellipse. */
    ellipse(center: Point3, normal: Point3, xDir: Point3, majorRadius: number, minorRadius: number): Promise<CurveHandle>;
    /** Create an ellipse arc parameterized in radians. */
    ellipseArc(center: Point3, normal: Point3, xDir: Point3, majorRadius: number, minorRadius: number, start: number, end: number): Promise<CurveHandle>;
    /** Interpolate a B-spline through points. */
    bspline(points: Point3[], options?: BsplineOptions): Promise<CurveHandle>;
    /** Create an exact Bezier curve from control poles. */
    bezier(poles: Point3[], options?: CurvePlaneOptions): Promise<CurveHandle>;
    /** Create a single B-spline curve by concatenating connected Bezier segments. */
    bezierChain(segments: Point3[][], options?: CurvePlaneOptions): Promise<CurveHandle>;
    /** Start a declarative composite path builder. */
    path(): PathBuilder;
    /** Offset a curve or composite curve by distance in its sketch plane. */
    offset(basis: CurveHandle, distance: number, options?: OffsetOptions): Promise<CurveHandle>;
    offset(basis: CompositeCurveHandle, distance: number, options?: OffsetOptions): Promise<CompositeCurveHandle>;
    offset(basis: NcadId, distance: number, options?: OffsetOptions): Promise<CurveHandle | CompositeCurveHandle>;
    /** Trim a curve or composite curve between two native parameters. */
    trim(basis: CurveHandle, start: number, end: number): Promise<CurveHandle>;
    trim(basis: CompositeCurveHandle, start: number, end: number): Promise<CompositeCurveHandle>;
    trim(basis: NcadId, start: number, end: number): Promise<CurveHandle | CompositeCurveHandle>;
    /** Reverse a curve or composite curve direction. */
    reverse(basis: CurveHandle): Promise<CurveHandle>;
    reverse(basis: CompositeCurveHandle): Promise<CompositeCurveHandle>;
    reverse(basis: NcadId): Promise<CurveHandle | CompositeCurveHandle>;
    /** Project two points onto a curve and trim between their nearest parameters. */
    trimBetween(basis: CurveHandle, start: Point3 | NcadId, end: Point3 | NcadId, opts?: TrimBetweenOptions): Promise<CurveHandle>;
    trimBetween(basis: CompositeCurveHandle, start: Point3 | NcadId, end: Point3 | NcadId, opts?: TrimBetweenOptions): Promise<CompositeCurveHandle>;
    private parameterAt;
    /** Replace a composite curve point by index. Negative index means from the end. */
    setPolylinePoint(basis: NcadId, index: number, point: Point3): Promise<CompositeCurveHandle>;
    /** Translate one composite curve point by index. Negative index means from the end. */
    translatePolylinePoint(basis: NcadId, index: number, vector: Point3): Promise<CompositeCurveHandle>;
    /** Create a composite curve from vertices. */
    polyline(points: Point3[], opts?: {
        closed?: boolean;
        plane?: NcadId;
    }): Promise<CompositeCurveHandle>;
    /** Create a composite curve from line/arc segments. */
    composite(segments: PolylineSegment[], opts?: {
        closed?: boolean;
        plane?: NcadId;
    }): Promise<CompositeCurveHandle>;
    /** Join existing curve-like items into one composite curve. */
    join(items: NcadId[], opts?: JoinOptions): Promise<CompositeCurveHandle>;
    /** Create an analytic plane. Alias: {@link plane}. */
    addPlane(origin: Point3, normal: Point3, xDir: Point3): Promise<PlaneHandle>;
    /** Create an analytic plane. */
    plane(origin: Point3, normal: Point3, xDir: Point3): Promise<PlaneHandle>;
    /** Create a circular planar region directly from center, normal, and radius. */
    circleRegion(center: Point3, normal: Point3, radius: number): Promise<RegionHandle>;
    /** Create a planar region from a closed outer contour and optional holes. */
    region(outer: NcadId, holes?: NcadId[]): Promise<RegionHandle>;
    /** Extrude a region by a vector into a solid. */
    extrude(region: NcadId, vector: Point3): Promise<SolidHandle>;
    /** Sweep a region along a spine curve. */
    sweep(region: NcadId, spine: NcadId, opts?: {
        smooth?: boolean;
    }): Promise<SolidHandle>;
    /** Sweep a circular profile along a spine. Alias: {@link pipe}. */
    sweepCircle(spine: NcadId, diameter: number, opts?: SweepCircleOptions): Promise<SolidHandle>;
    /** Sweep a circular profile along a spine. */
    pipe(spine: NcadId, diameter: number, opts?: SweepCircleOptions): Promise<SolidHandle>;
    /** Return nearest points between two line-like curves. */
    closestPointsBetweenLines(a: NcadId, b: NcadId): Promise<ClosestPointsBetweenLinesResult>;
    /** Create a solid cylinder around an arbitrary axis. */
    cylinder(axisOrigin: Point3, axisDir: Point3, radius: number, height: number): Promise<SolidHandle>;
    /** Boolean cut: subtract `b` from `a`. */
    cut(a: NcadId, b: NcadId): Promise<SolidHandle>;
    /** Boolean fuse/union of two solids. */
    fuse(a: NcadId, b: NcadId): Promise<SolidHandle>;
    fuseMany(targets: NcadId[], opts: FuseManyOptions & {
        splitComponents: true;
    }): Promise<SolidHandle[]>;
    fuseMany(targets: NcadId[], opts?: FuseManyOptions): Promise<SolidHandle | SolidHandle[]>;
    /** Split a shape-like object into connected solid components. */
    explodeComponents(target: NcadId, opts?: {
        kind?: 'solid';
    }): Promise<SolidHandle[]>;
    /** Boolean common/intersection of two solids. */
    common(a: NcadId, b: NcadId): Promise<SolidHandle>;
    /** Group graph nodes under one group object. */
    group(members: NcadId[]): Promise<GroupHandle>;
    /** Create a block definition from a root object and named anchors. */
    block(root: NcadId, anchors: Record<string, Point3>, opts?: {
        insertion?: Point3;
    }): Promise<BlockDefinitionHandle>;
    /** Create a block definition from a root object and named anchors. */
    makeBlock(root: NcadId, anchors: Record<string, Point3>, opts?: {
        insertion?: Point3;
    }): Promise<BlockDefinitionHandle>;
    /** Insert a block definition into the document. */
    insertBlock(definition: NcadId, insertion: Point3, opts?: {
        rotationDeg?: Point3;
    }): Promise<BlockInstanceHandle>;
    /** Resolve a named block anchor point in a definition or instance. */
    blockAnchor(target: NcadId, name: string): Promise<Point3>;
    /** Run a read-only section query against one or more targets. */
    section(spec: SectionSpec): Promise<SectionJson>;
    section(target: NcadId | NcadId[], origin: Point3, normal: Point3, xAxis?: Point3): Promise<SectionJson>;
    /** Transform an object by a 4x4 matrix. */
    transform<T extends NcadObjectHandle>(target: T, matrix: Matrix4Input): Promise<HandleForKind<T['kind']>>;
    transform(target: NcadId, matrix: Matrix4Input): Promise<NcadObjectHandle>;
    /** Translate an object by a vector. */
    translate<T extends NcadObjectHandle>(target: T, vector: Point3): Promise<HandleForKind<T['kind']>>;
    translate(target: NcadId, vector: Point3): Promise<NcadObjectHandle>;
    /** Convert a raw creation response to a typed handle. */
    handle(created: ObjectCreated): NcadObjectHandle;
    /** Create a generic object handle for an existing id. */
    object(id: string, kind?: ObjectKind): NcadObjectHandle;
    /** Create a curve handle for an existing id. */
    curve(id: string): CurveHandle;
    /** Set render-only visual attributes on an object. */
    setVisual(target: NcadId, attrs: VisualAttrs): Promise<{
        ok: true;
    }>;
    /** Delete an object from the document graph. */
    delete(target: NcadId): Promise<{
        ok: true;
    }>;
    /** Recompute the full document or one target subtree. */
    recompute(target?: NcadId): Promise<{
        ok: true;
    }>;
    /** Read graph metadata for an object. */
    getNode(target: NcadId): Promise<ObjectInfo>;
    /** Fetch an object's axis-aligned bounding box. */
    bbox(target: NcadId): Promise<BBox>;
    /** Alias for `section(spec)` when the caller wants JSON explicitly. */
    sectionJson(spec: SectionSpec): Promise<SectionJson>;
    /** Extract analytic edges from a shape-like object. */
    getAnalyticEdges(target: NcadId): Promise<AnalyticEdge[]>;
    /** Tessellate a solid into a 0-based indexed triangle mesh in document units. */
    triangulate(target: NcadId, opts?: TriangulateSolidOptions): Promise<TriangleMesh>;
    private addCurveFromKind;
    private addCurveFromSpec;
}
type PathCurveHandle = CurveHandle | CompositeCurveHandle;
/** Fluent builder for composite curves made of existing curves and segments. */
export declare class PathBuilder {
    private readonly document;
    private readonly steps;
    /** Create a builder bound to one document. Prefer `document.path()`. */
    constructor(document: NcadDocument);
    /** Add an existing curve or composite curve to the path. */
    add(item: NcadId): this;
    /** Add an existing curve or composite curve to the path. */
    addCurve(item: NcadId): this;
    /** Set the current point for following `lineTo`/`arcTo` steps. */
    startAt(point: Point3): this;
    /** Set the current point for following `addLine`/`addArc` steps. */
    startPoint(point: Point3): this;
    /** Add a line segment from the current point to `point`. */
    lineTo(point: Point3): this;
    /** Add a line segment from the current point to `point`. */
    addLine(point: Point3): this;
    /** Add a circular arc from the current point to `point` through `opts.via`. */
    arcTo(point: Point3, opts: PathArcOptions): this;
    /** Add a circular arc from the current point to `point` through `opts.via`. */
    addArc(point: Point3, opts: PathArcOptions): this;
    /** Add a trimmed copy of `curve` between native parameters. */
    trim(curve: PathCurveHandle, start: number, end: number): this;
    /** Add a trimmed arc/curve copy between native parameters. */
    arcOn(curve: PathCurveHandle, start: number, end: number): this;
    /** Add the portion of `curve` between points/ids projected onto it. */
    follow(curve: PathCurveHandle, start: Point3 | NcadId, end: Point3 | NcadId, opts?: TrimBetweenOptions): this;
    /** Add the portion of `curve` between points/ids projected onto it. */
    trimBetween(curve: PathCurveHandle, start: Point3 | NcadId, end: Point3 | NcadId, opts?: TrimBetweenOptions): this;
    /** Add a line segment tangent to `curve` at parameter `u`. */
    tangentSegment(curve: PathCurveHandle, u: number, length: number): this;
    /** Translate the last composite curve endpoint by `vector`. */
    liftEnd(vector: Point3, opts?: PathLiftOptions): this;
    /** Rebuild the previous composite so its end is lifted by `vector` across the whole path. */
    smoothLiftEnd(vector: Point3, opts?: PathSmoothLiftOptions): this;
    /** Build and join all path steps into one composite curve. */
    build(opts?: JoinOptions): Promise<CompositeCurveHandle>;
}
/** Base handle for an existing document object. */
export declare class NcadObjectHandle<K extends ObjectKind = ObjectKind> {
    readonly document: NcadDocument;
    readonly id: string;
    readonly kind: K;
    /** Create a handle for an existing object id. */
    constructor(document: NcadDocument, id: string, kind: K);
    /** Set render-only visual attributes. */
    setVisual(attrs: VisualAttrs): Promise<{
        ok: true;
    }>;
    /** Delete this object from its document graph. */
    delete(): Promise<{
        ok: true;
    }>;
    /** Read graph metadata for this object. */
    getNode(): Promise<ObjectInfo>;
    /** Fetch this object's axis-aligned bounding box. */
    bbox(): Promise<BBox>;
    /** Transform this object by a 4x4 matrix. */
    transform(matrix: Matrix4Input): Promise<HandleForKind<K>>;
    /** Translate this object by a vector. */
    translate(vector: Point3): Promise<HandleForKind<K>>;
    /** Return the object id. */
    toString(): string;
}
/** Handle for an analytic point object. */
export declare class PointHandle extends NcadObjectHandle<'point'> {
    /** Create a point handle for an existing point id. */
    constructor(document: NcadDocument, id: string);
}
/** Handle for an analytic curve object. */
export declare class CurveHandle extends NcadObjectHandle<'curve'> {
    /** Create a curve handle for an existing curve id. */
    constructor(document: NcadDocument, id: string);
    /** Sample point and optional tangent at native parameter `u`. */
    sampleAt(u: number): Promise<CurveSample>;
    /** Sample only the point at native parameter `u`. */
    pointAt(u: number): Promise<Point3>;
    /** Sample normalized tangent at native parameter `u`. */
    tangentAt(u: number, opts?: {
        normalize?: boolean;
    }): Promise<Point3 | null>;
    /** Sample point and tangent at native parameter `u`. */
    tangentSampleAt(u: number, opts?: {
        normalize?: boolean;
    }): Promise<CurveSample>;
    /** Create an unbounded tangent line at parameter `u`. */
    tangentLineAt(u: number): Promise<CurveHandle>;
    /** Create a tangent ray at parameter `u`. */
    tangentRayAt(u: number): Promise<CurveHandle>;
    /** Create a bounded tangent segment at parameter `u`. */
    tangentSegmentAt(u: number, length: number): Promise<CurveHandle>;
    /** Project a point or point object onto this curve. */
    projectPoint(point: Point3 | NcadId): Promise<CurveProjection>;
    /** Project a point or point object and return the nearest parameter. */
    parameterAt(point: Point3 | NcadId): Promise<number>;
    /** Offset this curve in its sketch plane. */
    offset(distance: number, options?: OffsetOptions): Promise<CurveHandle>;
    /** Trim this curve between two native parameters. */
    trim(start: number, end: number): Promise<CurveHandle>;
    /** Reverse this curve's parameter direction. */
    reverse(): Promise<CurveHandle>;
    /** Trim this curve between two projected points or point ids. */
    trimBetween(start: Point3 | NcadId, end: Point3 | NcadId, opts?: TrimBetweenOptions): Promise<CurveHandle>;
    /** Return one intersection point with another curve-like object, if any. */
    intersect(other: NcadId, opts?: {
        tolMm?: number;
    }): Promise<Point3 | null>;
    /** Return intersection points with another curve-like object. */
    intersections(other: NcadId, opts?: {
        tolMm?: number;
    }): Promise<Point3[]>;
    /** Find common tangents between this curve and another curve. */
    commonTangents(other: NcadId, planeNormal: Point3, opts?: {
        startsN?: number;
        tol?: number;
    }): Promise<CommonTangentResult>;
    /** Return nearest points between this line-like curve and another one. */
    closestPointsToLine(other: NcadId): Promise<ClosestPointsBetweenLinesResult>;
    /** Sweep a circular profile along this curve. Alias: {@link pipe}. */
    sweepCircle(diameter: number, opts?: SweepCircleOptions): Promise<SolidHandle>;
    /** Sweep a circular profile along this curve. */
    pipe(diameter: number, opts?: SweepCircleOptions): Promise<SolidHandle>;
}
/** Handle for a composite curve object backed by server kind `polyline`. */
export declare class CompositeCurveHandle extends NcadObjectHandle<'polyline'> {
    /** Create a composite curve handle for an existing polyline id. */
    constructor(document: NcadDocument, id: string);
    /** Project a point or point object onto this composite curve. */
    projectPoint(point: Point3 | NcadId): Promise<CurveProjection>;
    /** Sample point and optional tangent at composite parameter `u`. */
    sampleAt(u: number): Promise<CurveSample>;
    /** Sample only the point at composite parameter `u`. */
    pointAt(u: number): Promise<Point3>;
    /** Sample normalized tangent at composite parameter `u`. */
    tangentAt(u: number, opts?: {
        normalize?: boolean;
    }): Promise<Point3 | null>;
    /** Sample point and tangent at composite parameter `u`. */
    tangentSampleAt(u: number, opts?: {
        normalize?: boolean;
    }): Promise<CurveSample>;
    /** Create an unbounded tangent line at parameter `u`. */
    tangentLineAt(u: number): Promise<CurveHandle>;
    /** Create a tangent ray at parameter `u`. */
    tangentRayAt(u: number): Promise<CurveHandle>;
    /** Create a bounded tangent segment at parameter `u`. */
    tangentSegmentAt(u: number, length: number): Promise<CurveHandle>;
    /** Project a point or point object and return the nearest parameter. */
    parameterAt(point: Point3 | NcadId): Promise<number>;
    /** Trim this composite curve between two native parameters. */
    trim(start: number, end: number): Promise<CompositeCurveHandle>;
    /** Reverse this composite curve's direction. */
    reverse(): Promise<CompositeCurveHandle>;
    /** Trim this composite curve between two projected points or point ids. */
    trimBetween(start: Point3 | NcadId, end: Point3 | NcadId, opts?: TrimBetweenOptions): Promise<CompositeCurveHandle>;
    /** Replace a vertex/control point by index. Negative index means from the end. */
    setPoint(index: number, point: Point3): Promise<CompositeCurveHandle>;
    /** Translate a vertex/control point by index. Negative index means from the end. */
    translatePoint(index: number, vector: Point3): Promise<CompositeCurveHandle>;
    /** Offset this composite curve in its sketch plane. */
    offset(distance: number, options?: OffsetOptions): Promise<CompositeCurveHandle>;
    /** Create a planar region from this closed composite curve. */
    region(holes?: NcadId[]): Promise<RegionHandle>;
    /** Extract analytic line/arc/circle edges from this composite curve. */
    analyticEdges(): Promise<AnalyticEdge[]>;
    /** Sweep a circular profile along this composite curve. Alias: {@link pipe}. */
    sweepCircle(diameter: number, opts?: SweepCircleOptions): Promise<SolidHandle>;
    /** Sweep a circular profile along this composite curve. */
    pipe(diameter: number, opts?: SweepCircleOptions): Promise<SolidHandle>;
}
/** Handle for an analytic plane object. */
export declare class PlaneHandle extends NcadObjectHandle<'plane'> {
    /** Create a plane handle for an existing plane id. */
    constructor(document: NcadDocument, id: string);
}
/** Handle for a planar region object. */
export declare class RegionHandle extends NcadObjectHandle<'region'> {
    /** Create a region handle for an existing region id. */
    constructor(document: NcadDocument, id: string);
    /** Extrude this region by a vector into a solid. */
    extrude(vector: Point3): Promise<SolidHandle>;
    /** Sweep this region along a spine curve. */
    sweep(spine: NcadId, opts?: {
        smooth?: boolean;
    }): Promise<SolidHandle>;
}
/** Handle for a solid object. */
export declare class SolidHandle extends NcadObjectHandle<'solid'> {
    /** Create a solid handle for an existing solid id. */
    constructor(document: NcadDocument, id: string);
    /** Boolean cut: subtract `other` from this solid. */
    cut(other: NcadId): Promise<SolidHandle>;
    /** Boolean fuse/union with another solid. */
    fuse(other: NcadId): Promise<SolidHandle>;
    /** Boolean fuse/union this solid with several other solids. */
    fuseMany(others: NcadId[], opts: FuseManyOptions & {
        splitComponents: true;
    }): Promise<SolidHandle[]>;
    fuseMany(others: NcadId[], opts?: FuseManyOptions): Promise<SolidHandle | SolidHandle[]>;
    /** Split this solid or compound solid into connected solid components. */
    explodeComponents(opts?: {
        kind?: 'solid';
    }): Promise<SolidHandle[]>;
    /** Boolean common/intersection with another solid. */
    common(other: NcadId): Promise<SolidHandle>;
    /** Tessellate this solid into a 0-based indexed triangle mesh in document units. */
    triangulate(opts?: TriangulateSolidOptions): Promise<TriangleMesh>;
}
/** Handle for a group object. */
export declare class GroupHandle extends NcadObjectHandle<'group'> {
    /** Create a group handle for an existing group id. */
    constructor(document: NcadDocument, id: string);
}
/** Handle for a reusable block definition. */
export declare class BlockDefinitionHandle extends NcadObjectHandle<'block_definition'> {
    /** Create a block definition handle for an existing definition id. */
    constructor(document: NcadDocument, id: string);
    /** Insert this block definition into the document. */
    insert(insertion: Point3, opts?: {
        rotationDeg?: Point3;
    }): Promise<BlockInstanceHandle>;
}
/** Handle for an inserted block instance. */
export declare class BlockInstanceHandle extends NcadObjectHandle<'block_instance'> {
    /** Create a block instance handle for an existing instance id. */
    constructor(document: NcadDocument, id: string);
    /** Resolve a named anchor point on this block instance. */
    anchor(name: string): Promise<Point3>;
}
/** Return a raw object id from either an id string or SDK handle-like object. */
export declare function idOf(value: NcadId): string;
//# sourceMappingURL=sdk.d.ts.map