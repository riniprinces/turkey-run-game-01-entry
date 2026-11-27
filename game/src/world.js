// The game's rules and state, with no drawing and no browser in it: the turkey, the
// farmer chasing it, the hazards of each stage, corn, particles, score, hearts, lead
// and the escape. step() advances one fixed step and returns what happened as bit
// flags, so the caller can react (and play sounds) without the world knowing about
// screens or audio. Nothing here allocates after createWorld returns.
import {
  FIELD, GOAL_METRES, HEARTS, KNIFE, LEAD, POOL, PX_PER_METRE, RUN, SCORE, STAGES, STEP, TURKEY,
} from './config.js';

export const KIND_FENCE = 0;
export const KIND_PUMPKIN = 1;
export const KIND_BALE = 2;
export const KIND_OVEN = 3;
export const KIND_POT = 4;
export const KIND_KNIFE_HIGH = 5;
export const KIND_KNIFE_LOW = 6;
export const KIND_HAYSTACK = 7;
export const KIND_CORN = 8;
export const KIND_GOLDEN = 9;

/** Which kinds the turkey must jump, and which it must slide under. */
export const JUMP_KINDS = new Set([KIND_FENCE, KIND_PUMPKIN, KIND_BALE, KIND_OVEN, KIND_KNIFE_LOW]);
export const SLIDE_KINDS = new Set([KIND_POT, KIND_KNIFE_HIGH]);

export const EVENT_CORN = 1;
export const EVENT_GOLDEN = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_THROW = 16;
export const EVENT_HIDE = 32;
export const EVENT_STAGE = 64;
export const EVENT_JUMP = 128;
export const EVENT_SLIDE = 256;

const PARTICLE_DUST = 0;
const PARTICLE_FEATHER = 1;
const PARTICLE_SPARK = 2;
const PARTICLE_LEAF = 3;

function overlaps(a, b) {
  // Forgiving hitboxes: a few pixels of grace on every side, so a jump that
  // clears a hazard by a feather never reads as a hit.
  const ax = a.x + 3;
  const ay = a.y + 2;
  const aw = a.width - 6;
  const ah = a.height - 4;
  const bx = b.x + 3;
  const by = b.y + 3;
  const bw = b.width - 6;
  const bh = b.height - 6;
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function stageFor(metres) {
  for (let i = STAGES.length - 1; i >= 0; i -= 1) {
    if (metres >= STAGES[i].from) return i;
  }
  return 0;
}

export function createWorld(random) {
  const turkey = {
    x: TURKEY.x, y: FIELD.groundY - TURKEY.height, vy: 0,
    width: TURKEY.width, height: TURKEY.height,
    grounded: true, sliding: false, slideTimer: 0, hidden: false, hideTimer: 0,
    invulnerable: 0, coyote: 0, jumpBuffer: 0, runPhase: 0,
  };
  const farmer = { windup: 0, throwTimer: KNIFE.interval, armUp: false };
  const obstacles = [];
  for (let i = 0; i < POOL.obstacles; i += 1) {
    obstacles.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, speed: 0, spin: 0 });
  }
  const corns = [];
  for (let i = 0; i < POOL.corn; i += 1) {
    corns.push({ active: false, golden: false, x: 0, y: 0, width: 26, height: 26, bob: 0 });
  }
  const particles = [];
  for (let i = 0; i < POOL.particles; i += 1) {
    particles.push({ active: false, kind: PARTICLE_DUST, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 4, colour: '#fff' });
  }

  const state = {
    turkey, farmer, obstacles, corns, particles,
    score: 0, hearts: HEARTS, lead: LEAD.start, distance: 0, elapsed: 0,
    speed: RUN.baseSpeed, stage: 0, stageBanner: 0, combo: 0, cornCount: 0,
    spawnTimer: 1.0, cornTimer: 1.4, knifeTimer: KNIFE.interval,
    shake: 0, flash: 0, over: null, overReason: '', dustTimer: 0, leafTimer: 0,
    scroll: 0, lastTenMetres: 0,
  };

  function reset() {
    turkey.x = TURKEY.x;
    turkey.y = FIELD.groundY - TURKEY.height;
    turkey.vy = 0;
    turkey.width = TURKEY.width;
    turkey.height = TURKEY.height;
    turkey.grounded = true;
    turkey.sliding = false;
    turkey.slideTimer = 0;
    turkey.hidden = false;
    turkey.hideTimer = 0;
    turkey.invulnerable = 0;
    turkey.coyote = 0;
    turkey.jumpBuffer = 0;
    turkey.runPhase = 0;
    farmer.windup = 0;
    farmer.throwTimer = KNIFE.interval;
    farmer.armUp = false;
    for (const item of obstacles) item.active = false;
    for (const corn of corns) corn.active = false;
    for (const particle of particles) particle.active = false;
    state.score = 0;
    state.hearts = HEARTS;
    state.lead = LEAD.start;
    state.distance = 0;
    state.elapsed = 0;
    state.speed = RUN.baseSpeed;
    state.stage = 0;
    state.stageBanner = 0;
    state.combo = 0;
    state.cornCount = 0;
    state.spawnTimer = 1.0;
    state.cornTimer = 1.4;
    state.knifeTimer = KNIFE.interval;
    state.shake = 0;
    state.flash = 0;
    state.over = null;
    state.overReason = '';
    state.dustTimer = 0;
    state.leafTimer = 0;
    state.scroll = 0;
    state.lastTenMetres = 0;
  }

  function freeObstacle() {
    for (let i = 0; i < obstacles.length; i += 1) if (!obstacles[i].active) return obstacles[i];
    return null;
  }

  function freeCorn() {
    for (let i = 0; i < corns.length; i += 1) if (!corns[i].active) return corns[i];
    return null;
  }

  function spawnParticle(kind, x, y, vx, vy, life, size, colour) {
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (p.active) continue;
      p.active = true;
      p.kind = kind;
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.life = life;
      p.maxLife = life;
      p.size = size;
      p.colour = colour;
      return;
    }
  }

  function burstFeathers() {
    const colours = ['#7a4a21', '#d2691e', '#e8a33c', '#fff3dc'];
    for (let i = 0; i < 16; i += 1) {
      spawnParticle(
        PARTICLE_FEATHER,
        turkey.x + turkey.width / 2 + (random() - 0.5) * 30,
        turkey.y + turkey.height / 2 + (random() - 0.5) * 30,
        (random() - 0.5) * 320 - 80,
        -random() * 260 - 40,
        0.7 + random() * 0.5,
        5 + random() * 6,
        colours[i % colours.length],
      );
    }
  }

  function burstSpark(x, y, golden) {
    const colour = golden ? '#ffe066' : '#f2c94c';
    for (let i = 0; i < 8; i += 1) {
      spawnParticle(
        PARTICLE_SPARK,
        x, y,
        (random() - 0.5) * 180,
        (random() - 0.5) * 180 - 40,
        0.4 + random() * 0.3,
        3 + random() * 3,
        colour,
      );
    }
  }

  /** Where on the ground (or hanging) a kind sits, and how big it is. */
  function placeObstacle(item, kind) {
    item.kind = kind;
    item.active = true;
    item.x = FIELD.width + 40;
    item.spin = 0;
    switch (kind) {
      case KIND_FENCE:
        item.width = 46; item.height = 62; item.y = FIELD.groundY - 62; break;
      case KIND_PUMPKIN:
        item.width = 52; item.height = 46; item.y = FIELD.groundY - 46; item.spin = random() * Math.PI * 2; break;
      case KIND_BALE:
        item.width = 96; item.height = 68; item.y = FIELD.groundY - 68; break;
      case KIND_OVEN:
        item.width = 110; item.height = 108; item.y = FIELD.groundY - 108; break;
      case KIND_POT:
        item.width = 58; item.height = 78; item.y = FIELD.groundY - 138; break;
      case KIND_HAYSTACK:
        item.width = 120; item.height = 92; item.y = FIELD.groundY - 92; break;
      default:
        item.width = 40; item.height = 40; item.y = FIELD.groundY - 40; break;
    }
    item.speed = 0;
  }

  function pickObstacleKind() {
    const stage = state.stage;
    const roll = random();
    if (stage === 0) {
      if (roll < 0.34) return KIND_FENCE;
      if (roll < 0.62) return KIND_PUMPKIN;
      if (roll < 0.84) return KIND_BALE;
      return KIND_HAYSTACK;
    }
    if (stage === 1) {
      if (roll < 0.26) return KIND_FENCE;
      if (roll < 0.5) return KIND_BALE;
      if (roll < 0.72) return KIND_PUMPKIN;
      if (roll < 0.88) return KIND_HAYSTACK;
      return KIND_FENCE;
    }
    if (roll < 0.3) return KIND_OVEN;
    if (roll < 0.55) return KIND_POT;
    if (roll < 0.75) return KIND_BALE;
    if (roll < 0.9) return KIND_PUMPKIN;
    return KIND_HAYSTACK;
  }

  function spawnObstacle() {
    // Keep a fair gap: the next hazard never spawns so close behind the last one
    // that the turkey could not land from one jump and jump the next in time.
    let rightmost = -Infinity;
    for (let i = 0; i < obstacles.length; i += 1) {
      const item = obstacles[i];
      if (item.active && item.x > rightmost) rightmost = item.x;
    }
    if (FIELD.width + 40 - rightmost < state.speed * 1.45) return;
    const item = freeObstacle();
    if (item === null) return;
    placeObstacle(item, pickObstacleKind());
  }

  function spawnCornArc(golden) {
    // A little arc of corn over the ground, or floating where a jump carries the turkey.
    const baseX = FIELD.width + 40;
    const high = random() < 0.45;
    const count = 3 + Math.floor(random() * 3);
    for (let i = 0; i < count; i += 1) {
      const corn = freeCorn();
      if (corn === null) return;
      corn.active = true;
      corn.golden = golden && i === Math.floor(count / 2);
      corn.x = baseX + i * 34;
      const arc = high ? 170 - Math.abs(i - (count - 1) / 2) * 46 : 0;
      corn.y = FIELD.groundY - 46 - arc + (high ? 0 : 0);
      corn.bob = random() * Math.PI * 2;
    }
  }

  function throwKnife() {
    const item = freeObstacle();
    if (item === null) return false;
    const high = random() < 0.6;
    item.active = true;
    item.kind = high ? KIND_KNIFE_HIGH : KIND_KNIFE_LOW;
    item.width = 64;
    item.height = 18;
    item.x = 150;
    item.y = high ? FIELD.groundY - 90 : FIELD.groundY - 26;
    // Screen-space speed toward the turkey; the scroll already carries the world.
    item.speed = KNIFE.extraSpeed;
    item.spin = 0;
    return true;
  }

  function turkeyBox() {
    return turkey;
  }

  function stumble(events) {
    state.hearts -= 1;
    state.combo = 0;
    state.lead = Math.max(0, state.lead - 8);
    turkey.invulnerable = TURKEY.invulnerableSeconds;
    turkey.sliding = false;
    state.shake = 0.45;
    state.flash = 0.35;
    burstFeathers();
    if (state.hearts <= 0) {
      state.over = 'caught';
      state.overReason = 'Three stumbles — the farmer finally got his hands on you.';
      return events | EVENT_HIT | EVENT_OVER;
    }
    return events | EVENT_HIT;
  }

  /**
   * One fixed step. `jump` and `slide` are one-shot requests from this frame's input;
   * `slideHeld` keeps the slide going while the key is down. With `harmless` set (the
   * title screen's backdrop) things scroll but nothing touches the player and nothing scores.
   */
  function step(dt, jump, slide, slideHeld, harmless) {
    let events = 0;
    if (state.over) return events;
    state.elapsed += dt;
    state.speed = Math.min(RUN.maxSpeed, RUN.baseSpeed + state.distance * RUN.speedPerMetre);
    state.distance += (state.speed * dt) / PX_PER_METRE;
    state.scroll += state.speed * dt;
    if (state.distance >= GOAL_METRES) {
      state.over = 'escaped';
      state.overReason = 'You reached the woods — free, fat and fabulous.';
      return events | EVENT_OVER;
    }
    const stage = stageFor(state.distance);
    if (stage !== state.stage) {
      state.stage = stage;
      state.stageBanner = 2.2;
      events |= EVENT_STAGE;
    }
    if (state.stageBanner > 0) state.stageBanner -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (state.flash > 0) state.flash -= dt;
    if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
    if (state.distance - state.lastTenMetres >= 10) {
      state.lastTenMetres += 10;
      if (!harmless) state.score += SCORE.perTenMetres;
    }
    if (state.lead < LEAD.max) state.lead = Math.min(LEAD.max, state.lead + LEAD.recoverPerSecond * dt);

    // --- the turkey's own motion -------------------------------------------
    if (jump) turkey.jumpBuffer = TURKEY.jumpBufferSeconds;
    if (turkey.jumpBuffer > 0) turkey.jumpBuffer -= dt;
    if (turkey.coyote > 0) turkey.coyote -= dt;
    if (!turkey.hidden) {
      if (turkey.jumpBuffer > 0 && (turkey.grounded || turkey.coyote > 0)) {
        // A jump cancels a slide, so the turkey can leap out from under a pot
        // or over a fence the moment the slide ends.
        if (turkey.sliding) {
          turkey.sliding = false;
          turkey.height = TURKEY.height;
          turkey.width = TURKEY.width;
          turkey.y = FIELD.groundY - turkey.height;
        }
        turkey.vy = -TURKEY.jumpVelocity;
        turkey.grounded = false;
        turkey.coyote = 0;
        turkey.jumpBuffer = 0;
        events |= EVENT_JUMP;
      }
      // Down beside a haystack hides the turkey in it; anywhere else it slides.
      if (slide && turkey.grounded && !turkey.sliding) {
        let hid = false;
        for (let i = 0; i < obstacles.length; i += 1) {
          const item = obstacles[i];
          if (item.active && item.kind === KIND_HAYSTACK && overlaps(turkeyBox(), item)) {
            turkey.hidden = true;
            turkey.hideTimer = 2.0;
            state.lead = Math.min(LEAD.max, state.lead + LEAD.hideBonus);
            events |= EVENT_HIDE;
            hid = true;
            break;
          }
        }
        if (!hid) {
          turkey.sliding = true;
          turkey.slideTimer = TURKEY.slideSeconds;
          turkey.height = TURKEY.slideHeight;
          turkey.width = TURKEY.slideWidth;
          turkey.y = FIELD.groundY - turkey.height;
          events |= EVENT_SLIDE;
        }
      }
    }
    if (turkey.sliding) {
      turkey.slideTimer -= dt;
      if (turkey.slideTimer <= 0 && !slideHeld) {
        turkey.sliding = false;
        turkey.height = TURKEY.height;
        turkey.width = TURKEY.width;
        turkey.y = FIELD.groundY - turkey.height;
      }
    }
    if (!turkey.grounded) {
      turkey.vy += TURKEY.gravity * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y >= FIELD.groundY - turkey.height) {
        turkey.y = FIELD.groundY - turkey.height;
        turkey.vy = 0;
        turkey.grounded = true;
        turkey.coyote = TURKEY.coyoteSeconds;
      }
    } else if (turkey.y < FIELD.groundY - turkey.height) {
      turkey.coyote = TURKEY.coyoteSeconds;
    }
    turkey.runPhase += dt * (state.speed / 34);

    // --- hiding in a haystack ----------------------------------------------
    if (turkey.hidden) {
      turkey.hideTimer -= dt;
      if (turkey.hideTimer <= 0 || !slideHeld) {
        turkey.hidden = false;
        turkey.y = FIELD.groundY - turkey.height;
      }
    }

    // --- running dust --------------------------------------------------------
    state.dustTimer -= dt;
    if (state.dustTimer <= 0 && turkey.grounded && !turkey.hidden) {
      state.dustTimer = 0.09;
      spawnParticle(
        PARTICLE_DUST,
        turkey.x + 8, FIELD.groundY - 4,
        -60 - random() * 60, -30 - random() * 50,
        0.35 + random() * 0.2, 4 + random() * 4, '#c9a06a',
      );
    }
    state.leafTimer -= dt;
    if (state.leafTimer <= 0) {
      state.leafTimer = 0.5 + random() * 0.8;
      spawnParticle(
        PARTICLE_LEAF,
        FIELD.width + 20, 40 + random() * 200,
        -90 - random() * 60, 30 + random() * 40,
        3.5, 7 + random() * 6,
        ['#d2691e', '#e8a33c', '#b4551f', '#c96f3f'][Math.floor(random() * 4)],
      );
    }

    // --- spawning ------------------------------------------------------------
    const spawnInterval = Math.max(
      RUN.spawnIntervalMin,
      RUN.spawnInterval - state.distance * RUN.spawnShrinkPerMetre,
    );
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacle();
      state.spawnTimer += spawnInterval * (0.85 + random() * 0.4);
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCornArc(random() < 0.14);
      state.cornTimer += RUN.cornInterval + random() * RUN.cornIntervalJitter;
    }
    if (state.distance >= KNIFE.firstAtMetres) {
      const knifeInterval = Math.max(
        KNIFE.intervalMin,
        KNIFE.interval - state.distance * KNIFE.intervalShrinkPerMetre,
      );
      if (farmer.windup > 0) {
        farmer.windup -= dt;
        if (farmer.windup <= 0) {
          // The farmer waits for a clear shot: no throwing while the turkey is
          // mid-jump or hidden, and not into a lane where a fence, bale or pot
          // is already coming — a knife on top of a hazard is no fair throw.
          let laneClear = turkey.grounded && !turkey.hidden;
          if (laneClear) {
            for (let i = 0; i < obstacles.length; i += 1) {
              const item = obstacles[i];
              if (!item.active || item.kind === KIND_HAYSTACK) continue;
              if (item.kind === KIND_KNIFE_HIGH || item.kind === KIND_KNIFE_LOW) continue;
              if (item.x + item.width > turkey.x - 50 && item.x < turkey.x + 500) {
                laneClear = false;
                break;
              }
            }
          }
          if (laneClear) {
            farmer.armUp = false;
            if (throwKnife()) events |= EVENT_THROW;
          } else {
            farmer.windup = 0.05;
          }
        }
      } else {
        farmer.throwTimer -= dt;
        if (farmer.throwTimer <= 0) {
          farmer.windup = KNIFE.windupSeconds;
          farmer.armUp = true;
          farmer.throwTimer = knifeInterval;
        }
      }
    }

    // --- move everything -----------------------------------------------------
    for (let i = 0; i < obstacles.length; i += 1) {
      const item = obstacles[i];
      if (!item.active) continue;
      const isKnife = item.kind === KIND_KNIFE_HIGH || item.kind === KIND_KNIFE_LOW;
      if (isKnife) {
        // Thrown forward by the farmer, so it flies right, toward the turkey.
        item.x += item.speed * dt;
        item.spin += dt * 14;
        if (item.x > FIELD.width + 80) {
          item.active = false;
          continue;
        }
      } else {
        item.x -= state.speed * dt;
        if (item.kind === KIND_PUMPKIN) item.spin += dt * 6;
        if (item.x + item.width < -80) {
          item.active = false;
          continue;
        }
      }
      if (harmless || turkey.hidden || turkey.invulnerable > 0) continue;
      if (item.kind === KIND_HAYSTACK) continue;
      if (overlaps(turkeyBox(), item)) {
        item.active = false;
        events = stumble(events);
        if (state.over) return events;
      }
    }
    for (let i = 0; i < corns.length; i += 1) {
      const corn = corns[i];
      if (!corn.active) continue;
      corn.x -= state.speed * dt;
      corn.bob += dt * 5;
      if (corn.x + corn.width < -40) {
        corn.active = false;
        continue;
      }
      if (harmless || turkey.hidden) continue;
      if (overlaps(turkeyBox(), corn)) {
        corn.active = false;
        state.cornCount += 1;
        state.combo += 1;
        burstSpark(corn.x + 13, corn.y + 13, corn.golden);
        if (corn.golden) {
          state.score += SCORE.goldenCorn;
          events |= EVENT_GOLDEN;
        } else {
          state.score += SCORE.corn + Math.min(state.combo, 10) * 1;
          events |= EVENT_CORN;
        }
        if (state.combo > 0 && state.combo % SCORE.comboStep === 0) {
          state.lead = Math.min(LEAD.max, state.lead + LEAD.comboBonus);
        }
      }
    }

    // --- particles -----------------------------------------------------------
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === PARTICLE_FEATHER) {
        p.vy += 500 * dt;
        p.vx *= 0.98;
      } else if (p.kind === PARTICLE_LEAF) {
        p.x -= state.speed * 0.25 * dt;
        p.vy = 30 + Math.sin(p.life * 6) * 20;
      } else if (p.kind === PARTICLE_DUST) {
        p.vy -= 40 * dt;
      }
    }

    // --- the farmer closes in when the lead is gone --------------------------
    if (!harmless && state.lead <= 0 && !state.over) {
      state.over = 'caught';
      state.overReason = 'The farmer closed the gap and scooped you up.';
      return events | EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
