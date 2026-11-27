// Every pixel of Gobble Dash, drawn on one canvas: the autumn farm, the hayfield,
// the kitchen, the turkey, the farmer, the hazards, the particles, the HUD and
// the title / pause / caught / escaped screens. Nothing here loads an asset;
// every shape is drawn with canvas paths.
import { FIELD, FONT, DISPLAY_FONT, PALETTE, STAGES, TURKEY } from './config.js';
import {
  KIND_BALE, KIND_CORN, KIND_FENCE, KIND_GOLDEN, KIND_HAYSTACK, KIND_KNIFE_HIGH,
  KIND_KNIFE_LOW, KIND_OVEN, KIND_POT, KIND_PUMPKIN,
} from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;
export const SCREEN_ESCAPED = 4;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fill();
}

function heart(ctx, x, y, size, filled) {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.85);
  ctx.bezierCurveTo(x - size, y + size * 0.1, x - size * 0.55, y - size * 0.7, x, y - size * 0.15);
  ctx.bezierCurveTo(x + size * 0.55, y - size * 0.7, x + size, y + size * 0.1, x, y + size * 0.85);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5a4e' : 'rgba(255,255,255,0.25)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function fitCanvas() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
  }
  window.addEventListener('resize', fitCanvas);
  fitCanvas();

  // --- background ------------------------------------------------------------
  function drawSky(state) {
    const stage = STAGES[state.stage];
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, stage.sky[0]);
    gradient.addColorStop(0.55, stage.sky[1]);
    gradient.addColorStop(1, stage.sky[2]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low autumn sun.
    ctx.fillStyle = '#fff2b0';
    ellipse(ctx, 1080, 110, 52, 52);
    ctx.fillStyle = 'rgba(255, 242, 176, 0.35)';
    ellipse(ctx, 1080, 110, 78, 78);
    // Drifting clouds, slow parallax.
    ctx.fillStyle = 'rgba(255, 250, 235, 0.9)';
    for (let i = 0; i < 5; i += 1) {
      const cx = (((i * 347 + 120) - state.scroll * 0.12) % 1500 + 1500) % 1500 - 110;
      const cy = 60 + i * 34;
      ellipse(ctx, cx, cy, 62, 20);
      ellipse(ctx, cx + 38, cy + 8, 44, 16);
      ellipse(ctx, cx - 40, cy + 9, 40, 15);
    }
  }

  function drawFarmBackdrop(state) {
    const stage = STAGES[state.stage];
    // Far hills.
    ctx.fillStyle = stage.far;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      const hill = Math.sin((x + state.scroll * 0.25) * 0.004) * 46;
      ctx.lineTo(x, FIELD.groundY - 90 - hill);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // Mid layer: barn, silo, trees, scrolling at half speed.
    const mid = state.scroll * 0.5;
    ctx.fillStyle = stage.mid;
    for (let i = -1; i < 5; i += 1) {
      const bx = ((i * 620 - mid) % 2480 + 2480) % 2480 - 120;
      // Barn.
      ctx.fillRect(bx, FIELD.groundY - 150, 150, 150);
      ctx.beginPath();
      ctx.moveTo(bx - 12, FIELD.groundY - 150);
      ctx.lineTo(bx + 75, FIELD.groundY - 210);
      ctx.lineTo(bx + 162, FIELD.groundY - 150);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3a2a1a';
      ctx.fillRect(bx + 58, FIELD.groundY - 90, 34, 90);
      ctx.fillStyle = stage.mid;
      // Silo.
      ctx.fillRect(bx + 190, FIELD.groundY - 190, 56, 190);
      ctx.beginPath();
      ctx.ellipse(bx + 218, FIELD.groundY - 190, 28, 16, 0, Math.PI, 0);
      ctx.fill();
      // Autumn tree.
      const tx = bx + 330;
      ctx.fillRect(tx, FIELD.groundY - 110, 14, 110);
      ctx.fillStyle = '#c96f3f';
      ellipse(ctx, tx + 7, FIELD.groundY - 140, 52, 42);
      ellipse(ctx, tx - 30, FIELD.groundY - 115, 34, 28);
      ellipse(ctx, tx + 42, FIELD.groundY - 118, 36, 30);
      ctx.fillStyle = stage.mid;
    }
    // Near fence, scrolling at full speed.
    ctx.fillStyle = PALETTE.fence;
    for (let x = -((state.scroll) % 90); x < FIELD.width; x += 90) {
      ctx.fillRect(x, FIELD.groundY - 52, 8, 52);
    }
    ctx.fillRect(0, FIELD.groundY - 52, FIELD.width, 7);
    ctx.fillRect(0, FIELD.groundY - 30, FIELD.width, 7);
  }

  function drawKitchenBackdrop(state) {
    // Warm kitchen wall, a window on the farm outside, and the Thanksgiving table.
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, '#f7e3c2');
    gradient.addColorStop(1, '#e0a86c');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Window.
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(90, 70, 250, 200);
    ctx.fillStyle = '#ffd9a0';
    ctx.fillRect(102, 82, 226, 176);
    ctx.fillStyle = '#7fae4e';
    ctx.fillRect(102, 200, 226, 58);
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(210, 82, 10, 176);
    ctx.fillRect(102, 164, 226, 10);
    // Hanging pots row.
    ctx.strokeStyle = '#5a3a22';
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i += 1) {
      const px = 480 + i * 170;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, 66);
      ctx.stroke();
      ctx.fillStyle = '#4a4a52';
      ctx.beginPath();
      ctx.ellipse(px, 92, 34, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // The Thanksgiving table, laden, along the back wall.
    ctx.fillStyle = '#a4713d';
    ctx.fillRect(60, FIELD.groundY - 120, FIELD.width - 120, 16);
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(90, FIELD.groundY - 104, 16, 104);
    ctx.fillRect(FIELD.width - 106, FIELD.groundY - 104, 16, 104);
    ctx.fillStyle = '#fff3dc';
    ctx.fillRect(120, FIELD.groundY - 138, FIELD.width - 240, 18);
    // A roast bird on a platter, a pie, and candles — the reason to run.
    ctx.fillStyle = '#d9a441';
    ellipse(ctx, 420, FIELD.groundY - 152, 52, 18);
    ctx.fillStyle = '#8a5a30';
    ellipse(ctx, 420, FIELD.groundY - 162, 34, 16);
    ctx.fillStyle = '#e8701a';
    ellipse(ctx, 760, FIELD.groundY - 150, 40, 14);
    ctx.fillStyle = '#fff3dc';
    ctx.fillRect(1020, FIELD.groundY - 178, 8, 40);
    ctx.fillStyle = '#ffcf3f';
    ellipse(ctx, 1024, FIELD.groundY - 184, 6, 10);
  }

  function drawGround(state) {
    const stage = STAGES[state.stage];
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = stage.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 12);
    // Grass tufts and scattered leaves, scrolling at full speed.
    ctx.strokeStyle = stage.grass;
    ctx.lineWidth = 3;
    for (let x = -((state.scroll * 1.0) % 70); x < FIELD.width; x += 70) {
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY + 30);
      ctx.lineTo(x - 5, FIELD.groundY + 16);
      ctx.moveTo(x + 8, FIELD.groundY + 30);
      ctx.lineTo(x + 10, FIELD.groundY + 14);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, FIELD.groundY + 62, FIELD.width, 6);
  }

  // --- the turkey ------------------------------------------------------------
  function drawTurkey(x, y, width, height, runPhase, opts = {}) {
    const { sliding = false, hidden = false, scale = 1 } = opts;
    if (hidden) return; // Only eyes peek out of the haystack; the stack is drawn over.
    ctx.save();
    ctx.translate(x + width / 2, y + height);
    ctx.scale(scale, scale);
    const bob = Math.sin(runPhase * 2) * (sliding ? 0 : 2);
    // Tail feathers, fanned behind.
    const tailColours = PALETTE.turkeyTail;
    for (let i = 0; i < 5; i += 1) {
      const angle = -0.9 + i * 0.45 + Math.sin(runPhase + i) * 0.05;
      ctx.save();
      ctx.translate(-width * 0.42, -height * 0.55 + bob);
      ctx.rotate(angle);
      ctx.fillStyle = tailColours[i % tailColours.length];
      ctx.beginPath();
      ctx.ellipse(0, -height * 0.42, width * 0.16, height * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, 0, -height * 0.42 + bob, width * 0.52, height * 0.44);
    ctx.fillStyle = PALETTE.turkeyBelly;
    ellipse(ctx, width * 0.08, -height * 0.34 + bob, width * 0.36, height * 0.3);
    // Wing, flapping with the run.
    const flap = sliding ? 0.5 : Math.sin(runPhase * 2) * 0.35;
    ctx.save();
    ctx.translate(-width * 0.05, -height * 0.45 + bob);
    ctx.rotate(flap);
    ctx.fillStyle = '#5f3a17';
    ctx.beginPath();
    ctx.ellipse(0, 0, width * 0.3, height * 0.2, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Legs.
    const legSwing = sliding ? 0 : Math.sin(runPhase * 2) * 10;
    ctx.strokeStyle = '#f2a93b';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -height * 0.08);
    ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(8, -height * 0.08);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();
    // Head and neck.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.fillRect(width * 0.3, -height * 0.95 + bob, 12, height * 0.55);
    ctx.fillStyle = PALETTE.turkeyHead;
    ellipse(ctx, width * 0.36, -height * 0.98 + bob, 15, 14);
    // Beak.
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(width * 0.36 + 10, -height * 1.0 + bob);
    ctx.lineTo(width * 0.36 + 28, -height * 0.94 + bob);
    ctx.lineTo(width * 0.36 + 10, -height * 0.88 + bob);
    ctx.closePath();
    ctx.fill();
    // Wattle.
    ctx.fillStyle = PALETTE.turkeyWattle;
    ellipse(ctx, width * 0.36 + 12, -height * 0.82 + bob, 5, 8);
    // Eye.
    ctx.fillStyle = '#fff';
    ellipse(ctx, width * 0.36 + 6, -height * 1.02 + bob, 4.5, 4.5);
    ctx.fillStyle = '#1a1a1a';
    ellipse(ctx, width * 0.36 + 8, -height * 1.02 + bob, 2.2, 2.2);
    ctx.restore();
  }

  // --- the farmer ------------------------------------------------------------
  function drawFarmer(state) {
    const turkey = state.turkey;
    const lead = state.lead;
    const fx = turkey.x - 64 - lead * 9;
    const fy = FIELD.groundY;
    const run = turkey.runPhase;
    const bob = Math.sin(run * 2 + 1) * 2;
    ctx.save();
    ctx.translate(fx, fy + bob);
    // Legs pumping.
    const swing = Math.sin(run * 2) * 14;
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -58);
    ctx.lineTo(-8 + swing, 0);
    ctx.moveTo(10, -58);
    ctx.lineTo(10 - swing, 0);
    ctx.stroke();
    // Body: overalls over a red shirt.
    ctx.fillStyle = PALETTE.farmerShirt;
    rr(ctx, -30, -118, 62, 66, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-26, -82, 54, 30);
    ctx.fillRect(-26, -118, 10, 66);
    ctx.fillRect(18, -118, 10, 66);
    // Head, beard and straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, 2, -138, 20, 19);
    ctx.fillStyle = PALETTE.farmerBeard;
    ellipse(ctx, 4, -124, 16, 11);
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(8, -142, 2.4, 0, Math.PI * 2);
    ctx.arc(20, -142, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(4, -152);
    ctx.lineTo(14, -148);
    ctx.moveTo(16, -152);
    ctx.lineTo(26, -148);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(ctx, 2, -154, 30, 8);
    ctx.fillRect(-16, -178, 36, 24);
    ctx.fillStyle = '#8a6a20';
    ctx.fillRect(-16, -160, 36, 6);
    // Arm: raised with a knife while winding up, pumping otherwise.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 11;
    ctx.beginPath();
    if (state.farmer.armUp) {
      ctx.moveTo(24, -108);
      ctx.lineTo(52, -158);
    } else {
      ctx.moveTo(24, -108);
      ctx.lineTo(48, -84 + Math.sin(run * 2) * 8);
    }
    ctx.stroke();
    if (state.farmer.armUp) {
      ctx.save();
      ctx.translate(56, -162);
      ctx.rotate(-0.7);
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.fillRect(-4, -34, 8, 34);
      ctx.fillStyle = PALETTE.knifeHandle;
      ctx.fillRect(-5, 0, 10, 12);
      ctx.restore();
      // Telegraph: the farmer is about to throw.
      ctx.fillStyle = '#fff3dc';
      ctx.font = `bold 34px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('!', 56, -196);
    }
    ctx.restore();
  }

  // --- hazards and pickups ---------------------------------------------------
  function drawObstacle(item) {
    const { x, y, width, height } = item;
    ctx.save();
    switch (item.kind) {
      case KIND_FENCE: {
        ctx.fillStyle = PALETTE.fence;
        ctx.fillRect(x, y, 8, height);
        ctx.fillRect(x + width - 8, y, 8, height);
        ctx.fillRect(x - 6, y + 8, width + 12, 8);
        ctx.fillRect(x - 6, y + height - 22, width + 12, 8);
        ctx.fillStyle = '#a9743f';
        ctx.fillRect(x - 6, y + 8, width + 12, 3);
        break;
      }
      case KIND_PUMPKIN: {
        ctx.translate(x + width / 2, y + height / 2);
        ctx.rotate(item.spin);
        ctx.fillStyle = PALETTE.pumpkin;
        ellipse(ctx, 0, 0, width / 2, height / 2);
        ctx.strokeStyle = '#b34a08';
        ctx.lineWidth = 3;
        for (let i = -1; i <= 1; i += 1) {
          ctx.beginPath();
          ctx.ellipse(0, 0, width / 2 - Math.abs(i) * 12, height / 2, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = '#5f8a2f';
        ctx.fillRect(-3, -height / 2 - 8, 6, 12);
        break;
      }
      case KIND_BALE: {
        ctx.fillStyle = PALETTE.hay;
        rr(ctx, x, y, width, height, 12);
        ctx.fill();
        ctx.strokeStyle = '#b98a3a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x + width / 2, y + height / 2, width * 0.32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x + width / 2, y + height / 2, width * 0.16, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case KIND_OVEN: {
        ctx.fillStyle = PALETTE.oven;
        rr(ctx, x, y, width, height, 10);
        ctx.fill();
        ctx.fillStyle = '#33333a';
        rr(ctx, x + 12, y + 14, width - 24, height - 44, 6);
        ctx.fill();
        ctx.fillStyle = '#ff8a2a';
        ctx.beginPath();
        ctx.moveTo(x + 22, y + height - 36);
        ctx.quadraticCurveTo(x + 34, y + height - 62, x + 44, y + height - 36);
        ctx.quadraticCurveTo(x + 56, y + height - 66, x + 68, y + height - 36);
        ctx.quadraticCurveTo(x + 80, y + height - 58, x + 92, y + height - 36);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#dfe6ee';
        ctx.fillRect(x + width - 22, y + 8, 10, 4);
        ctx.fillStyle = '#fff3dc';
        ctx.font = `bold 13px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('HOT!', x + width / 2, y - 8);
        break;
      }
      case KIND_POT: {
        ctx.strokeStyle = '#5a3a22';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x + width / 2, 0);
        ctx.lineTo(x + width / 2, y);
        ctx.stroke();
        ctx.fillStyle = '#4a4a52';
        ctx.beginPath();
        ctx.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#33333a';
        ctx.beginPath();
        ctx.ellipse(x + width / 2, y + 8, width / 2 - 8, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case KIND_KNIFE_HIGH:
      case KIND_KNIFE_LOW: {
        ctx.translate(x + width / 2, y + height / 2);
        ctx.rotate(item.spin);
        ctx.fillStyle = PALETTE.knifeBlade;
        ctx.beginPath();
        ctx.moveTo(-width / 2, 0);
        ctx.lineTo(width / 2 - 14, -height / 2);
        ctx.lineTo(width / 2, 0);
        ctx.lineTo(width / 2 - 14, height / 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.knifeHandle;
        ctx.fillRect(-width / 2 - 14, -5, 16, 10);
        break;
      }
      case KIND_HAYSTACK: {
        ctx.fillStyle = PALETTE.hay;
        ctx.beginPath();
        ctx.moveTo(x, y + height);
        ctx.quadraticCurveTo(x + width / 2, y - 18, x + width, y + height);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#b98a3a';
        ctx.lineWidth = 3;
        for (let i = 0; i < 5; i += 1) {
          ctx.beginPath();
          ctx.moveTo(x + 14 + i * 22, y + height - 10);
          ctx.quadraticCurveTo(x + 18 + i * 22, y + height - 34, x + 26 + i * 22, y + height - 12);
          ctx.stroke();
        }
        break;
      }
      default:
        break;
    }
    ctx.restore();
  }

  function drawCorn(corn) {
    const bobY = Math.sin(corn.bob) * 3;
    ctx.save();
    ctx.translate(corn.x + 13, corn.y + 13 + bobY);
    ctx.rotate(Math.sin(corn.bob * 0.5) * 0.15);
    ctx.fillStyle = corn.golden ? PALETTE.goldenCorn : PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = -1; i <= 1; i += 1) {
      ctx.fillRect(i * 5 - 1, -10, 2, 20);
    }
    ctx.fillStyle = '#5f8a2f';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.quadraticCurveTo(10, -22, 16, -16);
    ctx.quadraticCurveTo(6, -12, 0, -10);
    ctx.closePath();
    ctx.fill();
    if (corn.golden) {
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 20 + Math.sin(corn.bob * 2) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.colour;
      if (p.kind === 1) {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 5);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 3) {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 3);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ellipse(ctx, p.x, p.y, p.size * alpha + 1, p.size * alpha + 1);
      }
      ctx.restore();
    }
  }

  // --- HUD -------------------------------------------------------------------
  function drawHud(state, best) {
    ctx.save();
    // Top bar.
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 16, 12, 1248, 64, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    rr(ctx, 16, 12, 1248, 64, 14);
    ctx.stroke();
    // Score.
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText(`SCORE ${state.score}`, 34, 42);
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`CORN ${state.cornCount}   BEST ${Math.max(best, state.score)}`, 34, 64);
    // Distance progress, centre.
    const progress = Math.min(1, state.distance / 800);
    const barX = 430;
    const barW = 420;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.floor(state.distance)} m  /  800 m TO THE WOODS`, barX + barW / 2, 36);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    rr(ctx, barX, 48, barW, 14, 7);
    ctx.fill();
    ctx.fillStyle = '#8be04e';
    rr(ctx, barX, 48, barW * progress, 14, 7);
    ctx.fill();
    // A little turkey marker rides the bar; a pine marks the woods at the end.
    ctx.fillStyle = '#7a4a21';
    ellipse(ctx, barX + barW * progress, 44, 9, 8);
    ctx.fillStyle = '#f2a93b';
    ctx.beginPath();
    ctx.moveTo(barX + barW * progress + 8, 42);
    ctx.lineTo(barX + barW * progress + 16, 45);
    ctx.lineTo(barX + barW * progress + 8, 48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2f7a3a';
    ctx.beginPath();
    ctx.moveTo(barX + barW + 16, 34);
    ctx.lineTo(barX + barW + 6, 58);
    ctx.lineTo(barX + barW + 26, 58);
    ctx.closePath();
    ctx.fill();
    // Hearts and stage, right.
    ctx.textAlign = 'right';
    for (let i = 0; i < 3; i += 1) heart(ctx, 1150 + i * 34, 40, 13, i < state.hearts);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 17px ${FONT}`;
    ctx.fillText(STAGES[state.stage].name, 1246, 66);
    // The farmer's lead, bottom-left: how close the farmer is.
    const leadFrac = Math.max(0, Math.min(1, state.lead / 22));
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 16, FIELD.height - 52, 300, 36, 12);
    ctx.fill();
    ctx.fillStyle = leadFrac > 0.45 ? '#8be04e' : leadFrac > 0.2 ? '#ffb347' : '#ff5a4e';
    rr(ctx, 24, FIELD.height - 42, 200 * leadFrac, 16, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 14px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`FARMER ${Math.max(0, state.lead).toFixed(0)}m BEHIND`, 232, FIELD.height - 28);
    if (state.combo >= 3) {
      ctx.fillStyle = '#ffe066';
      ctx.font = `bold 24px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`COMBO x${state.combo}!`, FIELD.width / 2, 118);
    }
    // Stage banner.
    if (state.stageBanner > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.stageBanner);
      ctx.fillStyle = 'rgba(43, 24, 12, 0.6)';
      ctx.fillRect(0, 250, FIELD.width, 110);
      ctx.fillStyle = PALETTE.panelEdge;
      ctx.font = `bold 54px ${DISPLAY_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(STAGES[state.stage].name, FIELD.width / 2, 310);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `20px ${FONT}`;
      ctx.fillText(state.stage === 2 ? 'The oven is hot and the knives are out!' : 'Keep running — the farmer is right behind you!', FIELD.width / 2, 342);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawPanel(title, lines, accent) {
    ctx.save();
    ctx.fillStyle = 'rgba(20, 10, 4, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 290, 110, 700, 500, 22);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    rr(ctx, 290, 110, 700, 500, 22);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = `bold 64px ${DISPLAY_FONT}`;
    ctx.fillText(title, FIELD.width / 2, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `21px ${FONT}`;
    let y = 240;
    for (const line of lines) {
      ctx.fillText(line, FIELD.width / 2, y);
      y += 34;
    }
    ctx.restore();
  }

  function draw(state, screen, best, muted) {
    ctx.save();
    if (state.shake > 0) {
      const mag = state.shake * 22;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    if (state.stage === 2) drawKitchenBackdrop(state);
    else drawSky(state);
    if (state.stage !== 2) drawFarmBackdrop(state);
    drawGround(state);
    for (const corn of state.corns) if (corn.active) drawCorn(corn);
    // On the title screen the big art turkey takes the stage; the running turkey
    // and the farmer stay out of the way so they never cover the story text.
    if (screen !== SCREEN_TITLE) {
      // The farmer runs behind the turkey; the haystack hides the turkey when it is in one.
      drawFarmer(state);
      const turkey = state.turkey;
      const blink = turkey.invulnerable > 0 && Math.floor(turkey.invulnerable * 12) % 2 === 0;
      if (!blink) {
        drawTurkey(turkey.x, turkey.y, turkey.width, turkey.height, turkey.runPhase, {
          sliding: turkey.sliding, hidden: turkey.hidden,
        });
      }
      if (turkey.hidden) {
        // Eyes and beak peeking out of the hay.
        ctx.fillStyle = '#fff';
        ellipse(ctx, turkey.x + 34, turkey.y + 26, 4, 4);
        ellipse(ctx, turkey.x + 44, turkey.y + 26, 4, 4);
        ctx.fillStyle = '#1a1a1a';
        ellipse(ctx, turkey.x + 35, turkey.y + 26, 2, 2);
        ellipse(ctx, turkey.x + 45, turkey.y + 26, 2, 2);
        ctx.fillStyle = PALETTE.turkeyBeak;
        ctx.beginPath();
        ctx.moveTo(turkey.x + 46, turkey.y + 30);
        ctx.lineTo(turkey.x + 58, turkey.y + 34);
        ctx.lineTo(turkey.x + 46, turkey.y + 38);
        ctx.closePath();
        ctx.fill();
      }
    }
    for (const item of state.obstacles) if (item.active) drawObstacle(item);
    drawParticles(state);

    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);

    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(43, 24, 12, 0.45)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      drawTurkey(560, 330, 150, 210, 1.2, { scale: 1 });
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffb347';
      ctx.font = `bold 92px ${DISPLAY_FONT}`;
      ctx.fillText('GOBBLE DASH', FIELD.width / 2, 150);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 30px ${DISPLAY_FONT}`;
      ctx.fillText('The Great Thanksgiving Escape', FIELD.width / 2, 196);
      ctx.font = `20px ${FONT}`;
      ctx.fillText('Thanksgiving is coming and the farmer wants you for dinner.', FIELD.width / 2, 560);
      ctx.fillText('Run 800 metres to the woods — dodge fences, pumpkins, the oven', FIELD.width / 2, 590);
      ctx.fillText('and his carving knives. Duck into a haystack when he gets close!', FIELD.width / 2, 620);
      ctx.fillStyle = '#ffe066';
      ctx.font = `bold 24px ${FONT}`;
      ctx.fillText('SPACE / CLICK — jump      ↓ — slide / hide in hay      P — pause      M — mute', FIELD.width / 2, 668);
      ctx.fillStyle = '#fff';
      ctx.font = `bold 26px ${FONT}`;
      ctx.fillText('>>  PRESS SPACE OR CLICK TO START  <<', FIELD.width / 2, 706 - 8);
      if (best > 0) {
        ctx.fillStyle = PALETTE.muted;
        ctx.font = `18px ${FONT}`;
        ctx.fillText(`Best score: ${best}`, FIELD.width / 2, 52);
      }
    }

    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['Take a breath. The farmer is waiting.', '', 'Press P or SPACE to keep running.'], '#ffb347');
    }

    if (screen === SCREEN_OVER) {
      drawPanel('CAUGHT!', [
        state.overReason,
        '',
        `Score ${state.score}    Distance ${Math.floor(state.distance)} m    Corn ${state.cornCount}`,
        `Best ${Math.max(best, state.score)}`,
        '',
        'Press SPACE or CLICK to run again.',
      ], '#ff5a4e');
    }

    if (screen === SCREEN_ESCAPED) {
      // Two friends waiting in the woods.
      drawTurkey(180, FIELD.groundY - 90, 56, 80, 0.4);
      drawTurkey(1020, FIELD.groundY - 90, 56, 80, 2.1);
      drawPanel('ESCAPED!', [
        state.overReason,
        '',
        `Score ${state.score}    Distance ${Math.floor(state.distance)} m    Corn ${state.cornCount}`,
        `Best ${Math.max(best, state.score)}`,
        '',
        'You made it to the woods. Press SPACE or CLICK to run again.',
      ], '#8be04e');
    }

    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255, 60, 40, ${state.flash * 0.55})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    if (muted) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `14px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText('MUTED (M)', FIELD.width - 18, FIELD.height - 14);
    }
    ctx.restore();
  }

  return { draw, drawTurkey };
}
