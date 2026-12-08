// Aurora Cup — main: game loop, input, match flow and screenshot staging.
// States: title -> kickoff -> play -> goal -> kickoff ... -> fulltime.

(function () {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  canvas.width = CONFIG.canvasWidth;
  canvas.height = CONFIG.canvasHeight;

  const params = new URLSearchParams(location.search);
  const shot = params.get('shot') || '';
  const seed = parseInt(params.get('seed') || '7', 10);

  Render.initCrowd(seed);

  const state = {
    ctx,
    phase: 'title',
    phaseLabel: 'TITLE',
    clockText: '02:00',
    score: { home: 0, away: 0 },
    clock: CONFIG.matchSeconds,
    players: [],
    ball: null,
    particles: [],
    shake: 0,
    charge: 0,
    charging: false,
    controlled: null,
    goalScorerName: '',
    kickoffText: 'KICK OFF!',
    kickoffTimer: 0,
    goalTimer: 0,
    timeLeft: CONFIG.matchSeconds,
  };

  const keys = {};
  let mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

  function buildTeams(kickoffTeam) {
    const { pitch } = CONFIG;
    state.players = [];
    for (const team of ['home', 'away']) {
      const facingRight = team === 'home';
      CONFIG.formation.forEach((spot, i) => {
        state.players.push(makePlayer(team, i, spot, pitch, facingRight));
      });
    }
    state.ball = makeBall(pitch);
    if (kickoffTeam) {
      // The conceding team restarts: give the ball to its midfielder.
      const mf = state.players.find((p) => p.team === kickoffTeam && p.role === 'MF');
      state.ball.owner = mf;
      mf.hasBall = true;
      state.ball.x = mf.x;
      state.ball.y = mf.y;
    }
    // Control the midfielder of the home team.
    state.controlled = state.players.find((p) => p.team === 'home' && p.role === 'MF');
  }

  function homePlayers() { return state.players.filter((p) => p.team === 'home'); }
  function awayPlayers() { return state.players.filter((p) => p.team === 'away'); }

  function nearestToBall(team) {
    const list = team === 'home' ? homePlayers() : awayPlayers();
    return AI.closestToBall(list, state.ball);
  }

  function burstConfetti(x, y, colors, n) {
    for (let i = 0; i < (n || 90); i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 6;
      state.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 2,
        size: 4 + Math.random() * 6,
        color: colors[(Math.random() * colors.length) | 0],
        life: 50 + Math.random() * 40,
        maxLife: 90,
      });
    }
  }

  function onGoal(scoringTeam) {
    state.score[scoringTeam]++;
    state.lastScorer = scoringTeam;
    const scorer = scoringTeam === 'home' ? CONFIG.teams.home.name : CONFIG.teams.away.name;
    state.goalScorerName = scorer;
    state.phase = 'goal';
    state.phaseLabel = 'GOAL!';
    state.goalTimer = CONFIG.goalCelebrateMs;
    state.shake = 14;
    const gx = scoringTeam === 'home' ? CONFIG.pitch.x + CONFIG.pitch.w : CONFIG.pitch.x;
    burstConfetti(gx, CONFIG.pitch.y + CONFIG.pitch.h / 2, ['#ffd166', '#ffffff', CONFIG.teams[scoringTeam].shirt, '#7CFC98'], 130);
    AudioSys.goalCheer();
    AudioSys.whistle(false);
  }

  function startKickoff(kickoffTeam, text) {
    buildTeams(kickoffTeam);
    state.phase = 'kickoff';
    state.phaseLabel = 'KICK OFF';
    state.kickoffText = text || 'KICK OFF!';
    state.kickoffTimer = CONFIG.kickoffPauseMs;
  }

  function startMatch() {
    state.score = { home: 0, away: 0 };
    state.timeLeft = CONFIG.matchSeconds;
    state.particles = [];
    AudioSys.resume();
    AudioSys.whistle(true);
    startKickoff('home', 'KICK OFF!');
  }

  function endMatch() {
    state.phase = 'fulltime';
    state.phaseLabel = 'FULL TIME';
    state.clockText = '00:00';
    AudioSys.whistle(true);
    setTimeout(() => AudioSys.whistle(true), 350);
  }

  function formatClock(sec) {
    const s = Math.max(0, Math.ceil(sec));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  // ---- input ----
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    keys[e.key.toLowerCase()] = true;
    AudioSys.resume();
    if (e.key === 'Enter' && state.phase === 'title') { AudioSys.click(); startMatch(); }
    if ((e.key === 'r' || e.key === 'R') && (state.phase === 'fulltime' || state.phase === 'goal')) startMatch();
    if ((e.key === 'p' || e.key === 'P')) {
      if (state.phase === 'play') { state.phase = 'paused'; state.phaseLabel = 'PAUSED'; }
      else if (state.phase === 'paused') { state.phase = 'play'; state.phaseLabel = '2ND HALF'; }
    }
    if (e.key === 'm' || e.key === 'M') AudioSys.toggleMute();
    if (e.key === ' ' && state.phase === 'play' && state.controlled && state.ball.owner === state.controlled) {
      state.charging = true;
    }
  });
  window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
    if (e.key === ' ' && state.charging) {
      state.charging = false;
      const p = state.controlled;
      if (p && state.ball.owner === p) {
        const { pitch } = CONFIG;
        const gx = pitch.x + pitch.w, gy = pitch.y + pitch.h / 2;
        const aim = angleTo(p.x, p.y, gx, gy + (Math.random() * 70 - 35));
        kickBall(state.ball, p, aim, 0.35 + state.charge * 0.65);
      }
      state.charge = 0;
    }
    if ((e.key === 'x' || e.key === 'X') && state.phase === 'play') {
      const p = state.controlled;
      if (p && state.ball.owner === p) {
        const { pitch } = CONFIG;
        passBall(state.ball, p, homePlayers(), angleTo(p.x, p.y, pitch.x + pitch.w, pitch.y + pitch.h / 2));
      }
    }
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('click', (e) => {
    AudioSys.resume();
    const r = canvas.getBoundingClientRect();
    mouse.clickX = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.clickY = (e.clientY - r.top) * (canvas.height / r.height);
    const p = state.controlled;
    if (p && state.phase === 'play' && state.ball.owner === p) {
      passBall(state.ball, p, homePlayers(), angleTo(p.x, p.y, mouse.clickX, mouse.clickY));
    }
  });

  function readMoveInput() {
    let dx = 0, dy = 0;
    if (keys['a'] || keys['arrowleft']) dx -= 1;
    if (keys['d'] || keys['arrowright']) dx += 1;
    if (keys['w'] || keys['arrowup']) dy -= 1;
    if (keys['s'] || keys['arrowdown']) dy += 1;
    if (dx === 0 && dy === 0) return null;
    const len = Math.sqrt(dx * dx + dy * dy);
    return { x: dx / len, y: dy / len };
  }

  // ---- per-frame update ----
  function update(dt) {
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
    for (const pt of state.particles) {
      pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.12; pt.life -= dt * 60;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);

    if (state.phase === 'kickoff') {
      state.kickoffTimer -= dt * 1000;
      if (state.kickoffTimer <= 0) {
        state.phase = 'play';
        state.phaseLabel = state.timeLeft > 60 ? '1ST HALF' : '2ND HALF';
      }
      return;
    }
    if (state.phase === 'goal') {
      state.goalTimer -= dt * 1000;
      if (state.goalTimer <= 0) {
        if (state.timeLeft <= 0) endMatch();
        else startKickoff(state.lastScorer === 'home' ? 'away' : 'home', 'KICK OFF!');
      }
      return;
    }
    if (state.phase !== 'play') return;

    // Clock.
    state.timeLeft -= dt;
    state.clockText = formatClock(state.timeLeft);
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.clockText = '00:00';
      endMatch();
      return;
    }

    // Switch control to the home player nearest the ball when defending.
    if (!state.ball.owner || state.ball.owner.team === 'away') {
      const near = nearestToBall('home');
      if (near && near !== state.controlled) state.controlled = near;
    }

    // Controlled player.
    const me = state.controlled;
    if (me) {
      if (me.kickCooldown > 0) me.kickCooldown--;
      const mv = readMoveInput();
      if (mv) {
        const sprint = keys['shift'] ? CONFIG.sprintMultiplier : 1;
        me.x += mv.x * CONFIG.playerSpeed * sprint * dt * 60;
        me.y += mv.y * CONFIG.playerSpeed * sprint * dt * 60;
        me.face = Math.atan2(mv.y, mv.x);
        me.runPhase += 0.35;
      }
      if (state.charging) state.charge = Math.min(1, state.charge + dt * 1.4);
      keepPlayerOnPitch(me);
    }

    // Everyone else thinks.
    for (const p of state.players) {
      if (p === me) continue;
      const ctx = {
        ball: state.ball,
        pitch: CONFIG.pitch,
        opponents: p.team === 'home' ? awayPlayers() : homePlayers(),
        mates: p.team === 'home' ? homePlayers() : awayPlayers(),
      };
      AI.decide(p, ctx, dt);
    }

    // Ball + collisions.
    const result = stepBall(state.ball, CONFIG.pitch, onGoal);
    if (result === 'goal') return;
    tryTrap(state.ball, state.players);
    separatePlayers(state.players);
  }

  // ---- screenshot staging: deterministic scenes for ?shot= ----
  function stageShot() {
    if (!shot) return;
    buildTeams('home');
    state.phase = 'play';
    const { pitch } = CONFIG;
    const cy = pitch.y + pitch.h / 2;
    if (shot === 'kickoff') {
      state.score = { home: 0, away: 0 };
      state.timeLeft = 120;
      state.clockText = '02:00';
      state.phaseLabel = '1ST HALF';
    } else if (shot === 'play') {
      state.score = { home: 0, away: 0 };
      state.timeLeft = 83;
      state.clockText = '01:23';
      state.phaseLabel = '1ST HALF';
      // A shot in flight toward the away goal, players crashing the box.
      state.ball.owner = null;
      state.ball.x = pitch.x + pitch.w - 480;
      state.ball.y = cy - 40;
      state.ball.vx = 6; state.ball.vy = 1.2;
      const fw = state.players.find((p) => p.team === 'home' && p.role === 'FW');
      fw.x = pitch.x + pitch.w - 420; fw.y = cy - 90; fw.face = 0;
      const df = state.players.find((p) => p.team === 'away' && p.role === 'DF');
      df.x = pitch.x + pitch.w - 300; df.y = cy + 60;
      const gk = state.players.find((p) => p.team === 'away' && p.role === 'GK');
      gk.x = pitch.x + pitch.w - 40; gk.y = cy + 30;
      state.controlled = fw;
    } else if (shot === 'goal') {
      state.score = { home: 1, away: 0 };
      state.timeLeft = 47;
      state.clockText = '00:47';
      state.phase = 'goal';
      state.phaseLabel = 'GOAL!';
      state.goalScorerName = 'AZURE FC';
      state.goalTimer = 999999;
      state.ball.x = pitch.x + pitch.w + 12;
      state.ball.y = cy - 20;
      burstConfetti(pitch.x + pitch.w - 60, cy, ['#ffd166', '#ffffff', '#2f7bff', '#7CFC98'], 130);
      const fw = state.players.find((p) => p.team === 'home' && p.role === 'FW');
      fw.x = pitch.x + pitch.w - 260; fw.y = cy - 60; fw.face = 0;
      state.controlled = fw;
    } else if (shot === 'end') {
      state.score = { home: 2, away: 1 };
      state.timeLeft = 0;
      state.clockText = '00:00';
      state.phase = 'fulltime';
      state.phaseLabel = 'FULL TIME';
      state.ball.x = pitch.x + pitch.w / 2;
      state.ball.y = cy;
    }
  }

  // ---- loop ----
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // Staged screenshots render exactly as staged; live play updates.
    if (!shot) update(dt);
    Render.draw(state, now);
    requestAnimationFrame(frame);
  }

  buildTeams('home');
  stageShot();
  // Exposed for automated play-testing only.
  window.__aurora = state;
  requestAnimationFrame(frame);
})();
