import { FLAG_SCOPE, CONNECTIONS_FLAG, escapeHTML, isActiveGM } from "./shared.js";
import { isWithinRange } from "./geometry.js";

/** Connections are stored on the netrunner actor: flags.sanctum-netrunner-ui.connections = [target token UUIDs]. */
export function getConnections(actor) {
    const list = actor?.getFlag?.(FLAG_SCOPE, CONNECTIONS_FLAG);
    return Array.isArray(list) ? list.filter(u => typeof u === "string") : [];
}

export function targetUuid(targetToken) {
    return targetToken?.document?.uuid ?? targetToken?.uuid ?? null;
}

export function isConnected(actor, targetToken) {
    const uuid = targetUuid(targetToken);
    return !!uuid && getConnections(actor).includes(uuid);
}

async function writeConnections(actor, list) {
    if (actor.isOwner || game.user.isGM) {
        await actor.setFlag(FLAG_SCOPE, CONNECTIONS_FLAG, list);
        return true;
    }
    ui.notifications.warn("You don't have permission to change this Netrunner's connections.");
    return false;
}

export async function addConnection(actor, targetToken) {
    const uuid = targetUuid(targetToken);
    if (!uuid) return false;
    const list = getConnections(actor);
    if (list.includes(uuid)) return true;
    return writeConnections(actor, [...list, uuid]);
}

export async function removeConnection(actor, targetToken) {
    const uuid = targetUuid(targetToken);
    const list = getConnections(actor);
    if (!uuid || !list.includes(uuid)) return false;
    await writeConnections(actor, list.filter(u => u !== uuid));
    return true;
}

function notice(actor, targetName, reason) {
    return ChatMessage.create({
        content: `<div class="cyberpunk-card" style="background:linear-gradient(135deg,#0a0a0a,#1a1a2e);border:1px solid #ff073a;padding:10px;text-align:center;">
            <div style="color:#ff073a;font-size:13px;">${escapeHTML(actor.name)} disconnected from ${escapeHTML(targetName)}</div>
            <div style="font-size:11px;color:#fff;margin-top:4px;">${escapeHTML(reason)}</div>
        </div>`,
        speaker: ChatMessage.getSpeaker({ actor })
    });
}

async function resolveToken(uuid) {
    try {
        const doc = await fromUuid(uuid);
        return doc?.object ?? null;
    } catch {
        return null;
    }
}

let checking = false;
let again = false;

/** Active GM only: drop stored connections whose target is gone or more than 25 squares (50 m) away. */
export async function checkRanges() {
    if (!isActiveGM() || !canvas?.scene) return;
    if (checking) { again = true; return; }
    checking = true;
    try {
        do {
            again = false;
            const actors = new Set();
            for (const t of canvas.tokens?.placeables ?? []) if (t.actor) actors.add(t.actor);
            for (const actor of actors) {
                const list = getConnections(actor);
                if (!list.length) continue;
                const source = actor.getActiveTokens().find(t => t.scene?.id === canvas.scene.id) ?? null;
                const keep = [];
                const dropped = [];
                for (const uuid of list) {
                    const target = await resolveToken(uuid);
                    if (!target || target.scene?.id !== canvas.scene.id) {
                        // Target not on the viewed scene: leave it alone (can't measure).
                        keep.push(uuid);
                        continue;
                    }
                    if (!source) { keep.push(uuid); continue; }
                    if (isWithinRange(source, target)) keep.push(uuid);
                    else dropped.push(target.name);
                }
                if (dropped.length) {
                    await actor.setFlag(FLAG_SCOPE, CONNECTIONS_FLAG, keep);
                    for (const name of dropped) await notice(actor, name, "Out of range (more than 50 m).");
                }
            }
        } while (again);
    } catch (err) {
        console.error("sanctum-netrunner-ui | range check failed", err);
    } finally {
        checking = false;
    }
}

let timer = null;
export function scheduleRangeCheck() {
    if (!isActiveGM()) return;
    clearTimeout(timer);
    timer = setTimeout(() => { void checkRanges(); }, 150);
}

export function registerRangeHook() {
    Hooks.on("updateToken", (_doc, changes) => {
        if (["x", "y", "elevation", "width", "height"].some(k => k in changes)) scheduleRangeCheck();
    });
    Hooks.on("canvasReady", () => scheduleRangeCheck());
}
