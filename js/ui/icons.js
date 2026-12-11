/* ui/icons.js - pixel-art icons drawn from small text maps (no emoji, no image files).
   Each letter is a colour from PAL; '.' is transparent. Terrain and creature buttons reuse the
   game's own sprites, so the toolbar matches the map. */
(function () {
  const PAL = { K: '#12182b', W: '#f2f5ff', Y: '#ffd43b', O: '#ff8c1a', R: '#e5432b', B: '#3f86e0', L: '#9bc8ff', G: '#5cc24a', P: '#9a5be0', N: '#8b5a33', S: '#9ba3b4', T: '#575f73' };
  const MAP = {
    raise: ['.....YY.....', '....YYYY....', '...YYYYYY...', '.....YY.....', '.....YY.....', '.....YY.....', '.....SS.....', '....SSSS....', '...SSSTSS...', '..SSSTTTSS..', '.SSSTTTTTSS.', 'SSSSSSSSSSSS'],
    lower: ['............', '..GGGGGGGG..', '.GGGGGGGGGG.', '.GNNNNNNNNG.', '..NNNNNNNN..', '.....YY.....', '.....YY.....', '.....YY.....', '...YYYYYY...', '....YYYY....', '.....YY.....', '............'],
    volcano: ['............', '....OYYO....', '....RRRR....', '...TTTTTT...', '...TTTTTT...', '..TTTNNTTT..', '..TTNNNNTT..', '.TTNNNNNNTT.', '.TNNNNNNNNT.', 'TNNNNNNNNNNT', 'TTTTTTTTTTTT', '............'],
    lightning: ['.......YY...', '......YYY...', '.....YYY....', '....YYY.....', '...YYYYYYY..', '......YYY...', '.....YYY....', '....YYY.....', '...YY.......', '...Y........', '............', '............'],
    fire: ['.....R......', '.....RR.....', '....RRRR..R.', '...RRORRR.R.', '...RROORRRR.', '..RROOYOORR.', '..RROYYYORR.', '..RROYYYORR.', '...RROYORR..', '....RRRRR...', '............', '............'],
    rain: ['....SSSS....', '..SSWWWWSS..', '.SWWWWWWWWS.', 'SWWWWWWWWWWS', '.SSSSSSSSSS.', '............', '..B..B..B...', '..B..B..B...', '.B..B..B....', '.B..B..B....', '............', '............'],
    flood: ['............', '............', '..BB....BB..', '.B..B..B..B.', 'B....BB....B', '............', '..LL....LL..', '.L..L..L..L.', 'L....LL....L', '............', 'BBBBBBBBBBBB', 'BBBBBBBBBBBB'],
    meteor: ['...........Y', '..........YY', '.........YY.', '.....RRRYY..', '....ROOORR..', '...ROOYYORR.', '...ROYYYYOR.', '...ROYYYYOR.', '...RROYYORR.', '....RROORR..', '.....RRRR...', '............'],
    quake: ['SSSSSS.SSSSS', 'SSSSS.TSSSSS', 'SSSS.TSSSSSS', 'SSSSS.TSSSSS', 'SSSS.TSSSSSS', 'SSS.TSSSSSSS', 'SSSS.TSSSSSS', 'SSSSS.TSSSSS', 'SSSSSS.TSSSS', 'SSSSS.TSSSSS', 'SSSSSS.SSSSS', '............'],
    erupt: ['....O..O....', '...OYOOYO...', '....OYYO....', '.....RR.....', '....TTTT....', '...TTTTTT...', '..TTTNNTTT..', '..TTNNNNTT..', '.TTNNNNNNTT.', '.TNNNNNNNNT.', 'TNNNNNNNNNNT', 'TTTTTTTTTTTT'],
    smite: ['...WWWWWW...', '..WWWWWWWW..', '.WWWWWWWWWW.', '.WKKWWWWKKW.', '.WKKWWWWKKW.', '.WWWWKKWWWW.', '..WWWKKWWW..', '...WWWWWW...', '...WKWKWKW..', '...WKWKWKW..', '....WWWWW...', '............'],
    undo: ['............', '...WW.......', '..WWW.WWWW..', '.WWWWWWWWWW.', 'WWWWWWW..WWW', '.WWWWW....WW', '..WWW.....WW', '...WW....WWW', '........WWW.', '....WWWWWW..', '............', '............'],
    save: ['.KKKKKKKKK..', 'KBBBWWWWBBK.', 'KBBBWWWWBBK.', 'KBBBWWWWBBK.', 'KBBBBBBBBBK.', 'KBBBBBBBBBK.', 'KBWWWWWWWBK.', 'KBWTTTTTWBK.', 'KBWWWWWWWBK.', 'KBWTTTTTWBK.', 'KKKKKKKKKKK.', '............'],
    pause: ['............', '...WW..WW...', '...WW..WW...', '...WW..WW...', '...WW..WW...', '...WW..WW...', '...WW..WW...', '...WW..WW...', '...WW..WW...', '............', '............', '............'],
    play1: ['............', '...W........', '...WWW......', '...WWWWW....', '...WWWWWWW..', '...WWWWWWWW.', '...WWWWWWW..', '...WWWWW....', '...WWW......', '...W........', '............', '............'],
    fast3: ['............', '.Y....Y.....', '.YY...YY....', '.YYY..YYY...', '.YYYY.YYYY..', '.YYYYYYYYYY.', '.YYYY.YYYY..', '.YYY..YYY...', '.YY...YY....', '.Y....Y.....', '............', '............'],
    fast10: ['............', '.O..O..O....', '.OO.OO.OO...', '.OOOOOOOOO..', '.OOOOOOOOOO.', '.OOOOOOOOO..', '.OO.OO.OO...', '.O..O..O....', '............', '............', '............', '............'],
    fast30: ['............', '.R..R..R.RR.', '.RR.RR.RRRR.', '.RRRRRRRRRR.', '.RRRRRRRRRR.', '.RRRRRRRRRR.', '.RR.RR.RRRR.', '.R..R..R.RR.', '............', '............', '............', '............'],
    sun: ['.....Y......', '.Y...Y...Y..', '..Y.YYY.Y...', '...YYYYY....', '.YYYYYYYYY..', '...YYYYY....', '..Y.YYY.Y...', '.Y...Y...Y..', '.....Y......', '............', '............', '............'],
    bless: ['.....YY.....', '.....YY.....', '.....YY.....', '....YYYY....', 'YYYYYWWYYYYY', 'YYYYYWWYYYYY', '....YYYY....', '.....YY.....', '.....YY.....', '.....YY.....', '............', '............'],
    curse: ['............', '............', '..PPPPPPPP..', '.PPWWWWWWPP.', 'PPWWPPPPWWPP', 'PPWPPKKPPWPP', 'PPWPPKKPPWPP', 'PPWWPPPPWWPP', '.PPWWWWWWPP.', '..PPPPPPPP..', '............', '............'],
    peace: ['.......G....', '......GGG...', '..G..GGGG...', '.GGGGGGG....', '..GGGGGG....', '....GG......', '....NN......', '....NN......', '...NN.......', '..NN........', '............', '............'],
    friendship: ['............', '..RR....RR..', '.RRRR..RRRR.', '.RRRRRRRRRR.', '.RRRRRRRRRR.', '..RRRRRRRR..', '...RRRRRR...', '....RRRR....', '.....RR.....', '............', '............', '............'],
    spite: ['............', '..RR....RR..', '.RRRR..RRRR.', '.RRRRRRRRRR.', '.RRRR.RRRRR.', '..RRR..RRR..', '...RR.RRR...', '....RR.R....', '.....RR.....', '............', '............', '............'],
    war: ['S..........S', 'SS........SS', '.SS......SS.', '..SS....SS..', '...SS..SS...', '....SSSS....', '....SSSS....', '...NN..NN...', '..NN....NN..', '.NN......NN.', '............', '............'],
    rage: ['R....RR....R', '.R...RR...R.', '..R.RRRR.R..', '...RRRRRR...', 'RRRRRYYRRRRR', 'RRRRRYYRRRRR', '...RRRRRR...', '..R.RRRR.R..', '.R...RR...R.', 'R....RR....R', '............', '............'],
    crown: ['............', '.Y...Y...Y..', '.YY.YYY.YY..', '.YYYYYYYYY..', '.YYYYYYYYY..', '.YRYYBYYRY..', '.YYYYYYYYY..', '............', '............', '............', '............', '............'],
    scroll: ['.WWWWWWWWW..', 'WWWWWWWWWWW.', '.WTTTTTTTW..', '.WWWWWWWWW..', '.WTTTTTTTW..', '.WWWWWWWWW..', '.WTTTTTT.W..', '.WWWWWWWWW..', 'WWWWWWWWWWW.', '.WWWWWWWWW..', '............', '............'],
    moon: ['....WWWW....', '..WWWW......', '.WWWW.......', '.WWWW.......', 'WWWWW.......', 'WWWWW.......', 'WWWWWW....W.', '.WWWWWW..WW.', '.WWWWWWWWWW.', '..WWWWWWWW..', '....WWWW....', '............']
  };
  const cache = {};
  function draw(rows) {
    const c = document.createElement('canvas'); c.width = c.height = 12;
    const g = c.getContext('2d');
    rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.') { g.fillStyle = PAL[row[x]]; g.fillRect(x, y, 1, 1); } });
    return c.toDataURL();
  }
  WB.Icons = {
    get(name) { return cache[name] || (cache[name] = draw(MAP[name])); },
    img(name) { // an Image element for drawing on the map
      const k = 'img_' + name; if (!cache[k]) { cache[k] = new Image(); cache[k].src = this.get(name); }
      return cache[k];
    },
    fromCanvas(key, cv) { return cache[key] || (cache[key] = cv.toDataURL()); },
    forPower(p) { // terrain tiles and creatures use the game's sprites, everything else a named icon
      if (p.tile !== undefined) return this.fromCanvas('t' + p.tile, WB.Sprites.tile[p.tile][0][0]);
      if (p.creature) return this.fromCanvas('c' + p.creature, WB.Sprites.creature[p.creature][0][0]);
      return this.get(p.icon);
    }
  };
})();
