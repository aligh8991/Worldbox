/* config/config.js - every tunable number, tile type and colour lives here. */
window.WB = window.WB || {};

WB.Config = Object.freeze({
  WORLD_SIZE: 512,          // tiles per side
  CHUNK: 64,                // tiles per render chunk (cached off-screen)
  ZOOM_MIN: 0.6, ZOOM_MAX: 16,
  BRUSH_MIN: 1, BRUSH_MAX: 20, BRUSH_START: 4,
  TICK_HZ: 8,               // simulation ticks per second
  DAY_LENGTH_S: 180,
  NIGHT_MAX_ALPHA: 0.45,
  MINIMAP_SIZE: 128,
  MAX_DPR: 2,
  FIRE: { LIFE_MIN: 6, LIFE_MAX: 14, SPREAD_FOREST: 0.12, SPREAD_GRASS: 0.05 },
  ANIM_FRAMES: 4, ANIM_FPS: 4,   // water, lava and fire animation
  DETAIL_ZOOM: 8, DETAIL_MAX_TILES: 9000, SPRITE: 16,   // close-up sprite view
  HISTORY_MAX: 20, CREATURE_MAX: 1500,
  ERUPT: { HEADS: 6, LIFE: 40, MAX_HEADS: 80, COOL_MIN: 40, COOL_MAX: 90, IGNITE: 0.4 }
});

/* Tile ids. Add new tiles at the END so saved worlds stay valid. */
WB.T = Object.freeze({
  DEEP: 0, WATER: 1, SAND: 2, GRASS: 3, FOREST: 4, HILL: 5,
  MOUNTAIN: 6, SNOW: 7, DESERT: 8, LAVA: 9, BURNT: 10, FIRE: 11
});

/* RGB per tile id, same order as WB.T. */
WB.TILE_COLORS = [
  [28, 66, 150], [48, 108, 196], [224, 206, 132], [100, 172, 72], [46, 116, 56], [142, 128, 84],
  [122, 122, 128], [238, 244, 250], [232, 192, 100], [232, 84, 24], [62, 52, 46], [255, 150, 24]
];

/* Mutable runtime state shared by all modules. */
WB.State = {
  tool: null, brush: WB.Config.BRUSH_START, preset: 'continents', seed: '',
  time: WB.Config.DAY_LENGTH_S * 0.25, dayNight: true,
  speed: 1, animTime: 0, worldPreset: 'continents',
  cursor: { x: 0, y: 0, show: false }
};
