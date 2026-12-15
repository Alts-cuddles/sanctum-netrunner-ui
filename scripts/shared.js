export const MODULE_ID = "sanctum-netrunner-ui";
export const FLAG_SCOPE = MODULE_ID;
export const CONNECTIONS_FLAG = "connections";
/** 50 m/yds = 25 squares on the standard 2 m grid. */
export const MAX_RANGE_SQUARES = 25;
export const SOCKET = `module.${MODULE_ID}`;

/** The active GM is the single GM client that handles relayed requests and auto-disconnects. */
export function isActiveGM() {
    const gm = game.users?.activeGM;
    return !!gm && gm.id === game.user?.id;
}

export function escapeHTML(value) {
    const text = String(value ?? "");
    return foundry.utils?.escapeHTML ? foundry.utils.escapeHTML(text)
        : text.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/** Works with jQuery (V12 Dialog render) or an HTMLElement (V13 chat hook / V13 Dialog). */
export function rootElement(html) {
    if (!html) return null;
    if (html instanceof HTMLElement) return html;
    if (html.jquery || (typeof html.find === "function" && html[0])) return html[0];
    return null;
}
