# Genesis - god sandbox (Version 1: terrain and god powers)

Open `index.html` in a browser, or push to GitHub (Settings > Pages > Source: GitHub Actions).

## Controls
- One finger: use the selected tool. Two fingers: pan and pinch-zoom.
- Mouse: left paints, wheel zooms, right or middle button drags the map.
- Minimap: tap or drag to jump. Brush slider sets size. Seed box replays a world.

## Folders (scripts load in the order listed in index.html)
- `js/config/`  all numbers, tile ids, colours, shared state
- `js/core/`    util (random, noise), camera, input, game loop
- `js/world/`   tile grid, presets, world generation
- `js/render/`  chunk renderer, minimap, visual effects
- `js/sim/`     fixed-rate systems (fire now; creatures and economy later)
- `js/powers/`  registry plus terrain and disaster powers
- `js/ui/`      top bar, tool tabs

## Adding things
- New preset: one line in `js/world/presets.js`.
- New power: `WB.Powers.register({...})` in a file under `js/powers/`, then add a script tag in `index.html`.
- New tile: append to `WB.T` and `WB.TILE_COLORS` in `js/config/config.js`.
- New simulated system: `WB.Sim.register(fn)`.
