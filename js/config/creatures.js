/* config/creatures.js - stats for every creature type. To add one: add an entry here and a
   sprite in render/sprites.js. speed = chance to move each tick. Ages are in ticks (8 per second). */
WB.CreatureTypes = {
  sheep: { label: 'Sheep', color: '#f2f2f2', hp: 10, dmg: 0, speed: 0.35, maxAge: 3000, breedAge: 300, cap: 300, diet: 'grass', fear: ['wolf', 'orc'] },
  cow:   { label: 'Cow',   color: '#e8e0d0', hp: 25, dmg: 2, speed: 0.3,  maxAge: 4000, breedAge: 400, cap: 200, diet: 'grass', fear: ['wolf'] },
  wolf:  { label: 'Wolf',  color: '#7a808c', hp: 20, dmg: 6, speed: 0.7,  maxAge: 3500, breedAge: 500, cap: 80,  diet: 'meat', mountain: true, prey: ['sheep', 'cow', 'human', 'elf', 'orc', 'dwarf'] },
  fish:  { label: 'Fish',  color: '#f08a2a', hp: 5,  dmg: 0, speed: 0.5,  maxAge: 2500, breedAge: 250, cap: 400, diet: 'none', water: true },
  human: { label: 'Human', color: '#3a62c8', hp: 20, dmg: 4, speed: 0.22,  maxAge: 6000, breedAge: 600, cap: 150, diet: 'both', prey: ['sheep', 'cow'], foes: ['wolf', 'orc'] },
  elf:   { label: 'Elf',   color: '#3c9a50', hp: 18, dmg: 4, speed: 0.26,  maxAge: 8000, breedAge: 700, cap: 120, diet: 'both', prey: ['sheep', 'cow'], foes: ['wolf', 'orc'] },
  orc:   { label: 'Orc',   color: '#5a9a3c', hp: 28, dmg: 5, speed: 0.22,  maxAge: 5000, breedAge: 500, cap: 150, diet: 'both', prey: ['sheep', 'cow'], foes: ['human', 'elf', 'dwarf', 'wolf'] },
  dwarf: { label: 'Dwarf', color: '#c8641e', hp: 24, dmg: 5, speed: 0.18,  maxAge: 7000, breedAge: 700, cap: 120, diet: 'both', mountain: true, prey: ['sheep', 'cow'], foes: ['wolf', 'orc'] },
  ram:      { label: 'Ram',      color: '#8b5a33', hp: 80, dmg: 0, speed: 0.35, maxAge: 99999, breedAge: 99999, cap: 20, diet: 'none', siege: true, hidden: true },
  catapult: { label: 'Catapult', color: '#6b4a2a', hp: 50, dmg: 0, speed: 0.25, maxAge: 99999, breedAge: 99999, cap: 10, diet: 'none', siege: true, hidden: true }
};
for (const k in WB.CreatureTypes) { const d = WB.CreatureTypes[k]; d.fear = d.fear || []; d.foes = d.foes || []; d.prey = d.prey || []; }
