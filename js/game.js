const GAME = {
  players: [],
  currentPlayerIndex: 0,
  phase: 'setup',
  diceValue: 0,
  moveInProgress: false,
  skipTurns: {},
  bonusTurn: false,

  playerColors: ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f'],
  playerNames: ['Rossi', 'Blu', 'Verdi', 'Oro'],

  init: function() {
    this.players = Array.from({ length: 4 }, (_, i) => ({
      id: i,
      name: this.playerNames[i],
      color: this.playerColors[i],
      position: 0,
      active: true,
    }));
    this.currentPlayerIndex = 0;
    this.phase = 'playing';
    this.skipTurns = {};
    this.bonusTurn = false;
    this.moveInProgress = false;
  },

  get currentPlayer() {
    return this.players[this.currentPlayerIndex];
  },

  rollDice: function() {
    if (this.moveInProgress) return null;
    return Math.floor(Math.random() * 6) + 1;
  },

  movePlayer: function(playerId, steps) {
    const player = this.players[playerId];
    let newPos = player.position + steps;
    if (newPos > 63) newPos = 63 - (newPos - 63);
    if (newPos < 1) newPos = 1;
    const oldPos = player.position;
    player.position = newPos || 0;
    return oldPos;
  },

  processSquare: function(playerId, squareNum, callback) {
    const player = this.players[playerId];
    const info = BOARD.getSquareInfo(squareNum);

    if (!info) {
      callback(null);
      return;
    }

    const result = {
      type: info.type,
      label: info.label,
      desc: info.desc,
      player: player.name,
      newPos: undefined,
      action: null,
      extra: '',
    };

    switch (info.type) {
      case 'oca':
        this.moveInProgress = true;
        result.newPos = Math.min(squareNum + this.diceValue, 63);
        player.position = result.newPos;
        result.extra = `Oca! Avanti di altri ${this.diceValue} alla casella ${result.newPos}`;
        this.bonusTurn = true;
        break;

      case 'ponte':
        result.newPos = info.target;
        player.position = info.target;
        result.extra = `Salti alla casella ${info.target}`;
        break;

      case 'locanda':
        this.skipTurns[playerId] = (this.skipTurns[playerId] || 0) + 1;
        result.extra = 'Perdi 1 turno';
        break;

      case 'pozzo':
      case 'prigione':
        this.skipTurns[playerId] = (this.skipTurns[playerId] || 0) + 2;
        result.extra = 'Perdi 2 turni';
        break;

      case 'labirinto':
        result.newPos = 30;
        player.position = 30;
        result.extra = 'Torni indietro al 30!';
        break;

      case 'morte':
        result.newPos = 0;
        player.position = 0;
        result.extra = 'Ricomincia dal Via!';
        break;

      case 'nsfw':
        break;
    }

    callback(result);
  },

  nextTurn: function() {
    this.rollCount = 0;
    this.diceValue = 0;
    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % 4;

    let skipped = [];
    let attempts = 0;
    while (this.skipTurns[this.currentPlayerIndex] > 0 && attempts < 8) {
      this.skipTurns[this.currentPlayerIndex]--;
      skipped.push(this.currentPlayerIndex);
      this.currentPlayerIndex = (this.currentPlayerIndex + 1) % 4;
      attempts++;
    }
    return skipped;
  },

  checkWinner: function() {
    return this.players.find(p => p.position === 63);
  },
};
