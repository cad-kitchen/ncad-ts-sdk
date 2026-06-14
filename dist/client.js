export class RpcError extends Error {
    detail;
    command;
    /** Create an error thrown when the server returns a JSON-RPC error payload. */
    constructor(detail, command) {
        super(detail.message);
        this.detail = detail;
        this.command = command;
    }
}
// ---------- transport ----------------------------------------------------
const DEFAULT_BASE = ''; // empty -> proxied by Vite to http://localhost:8080
export class NcadClient {
    baseUrl;
    /** Create an HTTP client. Empty `baseUrl` uses the current origin/proxy. */
    constructor(baseUrl = DEFAULT_BASE) {
        this.baseUrl = baseUrl;
    }
    async json(path, init) {
        const r = await fetch(this.baseUrl + path, {
            headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
            ...init,
        });
        if (!r.ok)
            throw new Error(`HTTP ${r.status} ${r.statusText} for ${path}`);
        if (r.status === 204)
            return undefined;
        return (await r.json());
    }
    // ---------- documents --------------------------------------------------
    /** Create a new empty CAD document on the server. */
    async createDocument() {
        return this.json('/api/v1/documents', { method: 'POST' });
    }
    /** List live server-side documents available to remote viewers. */
    async listDocuments() {
        return this.json('/api/v1/documents');
    }
    /** Read revision metadata used by remote viewers for polling. */
    async documentStatus(id) {
        return this.json(`/api/v1/documents/${id}/status`);
    }
    /** Clear all objects from an existing document while preserving its id. */
    async clearDocument(id) {
        return this.json(`/api/v1/documents/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({ clear: true }),
        });
    }
    /** Delete a server-side document. */
    async deleteDocument(id) {
        await this.json(`/api/v1/documents/${id}`, { method: 'DELETE' });
    }
    // ---------- json-rpc ---------------------------------------------------
    /** Execute a raw document-scoped JSON-RPC command. */
    async rpc(docId, method, params) {
        const body = { jsonrpc: '2.0', method, params, id: 1 };
        const resp = (await this.json(`/api/v1/documents/${docId}/rpc`, { method: 'POST', body: JSON.stringify(body) }));
        if (resp.error) {
            throw new RpcError(resp.error, body);
        }
        return resp.result;
    }
    // ---------- build commands --------------------------------------------
    /** Create an analytic curve through the unified `make_curve` command. */
    makeCurve(docId, params) {
        return this.rpc(docId, 'make_curve', params);
    }
    /** Offset an existing curve or composite curve. */
    makeOffset(docId, params) {
        return this.rpc(docId, 'make_offset', params);
    }
    /** Trim a curve/composite curve between two parameters. */
    trimCurve(docId, params) {
        return this.rpc(docId, 'trim_curve', params);
    }
    /** Reverse a curve/composite curve parameter direction. */
    reverseCurve(docId, params) {
        return this.rpc(docId, 'reverse_curve', params);
    }
    /** Move one point in a polyline/composite curve by value or vector. */
    movePolylinePoint(docId, params) {
        return this.rpc(docId, 'move_polyline_point', params);
    }
    /** Join ordered curve-like objects into one composite curve. */
    join(docId, items, opts = {}) {
        const params = { items };
        if (opts.tol !== undefined)
            params.tol = opts.tol;
        if (opts.continuity !== undefined)
            params.continuity = opts.continuity;
        if (opts.angleTol !== undefined)
            params.angle_tol = opts.angleTol;
        return this.rpc(docId, 'join', params);
    }
    /** Build a point polyline, optionally closed and attached to a plane. */
    makePolyline(docId, points, opts = {}) {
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
    makePolylineSegments(docId, segments, opts = {}) {
        return this.rpc(docId, 'make_polyline', {
            segments,
            closed: opts.closed ?? false,
            plane: opts.plane,
        });
    }
    /** Create a planar region from a closed outer contour and optional holes. */
    makeRegion(docId, outer, holes = []) {
        return this.rpc(docId, 'make_region', { outer, holes });
    }
    /** Disc-shaped region from a true OCC circle (analytic, not approximated). */
    makeCircleRegion(docId, center, normal, radius) {
        return this.rpc(docId, 'make_circle_region', { center, normal, radius });
    }
    /** Intersection of two polyline curves (line/arc/ray).
     *  Returns the point, or `null` if curves don't meet within tolerance. */
    intersect(docId, a, b, opts = {}) {
        return this.rpc(docId, 'intersect', { a, b, tol_mm: opts.tolMm ?? 1e-3 }).then((r) => r.point);
    }
    /** Extrude a planar region by a vector into a solid. */
    extrude(docId, region, vector) {
        return this.rpc(docId, 'extrude', { region, vector });
    }
    // ---------- sketch analytic commands ----------------------------------
    /** Analytic 3D point. */
    makePoint(docId, p) {
        return this.rpc(docId, 'make_point', { p });
    }
    /** Analytic infinite plane (gp_Pln). */
    makePlane(docId, origin, normal, xDir) {
        return this.rpc(docId, 'make_plane', { origin, normal, x_dir: xDir });
    }
    /** Solid cylinder around an arbitrary axis. */
    makeCylinder(docId, axisOrigin, axisDir, radius, height) {
        return this.rpc(docId, 'make_cylinder', {
            axis_origin: axisOrigin, axis_dir: axisDir, radius, height,
        });
    }
    /** Sample a sketch curve at parameter `u`. */
    sampleCurve(docId, curve, u) {
        return this.rpc(docId, 'sample_curve', { curve, u });
    }
    /** First-derivative tangent at parameter `u`. */
    tangentAt(docId, curve, u, opts = {}) {
        return this.rpc(docId, 'tangent_at', { curve, u, normalize: opts.normalize ?? true });
    }
    /** Project a point onto a curve/polyline and return the nearest parameter. */
    projectPoint(docId, curve, point) {
        return this.rpc(docId, 'project_point', { curve, point });
    }
    /** Return nearest points and parameters between two line-like curves. */
    closestPointsBetweenLines(docId, a, b) {
        return this.rpc(docId, 'closest_points_between_lines', { a, b });
    }
    /** Common tangents between two analytic curves (Newton-Raphson). */
    commonTangent(docId, a, b, planeNormal, opts = {}) {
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
    sweep(docId, region, spine, opts = {}) {
        return this.rpc(docId, 'sweep', { region, spine, smooth: opts.smooth ?? false });
    }
    /** Sweep a circular profile along a spine without creating a profile node. */
    sweepCircle(docId, spine, diameter, opts = {}) {
        return this.rpc(docId, 'sweep_circle', {
            spine,
            diameter,
            smooth: opts.smooth ?? false,
        });
    }
    /** Boolean cut: subtract solid `b` from solid `a`. */
    cut(docId, a, b) {
        return this.rpc(docId, 'cut', { a, b });
    }
    /** Boolean fuse/union of two solids. */
    fuse(docId, a, b) {
        return this.rpc(docId, 'fuse', { a, b });
    }
    /** Boolean fuse/union of many solids, optionally split into connected components. */
    fuseMany(docId, targets, opts = {}) {
        const params = {
            targets,
            split_components: opts.splitComponents ?? false,
        };
        if (opts.tolerance !== undefined)
            params.tolerance = opts.tolerance;
        return this.rpc(docId, 'fuse_many', params);
    }
    /** Split a shape-like object into connected solid components. */
    explodeComponents(docId, target, opts = {}) {
        return this.rpc(docId, 'explode_components', {
            target,
            kind: opts.kind ?? 'solid',
        });
    }
    /** Boolean common/intersection of two solids. */
    common(docId, a, b) {
        return this.rpc(docId, 'common', { a, b });
    }
    /** Group multiple graph nodes under one group object. */
    group(docId, members) {
        return this.rpc(docId, 'group', { members });
    }
    /** Create a reusable block definition from a root object and named anchors. */
    makeBlock(docId, root, anchors, opts = {}) {
        return this.rpc(docId, 'make_block', {
            root,
            insertion: opts.insertion ?? [0, 0, 0],
            anchors,
        });
    }
    /** Insert a block definition at a point with optional Euler rotation in degrees. */
    insertBlock(docId, definition, insertion, opts = {}) {
        return this.rpc(docId, 'insert_block', {
            definition,
            insertion,
            rotation_deg: opts.rotationDeg ?? [0, 0, 0],
        });
    }
    /** Resolve a named block anchor in a definition or inserted instance. */
    blockAnchor(docId, target, name) {
        return this.rpc(docId, 'block_anchor', { target, name })
            .then((r) => r.point);
    }
    /** Extract analytic edges from a built shape (solid/polyline/region/group).
     *  Used by the IFC pipeline: takes a server-side sweep result and exposes
     *  its line/arc/circle edges so the client can write an `IfcCompositeCurve`
     *  + `IfcSweptDiskSolid` representation. */
    getAnalyticEdges(docId, target) {
        return this.rpc(docId, 'get_analytic_edges', { target })
            .then((r) => r.edges);
    }
    /** Tessellate a solid into a 0-based indexed triangle mesh in document units. */
    triangulateSolid(docId, target, opts = {}) {
        const params = { target };
        if (opts.linearDeflection !== undefined)
            params.linearDeflection = opts.linearDeflection;
        if (opts.angularDeflection !== undefined)
            params.angularDeflection = opts.angularDeflection;
        if (opts.relative !== undefined)
            params.relative = opts.relative;
        return this.rpc(docId, 'triangulate_solid', params);
    }
    /** Transform an object by a 4x4 matrix. */
    transform(docId, target, matrix) {
        return this.rpc(docId, 'transform', { target, matrix });
    }
    // ---------- graph ops --------------------------------------------------
    /** Update a graph node's command params and recompute dependents lazily. */
    update(docId, target, params) {
        return this.rpc(docId, 'update', { target, params });
    }
    /** Delete a graph node when no other node depends on it. */
    delete(docId, target) {
        return this.rpc(docId, 'delete', { target });
    }
    /** Set render-only attributes on a node (no recompute, no geometry change).
     *  Any of `opacity` / `color` / `hidden` may be omitted to leave unchanged. */
    setVisual(docId, target, attrs) {
        const params = { target };
        if (attrs.opacity !== undefined)
            params.opacity = attrs.opacity;
        if (attrs.color !== undefined)
            params.color = attrs.color;
        if (attrs.hidden !== undefined)
            params.hidden = attrs.hidden;
        return this.rpc(docId, 'set_visual', params);
    }
    recompute(docId, target) {
        return this.rpc(docId, 'recompute', target ? { target } : {});
    }
    /** Read graph metadata for a node. */
    getNode(docId, target) {
        return this.rpc(docId, 'get', { target });
    }
    // ---------- queries ----------------------------------------------------
    /** Render the document scene as binary GLB. */
    async sceneGlb(docId, opts = {}) {
        const qs = new URLSearchParams();
        if (opts.linear !== undefined)
            qs.set('linear', String(opts.linear));
        if (opts.angular !== undefined)
            qs.set('angular', String(opts.angular));
        if (opts.include !== undefined)
            qs.set('include', opts.include);
        const path = `/api/v1/documents/${docId}/scene.glb` + (qs.toString() ? `?${qs}` : '');
        const r = await fetch(this.baseUrl + path);
        if (!r.ok)
            throw new Error(`HTTP ${r.status} for ${path}`);
        return await r.arrayBuffer();
    }
    /** Fetch an axis-aligned bounding box for an object. */
    async bbox(docId, objectId) {
        return this.json(`/api/v1/documents/${docId}/objects/${objectId}/bbox`);
    }
    /** Fetch dependency tree data for all document graphs. */
    async projectTree(docId) {
        return this.json(`/api/v1/documents/${docId}/tree`);
    }
    /** Run a read-only section query and fetch structured 2D geometry JSON. */
    async sectionJson(docId, request) {
        return this.json(`/api/v1/documents/${docId}/section.json`, {
            method: 'POST',
            body: JSON.stringify(request),
        });
    }
    /** Check server health. */
    async health() {
        return this.json('/health');
    }
}
//# sourceMappingURL=client.js.map