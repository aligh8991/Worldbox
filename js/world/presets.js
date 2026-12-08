/* world/presets.js - world shapes. To add one, add an entry here, nothing else.
   scale: feature size in tiles. oct: noise detail. sea: sea level (higher = more ocean).
   relief: mountain steepness. radial: 1 = pull land toward one central mass. */
WB.Presets = {
  continents:  { label: 'Continents',  scale: 150, oct: 5, contrast: 1.9, sea: 0.56, relief: 1.0, radial: 0, volcanoes: 3 },
  islands:     { label: 'Islands',     scale: 70,  oct: 5, contrast: 1.9, sea: 0.61, relief: 1.0, radial: 0, volcanoes: 4 },
  pangaea:     { label: 'Pangaea',     scale: 110, oct: 5, contrast: 1.9, sea: 0.42, relief: 1.0, radial: 1, volcanoes: 4 },
  archipelago: { label: 'Archipelago', scale: 38,  oct: 4, contrast: 1.9, sea: 0.63, relief: 1.0, radial: 0, volcanoes: 3 },
  highlands:   { label: 'Highlands',   scale: 90,  oct: 6, contrast: 1.9, sea: 0.4,  relief: 1.25, radial: 0, volcanoes: 8 },
  random:      { label: 'Random' }
};
