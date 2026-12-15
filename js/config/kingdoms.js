/* config/kingdoms.js - every tunable number for kingdoms, buildings, races, traits and names. */
WB.KC = {
  MAX: 20, FOUND_MIN: 6, FOUND_RADIUS: 12, FOUND_GAP: 56, FOUND_SECONDS: 12,
  START: { wood: 60, stone: 10, iron: 0, wheat: 0, flour: 0, bread: 40, apples: 0, dairy: 0, hops: 0, ale: 0, gold: 30 },
  RING: 12,                        // castle wall radius in tiles
  SEASON_S: 240, SEASONS: ['Spring', 'Summer', 'Autumn', 'Winter'],
  RATE: { wood: 0.15, stone: 0.1, iron: 0.06, wheat: 0.12, flour: 0.12, bread: 0.12, apples: 0.1, dairy: 0.08, hops: 0.1, ale: 0.1 },
  FOOD_VALUE: { bread: 150, apples: 80, dairy: 110 },   // hunger removed by one unit
  TAX_NAMES: ['None', 'Low', 'Medium', 'High'], TAX_GOLD: [0, 0.02, 0.04, 0.07], TAX_POP: [8, 0, -10, -22],
  RATION_NAMES: ['Half', 'Normal', 'Double'], RATION: [0.5, 1, 1.5],
  CAP_BASE: 150, CAP_STOCK: 200, FOOD_CAP_BASE: 100, FOOD_CAP_GRANARY: 250,
  COLORS: ['#e5432b', '#3f86e0', '#5cc24a', '#ffd43b', '#c35bd9', '#ff8c1a', '#2fd0c8', '#f27bb0', '#9ba3b4', '#8b5a33',
    '#a8e05f', '#5b6bd9', '#d94f7a', '#e0b84b', '#3aa17e', '#c8641e', '#7aa6ff', '#b34a4a', '#8fd0ff', '#d8d86a'],
  TRAIT_GROUPS: [['brave', 'coward'], ['lazy', 'hardworking'], ['greedy', 'kind']],
  NAMES: {
    human: ['Aldric', 'Bran', 'Cedric', 'Dorian', 'Edda', 'Fenn', 'Gwen', 'Hale', 'Ines', 'Jorin', 'Kara', 'Lucan', 'Mira', 'Nolan', 'Orla', 'Percy'],
    elf: ['Aelar', 'Belen', 'Caelum', 'Dara', 'Elowen', 'Faelan', 'Galin', 'Hylia', 'Ilyan', 'Jelen', 'Kaelis', 'Lirael', 'Mythra', 'Naiv', 'Orin', 'Sylas'],
    orc: ['Grak', 'Dorg', 'Mazu', 'Thrak', 'Urzog', 'Borka', 'Krag', 'Zul', 'Gorth', 'Nazg', 'Ruk', 'Shag', 'Vorg', 'Yazk', 'Brug', 'Ghor'],
    dwarf: ['Balin', 'Dwalin', 'Thrain', 'Gimra', 'Bofur', 'Nori', 'Dagna', 'Oin', 'Brokk', 'Hilda', 'Kili', 'Magni', 'Rurik', 'Sindri', 'Thora', 'Vigdis']
  },
  KN_A: ['Ald', 'Bran', 'Cor', 'Dun', 'El', 'Fal', 'Gor', 'Hel', 'Ith', 'Kar', 'Lor', 'Mor', 'Nor', 'Ost', 'Pel', 'Rav', 'Sil', 'Tor', 'Ul', 'Vor'],
  KN_B: ['ia', 'mark', 'haven', 'gard', 'heim', 'ria', 'land', 'dor', 'wick', 'stead', 'vale', 'mere']
};

/* Buildings. w = footprint, hp, cost per unit, time = seconds to build, slots = worker places. */
WB.BUILD = {
  keep:       { label: 'Keep',       w: 3, hp: 900, cost: {} },
  house:      { label: 'House',      hp: 60,  cost: { wood: 4 },             time: 8 },
  stockpile:  { label: 'Stockpile',  hp: 60,  cost: { wood: 6 },             time: 10 },
  granary:    { label: 'Granary',    hp: 60,  cost: { wood: 8 },             time: 10 },
  woodcutter: { label: 'Woodcutter', hp: 50,  cost: { wood: 3 },             time: 8,  slots: 2 },
  quarry:     { label: 'Quarry',     hp: 60,  cost: { wood: 6 },             time: 12, slots: 2 },
  mine:       { label: 'Iron mine',  hp: 60,  cost: { wood: 6, stone: 4 },   time: 14, slots: 2 },
  farm:       { label: 'Wheat farm', hp: 50,  cost: { wood: 5 },             time: 10, slots: 2 },
  mill:       { label: 'Mill',       hp: 60,  cost: { wood: 6 },             time: 12, slots: 1 },
  bakery:     { label: 'Bakery',     hp: 60,  cost: { wood: 6 },             time: 12, slots: 1 },
  orchard:    { label: 'Orchard',    hp: 50,  cost: { wood: 5 },             time: 10, slots: 2 },
  dairy:      { label: 'Dairy',      hp: 60,  cost: { wood: 6 },             time: 12, slots: 2 },
  hopfarm:    { label: 'Hop farm',   hp: 50,  cost: { wood: 5 },             time: 10, slots: 2 },
  brewery:    { label: 'Brewery',    hp: 60,  cost: { wood: 8 },             time: 14, slots: 1 },
  inn:        { label: 'Inn',        hp: 60,  cost: { wood: 8 },             time: 14, slots: 1 },
  church:     { label: 'Church',     hp: 90,  cost: { wood: 4, stone: 12 },  time: 20 },
  barracks:   { label: 'Barracks',   hp: 90,  cost: { wood: 8, stone: 6 },   time: 16 },
  wall:       { label: 'Wall',       hp: 60,  cost: { wood: 1 } },
  gate:       { label: 'Gate',       hp: 120, cost: { wood: 4 } },
  tower:      { label: 'Tower',      hp: 250, cost: { stone: 10 } }
};
for (const k in WB.BUILD) { const b = WB.BUILD[k]; b.w = b.w || 1; b.time = b.time ? Math.max(3, Math.round(b.time * 0.6)) : 0; b.slots = b.slots || 0; }
for (const k in WB.KC.RATE) WB.KC.RATE[k] = +(WB.KC.RATE[k] * 1.3).toFixed(3);   // everything produces 30% faster
WB.KC.RGB = WB.KC.COLORS.map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)));

/* Footprint in tiles [width, height] and how many tiles of sprite stick up above it. */
WB.BUILD_SIZE = { keep: [5, 5, 2], house: [2, 2, 1], stockpile: [2, 2, 1], granary: [2, 2, 1], woodcutter: [2, 2, 1], quarry: [3, 3, 1], mine: [3, 3, 1],
  farm: [3, 3, 0], mill: [2, 3, 2], bakery: [2, 2, 1], orchard: [3, 3, 1], dairy: [3, 2, 1], hopfarm: [3, 3, 1], brewery: [3, 2, 1], inn: [3, 2, 1],
  church: [3, 4, 2], barracks: [4, 3, 1], wall: [1, 1, 1], gate: [1, 1, 2], tower: [1, 1, 2] };
for (const k in WB.BUILD_SIZE) { const s = WB.BUILD_SIZE[k]; WB.BUILD[k].w = s[0]; WB.BUILD[k].h = s[1]; WB.BUILD[k].ext = s[2]; }
