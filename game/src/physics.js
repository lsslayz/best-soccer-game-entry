// Aurora Cup — physics: players, the ball, collisions and goals.
// No library: plain vectors, circle collision, wall bounces.

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function dist(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
function angleTo(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); }

// One player on the pitch.
function makePlayer(team, index, formationSpot, pitch, facingRight) {
  const x = facingRight
    ? pitch.x + formationSpot.x * pitch.w
    : pitch.x + pitch.w - formationSpot.x * pitch.w;
  const y = pitch.y + formationSpot.y * pitch.h;
  return {
    team, index,
    role: formationSpot.role,
    number: index + 1,
    homeX: x, homeY: y,
    x, y, vx: 0, vy: 0,
    face: facingRight ? 0 : Math.PI,   // direction the player looks
    speed: formationSpot.role === 'GK' ? CONFIG.gkSpeed : CONFIG.playerSpeed,
    hasBall: false,
    kickCooldown: 0,
    runPhase: Math.random() * Math.PI * 2,
  };
}

function makeBall(pitch) {
  return {
    x: pitch.x + pitch.w / 2,
    y: pitch.y + pitch.h / 2,
    vx: 0, vy: 0,
    spin: 0,
    owner: null,        // the player currently dribbling it, or null
    lastTouch: null,    // team that last touched it
    trail: [],
  };
}

// Move a player toward (tx, ty) at its speed; returns true when arrived.
function stepToward(p, tx, ty, speed, dt) {
  const d = dist(p.x, p.y, tx, ty);
  if (d < 3) return true;
  const s = speed * dt * 60;
  const nx = (tx - p.x) / d, ny = (ty - p.y) / d;
  p.x += nx * Math.min(s, d);
  p.y += ny * Math.min(s, d);
  p.face = Math.atan2(ny, nx);
  p.runPhase += 0.3;
  return false;
}

function keepPlayerOnPitch(p) {
  const { pitch } = CONFIG;
  p.x = clamp(p.x, pitch.x + CONFIG.playerRadius, pitch.x + pitch.w - CONFIG.playerRadius);
  p.y = clamp(p.y, pitch.y + CONFIG.playerRadius, pitch.y + pitch.h - CONFIG.playerRadius);
}

// Ball update: friction, wall bounces, goal mouths, owner dribbling.
function stepBall(ball, pitch, onGoal) {
  if (ball.owner) {
    // Dribble: the ball rides just ahead of its owner.
    const o = ball.owner;
    ball.x = o.x + Math.cos(o.face) * (CONFIG.playerRadius + CONFIG.ballRadius - 2);
    ball.y = o.y + Math.sin(o.face) * (CONFIG.playerRadius + CONFIG.ballRadius - 2);
    ball.vx = 0; ball.vy = 0;
    ball.trail.push({ x: ball.x, y: ball.y });
  } else {
    ball.x += ball.vx;
    ball.y += ball.vy;
    ball.vx *= CONFIG.ballFriction;
    ball.vy *= CONFIG.ballFriction;
    if (Math.abs(ball.vx) < CONFIG.ballStopSpeed) ball.vx = 0;
    if (Math.abs(ball.vy) < CONFIG.ballStopSpeed) ball.vy = 0;
    ball.spin += Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy) * 0.02;
    ball.trail.push({ x: ball.x, y: ball.y });
  }
  if (ball.trail.length > 14) ball.trail.shift();

  const top = pitch.y, bottom = pitch.y + pitch.h;
  const left = pitch.x, right = pitch.x + pitch.w;
  const cy = pitch.y + pitch.h / 2;
  const halfMouth = CONFIG.goalMouth / 2;
  const r = CONFIG.ballRadius;

  // Top / bottom walls always bounce.
  if (ball.y < top + r) { ball.y = top + r; ball.vy = Math.abs(ball.vy) * 0.85; AudioSys.bounce(); }
  if (ball.y > bottom - r) { ball.y = bottom - r; ball.vy = -Math.abs(ball.vy) * 0.85; AudioSys.bounce(); }

  // Left / right: inside the goal mouth the ball can enter the net (goal);
  // outside the mouth it bounces off the end line.
  if (ball.x < left + r) {
    if (Math.abs(ball.y - cy) < halfMouth - 4) {
      if (ball.x < left - CONFIG.goalDepth) { onGoal('away'); return 'goal'; }
    } else {
      ball.x = left + r; ball.vx = Math.abs(ball.vx) * 0.85; AudioSys.bounce();
    }
  }
  if (ball.x > right - r) {
    if (Math.abs(ball.y - cy) < halfMouth - 4) {
      if (ball.x > right + CONFIG.goalDepth) { onGoal('home'); return 'goal'; }
    } else {
      ball.x = right - r; ball.vx = -Math.abs(ball.vx) * 0.85; AudioSys.bounce();
    }
  }
  return null;
}

// A loose ball touching a player is trapped: that player takes possession.
function tryTrap(ball, players) {
  if (ball.owner) return;
  const speed = Math.abs(ball.vx) + Math.abs(ball.vy);
  if (speed > 7) return; // too hot to trap; it deflects instead
  for (const p of players) {
    if (p.kickCooldown > 0) continue;
    if (dist(ball.x, ball.y, p.x, p.y) < CONFIG.playerRadius + CONFIG.ballRadius + 2) {
      ball.owner = p;
      p.hasBall = true;
      ball.lastTouch = p.team;
      ball.vx = 0; ball.vy = 0;
      return;
    }
  }
}

// Separate overlapping players so they never stack.
function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i], b = players[j];
      const d = dist(a.x, a.y, b.x, b.y);
      const min = CONFIG.playerRadius * 2 - 2;
      if (d > 0 && d < min) {
        const push = (min - d) / 2;
        const nx = (b.x - a.x) / d, ny = (b.y - a.y) / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
      }
    }
  }
}

// Kick the ball from `p` toward an angle with a power 0..1.
function kickBall(ball, p, angle, power) {
  const speed = 3 + power * (CONFIG.kickPower - 3);
  ball.owner = null;
  p.hasBall = false;
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  ball.lastTouch = p.team;
  p.kickCooldown = 12;
  AudioSys.kick(power);
}

// Pass to the teammate best aligned with `angle`.
function passBall(ball, p, teammates, angle) {
  let best = null, bestScore = -Infinity;
  for (const t of teammates) {
    if (t === p) continue;
    const a = angleTo(p.x, p.y, t.x, t.y);
    const diff = Math.abs(((a - angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    const d = dist(p.x, p.y, t.x, t.y);
    const score = -diff * 2 - d / 300;
    if (score > bestScore) { bestScore = score; best = t; }
  }
  if (!best) return false;
  const a = angleTo(p.x, p.y, best.x, best.y);
  kickBall(ball, p, a, 0.45);
  AudioSys.pass();
  return true;
}
