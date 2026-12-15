import { MODULE_ID, SOCKET, isActiveGM } from "./shared.js";

export const ROOT_STATUS = "sanctum-root";
export const PUPPETED_STATUS = "sanctum-puppeted";
export const DEFAULT_ROOT_IMG = "tokenizer/npc-images/root.Token.png";
export const DEFAULT_PUPPETED_IMG = "tokenizer/npc-images/puppeted.Token.png";
const TOGGLEABLE = new Set([ROOT_STATUS, PUPPETED_STATUS]);

export function statusImage(id) {
    const key = id === ROOT_STATUS ? "rootImage" : "puppetedImage";
    try {
        const v = game.settings.get(MODULE_ID, key);
        if (typeof v === "string" && v.trim()) return v.trim();
    } catch { /* not registered yet */ }
    return id === ROOT_STATUS ? DEFAULT_ROOT_IMG : DEFAULT_PUPPETED_IMG;
}

export function registerStatuses() {
    const list = CONFIG.statusEffects;
    if (!Array.isArray(list)) return;
    const defs = [
        { id: ROOT_STATUS, name: "Root", img: statusImage(ROOT_STATUS) },
        { id: PUPPETED_STATUS, name: "Puppeted", img: statusImage(PUPPETED_STATUS) }
    ];
    for (const def of defs) {
        const existing = list.find(s => s.id === def.id);
        if (existing) Object.assign(existing, def);
        else list.push(def);
    }
}

/** Find a status id in CONFIG.statusEffects by id, then by name, then by icon file. */
export function findStatusId(ids, names, iconSuffixes) {
    const list = CONFIG.statusEffects ?? [];
    const lower = s => String(s ?? "").toLowerCase();
    let hit = list.find(s => ids.includes(s.id));
    if (!hit) hit = list.find(s => names.includes(lower(s.name ?? s.label)));
    if (!hit) hit = list.find(s => iconSuffixes.some(suf => lower(s.img ?? s.icon).endsWith(suf)));
    return hit?.id ?? null;
}

export const unconsciousStatusId = () => findStatusId(["unconscious"], ["unconscious"], ["/unconcious.svg", "/unconscious.svg"]);
export const proneStatusId = () => findStatusId(["prone"], ["prone"], ["/prone.svg"]);

function hasStatus(actor, id) {
    return Array.from(actor.effects ?? []).some(e => !e.disabled && e.statuses?.has(id));
}

async function resolveActor(uuid) {
    const doc = await fromUuid(uuid);
    if (!doc) return null;
    if (doc.documentName === "Token") return doc.actor;
    if (doc.documentName === "Actor") return doc;
    return null;
}

/** Toggle Root/Puppeted on the target token's actor (works for unlinked tokens). */
export async function toggleTargetStatus(targetToken, statusId) {
    if (!TOGGLEABLE.has(statusId)) return;
    const actor = targetToken?.actor;
    const uuid = targetToken?.document?.uuid;
    if (!actor || !uuid) return ui.notifications.error("❌ Select a target!");
    if (actor.isOwner || game.user.isGM) {
        await actor.toggleStatusEffect(statusId, { active: !hasStatus(actor, statusId) });
        return;
    }
    if (!game.users.activeGM) {
        ui.notifications.warn("No GM is logged in, so this status can't be changed on a token you don't own.");
        return;
    }
    game.socket.emit(SOCKET, { action: "toggleStatus", statusId, targetUuid: uuid, userId: game.user.id });
}

async function handleToggleRequest(data) {
    if (!isActiveGM()) return;
    if (!TOGGLEABLE.has(data.statusId) || typeof data.targetUuid !== "string") return;
    const requester = game.users.get(data.userId);
    if (!requester) return;
    const actor = await resolveActor(data.targetUuid);
    if (!actor) return;
    await actor.toggleStatusEffect(data.statusId, { active: !hasStatus(actor, data.statusId) });
}

/** System Reset: apply Unconscious and Prone (GM only). */
export async function applySystemReset(targetTokenId) {
    if (!game.user.isGM) {
        ui.notifications.error("Only the GM can apply System Reset.");
        return false;
    }
    const token = canvas.tokens?.get(targetTokenId);
    const actor = token?.actor;
    if (!actor) {
        ui.notifications.error("Could not find the System Reset target on this scene.");
        return false;
    }
    const unc = unconsciousStatusId();
    const prone = proneStatusId();
    if (unc) await actor.toggleStatusEffect(unc, { active: true });
    else ui.notifications.warn("No Unconscious status found in CONFIG.statusEffects.");
    if (prone) await actor.toggleStatusEffect(prone, { active: true });
    else ui.notifications.warn("No Prone status found in CONFIG.statusEffects.");
    return !!(unc || prone);
}

export function registerSocket() {
    game.socket.on(SOCKET, data => {
        if (!data || typeof data !== "object") return;
        if (data.action === "toggleStatus") void handleToggleRequest(data).catch(err => console.error(MODULE_ID, err));
    });
}
