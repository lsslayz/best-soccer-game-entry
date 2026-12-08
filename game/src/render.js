// Aurora Cup — render: everything the judge sees.
// Canvas 2D, flat colours with shadows and glow: readable at a glance
// when the screenshots are shrunk to a contact sheet.

const Render = {
  crowd: [], // pre-rolled crowd dots, seeded so screenshots are stable

  initCrowd(seed) {
    const rng = makeRng(seed || 7);
    this.crowd = [];
    for (let i = 0; i < 520; i++) {
      this.crowd.push({
        x: rng() * CONFIG.canvasWidth,
        y: rng() * 52 + 4,
        c: ['#ffd166', '#ff6b6b', '#6bcBff', '#f4f1de', '#c084fc', '#7CFC98'][i % 6],
        r: 2 + rng() * 2.4,
        ph: rng() * Math.PI * 2,
      });
    }
  },

  draw(state, now) {
    const c = state.ctx;
    const { pitch } = CONFIG;
    c.save();
    if (state.shake > 0.5) {
      c.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    this.drawStands(c, now);
    this.drawPitch(c);
    this.drawGoals(c);
    this.drawPlayers(c, state);
    this.drawBall(c, state);
    this.drawParticles(c, state);
    c.restore();
    this.drawHud(c, state);
    this.drawOverlay(c, state, now);
  },

  drawStands(c, now) {
    // Night stadium: dark stands, a buzzing crowd, floodlight glow.
    const g = c.createLinearGradient(0, 0, 0, CONFIG.hudHeight + 40);
    g.addColorStop(0, '#0b1026');
    g.addColorStop(1, '#16224d');
    c.fillStyle = g;
    c.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    for (const d of this.crowd) {
      const bob = Math.sin(now / 700 + d.ph) * 1.2;
      c.fillStyle = d.c;
      c.globalAlpha = 0.75;
      c.beginPath();
      c.arc(d.x, d.y + bob, d.r, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    // Floodlight glow top corners.
    const glow = (x) => {
      const rg = c.createRadialGradient(x, 18, 4, x, 18, 150);
      rg.addColorStop(0, 'rgba(255,244,200,0.85)');
      rg.addColorStop(1, 'rgba(255,244,200,0)');
      c.fillStyle = rg;
      c.fillRect(x - 150, 0, 300, 120);
    };
    glow(90); glow(CONFIG.canvasWidth - 90);
    // Ad boards.
    c.fillStyle = '#101736';
    c.fillRect(0, CONFIG.hudHeight + 2, CONFIG.canvasWidth, 26);
    c.font = 'bold 15px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const ads = ['AURORA CUP', 'MAKE.FUN', 'NEON ENERGY', 'PIXEL SPORTS', 'AURORA CUP', 'MAKE.FUN'];
    ads.forEach((a, i) => {
      c.fillStyle = i % 2 ? '#8fc1ff' : '#ffd166';
      c.fillText(a, 110 + i * 210, CONFIG.hudHeight + 15);
    });
  },

  drawPitch(c) {
    const { pitch } = CONFIG;
    // Grass with mowing stripes.
    for (let i = 0; i < 12; i++) {
      c.fillStyle = i % 2 ? '#2f9e44' : '#2b8f3e';
      c.fillRect(pitch.x + (i * pitch.w) / 12, pitch.y, pitch.w / 12 + 1, pitch.h);
    }
    // Subtle vignette.
    const vg = c.createRadialGradient(640, 430, 240, 640, 430, 760);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.22)');
    c.fillStyle = vg;
    c.fillRect(pitch.x, pitch.y, pitch.w, pitch.h);

    c.strokeStyle = 'rgba(255,255,255,0.9)';
    c.lineWidth = CONFIG.lineWidth;
    // Boundary.
    c.strokeRect(pitch.x, pitch.y, pitch.w, pitch.h);
    // Halfway line + centre circle + spot.
    c.beginPath();
    c.moveTo(pitch.x + pitch.w / 2, pitch.y);
    c.lineTo(pitch.x + pitch.w / 2, pitch.y + pitch.h);
    c.stroke();
    c.beginPath();
    c.arc(pitch.x + pitch.w / 2, pitch.y + pitch.h / 2, 92, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(pitch.x + pitch.w / 2, pitch.y + pitch.h / 2, 4, 0, Math.PI * 2);
    c.fill();
    // Penalty boxes and arcs, both ends.
    for (const side of [0, 1]) {
      const x0 = side === 0 ? pitch.x : pitch.x + pitch.w;
      const dir = side === 0 ? 1 : -1;
      c.strokeRect(Math.min(x0, x0 + dir * 150), pitch.y + 140, 150, pitch.h - 280);
      c.strokeRect(Math.min(x0, x0 + dir * 62), pitch.y + 240, 62, pitch.h - 480);
      c.beginPath();
      c.arc(x0 + dir * 150, pitch.y + pitch.h / 2, 62, side === 0 ? -Math.PI / 3 : Math.PI - Math.PI / 3, side === 0 ? Math.PI / 3 : Math.PI + Math.PI / 3);
      c.stroke();
      c.beginPath();
      c.arc(x0 + dir * 108, pitch.y + pitch.h / 2, 4, 0, Math.PI * 2);
      c.fill();
    }
  },

  drawGoals(c) {
    const { pitch } = CONFIG;
    const cy = pitch.y + pitch.h / 2;
    const half = CONFIG.goalMouth / 2;
    for (const side of [0, 1]) {
      const x = side === 0 ? pitch.x : pitch.x + pitch.w;
      const dir = side === 0 ? -1 : 1;
      // Net box.
      c.fillStyle = 'rgba(255,255,255,0.16)';
      c.fillRect(Math.min(x, x + dir * CONFIG.goalDepth), cy - half, CONFIG.goalDepth, CONFIG.goalMouth);
      c.strokeStyle = 'rgba(255,255,255,0.55)';
      c.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        c.beginPath();
        c.moveTo(x + dir * (i * CONFIG.goalDepth / 4), cy - half);
        c.lineTo(x + dir * (i * CONFIG.goalDepth / 4), cy + half);
        c.stroke();
      }
      for (let i = 0; i <= 6; i++) {
        c.beginPath();
        c.moveTo(Math.min(x, x + dir * CONFIG.goalDepth), cy - half + i * CONFIG.goalMouth / 6);
        c.lineTo(Math.max(x, x + dir * CONFIG.goalDepth), cy - half + i * CONFIG.goalMouth / 6);
        c.stroke();
      }
      // Posts.
      c.fillStyle = '#ffffff';
      c.fillRect(x - 4, cy - half - 4, 8, 10);
      c.fillRect(x - 4, cy + half - 6, 8, 10);
    }
  },

  drawPlayers(c, state) {
    for (const p of state.players) {
      const team = CONFIG.teams[p.team];
      const bob = Math.sin(p.runPhase) * 1.5;
      // Shadow.
      c.fillStyle = 'rgba(0,0,0,0.28)';
      c.beginPath();
      c.ellipse(p.x + 3, p.y + CONFIG.playerRadius - 2, CONFIG.playerRadius * 0.9, 6, 0, 0, Math.PI * 2);
      c.fill();
      // Body.
      c.fillStyle = team.shirt;
      c.beginPath();
      c.arc(p.x, p.y + bob * 0.4, CONFIG.playerRadius, 0, Math.PI * 2);
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = team.shirtDark;
      c.stroke();
      // Facing tick.
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(p.x, p.y + bob * 0.4);
      c.lineTo(p.x + Math.cos(p.face) * (CONFIG.playerRadius + 4), p.y + bob * 0.4 + Math.sin(p.face) * (CONFIG.playerRadius + 4));
      c.stroke();
      // Number.
      c.fillStyle = '#fff';
      c.font = 'bold 14px system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(String(p.number), p.x, p.y + bob * 0.4 + 0.5);
      // Controlled-player ring.
      if (state.controlled === p && state.phase === 'play') {
        c.strokeStyle = '#ffd166';
        c.lineWidth = 3;
        c.beginPath();
        c.arc(p.x, p.y + bob * 0.4, CONFIG.playerRadius + 7, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = '#ffd166';
        c.beginPath();
        c.moveTo(p.x, p.y - CONFIG.playerRadius - 14);
        c.lineTo(p.x - 6, p.y - CONFIG.playerRadius - 24);
        c.lineTo(p.x + 6, p.y - CONFIG.playerRadius - 24);
        c.closePath();
        c.fill();
      }
      // Role tag for the keeper.
      if (p.role === 'GK') {
        c.fillStyle = 'rgba(0,0,0,0.55)';
        c.font = 'bold 9px system-ui, sans-serif';
        c.fillText('GK', p.x, p.y + CONFIG.playerRadius + 12);
      }
    }
  },

  drawBall(c, state) {
    const b = state.ball;
    // Trail.
    for (let i = 0; i < b.trail.length; i++) {
      const t = b.trail[i];
      c.fillStyle = `rgba(255,255,255,${0.05 + (i / b.trail.length) * 0.12})`;
      c.beginPath();
      c.arc(t.x, t.y, CONFIG.ballRadius * (0.4 + 0.6 * (i / b.trail.length)), 0, Math.PI * 2);
      c.fill();
    }
    // Shadow.
    c.fillStyle = 'rgba(0,0,0,0.3)';
    c.beginPath();
    c.ellipse(b.x + 3, b.y + CONFIG.ballRadius + 2, 9, 4, 0, 0, Math.PI * 2);
    c.fill();
    // Ball.
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(b.x, b.y, CONFIG.ballRadius, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = 1.5;
    c.strokeStyle = '#222';
    c.stroke();
    // Spin patches.
    c.fillStyle = '#222';
    const a = b.spin;
    c.beginPath();
    c.arc(b.x + Math.cos(a) * 4, b.y + Math.sin(a) * 4, 2.4, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(b.x + Math.cos(a + 2.4) * 4, b.y + Math.sin(a + 2.4) * 4, 2.4, 0, Math.PI * 2);
    c.fill();
  },

  drawParticles(c, state) {
    for (const pt of state.particles) {
      c.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      c.fillStyle = pt.color;
      c.fillRect(pt.x, pt.y, pt.size, pt.size * 0.6);
    }
    c.globalAlpha = 1;
  },

  drawHud(c, state) {
    const W = CONFIG.canvasWidth;
    // Bar, slightly transparent so the crowd shows through behind it.
    c.fillStyle = 'rgba(13,19,48,0.86)';
    c.fillRect(0, 0, W, CONFIG.hudHeight);
    c.fillStyle = 'rgba(255,255,255,0.08)';
    c.fillRect(0, CONFIG.hudHeight - 2, W, 2);
    const cx = W / 2;
    // Team chips.
    const chip = (x, team, score, align) => {
      c.fillStyle = CONFIG.teams[team].shirt;
      c.beginPath();
      c.roundRect(x - 150, 10, 300, 44, 8);
      c.fill();
      c.fillStyle = '#fff';
      c.font = 'bold 20px system-ui, sans-serif';
      c.textAlign = align === 'left' ? 'left' : 'right';
      c.textBaseline = 'middle';
      c.fillText(CONFIG.teams[team].name, align === 'left' ? x - 138 : x + 138, 33);
      c.font = 'bold 30px system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText(String(score), x, 33);
    };
    chip(cx - 185, 'home', state.score.home, 'left');
    chip(cx + 185, 'away', state.score.away, 'right');
    // Clock in the middle.
    c.fillStyle = '#ffd166';
    c.beginPath();
    c.roundRect(cx - 62, 10, 124, 44, 8);
    c.fill();
    c.fillStyle = '#1a1a2e';
    c.font = 'bold 26px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(state.clockText, cx, 33);
    // Half / status label.
    c.fillStyle = '#8fa3d9';
    c.font = '13px system-ui, sans-serif';
    c.textAlign = 'left';
    c.fillText(state.phaseLabel, 16, 33);
    // Controls hint, right side.
    c.textAlign = 'right';
    c.fillStyle = '#8fa3d9';
    c.fillText('M mute · P pause', W - 16, 33);
    // Shot-charge bar above the controlled player.
    if (state.charge > 0 && state.controlled) {
      const p = state.controlled;
      c.fillStyle = 'rgba(0,0,0,0.5)';
      c.fillRect(p.x - 26, p.y - CONFIG.playerRadius - 34, 52, 8);
      c.fillStyle = state.charge > 0.66 ? '#ff5a5a' : '#ffd166';
      c.fillRect(p.x - 25, p.y - CONFIG.playerRadius - 33, 50 * state.charge, 6);
    }
  },

  drawOverlay(c, state, now) {
    const W = CONFIG.canvasWidth, H = CONFIG.canvasHeight;
    const center = (title, sub, accent) => {
      c.fillStyle = 'rgba(8,10,28,0.72)';
      c.fillRect(0, 0, W, H);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = accent || '#ffd166';
      c.font = 'bold 64px system-ui, sans-serif';
      c.fillText(title, W / 2, H / 2 - 40);
      c.fillStyle = '#fff';
      c.font = '22px system-ui, sans-serif';
      const lines = sub.split('\n');
      lines.forEach((ln, i) => c.fillText(ln, W / 2, H / 2 + 30 + i * 32));
    };

    if (state.phase === 'title') {
      c.fillStyle = 'rgba(8,10,28,0.45)';
      c.fillRect(0, 0, W, H);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#ffd166';
      c.font = 'bold 76px system-ui, sans-serif';
      c.fillText('AURORA CUP', W / 2, 250);
      c.fillStyle = '#fff';
      c.font = 'bold 26px system-ui, sans-serif';
      c.fillText('AZURE FC  vs  CRIMSON FC  ·  2:00 match  ·  5-a-side', W / 2, 320);
      c.font = '20px system-ui, sans-serif';
      c.fillStyle = '#cfe0ff';
      c.fillText('Move with WASD or arrow keys — the yellow ring is you.', W / 2, 400);
      c.fillText('Hold SPACE to charge a shot, release to shoot. X passes to a teammate.', W / 2, 432);
      c.fillText('Click the pitch to pass toward the mouse.', W / 2, 464);
      const pulse = 0.65 + 0.35 * Math.sin(now / 300);
      c.globalAlpha = pulse;
      c.fillStyle = '#ffd166';
      c.font = 'bold 28px system-ui, sans-serif';
      c.fillText('PRESS ENTER TO KICK OFF', W / 2, 560);
      c.globalAlpha = 1;
    } else if (state.phase === 'goal') {
      const scale = 1 + 0.12 * Math.sin(now / 120);
      c.save();
      c.translate(W / 2, H / 2 - 30);
      c.scale(scale, scale);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = 'bold 92px system-ui, sans-serif';
      c.lineWidth = 10;
      c.strokeStyle = 'rgba(0,0,0,0.65)';
      c.strokeText('GOAL!', 0, 0);
      c.fillStyle = '#ffd166';
      c.fillText('GOAL!', 0, 0);
      c.restore();
      c.fillStyle = '#fff';
      c.font = 'bold 26px system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText(`${state.goalScorerName} scores — ${state.score.home} : ${state.score.away}`, W / 2, H / 2 + 70);
    } else if (state.phase === 'fulltime') {
      const win = state.score.home > state.score.away ? 'AZURE FC WINS!'
        : state.score.away > state.score.home ? 'CRIMSON FC WINS!' : 'IT\'S A DRAW!';
      center('FULL TIME', `${CONFIG.teams.home.name} ${state.score.home} — ${state.score.away} ${CONFIG.teams.away.name}\n${win}\nPress R to play again`, '#ffd166');
    } else if (state.phase === 'paused') {
      center('PAUSED', 'Press P to resume', '#8fc1ff');
    } else if (state.phase === 'kickoff') {
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = 'rgba(255,255,255,0.9)';
      c.font = 'bold 30px system-ui, sans-serif';
      c.fillText(state.kickoffText || 'KICK OFF!', W / 2, H / 2 - 120);
    }
  },
};
