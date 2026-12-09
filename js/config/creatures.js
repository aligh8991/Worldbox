/* config/creatures.js - stats for every creature type. To add one: add an entry here and a
   sprite in render/sprites.js. speed = chance to move each tick. Ages are in ticks (8 per second). */
WB.CreatureTypes = {
  sheep: { label: 'Sheep', icon: '🐑', color: '#f2f2f2', hp: 10, dmg: 0, speed: 0.35, maxAge: 3000, breedAge: 300, cap: 300, diet: 'grass', fear: ['wolf', 'orc'] },
  cow:   { label: 'Cow',   icon: '🐄', color: '#e8e0d0', hp: 25, dmg: 2, speed: 0.3,  maxAge: 4000, breedAge: 400, cap: 200, diet: 'grass', fear: ['wolf'] },
  wolf:  { label: 'Wolf',  icon: '🐺', color: '#7a808c', hp: 20, dmg: 6, speed: 0.7,  maxAge: 3500, breedAge: 500, cap: 80,  diet: 'meat', mountain: true, prey: ['sheep', 'cow', 'human', 'elf', 'orc', 'dwarf'] },
  fish:  { label: 'Fish',  icon: '🐟', color: '#f08a2a', hp: 5,  dmg: 0, speed: 0.5,  maxAge: 2500, breedAge: 250, cap: 400, diet: 'none', water: true },
  human: { label: 'Human', icon: '🧑', color: '#3a62c8', hp: 20, dmg: 4, speed: 0.5,  maxAge: 6000, breedAge: 600, cap: 150, diet: 'both', prey: ['sheep', 'cow'], foes: ['wolf', 'orc'] },
  elf:   { label: 'Elf',   icon: '🧝', color: '#3c9a50', hp: 18, dmg: 4, speed: 0.6,  maxAge: 8000, breedAge: 700, cap: 120, diet: 'both', prey: ['sheep', 'cow'], foes: ['wolf', 'orc'] },
  orc:   { label: 'Orc',   icon: '👹', color: '#5a9a3c', hp: 28, dmg: 5, speed: 0.5,  maxAge: 5000, breedAge: 500, cap: 150, diet: 'both', prey: ['sheep', 'cow'], foes: ['human', 'elf', 'dwarf', 'wolf'] },
  dwarf: { label: 'Dwarf', icon: '🧔', color: '#c8641e', hp: 24, dmg: 5, speed: 0.4,  maxAge: 7000, breedAge: 700, cap: 120, diet: 'both', mountain: true, prey: ['sheep', 'cow'], foes: ['wolf', 'orc'] }
};
for (const k in WB.CreatureTypes) { const d = WB.CreatureTypes[k]; d.fear = d.fear || []; d.foes = d.foes || []; d.prey = d.prey || []; }
