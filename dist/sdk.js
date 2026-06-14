/** High-level document facade used by playground scripts. */
export class NcadDocument {
    client;
    id;
    /** Wrap an existing server document id with an SDK document handle. */
    constructor(client, id) {
        this.client = client;
        this.id = id;
    }
    /** Create an analytic point. Alias: {@link point}. */
    async addPoint(p) {
        const created = await this.client.makePoint(this.id, point3(p));
        return new PointHandle(this, created.id);
    }
    /** Create an analytic point. */
    point(p) {
        return this.addPoint(p);
    }
    async addCurve(...args) {
        if (typeof args[0] === 'string') {
            return this.addCurveFromKind(args[0], args.slice(1));
        }
        return this.addCurveFromSpec(args[0]);
    }
    /** Create an unbounded analytic line. */
    line(origin, direction, options) {
        return this.addCurve('line', origin, direction, options);
    }
    /** Create a ray: a line bounded from parameter 0 toward `direction`. */
    ray(origin, direction, options) {
        return this.addCurve('ray', origin, direction, options);
    }
    /** Create a bounded line segment between two points. */
    segment(a, b, options) {
        return this.addCurve('segment', a, b, options);
    }
    /** Create a full analytic circle. */
    circle(center, normal, radius) {
        return this.addCurve('circle', center, normal, radius);
    }
    /** Create a circular arc on a circle parameterized in radians. */
    arc(center, normal, radius, start, end) {
        return this.addCurve('arc', center, normal, radius, start, end);
    }
    /** Create a circular arc through three points. */
    arcThrough(a, via, b, options) {
        return this.addCurve('arcThrough', a, via, b, options);
    }
    /** Create a full analytic ellipse. */
    ellipse(center, normal, xDir, majorRadius, minorRadius) {
        return this.addCurve('ellipse', center, normal, xDir, majorRadius, minorRadius);
    }
    /** Create an ellipse arc parameterized in radians. */
    ellipseArc(center, normal, xDir, majorRadius, minorRadius, start, end) {
        return this.addCurve('ellipseArc', center, normal, xDir, majorRadius, minorRadius, start, end);
    }
    /** Interpolate a B-spline through points. */
    bspline(points, options = {}) {
        return this.addCurve('bspline', points, options);
    }
    /** Create an exact Bezier curve from control poles. */
    bezier(poles, options) {
        return this.addCurve('bezier', poles, options);
    }
    /** Create a single B-spline curve by concatenating connected Bezier segments. */
    bezierChain(segments, options) {
        return this.addCurve('bezierChain', segments, options);
    }
    /** Start a declarative composite path builder. */
    path() {
        return new PathBuilder(this);
    }
    async offset(basis, distance, options = {}) {
        const created = await this.client.makeOffset(this.id, compact({
            basis: idOf(basis),
            distance,
            join: normalizeOffsetJoin(options.join),
        }));
        const handle = handleFor(this, created);
        if (handle instanceof CurveHandle || handle instanceof CompositeCurveHandle) {
            return handle;
        }
        throw new Error(`make_offset returned unsupported kind: ${created.kind}`);
    }
    async trim(basis, start, end) {
        const created = await this.client.trimCurve(this.id, {
            basis: idOf(basis),
            start,
            end,
        });
        const handle = handleFor(this, created);
        if (handle instanceof CurveHandle || handle instanceof CompositeCurveHandle) {
            return handle;
        }
        throw new Error(`trim_curve returned unsupported kind: ${created.kind}`);
    }
    async reverse(basis) {
        const created = await this.client.reverseCurve(this.id, {
            basis: idOf(basis),
        });
        const handle = handleFor(this, created);
        if (handle instanceof CurveHandle || handle instanceof CompositeCurveHandle) {
            return handle;
        }
        throw new Error(`reverse_curve returned unsupported kind: ${created.kind}`);
    }
    async trimBetween(basis, start, end, opts = {}) {
        const basisId = idOf(basis);
        const uStart = await this.parameterAt(basisId, start);
        const uEnd = await this.parameterAt(basisId, end);
        return opts.direction === 'reverse'
            ? this.trim(basisId, uEnd, uStart)
            : this.trim(basisId, uStart, uEnd);
    }
    async parameterAt(curve, point) {
        const value = Array.isArray(point) ? point3(point) : idOf(point);
        const projection = await this.client.projectPoint(this.id, curve, value);
        return projection.u;
    }
    /** Replace a composite curve point by index. Negative index means from the end. */
    async setPolylinePoint(basis, index, point) {
        const created = await this.client.movePolylinePoint(this.id, {
            basis: idOf(basis),
            index,
            point: point3(point),
        });
        if (created.kind !== 'polyline') {
            throw new Error(`move_polyline_point returned unsupported kind: ${created.kind}`);
        }
        return new CompositeCurveHandle(this, created.id);
    }
    /** Translate one composite curve point by index. Negative index means from the end. */
    async translatePolylinePoint(basis, index, vector) {
        const created = await this.client.movePolylinePoint(this.id, {
            basis: idOf(basis),
            index,
            vector: point3(vector),
        });
        if (created.kind !== 'polyline') {
            throw new Error(`move_polyline_point returned unsupported kind: ${created.kind}`);
        }
        return new CompositeCurveHandle(this, created.id);
    }
    /** Create a composite curve from vertices. */
    async polyline(points, opts = {}) {
        const created = await this.client.makePolyline(this.id, points.map(point3), normalizePolylineOptions(opts));
        return new CompositeCurveHandle(this, created.id);
    }
    /** Create a composite curve from line/arc segments. */
    async composite(segments, opts = {}) {
        const created = await this.client.makePolylineSegments(this.id, segments, normalizePolylineOptions(opts));
        return new CompositeCurveHandle(this, created.id);
    }
    /** Join existing curve-like items into one composite curve. */
    async join(items, opts = {}) {
        const created = await this.client.join(this.id, items.map(idOf), opts);
        if (created.kind !== 'polyline') {
            throw new Error(`join returned unsupported kind: ${created.kind}`);
        }
        return new CompositeCurveHandle(this, created.id);
    }
    /** Create an analytic plane. Alias: {@link plane}. */
    async addPlane(origin, normal, xDir) {
        const created = await this.client.makePlane(this.id, point3(origin), point3(normal), point3(xDir));
        return new PlaneHandle(this, created.id);
    }
    /** Create an analytic plane. */
    plane(origin, normal, xDir) {
        return this.addPlane(origin, normal, xDir);
    }
    /** Create a circular planar region directly from center, normal, and radius. */
    async circleRegion(center, normal, radius) {
        const created = await this.client.makeCircleRegion(this.id, point3(center), point3(normal), radius);
        return new RegionHandle(this, created.id);
    }
    /** Create a planar region from a closed outer contour and optional holes. */
    async region(outer, holes = []) {
        const created = await this.client.makeRegion(this.id, idOf(outer), holes.map(idOf));
        return new RegionHandle(this, created.id);
    }
    /** Extrude a region by a vector into a solid. */
    async extrude(region, vector) {
        const created = await this.client.extrude(this.id, idOf(region), point3(vector));
        return new SolidHandle(this, created.id);
    }
    /** Sweep a region along a spine curve. */
    async sweep(region, spine, opts = {}) {
        const created = await this.client.sweep(this.id, idOf(region), idOf(spine), opts);
        return new SolidHandle(this, created.id);
    }
    /** Sweep a circular profile along a spine. Alias: {@link pipe}. */
    async sweepCircle(spine, diameter, opts = {}) {
        const created = await this.client.sweepCircle(this.id, idOf(spine), diameter, { smooth: opts.smooth });
        if (!opts.keepAxis) {
            await this.setVisual(spine, { hidden: true });
        }
        return new SolidHandle(this, created.id);
    }
    /** Sweep a circular profile along a spine. */
    pipe(spine, diameter, opts = {}) {
        return this.sweepCircle(spine, diameter, opts);
    }
    /** Return nearest points between two line-like curves. */
    closestPointsBetweenLines(a, b) {
        return this.client.closestPointsBetweenLines(this.id, idOf(a), idOf(b));
    }
    /** Create a solid cylinder around an arbitrary axis. */
    async cylinder(axisOrigin, axisDir, radius, height) {
        const created = await this.client.makeCylinder(this.id, point3(axisOrigin), point3(axisDir), radius, height);
        return new SolidHandle(this, created.id);
    }
    /** Boolean cut: subtract `b` from `a`. */
    async cut(a, b) {
        const created = await this.client.cut(this.id, idOf(a), idOf(b));
        return new SolidHandle(this, created.id);
    }
    /** Boolean fuse/union of two solids. */
    async fuse(a, b) {
        const created = await this.client.fuse(this.id, idOf(a), idOf(b));
        return new SolidHandle(this, created.id);
    }
    /** Boolean fuse/union of many solids. */
    async fuseMany(targets, opts = {}) {
        const created = await this.client.fuseMany(this.id, targets.map(idOf), opts);
        return solidHandleResult(this, created);
    }
    /** Split a shape-like object into connected solid components. */
    async explodeComponents(target, opts = {}) {
        const created = await this.client.explodeComponents(this.id, idOf(target), opts);
        return created.ids.map((id) => new SolidHandle(this, id));
    }
    /** Boolean common/intersection of two solids. */
    async common(a, b) {
        const created = await this.client.common(this.id, idOf(a), idOf(b));
        return new SolidHandle(this, created.id);
    }
    /** Group graph nodes under one group object. */
    async group(members) {
        const created = await this.client.group(this.id, members.map(idOf));
        return new GroupHandle(this, created.id);
    }
    /** Create a block definition from a root object and named anchors. */
    async block(root, anchors, opts = {}) {
        const created = await this.client.makeBlock(this.id, idOf(root), normalizePointMap(anchors), { insertion: point3(opts.insertion ?? [0, 0, 0]) });
        return new BlockDefinitionHandle(this, created.id);
    }
    /** Create a block definition from a root object and named anchors. */
    makeBlock(root, anchors, opts = {}) {
        return this.block(root, anchors, opts);
    }
    /** Insert a block definition into the document. */
    async insertBlock(definition, insertion, opts = {}) {
        const created = await this.client.insertBlock(this.id, idOf(definition), point3(insertion), { rotationDeg: point3(opts.rotationDeg ?? [0, 0, 0]) });
        return new BlockInstanceHandle(this, created.id);
    }
    /** Resolve a named block anchor point in a definition or instance. */
    blockAnchor(target, name) {
        return this.client.blockAnchor(this.id, idOf(target), name);
    }
    async section(targetOrSpec, origin, normal, xAxis) {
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
    async transform(target, matrix) {
        const created = await this.client.transform(this.id, idOf(target), matrix);
        return handleFor(this, created);
    }
    async translate(target, vector) {
        return this.transform(target, translationMatrix(point3(vector)));
    }
    /** Convert a raw creation response to a typed handle. */
    handle(created) {
        return handleFor(this, created);
    }
    /** Create a generic object handle for an existing id. */
    object(id, kind = 'solid') {
        return new NcadObjectHandle(this, id, kind);
    }
    /** Create a curve handle for an existing id. */
    curve(id) {
        return new CurveHandle(this, id);
    }
    /** Set render-only visual attributes on an object. */
    async setVisual(target, attrs) {
        return this.client.setVisual(this.id, idOf(target), normalizeVisualAttrs(attrs));
    }
    /** Delete an object from the document graph. */
    delete(target) {
        return this.client.delete(this.id, idOf(target));
    }
    /** Recompute the full document or one target subtree. */
    recompute(target) {
        return this.client.recompute(this.id, target ? idOf(target) : undefined);
    }
    /** Read graph metadata for an object. */
    getNode(target) {
        return this.client.getNode(this.id, idOf(target));
    }
    /** Fetch an object's axis-aligned bounding box. */
    bbox(target) {
        return this.client.bbox(this.id, idOf(target));
    }
    /** Alias for `section(spec)` when the caller wants JSON explicitly. */
    sectionJson(spec) {
        return this.client.sectionJson(this.id, sectionRequest(spec));
    }
    /** Extract analytic edges from a shape-like object. */
    getAnalyticEdges(target) {
        return this.client.getAnalyticEdges(this.id, idOf(target));
    }
    /** Tessellate a solid into a 0-based indexed triangle mesh in document units. */
    triangulate(target, opts = {}) {
        return this.client.triangulateSolid(this.id, idOf(target), opts);
    }
    async addCurveFromKind(kind, params) {
        switch (kind) {
            case 'line':
                return this.addCurveFromSpec({
                    geometry: { kind, origin: params[0], direction: params[1] },
                    range: { kind: 'unbounded' },
                    plane: params[2]?.plane,
                });
            case 'ray':
                return this.addCurveFromSpec({
                    geometry: { kind: 'line', origin: params[0], direction: params[1] },
                    range: { kind: 'from', start: 0 },
                    plane: params[2]?.plane,
                });
            case 'segment':
                return this.addCurveFromSpec({
                    ...segmentSpec(params[0], params[1]),
                    plane: params[2]?.plane,
                });
            case 'circle':
                return this.addCurveFromSpec({
                    geometry: {
                        kind,
                        center: params[0],
                        normal: params[1],
                        radius: params[2],
                    },
                });
            case 'arc':
                return this.addCurveFromSpec({
                    geometry: {
                        kind: 'circle',
                        center: params[0],
                        normal: params[1],
                        radius: params[2],
                    },
                    range: { kind: 'bounded', start: params[3], end: params[4] },
                });
            case 'arcThrough':
                return this.addCurveFromSpec({
                    geometry: {
                        kind: 'arcThrough',
                        a: params[0],
                        via: params[1],
                        b: params[2],
                    },
                    plane: params[3]?.plane,
                });
            case 'ellipse':
                return this.addCurveFromSpec({
                    geometry: {
                        kind,
                        center: params[0],
                        normal: params[1],
                        xDir: params[2],
                        majorRadius: params[3],
                        minorRadius: params[4],
                    },
                });
            case 'ellipseArc':
                return this.addCurveFromSpec({
                    geometry: {
                        kind: 'ellipse',
                        center: params[0],
                        normal: params[1],
                        xDir: params[2],
                        majorRadius: params[3],
                        minorRadius: params[4],
                    },
                    range: { kind: 'bounded', start: params[5], end: params[6] },
                });
            case 'bspline':
                return this.addCurveFromSpec({
                    geometry: { kind, points: params[0] },
                    options: params[1] ?? {},
                });
            case 'bezier':
                return this.addCurveFromSpec({
                    geometry: { kind, poles: params[0] },
                    plane: params[1]?.plane,
                });
            case 'bezierChain':
                return this.addCurveFromSpec({
                    geometry: { kind, segments: params[0] },
                    plane: params[1]?.plane,
                });
            default:
                throw new Error(`unsupported curve helper: ${kind}`);
        }
    }
    async addCurveFromSpec(spec) {
        const created = await this.client.makeCurve(this.id, makeCurveParams(spec));
        if (created.kind !== 'curve') {
            throw new Error(`make_curve returned unsupported kind: ${created.kind}`);
        }
        return new CurveHandle(this, created.id);
    }
}
/** Fluent builder for composite curves made of existing curves and segments. */
export class PathBuilder {
    document;
    steps = [];
    /** Create a builder bound to one document. Prefer `document.path()`. */
    constructor(document) {
        this.document = document;
    }
    /** Add an existing curve or composite curve to the path. */
    add(item) {
        this.steps.push({ kind: 'add', item });
        return this;
    }
    /** Add an existing curve or composite curve to the path. */
    addCurve(item) {
        return this.add(item);
    }
    /** Set the current point for following `lineTo`/`arcTo` steps. */
    startAt(point) {
        this.steps.push({ kind: 'startAt', point });
        return this;
    }
    /** Set the current point for following `addLine`/`addArc` steps. */
    startPoint(point) {
        return this.startAt(point);
    }
    /** Add a line segment from the current point to `point`. */
    lineTo(point) {
        this.steps.push({ kind: 'lineTo', point });
        return this;
    }
    /** Add a line segment from the current point to `point`. */
    addLine(point) {
        return this.lineTo(point);
    }
    /** Add a circular arc from the current point to `point` through `opts.via`. */
    arcTo(point, opts) {
        this.steps.push({ kind: 'arcTo', point, via: opts.via });
        return this;
    }
    /** Add a circular arc from the current point to `point` through `opts.via`. */
    addArc(point, opts) {
        return this.arcTo(point, opts);
    }
    /** Add a trimmed copy of `curve` between native parameters. */
    trim(curve, start, end) {
        this.steps.push({ kind: 'trim', curve, start, end });
        return this;
    }
    /** Add a trimmed arc/curve copy between native parameters. */
    arcOn(curve, start, end) {
        return this.trim(curve, start, end);
    }
    /** Add the portion of `curve` between points/ids projected onto it. */
    follow(curve, start, end, opts = {}) {
        this.steps.push({ kind: 'follow', curve, start, end, opts });
        return this;
    }
    /** Add the portion of `curve` between points/ids projected onto it. */
    trimBetween(curve, start, end, opts = {}) {
        return this.follow(curve, start, end, opts);
    }
    /** Add a line segment tangent to `curve` at parameter `u`. */
    tangentSegment(curve, u, length) {
        this.steps.push({ kind: 'tangentSegment', curve, u, length });
        return this;
    }
    /** Translate the last composite curve endpoint by `vector`. */
    liftEnd(vector, opts = {}) {
        this.steps.push({ kind: 'liftEnd', vector, opts });
        return this;
    }
    /** Rebuild the previous composite so its end is lifted by `vector` across the whole path. */
    smoothLiftEnd(vector, opts = {}) {
        this.steps.push({ kind: 'smoothLiftEnd', vector, opts });
        return this;
    }
    /** Build and join all path steps into one composite curve. */
    async build(opts = {}) {
        const items = [];
        const pendingSegments = [];
        let lastPoint = null;
        const flushPending = async () => {
            if (pendingSegments.length === 0)
                return;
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
export class NcadObjectHandle {
    document;
    id;
    kind;
    /** Create a handle for an existing object id. */
    constructor(document, id, kind) {
        this.document = document;
        this.id = id;
        this.kind = kind;
    }
    /** Set render-only visual attributes. */
    setVisual(attrs) {
        return this.document.setVisual(this, attrs);
    }
    /** Delete this object from its document graph. */
    delete() {
        return this.document.delete(this);
    }
    /** Read graph metadata for this object. */
    getNode() {
        return this.document.getNode(this);
    }
    /** Fetch this object's axis-aligned bounding box. */
    bbox() {
        return this.document.bbox(this);
    }
    /** Transform this object by a 4x4 matrix. */
    transform(matrix) {
        return this.document.transform(this, matrix);
    }
    /** Translate this object by a vector. */
    translate(vector) {
        return this.document.translate(this, vector);
    }
    /** Return the object id. */
    toString() {
        return this.id;
    }
}
/** Handle for an analytic point object. */
export class PointHandle extends NcadObjectHandle {
    /** Create a point handle for an existing point id. */
    constructor(document, id) {
        super(document, id, 'point');
    }
}
/** Handle for an analytic curve object. */
export class CurveHandle extends NcadObjectHandle {
    /** Create a curve handle for an existing curve id. */
    constructor(document, id) {
        super(document, id, 'curve');
    }
    /** Sample point and optional tangent at native parameter `u`. */
    sampleAt(u) {
        return this.document.client.sampleCurve(this.document.id, this.id, u);
    }
    /** Sample only the point at native parameter `u`. */
    async pointAt(u) {
        const sample = await this.sampleAt(u);
        return sample.point;
    }
    /** Sample normalized tangent at native parameter `u`. */
    async tangentAt(u, opts = {}) {
        const sample = await this.document.client.tangentAt(this.document.id, this.id, u, opts);
        return sample.tangent;
    }
    /** Sample point and tangent at native parameter `u`. */
    tangentSampleAt(u, opts = {}) {
        return this.document.client.tangentAt(this.document.id, this.id, u, opts);
    }
    /** Create an unbounded tangent line at parameter `u`. */
    tangentLineAt(u) {
        return makeTangentLineAt(this, u);
    }
    /** Create a tangent ray at parameter `u`. */
    tangentRayAt(u) {
        return makeTangentRayAt(this, u);
    }
    /** Create a bounded tangent segment at parameter `u`. */
    tangentSegmentAt(u, length) {
        return makeTangentSegmentAt(this, u, length);
    }
    /** Project a point or point object onto this curve. */
    projectPoint(point) {
        const value = Array.isArray(point) ? point3(point) : idOf(point);
        return this.document.client.projectPoint(this.document.id, this.id, value);
    }
    /** Project a point or point object and return the nearest parameter. */
    async parameterAt(point) {
        const projection = await this.projectPoint(point);
        return projection.u;
    }
    /** Offset this curve in its sketch plane. */
    async offset(distance, options = {}) {
        const offset = await this.document.offset(this, distance, options);
        if (!(offset instanceof CurveHandle)) {
            throw new Error('curve offset returned unsupported handle type');
        }
        return offset;
    }
    /** Trim this curve between two native parameters. */
    async trim(start, end) {
        const trimmed = await this.document.trim(this, start, end);
        if (!(trimmed instanceof CurveHandle)) {
            throw new Error('curve trim returned unsupported handle type');
        }
        return trimmed;
    }
    /** Reverse this curve's parameter direction. */
    async reverse() {
        const reversed = await this.document.reverse(this);
        if (!(reversed instanceof CurveHandle)) {
            throw new Error('curve reverse returned unsupported handle type');
        }
        return reversed;
    }
    /** Trim this curve between two projected points or point ids. */
    async trimBetween(start, end, opts = {}) {
        const trimmed = await this.document.trimBetween(this, start, end, opts);
        if (!(trimmed instanceof CurveHandle)) {
            throw new Error('curve trimBetween returned unsupported handle type');
        }
        return trimmed;
    }
    /** Return one intersection point with another curve-like object, if any. */
    async intersect(other, opts = {}) {
        return this.document.client.intersect(this.document.id, this.id, idOf(other), opts);
    }
    /** Return intersection points with another curve-like object. */
    async intersections(other, opts = {}) {
        const point = await this.intersect(other, opts);
        return point ? [point] : [];
    }
    /** Find common tangents between this curve and another curve. */
    commonTangents(other, planeNormal, opts = {}) {
        return this.document.client.commonTangent(this.document.id, this.id, idOf(other), point3(planeNormal), opts);
    }
    /** Return nearest points between this line-like curve and another one. */
    closestPointsToLine(other) {
        return this.document.closestPointsBetweenLines(this, other);
    }
    /** Sweep a circular profile along this curve. Alias: {@link pipe}. */
    sweepCircle(diameter, opts = {}) {
        return this.document.sweepCircle(this, diameter, opts);
    }
    /** Sweep a circular profile along this curve. */
    pipe(diameter, opts = {}) {
        return this.sweepCircle(diameter, opts);
    }
}
/** Handle for a composite curve object backed by server kind `polyline`. */
export class CompositeCurveHandle extends NcadObjectHandle {
    /** Create a composite curve handle for an existing polyline id. */
    constructor(document, id) {
        super(document, id, 'polyline');
    }
    /** Project a point or point object onto this composite curve. */
    projectPoint(point) {
        const value = Array.isArray(point) ? point3(point) : idOf(point);
        return this.document.client.projectPoint(this.document.id, this.id, value);
    }
    /** Sample point and optional tangent at composite parameter `u`. */
    sampleAt(u) {
        return this.document.client.sampleCurve(this.document.id, this.id, u);
    }
    /** Sample only the point at composite parameter `u`. */
    async pointAt(u) {
        const sample = await this.sampleAt(u);
        return sample.point;
    }
    /** Sample normalized tangent at composite parameter `u`. */
    async tangentAt(u, opts = {}) {
        const sample = await this.document.client.tangentAt(this.document.id, this.id, u, opts);
        return sample.tangent;
    }
    /** Sample point and tangent at composite parameter `u`. */
    tangentSampleAt(u, opts = {}) {
        return this.document.client.tangentAt(this.document.id, this.id, u, opts);
    }
    /** Create an unbounded tangent line at parameter `u`. */
    tangentLineAt(u) {
        return makeTangentLineAt(this, u);
    }
    /** Create a tangent ray at parameter `u`. */
    tangentRayAt(u) {
        return makeTangentRayAt(this, u);
    }
    /** Create a bounded tangent segment at parameter `u`. */
    tangentSegmentAt(u, length) {
        return makeTangentSegmentAt(this, u, length);
    }
    /** Project a point or point object and return the nearest parameter. */
    async parameterAt(point) {
        const projection = await this.projectPoint(point);
        return projection.u;
    }
    /** Trim this composite curve between two native parameters. */
    async trim(start, end) {
        const trimmed = await this.document.trim(this, start, end);
        if (!(trimmed instanceof CompositeCurveHandle)) {
            throw new Error('polyline trim returned unsupported handle type');
        }
        return trimmed;
    }
    /** Reverse this composite curve's direction. */
    async reverse() {
        const reversed = await this.document.reverse(this);
        if (!(reversed instanceof CompositeCurveHandle)) {
            throw new Error('polyline reverse returned unsupported handle type');
        }
        return reversed;
    }
    /** Trim this composite curve between two projected points or point ids. */
    async trimBetween(start, end, opts = {}) {
        const trimmed = await this.document.trimBetween(this, start, end, opts);
        if (!(trimmed instanceof CompositeCurveHandle)) {
            throw new Error('polyline trimBetween returned unsupported handle type');
        }
        return trimmed;
    }
    /** Replace a vertex/control point by index. Negative index means from the end. */
    setPoint(index, point) {
        return this.document.setPolylinePoint(this, index, point);
    }
    /** Translate a vertex/control point by index. Negative index means from the end. */
    translatePoint(index, vector) {
        return this.document.translatePolylinePoint(this, index, vector);
    }
    /** Offset this composite curve in its sketch plane. */
    async offset(distance, options = {}) {
        const offset = await this.document.offset(this, distance, options);
        if (!(offset instanceof CompositeCurveHandle)) {
            throw new Error('polyline offset returned unsupported handle type');
        }
        return offset;
    }
    /** Create a planar region from this closed composite curve. */
    region(holes = []) {
        return this.document.region(this, holes);
    }
    /** Extract analytic line/arc/circle edges from this composite curve. */
    analyticEdges() {
        return this.document.getAnalyticEdges(this);
    }
    /** Sweep a circular profile along this composite curve. Alias: {@link pipe}. */
    async sweepCircle(diameter, opts = {}) {
        return this.document.sweepCircle(this, diameter, opts);
    }
    /** Sweep a circular profile along this composite curve. */
    pipe(diameter, opts = {}) {
        return this.sweepCircle(diameter, opts);
    }
}
/** Handle for an analytic plane object. */
export class PlaneHandle extends NcadObjectHandle {
    /** Create a plane handle for an existing plane id. */
    constructor(document, id) {
        super(document, id, 'plane');
    }
}
/** Handle for a planar region object. */
export class RegionHandle extends NcadObjectHandle {
    /** Create a region handle for an existing region id. */
    constructor(document, id) {
        super(document, id, 'region');
    }
    /** Extrude this region by a vector into a solid. */
    extrude(vector) {
        return this.document.extrude(this, vector);
    }
    /** Sweep this region along a spine curve. */
    sweep(spine, opts = {}) {
        return this.document.sweep(this, spine, opts);
    }
}
/** Handle for a solid object. */
export class SolidHandle extends NcadObjectHandle {
    /** Create a solid handle for an existing solid id. */
    constructor(document, id) {
        super(document, id, 'solid');
    }
    /** Boolean cut: subtract `other` from this solid. */
    cut(other) {
        return this.document.cut(this, other);
    }
    /** Boolean fuse/union with another solid. */
    fuse(other) {
        return this.document.fuse(this, other);
    }
    fuseMany(others, opts = {}) {
        return this.document.fuseMany([this, ...others], opts);
    }
    /** Split this solid or compound solid into connected solid components. */
    explodeComponents(opts = {}) {
        return this.document.explodeComponents(this, opts);
    }
    /** Boolean common/intersection with another solid. */
    common(other) {
        return this.document.common(this, other);
    }
    /** Tessellate this solid into a 0-based indexed triangle mesh in document units. */
    triangulate(opts = {}) {
        return this.document.triangulate(this, opts);
    }
}
/** Handle for a group object. */
export class GroupHandle extends NcadObjectHandle {
    /** Create a group handle for an existing group id. */
    constructor(document, id) {
        super(document, id, 'group');
    }
}
/** Handle for a reusable block definition. */
export class BlockDefinitionHandle extends NcadObjectHandle {
    /** Create a block definition handle for an existing definition id. */
    constructor(document, id) {
        super(document, id, 'block_definition');
    }
    /** Insert this block definition into the document. */
    insert(insertion, opts = {}) {
        return this.document.insertBlock(this, insertion, opts);
    }
}
/** Handle for an inserted block instance. */
export class BlockInstanceHandle extends NcadObjectHandle {
    /** Create a block instance handle for an existing instance id. */
    constructor(document, id) {
        super(document, id, 'block_instance');
    }
    /** Resolve a named anchor point on this block instance. */
    anchor(name) {
        return this.document.blockAnchor(this, name);
    }
}
function handleFor(document, created) {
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
function solidHandleResult(document, created) {
    if ('ids' in created) {
        return created.ids.map((id) => new SolidHandle(document, id));
    }
    if (created.kind !== 'solid') {
        throw new Error(`expected solid result, got ${created.kind}`);
    }
    return new SolidHandle(document, created.id);
}
function segmentSpec(a, b) {
    const p0 = point3(a);
    const p1 = point3(b);
    const direction = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
    const length = Math.hypot(direction[0], direction[1], direction[2]);
    if (length < 1.0e-12) {
        throw new Error('segment endpoints must differ');
    }
    return {
        geometry: { kind: 'line', origin: p0, direction },
        range: { kind: 'bounded', start: 0, end: length },
    };
}
function makeCurveParams(spec) {
    const { geometry } = spec;
    switch (geometry.kind) {
        case 'line': {
            const curveSpec = spec;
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
            const curveSpec = spec;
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
            const curveSpec = spec;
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
            const curveSpec = spec;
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
            const curveSpec = spec;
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
            const curveSpec = spec;
            return {
                geometry: {
                    kind: 'bezier',
                    poles: geometry.poles.map(point3),
                },
                plane: curveSpec.plane ? idOf(curveSpec.plane) : undefined,
            };
        }
        case 'bezierChain': {
            const curveSpec = spec;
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
function normalizePolylineOptions(opts) {
    return {
        closed: opts.closed,
        plane: opts.plane ? idOf(opts.plane) : undefined,
    };
}
function normalizeOffsetJoin(join) {
    if (join === 'round')
        return 'arc';
    if (join === 'miter')
        return 'intersection';
    return join;
}
function isSectionSpec(value) {
    return (typeof value === 'object'
        && value !== null
        && 'plane' in value
        && 'targets' in value);
}
function requiredPoint(value, name) {
    if (value === undefined) {
        throw new Error(`section ${name} is required`);
    }
    return value;
}
function sectionRequest(spec) {
    const depth = spec.depth
        ? compact({
            mode: spec.depth.mode,
            front: spec.depth.front,
            back: spec.depth.back,
            hidden_line: spec.depth.hiddenLine,
        })
        : undefined;
    return {
        plane: compact({
            origin: point3(spec.plane.origin),
            normal: point3(spec.plane.normal),
            x_axis: spec.plane.xAxis ? point3(spec.plane.xAxis) : undefined,
        }),
        targets: compact({
            include: spec.targets.include.map(idOf),
            exclude: spec.targets.exclude?.map(idOf),
            kinds: spec.targets.kinds,
        }),
        depth,
    };
}
function translationMatrix([x, y, z]) {
    return [
        [1, 0, 0, x],
        [0, 1, 0, y],
        [0, 0, 1, z],
        [0, 0, 0, 1],
    ];
}
function compact(value) {
    return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined));
}
/** Return a raw object id from either an id string or SDK handle-like object. */
export function idOf(value) {
    return typeof value === 'string' ? value : value.id;
}
async function smoothLiftCompositeEnd(source, currentEnd, vector, opts) {
    const projection = await source.projectPoint(currentEnd);
    const tolerance = opts.endpointTolerance ?? 1.0e-3;
    if (projection.distance > tolerance) {
        throw new Error(`path.smoothLiftEnd endpoint is ${projection.distance} from the previous curve; tolerance is ${tolerance}`);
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
    const segmentsToMerge = [];
    let traveled = 0;
    for (const segment of segments) {
        const intervals = segmentLiftIntervals(segment);
        for (let i = 0; i < intervals; i += 1) {
            segmentsToMerge.push(liftedBezierInterval(segment, traveled, totalLength, vector, i / intervals, (i + 1) / intervals));
        }
        traveled += segment.length;
    }
    const lifted = await source.document.bezierChain(segmentsToMerge);
    return [lifted];
}
async function smoothLiftSegments(source, endU, totalSampleCount) {
    const edges = await source.analyticEdges();
    if (edges.length > 0) {
        const analyticSegments = edges.map(analyticLiftSegment);
        if (analyticSegments.every((segment) => segment !== null)) {
            return analyticSegments.filter((segment) => segment.length > 1.0e-9);
        }
    }
    return sampledParameterSegments(source, endU, totalSampleCount);
}
function analyticLiftSegment(edge) {
    switch (edge.kind) {
        case 'line':
            if (!edge.a || !edge.b)
                return null;
            return {
                kind: 'line',
                start: edge.a,
                end: edge.b,
                length: distancePoints(edge.a, edge.b),
            };
        case 'arc':
            if (!edge.a
                || !edge.b
                || !edge.center
                || !edge.normal
                || !edge.x_dir
                || edge.radius === null
                || edge.u_start === null
                || edge.u_end === null) {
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
async function sampledParameterSegments(source, endU, totalSampleCount) {
    const segmentCount = Math.max(1, Math.ceil(endU - 1.0e-7));
    const result = [];
    for (let segmentIndex = 0; segmentIndex < segmentCount; segmentIndex += 1) {
        const startU = segmentIndex;
        const finishU = Math.min(segmentIndex + 1, endU);
        if (finishU - startU <= 1.0e-9)
            continue;
        const intervals = Math.max(4, Math.ceil(totalSampleCount / segmentCount));
        const points = [];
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
function segmentLiftIntervals(segment) {
    if (segment.kind === 'arc' && Math.abs(segment.sweep) > Math.PI / 2) {
        return Math.ceil(Math.abs(segment.sweep) / (Math.PI / 2));
    }
    return 1;
}
function liftedBezierInterval(segment, traveled, totalLength, vector, t0, t1) {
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
function liftedFrame(segment, traveled, totalLength, vector, t) {
    const frame = frameAtLiftSegment(segment, t);
    const rawProgress = (traveled + frame.length) / totalLength;
    const progress = smootherStep(rawProgress);
    const dz = smootherStepDerivative(rawProgress) / totalLength;
    return {
        point: addScaled(frame.point, vector, progress),
        tangent: unitPoint(addScaled(frame.tangent, vector, dz)),
    };
}
function frameAtLiftSegment(segment, t) {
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
function bezierHandleLength(segment, t0, t1, fallback) {
    if (segment.kind === 'arc' && segment.edge.radius !== null) {
        const sweep = Math.abs(segment.sweep * (t1 - t0));
        return (4 / 3) * Math.tan(sweep / 4) * segment.edge.radius;
    }
    return fallback / 3;
}
function pointOnArc(edge, u) {
    if (!edge.center || !edge.normal || !edge.x_dir || edge.radius === null) {
        throw new Error('path.smoothLiftEnd cannot sample malformed arc');
    }
    const xDir = unitPoint(edge.x_dir);
    const yDir = unitPoint(crossPoints(edge.normal, xDir));
    return addScaled(addScaled(edge.center, xDir, edge.radius * Math.cos(u)), yDir, edge.radius * Math.sin(u));
}
function tangentOnArc(edge, u, sweep) {
    if (!edge.normal || !edge.x_dir) {
        throw new Error('path.smoothLiftEnd cannot sample malformed arc');
    }
    const xDir = unitPoint(edge.x_dir);
    const yDir = unitPoint(crossPoints(edge.normal, xDir));
    const tangent = addScaled(addScaled([0, 0, 0], xDir, -Math.sin(u)), yDir, Math.cos(u));
    return sweep >= 0 ? unitPoint(tangent) : unitPoint(scalePoint(tangent, -1));
}
function pointAtSampledLength(points, lengths, targetLength) {
    for (let i = 1; i < points.length; i += 1) {
        if (targetLength <= lengths[i]) {
            const span = lengths[i] - lengths[i - 1];
            const t = span > 1.0e-9 ? (targetLength - lengths[i - 1]) / span : 0;
            return lerpPoints(points[i - 1], points[i], t);
        }
    }
    return points[points.length - 1];
}
function tangentAtSampledLength(points, lengths, targetLength) {
    for (let i = 1; i < points.length; i += 1) {
        if (targetLength <= lengths[i]) {
            return unitPoint(subPoints(points[i], points[i - 1]));
        }
    }
    return unitPoint(subPoints(points[points.length - 1], points[points.length - 2]));
}
function cumulativeLengths(points) {
    const result = [0];
    for (let i = 1; i < points.length; i += 1) {
        result.push(result[i - 1] + distancePoints(points[i - 1], points[i]));
    }
    return result;
}
function smoothLiftSampleCount(endU, explicit) {
    if (explicit !== undefined) {
        const value = Math.floor(explicit);
        if (value < 2) {
            throw new Error('path.smoothLiftEnd sampleCount must be at least 2');
        }
        return value;
    }
    return Math.max(24, Math.min(240, Math.ceil(Math.max(1, endU) * 16)));
}
function smootherStep(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
}
function smootherStepDerivative(t) {
    return 30 * t * t * (t - 1) * (t - 1);
}
function lerpPoints(a, b, t) {
    return [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
    ];
}
function subPoints(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function scalePoint(point, scale) {
    return [point[0] * scale, point[1] * scale, point[2] * scale];
}
function crossPoints(a, b) {
    return [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ];
}
function unitPoint(point) {
    const length = Math.hypot(point[0], point[1], point[2]);
    if (length < 1.0e-9) {
        throw new Error('path.smoothLiftEnd cannot normalize zero vector');
    }
    return [point[0] / length, point[1] / length, point[2] / length];
}
async function makeTangentLineAt(source, u) {
    const { point, tangent } = await tangentFrame(source, u);
    return source.document.line(point, tangent);
}
async function makeTangentRayAt(source, u) {
    const { point, tangent } = await tangentFrame(source, u);
    return source.document.ray(point, tangent);
}
async function makeTangentSegmentAt(source, u, length) {
    const { point, tangent } = await tangentFrame(source, u);
    const end = addScaled(point, tangent, length);
    return length < 0
        ? source.document.segment(end, point)
        : source.document.segment(point, end);
}
async function tangentFrame(source, u) {
    const sample = await source.tangentSampleAt(u, { normalize: true });
    if (!sample.tangent) {
        throw new Error(`cannot resolve tangent at ${u}`);
    }
    return { point: sample.point, tangent: sample.tangent };
}
function addScaled(point, vector, scale) {
    return [
        point[0] + vector[0] * scale,
        point[1] + vector[1] * scale,
        point[2] + vector[2] * scale,
    ];
}
function addPoints(a, b) {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
function distancePoints(a, b) {
    return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
function pointInputOrNull(value) {
    return Array.isArray(value) ? point3(value) : null;
}
function point3(value) {
    if (value.length !== 3) {
        throw new Error(`expected [x, y, z], got ${value.length} values`);
    }
    return [Number(value[0]), Number(value[1]), Number(value[2])];
}
function normalizePointMap(points) {
    return Object.fromEntries(Object.entries(points).map(([name, point]) => [name, point3(point)]));
}
function normalizeVisualAttrs(attrs) {
    return {
        opacity: attrs.opacity,
        color: attrs.color ? point3(attrs.color) : undefined,
        hidden: attrs.hidden,
    };
}
//# sourceMappingURL=sdk.js.map