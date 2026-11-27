// Gobble the turkey: running, jumping and sliding, with squash and stretch and
// the dust and feathers that make the movement feel alive. Pure motion — no
// drawing here (render.js paints this state) and no browser in it.

import { FIELD, PARTICLE_POOL, TURKEY } from './config.js';

export function createTurkey() {
  const turkey = {
    x: TURKEY.x,
    width: TURKEY.width,
    height: TURKEY.height,
    /** Height of the feet above the ground (0 = on the ground). */
    feet: 0,
    velocityY: 0,
    grounded: true,
    sliding: false,
    slideTimer: 0,
    invulnerable: 0,
    /** 1 = normal, <1 = squashed, >1 = stretched; eases back to 1. */
    squash: 1,
    /** Running-cycle phase, for the legs. */
    runPhase: 0,
    /** Feathers fly for this long after a hit. */
    featherBurst: 0,
  };
  return turkey;
}

export function turkeyBox(turkey) {
  const height = turkey.sliding ? TURKEY.slideHeight : TURKEY.hitHeight;
  return {
    x: turkey.x + TURKEY.hitX,
    y: FIELD.groundY - height - turkey.feet,
    width: TURKEY.hitWidth,
    height,
  };
}

export function turkeyJump(turkey) {
  if (!turkey.grounded) return false;
  turkey.grounded = false;
  turkey.sliding = false;
  turkey.slideTimer = 0;
  turkey.velocityY = TURKEY.jumpVelocity;
  turkey.squash = 1.22;
  return true;
}

export function turkeySlide(turkey) {
  if (!turkey.grounded) return false;
  // Sliding again while already sliding refreshes the slide: a panicked
  // double-tap still gets Gobble under the branch.
  turkey.sliding = true;
  turkey.slideTimer = TURKEY.slideSeconds;
  turkey.squash = 0.72;
  return true;
}

export function turkeyHit(turkey) {
  turkey.invulnerable = TURKEY.invulnerable;
  turkey.featherBurst = 0.5;
  turkey.squash = 0.6;
}

/** Advance the turkey one fixed step; `wantJump` / `wantSlide` are this step's input. */
export function stepTurkey(turkey, dt, wantJump, wantSlide, speed) {
  if (wantJump) turkeyJump(turkey);
  else if (wantSlide) turkeySlide(turkey);

  if (!turkey.grounded) {
    turkey.velocityY -= TURKEY.gravity * dt;
    turkey.feet += turkey.velocityY * dt;
    if (turkey.feet <= 0) {
      turkey.feet = 0;
      turkey.velocityY = 0;
      turkey.grounded = true;
      turkey.squash = 0.7;
    }
  }
  if (turkey.sliding) {
    turkey.slideTimer -= dt;
    if (turkey.slideTimer <= 0) {
      turkey.sliding = false;
      turkey.squash = 1.18;
    }
  }
  if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
  if (turkey.featherBurst > 0) turkey.featherBurst = Math.max(0, turkey.featherBurst - dt);
  turkey.squash += (1 - turkey.squash) * Math.min(1, dt * 10);
  turkey.runPhase += dt * (speed / 34);
}

export function createParticles(random) {
  const particles = [];
  for (let index = 0; index < PARTICLE_POOL; index += 1) {
    particles.push({ active: false, kind: 'dust', x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 4, color: '#fff' });
  }
  let dustTimer = 0;
  let leafTimer = 0;

  function spawn(kind, x, y, vx, vy, life, size, color) {
    for (let index = 0; index < particles.length; index += 1) {
      const particle = particles[index];
      if (particle.active) continue;
      particle.active = true;
      particle.kind = kind;
      particle.x = x;
      particle.y = y;
      particle.vx = vx;
      particle.vy = vy;
      particle.life = life;
      particle.maxLife = life;
      particle.size = size;
      particle.color = color;
      return;
    }
  }

  function dust(x, y) {
    spawn('dust', x, y, -40 - random() * 60, -20 - random() * 40, 0.45, 5 + random() * 5, '#d9b48a');
  }

  function feathers(x, y) {
    const colors = ['#c65a1e', '#e07b24', '#f2a33c', '#8a5230', '#fff7e8'];
    for (let index = 0; index < 14; index += 1) {
      spawn('feather', x + (random() - 0.5) * 40, y + (random() - 0.5) * 30, -160 + random() * 320, -60 - random() * 220, 0.8 + random() * 0.4, 6 + random() * 6, colors[index % colors.length]);
    }
  }

  function confetti(x, y) {
    const colors = ['#ffc93c', '#ff5340', '#7fae4c', '#ff9f1c', '#fff7e8'];
    for (let index = 0; index < 26; index += 1) {
      spawn('confetti', x + (random() - 0.5) * 200, y + (random() - 0.5) * 60, -60 + random() * 120, -40 - random() * 160, 1.4 + random() * 0.8, 5 + random() * 5, colors[index % colors.length]);
    }
  }

  function leaf() {
    const colors = ['#e07b24', '#c65a1e', '#f2a33c', '#a84a12'];
    spawn('leaf', 1280 + 20, 40 + random() * 300, -30 - random() * 40, 26 + random() * 30, 9, 7 + random() * 6, colors[Math.floor(random() * colors.length)]);
  }

  function step(dt, running, turkeyX, turkeyFeet) {
    dustTimer -= dt;
    if (running && turkeyFeet === 0 && dustTimer <= 0) {
      dust(turkeyX + 6, FIELD.groundY - 4);
      dustTimer = 0.09;
    }
    leafTimer -= dt;
    if (leafTimer <= 0) {
      leaf();
      leafTimer = 0.5;
    }
    for (let index = 0; index < particles.length; index += 1) {
      const particle = particles[index];
      if (!particle.active) continue;
      particle.life -= dt;
      if (particle.life <= 0) {
        particle.active = false;
        continue;
      }
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      if (particle.kind === 'feather' || particle.kind === 'confetti') particle.vy += 520 * dt;
      if (particle.kind === 'leaf') particle.x += Math.sin(particle.life * 6) * 22 * dt;
      if (particle.y > FIELD.groundY + 4) {
        particle.active = false;
      }
    }
  }

  function reset() {
    for (const particle of particles) particle.active = false;
    dustTimer = 0;
    leafTimer = 0;
  }

  return { particles, dust, feathers, confetti, step, reset };
}
