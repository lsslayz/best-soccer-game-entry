// Aurora Cup — AI: how the computer team and your teammates think.
// Small, readable rules: chase, support, dribble, shoot, guard the goal.

const AI = {
  // Where a player should stand when their team does NOT have the ball:
  // home spot shifted toward the ball, so the shape follows play.
  supportSpot(p, ball, pitch, facingRight) {
    const shift = facingRight ? 1 : -1;
    const pull = 0.28; // how far the shape leans toward the ball
    const bx = clamp(ball.x, pitch.x, pitch.x + pitch.w);
    const targetX = p.homeX + (bx - (pitch.x + pitch.w / 2)) * pull * shift * 0.4;
    const targetY = p.homeY + (ball.y - (pitch.y + pitch.h / 2)) * pull * 0.35;
    return { x: clamp(targetX, pitch.x + 20, pitch.x + pitch.w - 20), y: clamp(targetY, pitch.y + 20, pitch.y + pitch.h - 20) };
  },

  // Goalkeeper: hug the goal line, track the ball's height, rush out
  // only when the ball is close and loose.
  goalkeeperSpot(p, ball, pitch, facingRight) {
    const goalX = facingRight ? pitch.x + 26 : pitch.x + pitch.w - 26;
    const cy = pitch.y + pitch.h / 2;
    const dBall = dist(ball.x, ball.y, goalX, cy);
    if (!ball.owner && dBall < 260) {
      // Come off the line to smother it.
      return { x: ball.x + (facingRight ? 26 : -26), y: ball.y };
    }
    return { x: goalX, y: cy + (ball.y - cy) * 0.42 };
  },

  // The player on `team` closest to the ball, for pressing.
  closestToBall(players, ball) {
    let best = null, bestD = Infinity;
    for (const p of players) {
      const d = dist(p.x, p.y, ball.x, ball.y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  },

  // Decide one frame for an AI-controlled player.
  // `ctx` carries the ball, the pitch, both teams and the goal centres.
  decide(p, ctx, dt) {
    const { ball, pitch, opponents, mates } = ctx;
    const facingRight = p.team === 'home';
    const attackGoalX = facingRight ? pitch.x + pitch.w : pitch.x;
    const attackGoalY = pitch.y + pitch.h / 2;

    if (p.kickCooldown > 0) p.kickCooldown--;

    // Goalkeeper has its own job.
    if (p.role === 'GK') {
      const spot = this.goalkeeperSpot(p, ball, pitch, facingRight);
      stepToward(p, spot.x, spot.y, CONFIG.gkSpeed, dt);
      // A keeper who traps the ball boots it upfield.
      if (ball.owner === p) {
        const up = mates[(Math.random() * mates.length) | 0];
        kickBall(ball, p, angleTo(p.x, p.y, up.x, up.y), 0.55);
      }
      keepPlayerOnPitch(p);
      return;
    }

    if (ball.owner === p) {
      // I have the ball: dribble at the goal, shoot when in range.
      const dGoal = dist(p.x, p.y, attackGoalX, attackGoalY);
      const goalAngle = angleTo(p.x, p.y, attackGoalX, attackGoalY + (Math.random() * 60 - 30));
      if (dGoal < 270) {
        kickBall(ball, p, goalAngle, clamp(1 - dGoal / 500, 0.45, 1));
        return;
      }
      // A defender is right on me: pass to a mate upfield instead.
      const presser = this.closestToBall(opponents, { x: p.x, y: p.y });
      if (presser && dist(p.x, p.y, presser.x, presser.y) < 46 && Math.random() < 0.3) {
        passBall(ball, p, mates, goalAngle);
        return;
      }
      stepToward(p, attackGoalX, attackGoalY, CONFIG.aiSpeed, dt);
      keepPlayerOnPitch(p);
      return;
    }

    const myTeamHasBall = ball.owner && ball.owner.team === p.team;
    if (myTeamHasBall) {
      // Support the carrier: hold a lane upfield.
      const spot = this.supportSpot(p, ball, pitch, facingRight);
      const up = facingRight ? 1 : -1;
      stepToward(p, spot.x + up * 60, spot.y, CONFIG.aiSpeed * 0.8, dt);
      keepPlayerOnPitch(p);
      return;
    }

    // Opponents have it, or it is loose: nearest presses, the rest hold shape.
    const chaser = this.closestToBall(mates, ball);
    if (chaser === p) {
      stepToward(p, ball.x, ball.y, CONFIG.aiSpeed * 1.06, dt);
    } else {
      const spot = this.supportSpot(p, ball, pitch, facingRight);
      stepToward(p, spot.x, spot.y, CONFIG.aiSpeed * 0.8, dt);
    }
    keepPlayerOnPitch(p);
  },
};
