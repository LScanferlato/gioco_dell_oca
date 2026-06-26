const BOARD = {
  size: 8,
  totalSquares: 63,
  _pathCache: null,

  specialSquares: {
    6:  { type: 'ponte', label: 'Ponte', desc: 'Vai direttamente al 12!', target: 12 },
    12: { type: 'ponte', label: 'Ponte', desc: 'Torna al 6!', target: 6 },
    19: { type: 'locanda', label: 'Locanda', desc: 'Perdi un turno (birra gratis!)' },
    31: { type: 'pozzo', label: 'Pozzo', desc: 'Sei caduto nel pozzo! 2 turni di stop' },
    42: { type: 'labirinto', label: 'Labirinto', desc: 'Ti sei perso! Torna al 30' },
    52: { type: 'prigione', label: 'Prigione', desc: 'Sei in galera! 2 turni saltati' },
    58: { type: 'morte', label: 'Morte', desc: 'Sei morto di piacere! Ricomincia dal via' },
  },

  gooseSquares: [5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59],

  nsfwSquares: {
    3:  { type: 'verita', label: 'Verità', desc: 'Racconta la tua esperienza più hot in un luogo pubblico' },
    7:  { type: 'dare', label: 'Osare', desc: 'Fai un dance move molto provocante per 10 secondi' },
    10: { type: 'drink', label: 'Drink', desc: 'Bevi 2 shot di fila guardando il giocatore alla tua sinistra' },
    13: { type: 'strip', label: 'Strip', desc: 'Rimuovi un capo di abbigliamento' },
    16: { type: 'massaggio', label: 'Massaggio', desc: 'Massaggia le spalle del giocatore alla tua destra per 20s' },
    21: { type: 'sfida', label: 'Sfida', desc: 'Sfida un altro giocatore a chi regge di più lo sguardo senza ridere. Chi perde beve!' },
    25: { type: 'provocazione', label: 'Provocazione', desc: 'Sussurra qualcosa di sporco all\'orecchio del vicino' },
    28: { type: 'verita', label: 'Verità', desc: 'Qual è la fantasia più selvaggia che non hai mai realizzato?' },
    34: { type: 'drink', label: 'Drink Party', desc: 'Tutti bevono! Brindisi al giocatore con il punteggio più basso' },
    37: { type: 'dare', label: 'Osare', desc: 'Bacia il collo del giocatore alla tua sinistra' },
    40: { type: 'strip', label: 'Strip', desc: 'Rimuovi un capo di abbigliamento (o scambia un capo con un altro giocatore)' },
    44: { type: 'massaggio', label: 'Massaggio', desc: 'Massaggio ai piedi per il giocatore alla tua destra (30 secondi)' },
    47: { type: 'provocazione', label: 'Provocazione', desc: 'Descrivi il tuo porno preferito in 3 frasi' },
    51: { type: 'verita', label: 'Verità', desc: 'Chi del gruppo vorresti portare in un bagno privato? E perché?' },
    55: { type: 'dare', label: 'Osare', desc: 'Fai un complimento molto sexy a ogni giocatore' },
    57: { type: 'sfida', label: 'Sfida', desc: 'Sfida di sguardi: chi distoglie lo sguardo per primo beve 3 shot' },
    60: { type: 'drink', label: 'Drink', desc: 'Prepara un cocktail per un altro giocatore e glielo servi come un barista nudo (togliti la maglietta)' },
    62: { type: 'provocazione', label: 'Finale', desc: 'ULTIMA SFIDA: Fai un ballo erotico per 30 secondi davanti a tutti' },
  },

  generatePath: function() {
    if (this._pathCache) return this._pathCache;
    const path = [];
    const dirs = [[0,1],[-1,0],[0,-1],[1,0]];
    let row = this.size - 1, col = 0;
    let dir = 0;
    let stepCount = this.size - 1;
    let stepsTaken = 0;

    path.push({ row, col });

    while (path.length < this.totalSquares) {
      for (let i = 0; i < stepCount && path.length < this.totalSquares; i++) {
        row += dirs[dir][0];
        col += dirs[dir][1];
        path.push({ row, col });
      }
      stepsTaken++;
      dir = (dir + 1) % 4;
      if (stepsTaken >= 3 && stepsTaken % 2 === 1) {
        stepCount--;
      }
    }

    this._pathCache = path;
    return path;
  },

  clearPathCache: function() {
    this._pathCache = null;
  },

  getPathArrows: function() {
    const path = this.generatePath();
    const arrows = [];
    for (let i = 0; i < path.length; i++) {
      if (i === path.length - 1) {
        arrows[i] = '🏁';
      } else {
        const dr = path[i + 1].row - path[i].row;
        const dc = path[i + 1].col - path[i].col;
        if (dc === 1) arrows[i] = '→';
        else if (dc === -1) arrows[i] = '←';
        else if (dr === -1) arrows[i] = '↑';
        else if (dr === 1) arrows[i] = '↓';
        else arrows[i] = '';
      }
    }
    return arrows;
  },

  getTurnIndices: function() {
    const path = this.generatePath();
    const turns = [];
    for (let i = 1; i < path.length - 1; i++) {
      const dr1 = path[i].row - path[i - 1].row;
      const dc1 = path[i].col - path[i - 1].col;
      const dr2 = path[i + 1].row - path[i].row;
      const dc2 = path[i + 1].col - path[i].col;
      if (dr1 !== dr2 || dc1 !== dc2) {
        turns.push(i + 1);
      }
    }
    return turns;
  },

  getSquareInfo: function(num) {
    if (this.gooseSquares.includes(num)) {
      return { type: 'oca', label: 'Oca', desc: 'Oca! Rilancia e raddoppia!' };
    }
    if (this.nsfwSquares[num]) {
      return { type: 'nsfw', ...this.nsfwSquares[num] };
    }
    if (this.specialSquares[num]) {
      return { type: 'special', ...this.specialSquares[num] };
    }
    return null;
  },

  getSquareStyle: function(num) {
    const info = this.getSquareInfo(num);
    if (!info) return 'normal';
    if (info.type === 'oca') return 'oca';
    if (info.type === 'nsfw') return 'nsfw';
    if (info.type === 'special') return info.label.toLowerCase();
    return 'normal';
  },

  getSquareIcon: function(num) {
    const info = this.getSquareInfo(num);
    if (!info) return '';
    const icons = {
      oca: '🦆',
      ponte: '🌉',
      locanda: '🍺',
      pozzo: '🕳️',
      labirinto: '🌀',
      prigione: '🔒',
      morte: '💀',
      verita: '💋',
      dare: '🔥',
      drink: '🍸',
      strip: '👙',
      massaggio: '💆',
      sfida: '⚔️',
      provocazione: '🌶️',
    };
    return icons[info.type] || icons[info.label?.toLowerCase()] || '';
  },
};
