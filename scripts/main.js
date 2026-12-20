import { DEFAULT_ROOT_IMG, DEFAULT_PUPPETED_IMG, registerStatuses, registerSocket } from "./statuses.js";
import { registerRangeHook, scheduleRangeCheck } from "./connections.js";
import { registerChatHooks } from "./chat.js";
import { runQuickHackUI, refreshOpenWindows } from "./ui.js";
import { MODULE_ID } from "./shared.js";


function registerSettings() {
    // Legacy world setting used by the Quick Hack UI macro for custom scripts. Registering is
    // local to each client and keeps existing world data readable on V12 and V13.
    if (!game.settings.settings.get("world.cyberpunk-custom-scripts")) {
        game.settings.register("world", "cyberpunk-custom-scripts", {
            name: "Cyberpunk Custom Scripts",
            hint: "Custom scripts for Quick Hack UI",
            scope: "world",
            config: false,
            type: Object,
            default: {}
        });
    }
    game.settings.register(MODULE_ID, "rootImage", {
        name: "Root status image",
        hint: "Image used for the Root status effect.",
        scope: "client",
        config: true,
        type: String,
        default: DEFAULT_ROOT_IMG,
        filePicker: "image",
        onChange: () => { registerStatuses(); refreshOpenWindows(); }
    });
    game.settings.register(MODULE_ID, "puppetedImage", {
        name: "Puppeted status image",
        hint: "Image used for the Puppeted status effect.",
        scope: "client",
        config: true,
        type: String,
        default: DEFAULT_PUPPETED_IMG,
        filePicker: "image",
        onChange: () => { registerStatuses(); refreshOpenWindows(); }
    });
}

const api = {
    open: () => runQuickHackUI(),
    refresh: () => refreshOpenWindows(),
    version: "1.0.2"
};

Hooks.once("init", () => {
    registerSettings();
    registerStatuses();
    registerSocket();
    registerRangeHook();
    registerChatHooks();
    const module = game.modules.get(MODULE_ID);
    if (module) module.api = api;
    globalThis.SanctumNetrunnerUI = api;
});

Hooks.once("setup", () => {
    // Status lists from other modules/settings may be finalised after init.
    registerStatuses();
});

Hooks.once("ready", () => {
    registerStatuses();
    const refresh = () => refreshOpenWindows();
    for (const hook of ["targetToken", "createActiveEffect", "updateActiveEffect", "deleteActiveEffect", "updateActor"]) Hooks.on(hook, refresh);
    scheduleRangeCheck();
});
