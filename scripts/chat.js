import { MODULE_ID, rootElement } from "./shared.js";
import { applySystemReset } from "./statuses.js";

function bindSystemReset(html) {
    const root = rootElement(html) ?? (html instanceof Document ? html : null);
    if (!root) return;
    for (const button of root.querySelectorAll(".sanctum-apply-systemreset")) {
        if (button.dataset.sanctumBound) continue;
        button.dataset.sanctumBound = "1";
        // GM-only control: hide it for players.
        if (!game.user?.isGM) {
            button.remove();
            continue;
        }
        button.addEventListener("click", async ev => {
            ev.preventDefault();
            ev.stopPropagation();
            if (!game.user.isGM || button.dataset.sanctumUsed) return;
            try {
                const ok = await applySystemReset(button.dataset.targetId);
                if (ok) {
                    button.dataset.sanctumUsed = "1";
                    button.style.pointerEvents = "none";
                    button.style.opacity = "0.5";
                    button.style.color = "#39ff14";
                    button.innerHTML = `<i class="fas fa-check"></i>`;
                }
            } catch (err) {
                console.error(MODULE_ID, err);
                ui.notifications.error("Failed to apply System Reset.");
            }
        });
    }
}

export function registerChatHooks() {
    const hook = (game.release?.generation ?? 12) >= 13 ? "renderChatMessageHTML" : "renderChatMessage";
    Hooks.on(hook, (_message, html) => bindSystemReset(html));
    Hooks.on("renderChatLog", (_app, html) => bindSystemReset(html ?? document));
}
