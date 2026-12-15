import { MAX_RANGE_SQUARES } from "./shared.js";

function centerOf(token) {
    if (token?.center) return token.center;
    const doc = token?.document ?? token;
    const size = canvas.scene?.grid?.size || 100;
    return { x: (doc?.x || 0) + ((doc?.width || 1) * size) / 2, y: (doc?.y || 0) + ((doc?.height || 1) * size) / 2 };
}

/**
 * Distance between two token centers in grid squares. canvas.grid.measurePath returns the
 * distance in scene units (m/yds) on both V12 and V13; dividing by grid.distance gives squares.
 */
export function distanceInSquares(a, b) {
    const pa = centerOf(a);
    const pb = centerOf(b);
    const gridDistance = Number(canvas.scene?.grid?.distance) || 2;
    const grid = canvas.grid;
    let units;
    if (grid?.measurePath) units = Number(grid.measurePath([pa, pb]).distance);
    else {
        const size = canvas.scene?.grid?.size || 100;
        units = Math.hypot(pa.x - pb.x, pa.y - pb.y) / size * gridDistance;
    }
    return units / gridDistance;
}

export function isWithinRange(a, b) {
    const d = distanceInSquares(a, b);
    return Number.isFinite(d) && d <= MAX_RANGE_SQUARES + 1e-6;
}

/**
 * Wall-based line of sight from the source token, using Foundry's sight polygon with
 * window thresholds and attenuation (same approach on V12 and V13). Not the viewing user's vision.
 */
export function hasLineOfSight(source, target) {
    try {
        const backend = CONFIG.Canvas?.polygonBackends?.sight;
        if (!backend || !source || !target) return false;
        const polygon = backend.create(centerOf(source), { type: "sight", useThreshold: true });
        const sight = backend.applyThresholdAttenuation(polygon);
        const c = centerOf(target);
        const w = target.w || (target.document?.width || 1) * (canvas.scene?.grid?.size || 100);
        const h = target.h || (target.document?.height || 1) * (canvas.scene?.grid?.size || 100);
        const offsets = [0, -0.4, 0.4];
        for (const x of offsets)
            for (const y of offsets)
                if (sight.contains(c.x + x * w, c.y + y * h)) return true;
        return false;
    } catch (err) {
        console.warn("sanctum-netrunner-ui | line of sight check failed", err);
        return false;
    }
}
