// Aurora Cup — configuration: pitch, teams, match rules.
// Every number the game uses lives here, so tuning is one file.

const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 800,
  hudHeight: 64,

  // The pitch, in canvas pixels. Goals sit on the left and right ends.
  pitch: { x: 48, y: 104, w: 1184, h: 648 },
  goalMouth: 168,          // height of the goal opening, in pixels
  goalDepth: 26,           // how deep the net sticks out past the line
  lineWidth: 3,

  playerRadius: 17,
  ballRadius: 9,
  playerSpeed: 3.4,
  sprintMultiplier: 1.35,
  aiSpeed: 3.1,
  gkSpeed: 3.9,

  ballFriction: 0.984,     // per frame at 60 fps
  ballStopSpeed: 0.25,
  kickPower: 13.5,         // full-power shot
  passPower: 8.5,
  dribblePush: 2.6,

  matchSeconds: 120,       // a 2:00 match
  goalCelebrateMs: 2200,   // how long the GOAL! banner stays up
  kickoffPauseMs: 900,

  teams: {
    home: {
      name: 'AZURE FC',
      short: 'AZU',
      shirt: '#2f7bff',
      shirtDark: '#1c4fb0',
      shorts: '#eaf2ff',
      accent: '#8fc1ff',
    },
    away: {
      name: 'CRIMSON FC',
      short: 'CRI',
      shirt: '#e8384f',
      shirtDark: '#a11e30',
      shorts: '#ffe9ec',
      accent: '#ff9aa8',
    },
  },

  // 5-a-side formations: [x, y] as fractions of the pitch, from the
  // team's own goal (x = 0) to the opponent's goal (x = 1).
  formation: [
    { role: 'GK', x: 0.04, y: 0.5 },
    { role: 'DF', x: 0.26, y: 0.22 },
    { role: 'DF', x: 0.26, y: 0.78 },
    { role: 'MF', x: 0.52, y: 0.5 },
    { role: 'FW', x: 0.74, y: 0.5 },
  ],
};

// Seeded random, so ?shot= scenes render the same every time.
function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
