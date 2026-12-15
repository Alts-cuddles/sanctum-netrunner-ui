# Sanctum Netrunner UI 1.0.0

The **Quick Hack UI** world macro (v1.2.0 by Alts_Cuddles) turned into a module for Cyberpunk RED on Foundry V12 and V13.

## Opening the window

Select your Netrunner token and run this macro:

```js
game.modules.get("sanctum-netrunner-ui")?.api?.open() ?? globalThis.SanctumNetrunnerUI?.open();
```

Replace the old macro's contents with that single line. The window title stays "Quick Hack UI - <token>".

## What changed from the macro

1. **Dice**: a natural 10 adds one extra d10 and a natural 1 subtracts one extra d10. The extra die never explodes or implodes again.
2. **Range and connections**:
   - Connect needs the target within 25 squares (50 m) and in the netrunner's line of sight.
   - Connections are stored on the netrunner actor as `flags.sanctum-netrunner-ui.connections`, a list of target token UUIDs. The netrunner connects even when the check fails, as in the rules.
   - Disconnect removes the stored connection.
   - Scripts (including the damage and effect dice buttons) and ICE bypass need a stored connection to the target.
   - On `updateToken`, only the active GM re-measures. A connection more than 25 squares away is removed and a short chat notice is posted.
3. **Line of sight**: losing it blocks Scripts and ICE bypass, but never disconnects.
4. **System Reset**: a success posts a card with a GM-only button that applies Unconscious and Prone. The button disables after use.
5. **Root and Puppeted**:
   - Registered as status effects `sanctum-root` and `sanctum-puppeted`, using `tokenizer/npc-images/root.Token.png` and `tokenizer/npc-images/puppeted.Token.png`.
   - Each client can change the images in module settings.
   - The window has toggle buttons for the current target.
   - If you own the target, or you are a GM, the toggle applies directly. Otherwise it is relayed over the module socket to the active GM, who applies it. If no GM is online, you get a warning.
6. **V12/V13**:
   - Uses `canvas.app.canvas ?? canvas.app.view`.
   - Registers `world.cyberpunk-custom-scripts` on `init` for every client. This registration is local and keeps existing custom scripts.
   - The System Reset button binds on `renderChatMessage` (V12) or `renderChatMessageHTML` (V13).
   - The deprecated `{async: true}` roll option is removed.
7. **Interface**: read-only and automatic. It is the Netrunner role rank plus `actor.bonuses.interface`. The old `world.interfaceValue_<id>` flag is no longer read or written.
8. **Pain suppression**: reads `actor.bonuses.hasPainSuppression`. It cancels only the -2 serious-wound penalty, never the -4 mortal one. The target's WILL penalty uses the same fixed path.

The Slow/Movement Restriction and Overheat card buttons keep their classes (`custom-apply-slow`, `custom-apply-onfire`), so Sanctum CPR Hooks still handles them.

Custom scripts are still saved in `world.cyberpunk-custom-scripts`. Only the GM can save world settings.
