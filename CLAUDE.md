# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**撤离行动：马原生存法则** — a single-page interactive narrative / visual novel-style game built with vanilla Canvas 2D and CSS. It teaches Marxist philosophical principles (马原) through a military tactical narrative about a three-person squad (突击-威龙, 支援-蜂医, 侦察-麦晓雯) extracting from a space base.

No build system, no frameworks, no npm dependencies. Open `index.html` directly in a browser.

## Commands

```bash
# Syntax check (no build step — vanilla JS)
node --check script.js

# Run the dev server
python -m http.server 8787 --bind 127.0.0.1
# Then open http://127.0.0.1:8787 in a browser

# Kill the dev server
kill %1
```

## Architecture

All game logic is in a single [script.js](script.js) IIFE (~2533 lines). The code is organized as a flat list of functions with no modules or classes — each function handles one concern.

### File Layout

| File | Purpose |
|------|---------|
| [index.html](index.html) | Single HTML shell with `<canvas>`, HUD, dialog box, choice box, manual panel, quiz panel, ending panel |
| [style.css](style.css) | Full CSS theme — dark sci-fi military palette via CSS custom properties under `:root`, Kenney UI asset backgrounds |
| [script.js](script.js) | All game logic — rendering, narrative state machine, audio, scene transitions, quiz engine |
| [assets/backgrounds/](assets/backgrounds/) | Optional scene background images (fall back to pixel art if missing) |
| [assets/portraits/](assets/portraits/) | Optional character portrait PNGs (maixiaowen.png, weilong.png, fengyi.png, etc.) |
| [assets/maps/](assets/maps/) | Map reference images used in briefing scenes (space_base_map.png, zero_dam_map.png) |
| [assets/vendor/](assets/vendor/) | Third-party asset packs (Kenney UI, parallax backgrounds, warped city sprites, top-down shooter pack) |

### Game Engine Structure (script.js)

The engine is a flat function list within a single `(() => { ... })()` IIFE. Key systems:

**Core Loop:**
- `start()` → `bind()` (keyboard listeners) → `loop()` (requestAnimationFrame) → `update(dt)` / `draw()`

**Narrative State Machine:**
- `chapters[]` (line 55) — 8 chapter definitions with scene IDs, titles, transitions
- `state` object (line 66) — global state tracking flags, resources, morale, risk, quiz progress
- Scene functions: `splitChoice()`, `supplyScene()`, `outpostStep()`, `pressureChoice()`, `intelScene()`, `finalChoice()`, `bossStep()`
- Transitions: `enterScene()` → `turnToScene()` → page-turn + auto-run animation → scene function runs
- Dialog: `say(lines, done)` queues dialog with `nextLine()`, `choice(options)` opens branching choices
- Ending: `finish(route)` calculates rank (S/A/B/C/hidden) based on flags, morale, resources, survival

**Rendering:**
- Canvas 2D with `imageSmoothingEnabled = false` (pixel art)
- Procedural pixel art drawing functions (no sprite sheets for characters — drawn via code):
  - `drawSteppedTorso()`, `drawSteppedHead()`, `drawRoleGear()` — character body parts
  - `drawIndustrialArt()`, `drawOutdoorArt()`, `drawFogArt()` — scene backgrounds
  - `drawCrate()`, `drawServerRack()`, `drawBurntCar()`, etc. — map props
  - `drawPortrait()` renders character portraits to the dialog box canvas
- Background images from `assets/backgrounds/` are loaded via `loadArt()` and drawn as underlays if available

**Quiz System:**
- `QUIZ_DEFS[]` (line 723) — 8 multiple-choice questions covering Marxist philosophical principles
- `showQuiz()` displays quiz cards with feedback and progress tracking

**Audio:**
- `audio()` returns an object with `beep()`-based sound effects using Web Audio API OscillatorNode
- Sound types: walk, collect (pickup), dialog (text blip), hit, page (turn), end

**Combat System:**
- Simple side-scrolling auto-combat: player auto-runs toward targets, squad members move alongside
- Enemies spawn in waves during certain scenes
- Resource pickups (ammo, med, armor, parts) spawn on the ground
- Intel posts that can be checked for truth/false information
- Bubble dialog system for squad members during combat

### Asset Management

- Character art is drawn procedurally via Canvas 2D calls — no character sprite sheets
- External backgrounds load via Image objects with fallback to procedural art
- Vendor asset packs are referenced for UI frame decoration (Kenney UI) and optional parallax layers
- Portrait PNGs are loaded dynamically — missing files silently show empty portrait slot

### Key Patterns

- **Single state object** — `state` holds all game flags, resources, and UI state
- **squad array** — 3 members with name, role, HP, mood, alive status
- **Multi-ending system** — `finish()` evaluates route + condition combos for rank/title/text
- **Manual unlock system** — `unlock(name)` adds to `state.unlocked`, tied to story progression
- **Insight popups** — `insight(text)` shows animated principle summaries during gameplay
