import {
  NcadClient,
  type AnalyticEdge,
  type BBox,
  type ClosestPointsBetweenLinesResult,
  type CurveProjection,
  type MakeCurveParams,
  type MakeOffsetParams,
  type MovePolylinePointParams,
  type ObjectCreated,
  type ObjectsCreated,
  type ObjectInfo,
  type ObjectKind,
  type Point3,
  type PolylineSegment,
  type ReverseCurveParams,
  type SectionJson,
  type SectionRequest as WireSectionRequest,
  type TriangleMesh,
  type TriangulateSolidOptions,
  type TrimCurveParams,
} from './client.js';

/** Object id accepted either as a raw string or as an SDK handle-like object. */
export type NcadId = string | { id: string };

/** 4x4 transformation matrix in row-major form. */
export type Matrix4Input = number[][];

type HandleForKind<K extends ObjectKind> =
  K extends 'point' ? PointHandle
    : K extends 'curve' ? CurveHandle
      : K extends 'polyline' ? CompositeCurveHandle
        : K extends 'plane' ? PlaneHandle
          : K extends 'region' ? RegionHandle
              : K extends 'solid' ? SolidHandle
                : K extends 'group' ? GroupHandle
                  : K extends 'block_definition' ? BlockDefinitionHandle
                    : K extends 'block_instance' ? BlockInstanceHandle
                      : NcadObjectHandle<K>;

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
export type CurveRange =
  | { kind: 'unbounded' }
  | { kind: 'bounded'; start: number; end: number }
  | { kind: 'from'; start: number }
  | { kind: 'to'; end: number };

/** Unified analytic curve creation spec accepted by {@link NcadDocument.addCurve}. */
export type CurveSpec =
  | {
      geometry: { kind: 'line'; origin: Point3; direction: Point3 };
      range?: CurveRange;
      plane?: NcadId;
    }
  | {
      geometry: {
        kind: 'circle';
        center: Point3;
        normal: Point3;
        xDir?: Point3;
        radius: number;
      };
      range?: CurveRange;
      plane?: NcadId;
    }
  | {
      geometry: { kind: 'arcThrough'; a: Point3; via: Point3; b: Point3 };
      plane?: NcadId;
    }
  | {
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
    }
  | {
      geometry: { kind: 'bspline'; points: Point3[] };
      options?: BsplineOptions;
      plane?: NcadId;
    }
  | {
      geometry: { kind: 'bezier'; poles: Point3[] };
      plane?: NcadId;
    }
  | {
      geometry: { kind: 'bezierChain'; segments: Point3[][] };
      plane?: NcadId;
    };

/** High-level document facade used by playground scripts. */
export class NcadDocument {
  /** Wrap an existing server document id with an SDK document handle. */
  constructor(
    public readonly client: NcadClient,
    public readonly id: string,
  ) {}

  /** Create an analytic point. Alias: {@link point}. */
  async addPoint(p: Point3): Promise<PointHandle> {
    const created = await this.client.makePoint(this.id, point3(p));
    return new PointHandle(this, created.id);
  }

  /** Create an analytic point. */
  point(p: Point3): Promise<PointHandle> {
    return this.addPoint(p);
  }

  /** Create any supported analytic curve through the unified server `make_curve` command. */
  addCurve(spec: CurveSpec): Promise<CurveHandle>;
  addCurve(kind: 'line', origin: Point3, direction: Point3, options?: CurvePlaneOptions): Promise<CurveHandle>;
  addCurve(kind: 'ray', origin: Point3, direction: Point3, options?: CurvePlaneOptions): Promise<CurveHandle>;
  addCurve(kind: 'segment', a: Point3, b: Point3, options?: CurvePlaneOptions): Promise<CurveHandle>;
  addCurve(kind: 'circle', center: Point3, normal: Point3, radius: number): Promise<CurveHandle>;
  addCurve(kind: 'arc', center: Point3, normal: Point3, radius: number, start: number, end: number): Promise<CurveHandle>;
  addCurve(kind: 'arcThrough', a: Point3, via: Point3, b: Point3, options?: CurvePlaneOptions): Promise<CurveHandle>;
  addCurve(
    kind: 'ellipse',
    center: Point3,
    normal: Point3,
    xDir: Point3,
    majorRadius: number,
    minorRadius: number,
  ): Promise<CurveHandle>;
  addCurve(
    kind: 'ellipseArc',
    center: Point3,
    normal: Point3,
    xDir: Point3,
    majorRadius: number,
    minorRadius: number,
    start: number,
    end: number,
  ): Promise<CurveHandle>;
  addCurve(kind: 'bspline', points: Point3[], options?: BsplineOptions): Promise<CurveHandle>;
  addCurve(kind: 'bezier', poles: Point3[], options?: CurvePlaneOptions): Promise<CurveHandle>;
  addCurve(kind: 'bezierChain', segments: Point3[][], options?: CurvePlaneOptions): Promise<CurveHandle>;
  async addCurve(...args: unknown[]): Promise<CurveHandle> {
    if (typeof args[0] === 'string') {
      return this.addCurveFromKind(args[0], args.slice(1));
    }
    return this.addCurveFromSpec(args[0] as CurveSpec);
  }

  /** Create an unbounded analytic line. */
  line(origin: Point3, direction: Point3, options?: CurvePlaneOptions): Promise<CurveHandle> {
    return this.addCurve('line', origin, direction, options);
  }

  /** Create a ray: a line bounded from parameter 0 toward `direction`. */
  ray(origin: Point3, direction: Point3, options?: CurvePlaneOptions): Promise<CurveHandle> {
    return this.addCurve('ray', origin, direction, options);
  }

  /** Create a bounded line segment between two points. */
  segment(a: Point3, b: Point3, options?: CurvePlaneOptions): Promise<CurveHandle> {
    return this.addCurve('segment', a, b, options);
  }

  /** Create a full analytic circle. */
  circle(center: Point3, normal: Point3, radius: number): Promise<CurveHandle> {
    return this.addCurve('circle', center, normal, radius);
  }

  /** Create a circular arc on a circle parameterized in radians. */
  arc(
    center: Point3,
    normal: Point3,
    radius: number,
    start: number,
    end: number,
  ): Promise<CurveHandle> {
    return this.addCurve('arc', center, normal, radius, start, end);
  }

  /** Create a circular arc through three points. */
  arcThrough(
    a: Point3,
    via: Point3,
    b: Point3,
    options?: CurvePlaneOptions,
  ): Promise<CurveHandle> {
    return this.addCurve('arcThrough', a, via, b, options);
  }

  /** Create a full analytic ellipse. */
  ellipse(
    center: Point3,
    normal: Point3,
    xDir: Point3,
    majorRadius: number,
    minorRadius: number,
  ): Promise<CurveHandle> {
    return this.addCurve('ellipse', center, normal, xDir, majorRadius, minorRadius);
  }

  /** Create an ellipse arc parameterized in radians. */
  ellipseArc(
    center: Point3,
    normal: Point3,
    xDir: Point3,
    majorRadius: number,
    minorRadius: number,
    start: number,
    end: number,
  ): Promise<CurveHandle> {
    return this.addCurve('ellipseArc', center, normal, xDir, majorRadius, minorRadius, start, end);
  }

  /** Interpolate a B-spline through points. */
  bspline(points: Point3[], options: BsplineOptions = {}): Promise<CurveHandle> {
    return this.addCurve('bspline', points, options);
  }

  /** Create an exact Bezier curve from control poles. */
  bezier(poles: Point3[], options?: CurvePlaneOptions): Promise<CurveHandle> {
    return this.addCurve('bezier', poles, options);
  }

  /** Create a single B-spline curve by concatenating connected Bezier segments. */
  bezierChain(segments: Point3[][], options?: CurvePlaneOptions): Promise<CurveHandle> {
    return this.addCurve('bezierChain', segments, options);
  }

  /** Start a declarative composite path builder. */
  path(): PathBuilder {
    return new PathBuilder(this);
  }

  /** Offset a curve or composite curve by distance in its sketch plane. */
  offset(
    basis: CurveHandle,
    distance: number,
    options?: OffsetOptions,
  ): Promise<CurveHandle>;
  offset(
    basis: CompositeCurveHandle,
    distance: number,
    options?: OffsetOptions,
  ): Promise<CompositeCurveHandle>;
  offset(
    basis: NcadId,
    distance: number,
    options?: OffsetOptions,
  ): Promise<CurveHandle | CompositeCurveHandle>;
  async offset(
    basis: NcadId,
    distance: number,
    options: OffsetOptions = {},
  ): Promise<CurveHandle | CompositeCurveHandle> {
    const created = await this.client.makeOffset(this.id, compact({
      basis: idOf(basis),
      distance,
      join: normalizeOffsetJoin(options.join),
    }) as MakeOffsetParams);
    const handle = handleFor(this, created);
    if (handle instanceof CurveHandle || handle instanceof CompositeCurveHandle) {
      return handle;
    }
    throw new Error(`make_offset returned unsupported kind: ${created.kind}`);
  }

  /** Trim a curve or composite curve between two native parameters. */
  trim(
    basis: CurveHandle,
    start: number,
    end: number,
  ): Promise<CurveHandle>;
  trim(
    basis: CompositeCurveHandle,
    start: number,
    end: number,
  ): Promise<CompositeCurveHandle>;
  trim(
    basis: NcadId,
    start: number,
    end: number,
  ): Promise<CurveHandle | CompositeCurveHandle>;
  async trim(
    basis: NcadId,
    start: number,
    end: number,
  ): Promise<CurveHandle | CompositeCurveHandle> {
    const created = await this.client.trimCurve(this.id, {
      basis: idOf(basis),
      start,
      end,
    } satisfies TrimCurveParams);
    const handle = handleFor(this, created);
    if (handle instanceof CurveHandle || handle instanceof CompositeCurveHandle) {
      return handle;
    }
    throw new Error(`trim_curve returned unsupported kind: ${created.kind}`);
  }

  /** Reverse a curve or composite curve direction. */
  reverse(basis: CurveHandle): Promise<CurveHandle>;
  reverse(basis: CompositeCurveHandle): Promise<CompositeCurveHandle>;
  reverse(basis: NcadId): Promise<CurveHandle | CompositeCurveHandle>;
  async reverse(basis: NcadId): Promise<CurveHandle | CompositeCurveHandle> {
    const created = await this.client.reverseCurve(this.id, {
      basis: idOf(basis),
    } satisfies ReverseCurveParams);
    const handle = handleFor(this, created);
    if (handle instanceof CurveHandle || handle instanceof CompositeCurveHandle) {
      return handle;
    }
    throw new Error(`reverse_curve returned unsupported kind: ${created.kind}`);
  }

  /** Project two points onto a curve and trim between their nearest parameters. */
  async trimBetween(
    basis: CurveHandle,
    start: Point3 | NcadId,
    end: Point3 | NcadId,
    opts?: TrimBetweenOptions,
  ): Promise<CurveHandle>;
  async trimBetween(
    basis: CompositeCurveHandle,
    start: Point3 | NcadId,
    end: Point3 | NcadId,
    opts?: TrimBetweenOptions,
  ): Promise<CompositeCurveHandle>;
  async trimBetween(
    basis: NcadId,
    start: Point3 | NcadId,
    end: Point3 | NcadId,
    opts: TrimBetweenOptions = {},
  ): Promise<CurveHandle | CompositeCurveHandle> {
    const basisId = idOf(basis);
    const uStart = await this.parameterAt(basisId, start);
    const uEnd = await this.parameterAt(basisId, end);
    return opts.direction === 'reverse'
      ? this.trim(basisId, uEnd, uStart)
      : this.trim(basisId, uStart, uEnd);
  }

  private async parameterAt(curve: string, point: Point3 | NcadId): Promise<number> {
    const value = Array.isArray(point) ? point3(point) : idOf(point);
    const projection = await this.client.projectPoint(this.id, curve, value);
    return projection.u;
  }

  /** Replace a composite curve point by index. Negative index means from the end. */
  async setPolylinePoint(
    basis: NcadId,
    index: number,
    point: Point3,
  ): Promise<CompositeCurveHandle> {
    const created = await this.client.movePolylinePoint(this.id, {
      basis: idOf(basis),
      index,
      point: point3(point),
    } satisfies MovePolylinePointParams);
    if (created.kind !== 'polyline') {
      throw new Error(`move_polyline_point returned unsupported kind: ${created.kind}`);
    }
    return new CompositeCurveHandle(this, created.id);
  }

  /** Translate one composite curve point by index. Negative index means from the end. */
  async translatePolylinePoint(
    basis: NcadId,
    index: number,
    vector: Point3,
  ): Promise<CompositeCurveHandle> {
    const created = await this.client.movePolylinePoint(this.id, {
      basis: idOf(basis),
      index,
      vector: point3(vector),
    } satisfies MovePolylinePointParams);
    if (created.kind !== 'polyline') {
      throw new Error(`move_polyline_point returned unsupported kind: ${created.kind}`);
    }
    return new CompositeCurveHandle(this, created.id);
  }

  /** Create a composite curve from vertices. */
  async polyline(
    points: Point3[],
    opts: { closed?: boolean; plane?: NcadId } = {},
  ): Promise<CompositeCurveHandle> {
    const created = await this.client.makePolyline(this.id, points.map(point3), normalizePolylineOptions(opts));
    return new CompositeCurveHandle(this, created.id);
  }

  /** Create a composite curve from line/arc segments. */
  async composite(
    segments: PolylineSegment[],
    opts: { closed?: boolean; plane?: NcadId } = {},
  ): Promise<CompositeCurveHandle> {
    const created = await this.client.makePolylineSegments(this.id, segments, normalizePolylineOptions(opts));
    return new CompositeCurveHandle(this, created.id);
  }

  /** Join existing curve-like items into one composite curve. */
  async join(
    items: NcadId[],
    opts: JoinOptions = {},
  ): Promise<CompositeCurveHandle> {
    const created = await this.client.join(this.id, items.map(idOf), opts);
    if (created.kind !== 'polyline') {
      throw new Error(`join returned unsupported kind: ${created.kind}`);
    }
    return new CompositeCurveHandle(this, created.id);
  }

  /** Create an analytic plane. Alias: {@link plane}. */
  async addPlane(
    origin: Point3,
    normal: Point3,
    xDir: Point3,
  ): Promise<PlaneHandle> {
    const created = await this.client.makePlane(this.id, point3(origin), point3(normal), point3(xDir));
    return new PlaneHandle(this, created.id);
  }

  /** Create an analytic plane. */
  plane(origin: Point3, normal: Point3, xDir: Point3): Promise<PlaneHandle> {
    return this.addPlane(origin, normal, xDir);
  }

  /** Create a circular planar region directly from center, normal, and radius. */
  async circleRegion(
    center: Point3,
    normal: Point3,
    radius: number,
  ): Promise<RegionHandle> {
    const created = await this.client.makeCircleRegion(this.id, point3(center), point3(normal), radius);
    return new RegionHandle(this, created.id);
  }

  /** Create a planar region from a closed outer contour and optional holes. */
  async region(outer: NcadId, holes: NcadId[] = []): Promise<RegionHandle> {
    const created = await this.client.makeRegion(this.id, idOf(outer), holes.map(idOf));
    return new RegionHandle(this, created.id);
  }

  /** Extrude a region by a vector into a solid. */
  async extrude(region: NcadId, vector: Point3): Promise<SolidHandle> {
    const created = await this.client.extrude(this.id, idOf(region), point3(vector));
    return new SolidHandle(this, created.id);
  }

  /** Sweep a region along a spine curve. */
  async sweep(
    region: NcadId,
    spine: NcadId,
    opts: { smooth?: boolean } = {},
  ): Promise<SolidHandle> {
    const created = await this.client.sweep(this.id, idOf(region), idOf(spine), opts);
    return new SolidHandle(this, created.id);
  }

  /** Sweep a circular profile along a spine. Alias: {@link pipe}. */
  async sweepCircle(
    spine: NcadId,
    diameter: number,
    opts: SweepCircleOptions = {},
  ): Promise<SolidHandle> {
    const created = await this.client.sweepCircle(
      this.id,
      idOf(spine),
      diameter,
      { smooth: opts.smooth },
    );
    if (!opts.keepAxis) {
      await this.setVisual(spine, { hidden: true });
    }
    return new SolidHandle(this, created.id);
  }

  /** Sweep a circular profile along a spine. */
  pipe(spine: NcadId, diameter: number, opts: SweepCircleOptions = {}): Promise<SolidHandle> {
    return this.sweepCircle(spine, diameter, opts);
  }

  /** Return nearest points between two line-like curves. */
  closestPointsBetweenLines(
    a: NcadId,
    b: NcadId,
  ): Promise<ClosestPointsBetweenLinesResult> {
    return this.client.closestPointsBetweenLines(this.id, idOf(a), idOf(b));
  }

  /** Create a solid cylinder around an arbitrary axis. */
  async cylinder(
    axisOrigin: Point3,
    axisDir: Point3,
    radius: number,
    height: number,
  ): Promise<SolidHandle> {
    const created = await this.client.makeCylinder(
      this.id,
      point3(axisOrigin),
      point3(axisDir),
      radius,
      height,
    );
    return new SolidHandle(this, created.id);
  }

  /** Boolean cut: subtract `b` from `a`. */
  async cut(a: NcadId, b: NcadId): Promise<SolidHandle> {
    const created = await this.client.cut(this.id, idOf(a), idOf(b));
    return new SolidHandle(this, created.id);
  }

  /** Boolean fuse/union of two solids. */
  async fuse(a: NcadId, b: NcadId): Promise<SolidHandle> {
    const created = await this.client.fuse(this.id, idOf(a), idOf(b));
    return new SolidHandle(this, created.id);
  }

  fuseMany(
    targets: NcadId[],
    opts: FuseManyOptions & { splitComponents: true },
  ): Promise<SolidHandle[]>;
  fuseMany(targets: NcadId[], opts?: FuseManyOptions): Promise<SolidHandle | SolidHandle[]>;
  /** Boolean fuse/union of many solids. */
  async fuseMany(
    targets: NcadId[],
    opts: FuseManyOptions = {},
  ): Promise<SolidHandle | SolidHandle[]> {
    const created = await this.client.fuseMany(
      this.id,
      targets.map(idOf),
      opts,
    );
    return solidHandleResult(this, created);
  }

  /** Split a shape-like object into connected solid components. */
  async explodeComponents(
    target: NcadId,
    opts: { kind?: 'solid' } = {},
  ): Promise<SolidHandle[]> {
    const created = await this.client.explodeComponents(this.id, idOf(target), opts);
    return created.ids.map((id) => new SolidHandle(this, id));
  }

  /** Boolean common/intersection of two solids. */
  async common(a: NcadId, b: NcadId): Promise<SolidHandle> {
    const created = await this.client.common(this.id, idOf(a), idOf(b));
    return new SolidHandle(this, created.id);
  }

  /** Group graph nodes under one group object. */
  async group(members: NcadId[]): Promise<GroupHandle> {
    const created = await this.client.group(this.id, members.map(idOf));
    return new GroupHandle(this, created.id);
  }

  /** Create a block definition from a root object and named anchors. */
  async block(
    root: NcadId,
    anchors: Record<string, Point3>,
    opts: { insertion?: Point3 } = {},
  ): Promise<BlockDefinitionHandle> {
    const created = await this.client.makeBlock(
      this.id,
      idOf(root),
      normalizePointMap(anchors),
      { insertion: point3(opts.insertion ?? [0, 0, 0]) },
    );
    return new BlockDefinitionHandle(this, created.id);
  }

  /** Create a block definition from a root object and named anchors. */
  makeBlock(
    root: NcadId,
    anchors: Record<string, Point3>,
    opts: { insertion?: Point3 } = {},
  ): Promise<BlockDefinitionHandle> {
    return this.block(root, anchors, opts);
  }

  /** Insert a block definition into the document. */
  async insertBlock(
    definition: NcadId,
    insertion: Point3,
    opts: { rotationDeg?: Point3 } = {},
  ): Promise<BlockInstanceHandle> {
    const created = await this.client.insertBlock(
      this.id,
      idOf(definition),
      point3(insertion),
      { rotationDeg: point3(opts.rotationDeg ?? [0, 0, 0]) },
    );
    return new BlockInstanceHandle(this, created.id);
  }

  /** Resolve a named block anchor point in a definition or instance. */
  blockAnchor(target: NcadId, name: string): Promise<Point3> {
    return this.client.blockAnchor(this.id, idOf(target), name);
  }

  /** Run a read-only section query against one or more targets. */
  section(spec: SectionSpec): Promise<SectionJson>;
  section(
    target: NcadId | NcadId[],
    origin: Point3,
    normal: Point3,
    xAxis?: Point3,
  ): Promise<SectionJson>;
  async section(
    targetOrSpec: NcadId | NcadId[] | SectionSpec,
    origin?: Point3,
    normal?: Point3,
    xAxis?: Point3,
  ): Promise<SectionJson> {
    const request = isSectionSpec(targetOrSpec)
      ? sectionRequest(targetOrSpec)
      : sectionRequest({
          targets: {
            include: Array.isArray(targetOrSpec) ? targetOrSpec : [targetOrSpec],
          },
          plane: {
            origin: point3(requiredPoint(origin, 'origin')),
            normal: point3(requiredPoint(normal, 'normal')),
            xAxis: xAxis ? point3(xAxis) : undefined,
          },
        });
    return this.client.sectionJson(this.id, request);
  }

  /** Transform an object by a 4x4 matrix. */
  transform<T extends NcadObjectHandle>(
    target: T,
    matrix: Matrix4Input,
  ): Promise<HandleForKind<T['kind']>>;
  transform(target: NcadId, matrix: Matrix4Input): Promise<NcadObjectHandle>;
  async transform(target: NcadId, matrix: Matrix4Input): Promise<NcadObjectHandle> {
    const created = await this.client.transform(this.id, idOf(target), matrix);
    return handleFor(this, created);
  }

  /** Translate an object by a vector. */
  translate<T extends NcadObjectHandle>(
    target: T,
    vector: Point3,
  ): Promise<HandleForKind<T['kind']>>;
  translate(target: NcadId, vector: Point3): Promise<NcadObjectHandle>;
  async translate(target: NcadId, vector: Point3): Promise<NcadObjectHandle> {
    return this.transform(target, translationMatrix(point3(vector)));
  }

  /** Convert a raw creation response to a typed handle. */
  handle(created: ObjectCreated): NcadObjectHandle {
    return handleFor(this, created);
  }

  /** Create a generic object handle for an existing id. */
  object(id: string, kind: ObjectKind = 'solid'): NcadObjectHandle {
    return new NcadObjectHandle(this, id, kind);
  }

  /** Create a curve handle for an existing id. */
  curve(id: string): CurveHandle {
    return new CurveHandle(this, id);
  }

  /** Set render-only visual attributes on an object. */
  async setVisual(target: NcadId, attrs: VisualAttrs): Promise<{ ok: true }> {
    return this.client.setVisual(this.id, idOf(target), normalizeVisualAttrs(attrs));
  }

  /** Delete an object from the document graph. */
  delete(target: NcadId): Promise<{ ok: true }> {
    return this.client.delete(this.id, idOf(target));
  }

  /** Recompute the full document or one target subtree. */
  recompute(target?: NcadId): Promise<{ ok: true }> {
    return this.client.recompute(this.id, target ? idOf(target) : undefined);
  }

  /** Read graph metadata for an object. */
  getNode(target: NcadId): Promise<ObjectInfo> {
    return this.client.getNode(this.id, idOf(target));
  }

  /** Fetch an object's axis-aligned bounding box. */
  bbox(target: NcadId): Promise<BBox> {
    return this.client.bbox(this.id, idOf(target));
  }

  /** Alias for `section(spec)` when the caller wants JSON explicitly. */
  sectionJson(spec: SectionSpec): Promise<SectionJson> {
    return this.client.sectionJson(this.id, sectionRequest(spec));
  }

  /** Extract analytic edges from a shape-like object. */
  getAnalyticEdges(target: NcadId): Promise<AnalyticEdge[]> {
    return this.client.getAnalyticEdges(this.id, idOf(target));
  }

  /** Tessellate a solid into a 0-based indexed triangle mesh in document units. */
  triangulate(target: NcadId, opts: TriangulateSolidOptions = {}): Promise<TriangleMesh> {
    return this.client.triangulateSolid(this.id, idOf(target), opts);
  }

  private async addCurveFromKind(kind: string, params: unknown[]): Promise<CurveHandle> {
    switch (kind) {
      case 'line':
        return this.addCurveFromSpec({
          geometry: { kind, origin: params[0] as Point3, direction: params[1] as Point3 },
          range: { kind: 'unbounded' },
          plane: (params[2] as CurvePlaneOptions | undefined)?.plane,
        });
      case 'ray':
        return this.addCurveFromSpec({
          geometry: { kind: 'line', origin: params[0] as Point3, direction: params[1] as Point3 },
          range: { kind: 'from', start: 0 },
          plane: (params[2] as CurvePlaneOptions | undefined)?.plane,
        });
      case 'segment':
        return this.addCurveFromSpec({
          ...segmentSpec(params[0] as Point3, params[1] as Point3),
          plane: (params[2] as CurvePlaneOptions | undefined)?.plane,
        });
      case 'circle':
        return this.addCurveFromSpec({
          geometry: {
            kind,
            center: params[0] as Point3,
            normal: params[1] as Point3,
            radius: params[2] as number,
          },
        });
      case 'arc':
        return this.addCurveFromSpec({
          geometry: {
            kind: 'circle',
            center: params[0] as Point3,
            normal: params[1] as Point3,
            radius: params[2] as number,
          },
          range: { kind: 'bounded', start: params[3] as number, end: params[4] as number },
        });
      case 'arcThrough':
        return this.addCurveFromSpec({
          geometry: {
            kind: 'arcThrough',
            a: params[0] as Point3,
            via: params[1] as Point3,
            b: params[2] as Point3,
          },
          plane: (params[3] as CurvePlaneOptions | undefined)?.plane,
        });
      case 'ellipse':
        return this.addCurveFromSpec({
          geometry: {
            kind,
            center: params[0] as Point3,
            normal: params[1] as Point3,
            xDir: params[2] as Point3,
            majorRadius: params[3] as number,
            minorRadius: params[4] as number,
          },
        });
      case 'ellipseArc':
        return this.addCurveFromSpec({
          geometry: {
            kind: 'ellipse',
            center: params[0] as Point3,
            normal: params[1] as Point3,
            xDir: params[2] as Point3,
            majorRadius: params[3] as number,
            minorRadius: params[4] as number,
          },
          range: { kind: 'bounded', start: params[5] as number, end: params[6] as number },
        });
      case 'bspline':
        return this.addCurveFromSpec({
          geometry: { kind, points: params[0] as Point3[] },
          options: (params[1] as BsplineOptions | undefined) ?? {},
        });
      case 'bezier':
        return this.addCurveFromSpec({
          geometry: { kind, poles: params[0] as Point3[] },
          plane: (params[1] as CurvePlaneOptions | undefined)?.plane,
        });
      case 'bezierChain':
        return this.addCurveFromSpec({
          geometry: { kind, segments: params[0] as Point3[][] },
          plane: (params[1] as CurvePlaneOptions | undefined)?.plane,
        });
      default:
        throw new Error(`unsupported curve helper: ${kind}`);
    }
  }

  private async addCurveFromSpec(spec: CurveSpec): Promise<CurveHandle> {
    const created = await this.client.makeCurve(this.id, makeCurveParams(spec));
    if (created.kind !== 'curve') {
      throw new Error(`make_curve returned unsupported kind: ${created.kind}`);
    }
    return new CurveHandle(this, created.id);
  }
}

type PathCurveHandle = CurveHandle | CompositeCurveHandle;

type PathStep =
  | { kind: 'add'; item: NcadId }
  | { kind: 'startAt'; point: Point3 }
  | { kind: 'lineTo'; point: Point3 }
  | { kind: 'arcTo'; point: Point3; via: Point3 }
  | { kind: 'trim'; curve: PathCurveHandle; start: number; end: number }
  | {
      kind: 'follow';
      curve: PathCurveHandle;
      start: Point3 | NcadId;
      end: Point3 | NcadId;
      opts: TrimBetweenOptions;
    }
  | { kind: 'tangentSegment'; curve: PathCurveHandle; u: number; length: number }
  | { kind: 'liftEnd'; vector: Point3; opts: PathLiftOptions }
  | { kind: 'smoothLiftEnd'; vector: Point3; opts: PathSmoothLiftOptions };

/** Fluent builder for composite curves made of existing curves and segments. */
export class PathBuilder {
  private readonly steps: PathStep[] = [];

  /** Create a builder bound to one document. Prefer `document.path()`. */
  constructor(private readonly document: NcadDocument) {}

  /** Add an existing curve or composite curve to the path. */
  add(item: NcadId): this {
    this.steps.push({ kind: 'add', item });
    return this;
  }

  /** Add an existing curve or composite curve to the path. */
  addCurve(item: NcadId): this {
    return this.add(item);
  }

  /** Set the current point for following `lineTo`/`arcTo` steps. */
  startAt(point: Point3): this {
    this.steps.push({ kind: 'startAt', point });
    return this;
  }

  /** Set the current point for following `addLine`/`addArc` steps. */
  startPoint(point: Point3): this {
    return this.startAt(point);
  }

  /** Add a line segment from the current point to `point`. */
  lineTo(point: Point3): this {
    this.steps.push({ kind: 'lineTo', point });
    return this;
  }

  /** Add a line segment from the current point to `point`. */
  addLine(point: Point3): this {
    return this.lineTo(point);
  }

  /** Add a circular arc from the current point to `point` through `opts.via`. */
  arcTo(point: Point3, opts: PathArcOptions): this {
    this.steps.push({ kind: 'arcTo', point, via: opts.via });
    return this;
  }

  /** Add a circular arc from the current point to `point` through `opts.via`. */
  addArc(point: Point3, opts: PathArcOptions): this {
    return this.arcTo(point, opts);
  }

  /** Add a trimmed copy of `curve` between native parameters. */
  trim(curve: PathCurveHandle, start: number, end: number): this {
    this.steps.push({ kind: 'trim', curve, start, end });
    return this;
  }

  /** Add a trimmed arc/curve copy between native parameters. */
  arcOn(curve: PathCurveHandle, start: number, end: number): this {
    return this.trim(curve, start, end);
  }

  /** Add the portion of `curve` between points/ids projected onto it. */
  follow(
    curve: PathCurveHandle,
    start: Point3 | NcadId,
    end: Point3 | NcadId,
    opts: TrimBetweenOptions = {},
  ): this {
    this.steps.push({ kind: 'follow', curve, start, end, opts });
    return this;
  }

  /** Add the portion of `curve` between points/ids projected onto it. */
  trimBetween(
    curve: PathCurveHandle,
    start: Point3 | NcadId,
    end: Point3 | NcadId,
    opts: TrimBetweenOptions = {},
  ): this {
    return this.follow(curve, start, end, opts);
  }

  /** Add a line segment tangent to `curve` at parameter `u`. */
  tangentSegment(curve: PathCurveHandle, u: number, length: number): this {
    this.steps.push({ kind: 'tangentSegment', curve, u, length });
    return this;
  }

  /** Translate the last composite curve endpoint by `vector`. */
  liftEnd(vector: Point3, opts: PathLiftOptions = {}): this {
    this.steps.push({ kind: 'liftEnd', vector, opts });
    return this;
  }

  /** Rebuild the previous composite so its end is lifted by `vector` across the whole path. */
  smoothLiftEnd(vector: Point3, opts: PathSmoothLiftOptions = {}): this {
    this.steps.push({ kind: 'smoothLiftEnd', vector, opts });
    return this;
  }

  /** Build and join all path steps into one composite curve. */
  async build(opts: JoinOptions = {}): Promise<CompositeCurveHandle> {
    const items: NcadId[] = [];
    const pendingSegments: PolylineSegment[] = [];
    let lastPoint: Point3 | null = null;
    const flushPending = async () => {
      if (pendingSegments.length === 0) return;
      items.push(await this.document.composite(pendingSegments.splice(0)));
    };

    for (const step of this.steps) {
      switch (step.kind) {
        case 'add':
          await flushPending();
          items.push(step.item);
          lastPoint = null;
          break;
        case 'startAt':
          lastPoint = point3(step.point);
          break;
        case 'lineTo': {
          if (!lastPoint) {
            throw new Error('path.lineTo requires startAt/startPoint or a previous point-producing step');
          }
          const end = point3(step.point);
          pendingSegments.push({ kind: 'line', a: lastPoint, b: end });
          lastPoint = end;
          break;
        }
        case 'arcTo': {
          if (!lastPoint) {
            throw new Error('path.arcTo requires startAt/startPoint or a previous point-producing step');
          }
          const end = point3(step.point);
          pendingSegments.push({ kind: 'arc', a: lastPoint, via: point3(step.via), b: end });
          lastPoint = end;
          break;
        }
        case 'trim':
          await flushPending();
          items.push(await step.curve.trim(step.start, step.end));
          lastPoint = await step.curve.pointAt(step.end);
          break;
        case 'follow': {
          await flushPending();
          const part = await step.curve.trimBetween(step.start, step.end, step.opts);
          items.push(part);
          lastPoint = pointInputOrNull(step.opts.direction === 'reverse' ? step.start : step.end);
          break;
        }
        case 'tangentSegment': {
          const { point, tangent } = await tangentFrame(step.curve, step.u);
          const end = addScaled(point, tangent, step.length);
          pendingSegments.push(step.length < 0
            ? { kind: 'line', a: end, b: point }
            : { kind: 'line', a: point, b: end });
          lastPoint = step.length < 0 ? point : end;
          break;
        }
        case 'liftEnd': {
          await flushPending();
          const previous = items.pop();
          if (!previous) {
            throw new Error('path.liftEnd requires a previous curve');
          }
          if (!(previous instanceof CompositeCurveHandle)) {
            throw new Error('path.liftEnd currently requires the previous step to be a composite curve');
          }
          if (step.opts.hideSource ?? true) {
            await previous.setVisual({ hidden: true });
          }
          const lifted = await previous.translatePoint(-1, step.vector);
          items.push(lifted);
          lastPoint = lastPoint ? addPoints(lastPoint, point3(step.vector)) : null;
          break;
        }
        case 'smoothLiftEnd': {
          await flushPending();
          const previous = items.pop();
          if (!previous) {
            throw new Error('path.smoothLiftEnd requires a previous curve');
          }
          if (!(previous instanceof CompositeCurveHandle)) {
            throw new Error('path.smoothLiftEnd currently requires the previous step to be a composite curve');
          }
          if (!lastPoint) {
            throw new Error('path.smoothLiftEnd requires a known current endpoint');
          }
          if (step.opts.hideSource ?? true) {
            await previous.setVisual({ hidden: true });
          }
          const replacement = await smoothLiftCompositeEnd(previous, lastPoint, point3(step.vector), step.opts);
          items.push(...replacement);
          lastPoint = addPoints(lastPoint, point3(step.vector));
          break;
        }
      }
    }

    if (items.length === 0 && pendingSegments.length > 0) {
      return this.document.composite(pendingSegments);
    }
    await flushPending();

    if (items.length === 0) {
      throw new Error('path.build requires at least one curve');
    }

    return this.document.join(items, opts);
  }
}

/** Base handle for an existing document object. */
export class NcadObjectHandle<K extends ObjectKind = ObjectKind> {
  /** Create a handle for an existing object id. */
  constructor(
    public readonly document: NcadDocument,
    public readonly id: string,
    public readonly kind: K,
  ) {}

  /** Set render-only visual attributes. */
  setVisual(attrs: VisualAttrs): Promise<{ ok: true }> {
    return this.document.setVisual(this, attrs);
  }

  /** Delete this object from its document graph. */
  delete(): Promise<{ ok: true }> {
    return this.document.delete(this);
  }

  /** Read graph metadata for this object. */
  getNode(): Promise<ObjectInfo> {
    return this.document.getNode(this);
  }

  /** Fetch this object's axis-aligned bounding box. */
  bbox(): Promise<BBox> {
    return this.document.bbox(this);
  }

  /** Transform this object by a 4x4 matrix. */
  transform(matrix: Matrix4Input): Promise<HandleForKind<K>> {
    return this.document.transform(this, matrix) as Promise<HandleForKind<K>>;
  }

  /** Translate this object by a vector. */
  translate(vector: Point3): Promise<HandleForKind<K>> {
    return this.document.translate(this, vector) as Promise<HandleForKind<K>>;
  }

  /** Return the object id. */
  toString(): string {
    return this.id;
  }
}

/** Handle for an analytic point object. */
export class PointHandle extends NcadObjectHandle<'point'> {
  /** Create a point handle for an existing point id. */
  constructor(document: NcadDocument, id: string) {
    super(document, id, 'point');
  }
}

/** Handle for an analytic curve object. */
export class CurveHandle extends NcadObjectHandle<'curve'> {
  /** Create a curve handle for an existing curve id. */
  constructor(document: NcadDocument, id: string) {
    super(document, id, 'curve');
  }

  /** Sample point and optional tangent at native parameter `u`. */
  sampleAt(u: number): Promise<CurveSample> {
    return this.document.client.sampleCurve(this.document.id, this.id, u);
  }

  /** Sample only the point at native parameter `u`. */
  async pointAt(u: number): Promise<Point3> {
    const sample = await this.sampleAt(u);
    return sample.point;
  }

  /** Sample normalized tangent at native parameter `u`. */
  async tangentAt(u: number, opts: { normalize?: boolean } = {}): Promise<Point3 | null> {
    const sample = await this.document.client.tangentAt(this.document.id, this.id, u, opts);
    return sample.tangent;
  }

  /** Sample point and tangent at native parameter `u`. */
  tangentSampleAt(u: number, opts: { normalize?: boolean } = {}): Promise<CurveSample> {
    return this.document.client.tangentAt(this.document.id, this.id, u, opts);
  }

  /** Create an unbounded tangent line at parameter `u`. */
  tangentLineAt(u: number): Promise<CurveHandle> {
    return makeTangentLineAt(this, u);
  }

  /** Create a tangent ray at parameter `u`. */
  tangentRayAt(u: number): Promise<CurveHandle> {
    return makeTangentRayAt(this, u);
  }

  /** Create a bounded tangent segment at parameter `u`. */
  tangentSegmentAt(u: number, length: number): Promise<CurveHandle> {
    return makeTangentSegmentAt(this, u, length);
  }

  /** Project a point or point object onto this curve. */
  projectPoint(point: Point3 | NcadId): Promise<CurveProjection> {
    const value = Array.isArray(point) ? point3(point) : idOf(point);
    return this.document.client.projectPoint(this.document.id, this.id, value);
  }

  /** Project a point or point object and return the nearest parameter. */
  async parameterAt(point: Point3 | NcadId): Promise<number> {
    const projection = await this.projectPoint(point);
    return projection.u;
  }

  /** Offset this curve in its sketch plane. */
  async offset(
    distance: number,
    options: OffsetOptions = {},
  ): Promise<CurveHandle> {
    const offset = await this.document.offset(this, distance, options);
    if (!(offset instanceof CurveHandle)) {
      throw new Error('curve offset returned unsupported handle type');
    }
    return offset;
  }

  /** Trim this curve between two native parameters. */
  async trim(start: number, end: number): Promise<CurveHandle> {
    const trimmed = await this.document.trim(this, start, end);
    if (!(trimmed instanceof CurveHandle)) {
      throw new Error('curve trim returned unsupported handle type');
    }
    return trimmed;
  }

  /** Reverse this curve's parameter direction. */
  async reverse(): Promise<CurveHandle> {
    const reversed = await this.document.reverse(this);
    if (!(reversed instanceof CurveHandle)) {
      throw new Error('curve reverse returned unsupported handle type');
    }
    return reversed;
  }

  /** Trim this curve between two projected points or point ids. */
  async trimBetween(
    start: Point3 | NcadId,
    end: Point3 | NcadId,
    opts: TrimBetweenOptions = {},
  ): Promise<CurveHandle> {
    const trimmed = await this.document.trimBetween(this, start, end, opts);
    if (!(trimmed instanceof CurveHandle)) {
      throw new Error('curve trimBetween returned unsupported handle type');
    }
    return trimmed;
  }

  /** Return one intersection point with another curve-like object, if any. */
  async intersect(other: NcadId, opts: { tolMm?: number } = {}): Promise<Point3 | null> {
    return this.document.client.intersect(this.document.id, this.id, idOf(other), opts);
  }

  /** Return intersection points with another curve-like object. */
  async intersections(other: NcadId, opts: { tolMm?: number } = {}): Promise<Point3[]> {
    const point = await this.intersect(other, opts);
    return point ? [point] : [];
  }

  /** Find common tangents between this curve and another curve. */
  commonTangents(
    other: NcadId,
    planeNormal: Point3,
    opts: { startsN?: number; tol?: number } = {},
  ): Promise<CommonTangentResult> {
    return this.document.client.commonTangent(
      this.document.id,
      this.id,
      idOf(other),
      point3(planeNormal),
      opts,
    );
  }

  /** Return nearest points between this line-like curve and another one. */
  closestPointsToLine(other: NcadId): Promise<ClosestPointsBetweenLinesResult> {
    return this.document.closestPointsBetweenLines(this, other);
  }

  /** Sweep a circular profile along this curve. Alias: {@link pipe}. */
  sweepCircle(diameter: number, opts: SweepCircleOptions = {}): Promise<SolidHandle> {
    return this.document.sweepCircle(this, diameter, opts);
  }

  /** Sweep a circular profile along this curve. */
  pipe(diameter: number, opts: SweepCircleOptions = {}): Promise<SolidHandle> {
    return this.sweepCircle(diameter, opts);
  }
}

/** Handle for a composite curve object backed by server kind `polyline`. */
export class CompositeCurveHandle extends NcadObjectHandle<'polyline'> {
  /** Create a composite curve handle for an existing polyline id. */
  constructor(document: NcadDocument, id: string) {
    super(document, id, 'polyline');
  }

  /** Project a point or point object onto this composite curve. */
  projectPoint(point: Point3 | NcadId): Promise<CurveProjection> {
    const value = Array.isArray(point) ? point3(point) : idOf(point);
    return this.document.client.projectPoint(this.document.id, this.id, value);
  }

  /** Sample point and optional tangent at composite parameter `u`. */
  sampleAt(u: number): Promise<CurveSample> {
    return this.document.client.sampleCurve(this.document.id, this.id, u);
  }

  /** Sample only the point at composite parameter `u`. */
  async pointAt(u: number): Promise<Point3> {
    const sample = await this.sampleAt(u);
    return sample.point;
  }

  /** Sample normalized tangent at composite parameter `u`. */
  async tangentAt(u: number, opts: { normalize?: boolean } = {}): Promise<Point3 | null> {
    const sample = await this.document.client.tangentAt(this.document.id, this.id, u, opts);
    return sample.tangent;
  }

  /** Sample point and tangent at composite parameter `u`. */
  tangentSampleAt(u: number, opts: { normalize?: boolean } = {}): Promise<CurveSample> {
    return this.document.client.tangentAt(this.document.id, this.id, u, opts);
  }

  /** Create an unbounded tangent line at parameter `u`. */
  tangentLineAt(u: number): Promise<CurveHandle> {
    return makeTangentLineAt(this, u);
  }

  /** Create a tangent ray at parameter `u`. */
  tangentRayAt(u: number): Promise<CurveHandle> {
    return makeTangentRayAt(this, u);
  }

  /** Create a bounded tangent segment at parameter `u`. */
  tangentSegmentAt(u: number, length: number): Promise<CurveHandle> {
    return makeTangentSegmentAt(this, u, length);
  }

  /** Project a point or point object and return the nearest parameter. */
  async parameterAt(point: Point3 | NcadId): Promise<number> {
    const projection = await this.projectPoint(point);
    return projection.u;
  }

  /** Trim this composite curve between two native parameters. */
  async trim(start: number, end: number): Promise<CompositeCurveHandle> {
    const trimmed = await this.document.trim(this, start, end);
    if (!(trimmed instanceof CompositeCurveHandle)) {
      throw new Error('polyline trim returned unsupported handle type');
    }
    return trimmed;
  }

  /** Reverse this composite curve's direction. */
  async reverse(): Promise<CompositeCurveHandle> {
    const reversed = await this.document.reverse(this);
    if (!(reversed instanceof CompositeCurveHandle)) {
      throw new Error('polyline reverse returned unsupported handle type');
    }
    return reversed;
  }

  /** Trim this composite curve between two projected points or point ids. */
  async trimBetween(
    start: Point3 | NcadId,
    end: Point3 | NcadId,
    opts: TrimBetweenOptions = {},
  ): Promise<CompositeCurveHandle> {
    const trimmed = await this.document.trimBetween(this, start, end, opts);
    if (!(trimmed instanceof CompositeCurveHandle)) {
      throw new Error('polyline trimBetween returned unsupported handle type');
    }
    return trimmed;
  }

  /** Replace a vertex/control point by index. Negative index means from the end. */
  setPoint(index: number, point: Point3): Promise<CompositeCurveHandle> {
    return this.document.setPolylinePoint(this, index, point);
  }

  /** Translate a vertex/control point by index. Negative index means from the end. */
  translatePoint(index: number, vector: Point3): Promise<CompositeCurveHandle> {
    return this.document.translatePolylinePoint(this, index, vector);
  }

  /** Offset this composite curve in its sketch plane. */
  async offset(
    distance: number,
    options: OffsetOptions = {},
  ): Promise<CompositeCurveHandle> {
    const offset = await this.document.offset(this, distance, options);
    if (!(offset instanceof CompositeCurveHandle)) {
      throw new Error('polyline offset returned unsupported handle type');
    }
    return offset;
  }

  /** Create a planar region from this closed composite curve. */
  region(holes: NcadId[] = []): Promise<RegionHandle> {
    return this.document.region(this, holes);
  }

  /** Extract analytic line/arc/circle edges from this composite curve. */
  analyticEdges(): Promise<AnalyticEdge[]> {
    return this.document.getAnalyticEdges(this);
  }

  /** Sweep a circular profile along this composite curve. Alias: {@link pipe}. */
  async sweepCircle(
    diameter: number,
    opts: SweepCircleOptions = {},
  ): Promise<SolidHandle> {
    return this.document.sweepCircle(this, diameter, opts);
  }

  /** Sweep a circular profile along this composite curve. */
  pipe(diameter: number, opts: SweepCircleOptions = {}): Promise<SolidHandle> {
    return this.sweepCircle(diameter, opts);
  }
}

/** Handle for an analytic plane object. */
export class PlaneHandle extends NcadObjectHandle<'plane'> {
  /** Create a plane handle for an existing plane id. */
  constructor(document: NcadDocument, id: string) {
    super(document, id, 'plane');
  }
}

/** Handle for a planar region object. */
export class RegionHandle extends NcadObjectHandle<'region'> {
  /** Create a region handle for an existing region id. */
  constructor(document: NcadDocument, id: string) {
    super(document, id, 'region');
  }

  /** Extrude this region by a vector into a solid. */
  extrude(vector: Point3): Promise<SolidHandle> {
    return this.document.extrude(this, vector);
  }

  /** Sweep this region along a spine curve. */
  sweep(spine: NcadId, opts: { smooth?: boolean } = {}): Promise<SolidHandle> {
    return this.document.sweep(this, spine, opts);
  }
}

/** Handle for a solid object. */
export class SolidHandle extends NcadObjectHandle<'solid'> {
  /** Create a solid handle for an existing solid id. */
  constructor(document: NcadDocument, id: string) {
    super(document, id, 'solid');
  }

  /** Boolean cut: subtract `other` from this solid. */
  cut(other: NcadId): Promise<SolidHandle> {
    return this.document.cut(this, other);
  }

  /** Boolean fuse/union with another solid. */
  fuse(other: NcadId): Promise<SolidHandle> {
    return this.document.fuse(this, other);
  }

  /** Boolean fuse/union this solid with several other solids. */
  fuseMany(
    others: NcadId[],
    opts: FuseManyOptions & { splitComponents: true },
  ): Promise<SolidHandle[]>;
  fuseMany(others: NcadId[], opts?: FuseManyOptions): Promise<SolidHandle | SolidHandle[]>;
  fuseMany(others: NcadId[], opts: FuseManyOptions = {}): Promise<SolidHandle | SolidHandle[]> {
    return this.document.fuseMany([this, ...others], opts);
  }

  /** Split this solid or compound solid into connected solid components. */
  explodeComponents(opts: { kind?: 'solid' } = {}): Promise<SolidHandle[]> {
    return this.document.explodeComponents(this, opts);
  }

  /** Boolean common/intersection with another solid. */
  common(other: NcadId): Promise<SolidHandle> {
    return this.document.common(this, other);
  }

  /** Tessellate this solid into a 0-based indexed triangle mesh in document units. */
  triangulate(opts: TriangulateSolidOptions = {}): Promise<TriangleMesh> {
    return this.document.triangulate(this, opts);
  }
}

/** Handle for a group object. */
export class GroupHandle extends NcadObjectHandle<'group'> {
  /** Create a group handle for an existing group id. */
  constructor(document: NcadDocument, id: string) {
    super(document, id, 'group');
  }
}

/** Handle for a reusable block definition. */
export class BlockDefinitionHandle extends NcadObjectHandle<'block_definition'> {
  /** Create a block definition handle for an existing definition id. */
  constructor(document: NcadDocument, id: string) {
    super(document, id, 'block_definition');
  }

  /** Insert this block definition into the document. */
  insert(
    insertion: Point3,
    opts: { rotationDeg?: Point3 } = {},
  ): Promise<BlockInstanceHandle> {
    return this.document.insertBlock(this, insertion, opts);
  }
}

/** Handle for an inserted block instance. */
export class BlockInstanceHandle extends NcadObjectHandle<'block_instance'> {
  /** Create a block instance handle for an existing instance id. */
  constructor(document: NcadDocument, id: string) {
    super(document, id, 'block_instance');
  }

  /** Resolve a named anchor point on this block instance. */
  anchor(name: string): Promise<Point3> {
    return this.document.blockAnchor(this, name);
  }
}

function handleFor(document: NcadDocument, created: ObjectCreated): NcadObjectHandle {
  switch (created.kind) {
    case 'point':
      return new PointHandle(document, created.id);
    case 'curve':
      return new CurveHandle(document, created.id);
    case 'polyline':
      return new CompositeCurveHandle(document, created.id);
    case 'plane':
      return new PlaneHandle(document, created.id);
    case 'region':
      return new RegionHandle(document, created.id);
    case 'solid':
      return new SolidHandle(document, created.id);
    case 'group':
      return new GroupHandle(document, created.id);
    case 'block_definition':
      return new BlockDefinitionHandle(document, created.id);
    case 'block_instance':
      return new BlockInstanceHandle(document, created.id);
    default:
      return new NcadObjectHandle(document, created.id, created.kind);
  }
}

function solidHandleResult(
  document: NcadDocument,
  created: ObjectCreated | ObjectsCreated,
): SolidHandle | SolidHandle[] {
  if ('ids' in created) {
    return created.ids.map((id) => new SolidHandle(document, id));
  }
  if (created.kind !== 'solid') {
    throw new Error(`expected solid result, got ${created.kind}`);
  }
  return new SolidHandle(document, created.id);
}

function segmentSpec(a: Point3, b: Point3): CurveSpec {
  const p0 = point3(a);
  const p1 = point3(b);
  const direction: Point3 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
  const length = Math.hypot(direction[0], direction[1], direction[2]);
  if (length < 1.0e-12) {
    throw new Error('segment endpoints must differ');
  }
  return {
    geometry: { kind: 'line', origin: p0, direction },
    range: { kind: 'bounded', start: 0, end: length },
  };
}

function makeCurveParams(spec: CurveSpec): MakeCurveParams {
  const { geometry } = spec;
  switch (geometry.kind) {
    case 'line': {
      const curveSpec = spec as Extract<CurveSpec, { geometry: { kind: 'line' } }>;
      return {
        geometry: {
          kind: 'line',
          origin: point3(geometry.origin),
          direction: point3(geometry.direction),
        },
        range: curveSpec.range,
        plane: curveSpec.plane ? idOf(curveSpec.plane) : undefined,
      };
    }
    case 'circle': {
      const curveSpec = spec as Extract<CurveSpec, { geometry: { kind: 'circle' } }>;
      return {
        geometry: compact({
          kind: 'circle',
          center: point3(geometry.center),
          normal: point3(geometry.normal),
          x_dir: geometry.xDir ? point3(geometry.xDir) : undefined,
          radius: geometry.radius,
        }),
        range: curveSpec.range,
        plane: curveSpec.plane ? idOf(curveSpec.plane) : undefined,
      };
    }
    case 'arcThrough': {
      const curveSpec = spec as Extract<CurveSpec, { geometry: { kind: 'arcThrough' } }>;
      return {
        geometry: {
          kind: 'arc_through',
          a: point3(geometry.a),
          via: point3(geometry.via),
          b: point3(geometry.b),
        },
        plane: curveSpec.plane ? idOf(curveSpec.plane) : undefined,
      };
    }
    case 'ellipse': {
      const curveSpec = spec as Extract<CurveSpec, { geometry: { kind: 'ellipse' } }>;
      return {
        geometry: {
          kind: 'ellipse',
          center: point3(geometry.center),
          normal: point3(geometry.normal),
          x_dir: point3(geometry.xDir),
          major_radius: geometry.majorRadius,
          minor_radius: geometry.minorRadius,
        },
        range: curveSpec.range,
        plane: curveSpec.plane ? idOf(curveSpec.plane) : undefined,
      };
    }
    case 'bspline': {
      const curveSpec = spec as Extract<CurveSpec, { geometry: { kind: 'bspline' } }>;
      return {
        geometry: compact({
          kind: 'bspline',
          points: geometry.points.map(point3),
          continuity: curveSpec.options?.continuity,
          degree_min: curveSpec.options?.degreeMin,
          degree_max: curveSpec.options?.degreeMax,
          tol3d: curveSpec.options?.tol3d,
        }),
        plane: curveSpec.plane
          ? idOf(curveSpec.plane)
          : curveSpec.options?.plane
            ? idOf(curveSpec.options.plane)
            : undefined,
      };
    }
    case 'bezier': {
      const curveSpec = spec as Extract<CurveSpec, { geometry: { kind: 'bezier' } }>;
      return {
        geometry: {
          kind: 'bezier',
          poles: geometry.poles.map(point3),
        },
        plane: curveSpec.plane ? idOf(curveSpec.plane) : undefined,
      };
    }
    case 'bezierChain': {
      const curveSpec = spec as Extract<CurveSpec, { geometry: { kind: 'bezierChain' } }>;
      return {
        geometry: {
          kind: 'bezier_chain',
          segments: geometry.segments.map(segment => segment.map(point3)),
        },
        plane: curveSpec.plane ? idOf(curveSpec.plane) : undefined,
      };
    }
  }
}

function normalizePolylineOptions(opts: { closed?: boolean; plane?: NcadId }): {
  closed?: boolean;
  plane?: string;
} {
  return {
    closed: opts.closed,
    plane: opts.plane ? idOf(opts.plane) : undefined,
  };
}

function normalizeOffsetJoin(join: OffsetOptions['join'] | undefined): MakeOffsetParams['join'] | undefined {
  if (join === 'round') return 'arc';
  if (join === 'miter') return 'intersection';
  return join;
}

function isSectionSpec(value: unknown): value is SectionSpec {
  return (
    typeof value === 'object'
    && value !== null
    && 'plane' in value
    && 'targets' in value
  );
}

function requiredPoint(value: Point3 | undefined, name: string): Point3 {
  if (value === undefined) {
    throw new Error(`section ${name} is required`);
  }
  return value;
}

function sectionRequest(spec: SectionSpec): WireSectionRequest {
  const depth = spec.depth
    ? compact({
        mode: spec.depth.mode,
        front: spec.depth.front,
        back: spec.depth.back,
        hidden_line: spec.depth.hiddenLine,
      }) as WireSectionRequest['depth']
    : undefined;
  return {
    plane: compact({
      origin: point3(spec.plane.origin),
      normal: point3(spec.plane.normal),
      x_axis: spec.plane.xAxis ? point3(spec.plane.xAxis) : undefined,
    }) as WireSectionRequest['plane'],
    targets: compact({
      include: spec.targets.include.map(idOf),
      exclude: spec.targets.exclude?.map(idOf),
      kinds: spec.targets.kinds,
    }) as WireSectionRequest['targets'],
    depth,
  };
}

function translationMatrix([x, y, z]: Point3): Matrix4Input {
  return [
    [1, 0, 0, x],
    [0, 1, 0, y],
    [0, 0, 1, z],
    [0, 0, 0, 1],
  ];
}

function compact<T extends Record<string, unknown>>(value: T): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined),
  );
}

/** Return a raw object id from either an id string or SDK handle-like object. */
export function idOf(value: NcadId): string {
  return typeof value === 'string' ? value : value.id;
}

type LiftPathSegment =
  | { kind: 'line'; start: Point3; end: Point3; length: number }
  | { kind: 'arc'; edge: AnalyticEdge; sweep: number; length: number }
  | { kind: 'sampled'; points: Point3[]; lengths: number[]; length: number };

async function smoothLiftCompositeEnd(
  source: CompositeCurveHandle,
  currentEnd: Point3,
  vector: Point3,
  opts: PathSmoothLiftOptions,
): Promise<NcadId[]> {
  const projection = await source.projectPoint(currentEnd);
  const tolerance = opts.endpointTolerance ?? 1.0e-3;
  if (projection.distance > tolerance) {
    throw new Error(
      `path.smoothLiftEnd endpoint is ${projection.distance} from the previous curve; tolerance is ${tolerance}`,
    );
  }

  const endU = projection.u;
  if (endU <= 1.0e-9) {
    throw new Error('path.smoothLiftEnd cannot lift a zero-length path');
  }

  const totalSampleCount = smoothLiftSampleCount(endU, opts.sampleCount);
  const segments = await smoothLiftSegments(source, endU, totalSampleCount);
  const totalLength = segments.reduce((sum, segment) => sum + segment.length, 0);
  if (segments.length === 0 || totalLength < 1.0e-9) {
    throw new Error('path.smoothLiftEnd cannot lift a zero-length path');
  }

  const segmentsToMerge: Point3[][] = [];
  let traveled = 0;
  for (const segment of segments) {
    const intervals = segmentLiftIntervals(segment);
    for (let i = 0; i < intervals; i += 1) {
      segmentsToMerge.push(liftedBezierInterval(
        segment,
        traveled,
        totalLength,
        vector,
        i / intervals,
        (i + 1) / intervals,
      ));
    }
    traveled += segment.length;
  }
  const lifted = await source.document.bezierChain(segmentsToMerge);
  return [lifted];
}

async function smoothLiftSegments(
  source: CompositeCurveHandle,
  endU: number,
  totalSampleCount: number,
): Promise<LiftPathSegment[]> {
  const edges = await source.analyticEdges();
  if (edges.length > 0) {
    const analyticSegments = edges.map(analyticLiftSegment);
    if (analyticSegments.every((segment) => segment !== null)) {
      return analyticSegments.filter((segment) => segment.length > 1.0e-9);
    }
  }
  return sampledParameterSegments(source, endU, totalSampleCount);
}

function analyticLiftSegment(edge: AnalyticEdge): LiftPathSegment | null {
  switch (edge.kind) {
    case 'line':
      if (!edge.a || !edge.b) return null;
      return {
        kind: 'line',
        start: edge.a,
        end: edge.b,
        length: distancePoints(edge.a, edge.b),
      };
    case 'arc':
      if (
        !edge.a
        || !edge.b
        || !edge.center
        || !edge.normal
        || !edge.x_dir
        || edge.radius === null
        || edge.u_start === null
        || edge.u_end === null
      ) {
        return null;
      }
      return {
        kind: 'arc',
        edge,
        sweep: edge.u_end - edge.u_start,
        length: Math.abs(edge.u_end - edge.u_start) * edge.radius,
      };
    default:
      return null;
  }
}

async function sampledParameterSegments(
  source: CompositeCurveHandle,
  endU: number,
  totalSampleCount: number,
): Promise<LiftPathSegment[]> {
  const segmentCount = Math.max(1, Math.ceil(endU - 1.0e-7));
  const result: LiftPathSegment[] = [];
  for (let segmentIndex = 0; segmentIndex < segmentCount; segmentIndex += 1) {
    const startU = segmentIndex;
    const finishU = Math.min(segmentIndex + 1, endU);
    if (finishU - startU <= 1.0e-9) continue;
    const intervals = Math.max(4, Math.ceil(totalSampleCount / segmentCount));
    const points: Point3[] = [];
    for (let i = 0; i <= intervals; i += 1) {
      const u = startU + ((finishU - startU) * i) / intervals;
      points.push((await source.sampleAt(u)).point);
    }
    const lengths = cumulativeLengths(points);
    const length = lengths[lengths.length - 1];
    if (length > 1.0e-9) {
      result.push({ kind: 'sampled', points, lengths, length });
    }
  }
  return result;
}

function segmentLiftIntervals(
  segment: LiftPathSegment,
): number {
  if (segment.kind === 'arc' && Math.abs(segment.sweep) > Math.PI / 2) {
    return Math.ceil(Math.abs(segment.sweep) / (Math.PI / 2));
  }
  return 1;
}

function liftedBezierInterval(
  segment: LiftPathSegment,
  traveled: number,
  totalLength: number,
  vector: Point3,
  t0: number,
  t1: number,
): Point3[] {
  const start = liftedFrame(segment, traveled, totalLength, vector, t0);
  const end = liftedFrame(segment, traveled, totalLength, vector, t1);
  const intervalLength = Math.max(1.0e-9, segment.length * (t1 - t0));
  const handleLength = bezierHandleLength(segment, t0, t1, intervalLength);
  return [
    start.point,
    addScaled(start.point, start.tangent, handleLength),
    addScaled(end.point, end.tangent, -handleLength),
    end.point,
  ];
}

function liftedFrame(
  segment: LiftPathSegment,
  traveled: number,
  totalLength: number,
  vector: Point3,
  t: number,
): { point: Point3; tangent: Point3 } {
  const frame = frameAtLiftSegment(segment, t);
  const rawProgress = (traveled + frame.length) / totalLength;
  const progress = smootherStep(rawProgress);
  const dz = smootherStepDerivative(rawProgress) / totalLength;
  return {
    point: addScaled(frame.point, vector, progress),
    tangent: unitPoint(addScaled(frame.tangent, vector, dz)),
  };
}

function frameAtLiftSegment(segment: LiftPathSegment, t: number): { point: Point3; tangent: Point3; length: number } {
  switch (segment.kind) {
    case 'line': {
      const tangent = unitPoint(subPoints(segment.end, segment.start));
      return {
        point: lerpPoints(segment.start, segment.end, t),
        tangent,
        length: segment.length * t,
      };
    }
    case 'arc': {
      const edge = segment.edge;
      const uStart = edge.u_start ?? 0;
      const u = uStart + segment.sweep * t;
      const point = t <= 1.0e-12 && edge.a
        ? edge.a
        : t >= 1 - 1.0e-12 && edge.b
          ? edge.b
          : pointOnArc(edge, u);
      return {
        point,
        tangent: tangentOnArc(edge, u, segment.sweep),
        length: segment.length * t,
      };
    }
    case 'sampled': {
      const targetLength = segment.length * t;
      return {
        point: pointAtSampledLength(segment.points, segment.lengths, targetLength),
        tangent: tangentAtSampledLength(segment.points, segment.lengths, targetLength),
        length: targetLength,
      };
    }
  }
}

function bezierHandleLength(segment: LiftPathSegment, t0: number, t1: number, fallback: number): number {
  if (segment.kind === 'arc' && segment.edge.radius !== null) {
    const sweep = Math.abs(segment.sweep * (t1 - t0));
    return (4 / 3) * Math.tan(sweep / 4) * segment.edge.radius;
  }
  return fallback / 3;
}

function pointOnArc(edge: AnalyticEdge, u: number): Point3 {
  if (!edge.center || !edge.normal || !edge.x_dir || edge.radius === null) {
    throw new Error('path.smoothLiftEnd cannot sample malformed arc');
  }
  const xDir = unitPoint(edge.x_dir);
  const yDir = unitPoint(crossPoints(edge.normal, xDir));
  return addScaled(
    addScaled(edge.center, xDir, edge.radius * Math.cos(u)),
    yDir,
    edge.radius * Math.sin(u),
  );
}

function tangentOnArc(edge: AnalyticEdge, u: number, sweep: number): Point3 {
  if (!edge.normal || !edge.x_dir) {
    throw new Error('path.smoothLiftEnd cannot sample malformed arc');
  }
  const xDir = unitPoint(edge.x_dir);
  const yDir = unitPoint(crossPoints(edge.normal, xDir));
  const tangent = addScaled(
    addScaled([0, 0, 0], xDir, -Math.sin(u)),
    yDir,
    Math.cos(u),
  );
  return sweep >= 0 ? unitPoint(tangent) : unitPoint(scalePoint(tangent, -1));
}

function pointAtSampledLength(points: Point3[], lengths: number[], targetLength: number): Point3 {
  for (let i = 1; i < points.length; i += 1) {
    if (targetLength <= lengths[i]) {
      const span = lengths[i] - lengths[i - 1];
      const t = span > 1.0e-9 ? (targetLength - lengths[i - 1]) / span : 0;
      return lerpPoints(points[i - 1], points[i], t);
    }
  }
  return points[points.length - 1];
}

function tangentAtSampledLength(points: Point3[], lengths: number[], targetLength: number): Point3 {
  for (let i = 1; i < points.length; i += 1) {
    if (targetLength <= lengths[i]) {
      return unitPoint(subPoints(points[i], points[i - 1]));
    }
  }
  return unitPoint(subPoints(points[points.length - 1], points[points.length - 2]));
}

function cumulativeLengths(points: Point3[]): number[] {
  const result: number[] = [0];
  for (let i = 1; i < points.length; i += 1) {
    result.push(result[i - 1] + distancePoints(points[i - 1], points[i]));
  }
  return result;
}

function smoothLiftSampleCount(endU: number, explicit: number | undefined): number {
  if (explicit !== undefined) {
    const value = Math.floor(explicit);
    if (value < 2) {
      throw new Error('path.smoothLiftEnd sampleCount must be at least 2');
    }
    return value;
  }
  return Math.max(24, Math.min(240, Math.ceil(Math.max(1, endU) * 16)));
}

function smootherStep(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function smootherStepDerivative(t: number): number {
  return 30 * t * t * (t - 1) * (t - 1);
}

function lerpPoints(a: Point3, b: Point3, t: number): Point3 {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function subPoints(a: Point3, b: Point3): Point3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function scalePoint(point: Point3, scale: number): Point3 {
  return [point[0] * scale, point[1] * scale, point[2] * scale];
}

function crossPoints(a: Point3, b: Point3): Point3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function unitPoint(point: Point3): Point3 {
  const length = Math.hypot(point[0], point[1], point[2]);
  if (length < 1.0e-9) {
    throw new Error('path.smoothLiftEnd cannot normalize zero vector');
  }
  return [point[0] / length, point[1] / length, point[2] / length];
}

type TangentCurveHandle = CurveHandle | CompositeCurveHandle;

async function makeTangentLineAt(source: TangentCurveHandle, u: number): Promise<CurveHandle> {
  const { point, tangent } = await tangentFrame(source, u);
  return source.document.line(point, tangent);
}

async function makeTangentRayAt(source: TangentCurveHandle, u: number): Promise<CurveHandle> {
  const { point, tangent } = await tangentFrame(source, u);
  return source.document.ray(point, tangent);
}

async function makeTangentSegmentAt(
  source: TangentCurveHandle,
  u: number,
  length: number,
): Promise<CurveHandle> {
  const { point, tangent } = await tangentFrame(source, u);
  const end = addScaled(point, tangent, length);
  return length < 0
    ? source.document.segment(end, point)
    : source.document.segment(point, end);
}

async function tangentFrame(
  source: TangentCurveHandle,
  u: number,
): Promise<{ point: Point3; tangent: Point3 }> {
  const sample = await source.tangentSampleAt(u, { normalize: true });
  if (!sample.tangent) {
    throw new Error(`cannot resolve tangent at ${u}`);
  }
  return { point: sample.point, tangent: sample.tangent };
}

function addScaled(point: Point3, vector: Point3, scale: number): Point3 {
  return [
    point[0] + vector[0] * scale,
    point[1] + vector[1] * scale,
    point[2] + vector[2] * scale,
  ];
}

function addPoints(a: Point3, b: Point3): Point3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function distancePoints(a: Point3, b: Point3): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function pointInputOrNull(value: Point3 | NcadId): Point3 | null {
  return Array.isArray(value) ? point3(value) : null;
}

function point3(value: Point3): Point3 {
  if (value.length !== 3) {
    throw new Error(`expected [x, y, z], got ${value.length} values`);
  }
  return [Number(value[0]), Number(value[1]), Number(value[2])];
}

function normalizePointMap(points: Record<string, Point3>): Record<string, Point3> {
  return Object.fromEntries(
    Object.entries(points).map(([name, point]) => [name, point3(point)]),
  );
}

function normalizeVisualAttrs(attrs: VisualAttrs): {
  opacity?: number;
  color?: Point3;
  hidden?: boolean;
} {
  return {
    opacity: attrs.opacity,
    color: attrs.color ? point3(attrs.color) : undefined,
    hidden: attrs.hidden,
  };
}
