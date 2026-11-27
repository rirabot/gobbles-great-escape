// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred. Flat autumn
// shapes, a big readable turkey, Farmer Gus, the hazards, a HUD you can read
// at a glance, and the panels. Nothing here rolls dice: every wobble is a
// sine of the elapsed time, so the same state always paints the same frame.

import { ESCAPE_DISTANCE, FIELD, FONT, FONT_DISPLAY, LIVES, PALETTE, TURKEY } from './config.js';
import { FARMER } from './config.js';
import { KIND_BRANCH, KIND_CORN, KIND_DRUMSTICK, KIND_FENCE, KIND_HAY, KIND_KNIFE, KIND_OVEN, KIND_PIN, obstacleBox } from './hazards.js';
import { turkeyBox } from './turkey.js';
import { farmerBox } from './farmer.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hash(index, salt) {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function font(size, bold) {
    const key = `${bold ? 'b' : ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? 'bold ' : ''}${size}px ${FONT}`);
    return fonts.get(key);
  }

  function text(value, x, y, size, color, align, bold = true) {
    context.font = font(size, bold);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function textOutlined(value, x, y, size, color, outline, align, bold = true) {
    context.font = font(size, bold);
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.lineWidth = Math.max(3, size / 8);
    context.strokeStyle = outline;
    context.lineJoin = 'round';
    context.strokeText(value, x, y);
    context.fillStyle = color;
    context.fillText(value, x, y);
  }

  function ellipse(x, y, rx, ry) {
    context.beginPath();
    context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    context.fill();
  }

  function roundRect(x, y, width, height, radius) {
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    context.fill();
  }

  /** Gobble, drawn at `scale` around his feet at (x, feetY). Running legs, a red bandana, a fan tail. */
  function drawTurkeyFigure(turkey, scale, feetY, running) {
    const cx = turkey.x + (turkey.width * scale) / 2;
    const bodyW = 46 * scale;
    const bodyH = 52 * scale;
    const squash = turkey.squash;
    const bodyY = feetY - (bodyH / 2) * squash;
    const legSwing = running ? Math.sin(turkey.runPhase * 2) * 10 * scale : 0;

    context.save();
    context.translate(cx, feetY);
    context.scale(1, squash);
    context.translate(-cx, -feetY);

    // Tail fan: five feathers.
    for (let index = 0; index < 5; index += 1) {
      const angle = -Math.PI / 2 + (index - 2) * 0.42;
      const length = (58 + (index === 2 ? 12 : 0)) * scale;
      const fx = cx + Math.cos(angle) * length * 0.55;
      const fy = bodyY - 6 * scale + Math.sin(angle) * length * 0.55;
      context.fillStyle = PALETTE.turkeyTail[index];
      context.beginPath();
      context.ellipse(fx, fy, 13 * scale, 26 * scale, angle + Math.PI / 2, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#ffe9c4';
      context.beginPath();
      context.ellipse(fx, fy, 6 * scale, 12 * scale, angle + Math.PI / 2, 0, Math.PI * 2);
      context.fill();
    }
    // Body.
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath();
    context.ellipse(cx, bodyY, bodyW / 2, bodyH / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(cx - 6 * scale, bodyY + 10 * scale, bodyW / 3, bodyH / 4, 0, 0, Math.PI * 2);
    context.fill();
    // Wing.
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(cx - 4 * scale, bodyY + 2 * scale, 16 * scale, 20 * scale, -0.5, 0, Math.PI * 2);
    context.fill();
    // Head and neck.
    const headX = cx + 22 * scale;
    const headY = bodyY - bodyH / 2 - 6 * scale;
    context.fillStyle = PALETTE.turkeyBody;
    context.fillRect(headX - 7 * scale, headY - 4 * scale, 12 * scale, 22 * scale);
    context.fillStyle = PALETTE.turkeyHead;
    context.beginPath();
    context.arc(headX, headY - 8 * scale, 13 * scale, 0, Math.PI * 2);
    context.fill();
    // Beak.
    context.fillStyle = PALETTE.turkeyBeak;
    context.beginPath();
    context.moveTo(headX + 8 * scale, headY - 10 * scale);
    context.lineTo(headX + 24 * scale, headY - 4 * scale);
    context.lineTo(headX + 8 * scale, headY + 2 * scale);
    context.closePath();
    context.fill();
    // Wattle.
    context.fillStyle = PALETTE.turkeyWattle;
    context.beginPath();
    context.ellipse(headX + 10 * scale, headY + 6 * scale, 5 * scale, 8 * scale, 0, 0, Math.PI * 2);
    context.fill();
    // Eye.
    context.fillStyle = '#20140a';
    context.beginPath();
    context.arc(headX + 4 * scale, headY - 10 * scale, 3.2 * scale, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#fff';
    context.beginPath();
    context.arc(headX + 5 * scale, headY - 11 * scale, 1.2 * scale, 0, Math.PI * 2);
    context.fill();
    // Red bandana, knotted at the back.
    context.fillStyle = PALETTE.bandana;
    context.fillRect(headX - 10 * scale, headY - 20 * scale, 26 * scale, 9 * scale);
    context.beginPath();
    context.moveTo(headX - 10 * scale, headY - 16 * scale);
    context.lineTo(headX - 26 * scale, headY - 26 * scale);
    context.lineTo(headX - 22 * scale, headY - 8 * scale);
    context.closePath();
    context.fill();
    // Legs: two orange sticks, swinging while running.
    context.strokeStyle = '#ff9f1c';
    context.lineWidth = 6 * scale;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(cx - 10 * scale, feetY - 8 * scale);
    context.lineTo(cx - 10 * scale + legSwing, feetY);
    context.moveTo(cx + 10 * scale, feetY - 8 * scale);
    context.lineTo(cx + 10 * scale - legSwing, feetY);
    context.stroke();
    context.restore();
  }

  /** Farmer Gus, drawn around his feet at (x, feetY): straw hat, angry face, reaching arms. */
  function drawFarmerFigure(box, runPhase) {
    const cx = box.x + box.width / 2;
    const feetY = box.y + box.height;
    const legSwing = Math.sin(runPhase * 2) * 14;
    // Legs (overalls).
    context.strokeStyle = PALETTE.farmerOveralls;
    context.lineWidth = 16;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(cx - 16, feetY - 52);
    context.lineTo(cx - 16 + legSwing, feetY);
    context.moveTo(cx + 16, feetY - 52);
    context.lineTo(cx + 16 - legSwing, feetY);
    context.stroke();
    // Body (shirt + overalls).
    context.fillStyle = PALETTE.farmerShirt;
    roundRect(cx - 40, feetY - 128, 80, 82, 14);
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(cx - 40, feetY - 78, 80, 32);
    context.fillStyle = '#d9a441';
    context.fillRect(cx - 6, feetY - 96, 12, 12);
    // Reaching arms.
    context.strokeStyle = PALETTE.farmerShirt;
    context.lineWidth = 15;
    context.beginPath();
    context.moveTo(cx + 30, feetY - 118);
    context.lineTo(cx + 62, feetY - 96);
    context.moveTo(cx + 30, feetY - 100);
    context.lineTo(cx + 58, feetY - 78);
    context.stroke();
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath();
    context.arc(cx + 64, feetY - 94, 9, 0, Math.PI * 2);
    context.arc(cx + 60, feetY - 76, 9, 0, Math.PI * 2);
    context.fill();
    // Head.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath();
    context.arc(cx + 6, feetY - 146, 24, 0, Math.PI * 2);
    context.fill();
    // Angry brows and moustache.
    context.strokeStyle = '#3a2410';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(cx - 8, feetY - 156);
    context.lineTo(cx + 2, feetY - 150);
    context.moveTo(cx + 22, feetY - 156);
    context.lineTo(cx + 12, feetY - 150);
    context.stroke();
    context.fillStyle = '#3a2410';
    context.beginPath();
    context.ellipse(cx + 8, feetY - 134, 12, 4, 0, 0, Math.PI * 2);
    context.fill();
    // Straw hat.
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.ellipse(cx + 6, feetY - 164, 34, 8, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(cx - 14, feetY - 186, 40, 24);
    context.fillStyle = PALETTE.bandana;
    context.fillRect(cx - 14, feetY - 168, 40, 6);
  }

  function drawSky(state) {
    const stage = state.stage;
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, stage.skyTop);
    gradient.addColorStop(1, stage.skyBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Sun.
    context.fillStyle = stage.sun;
    context.beginPath();
    context.arc(1080, 110, 54, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255, 243, 196, 0.35)';
    context.beginPath();
    context.arc(1080, 110, 78, 0, Math.PI * 2);
    context.fill();
    // Clouds, drifting with the scroll.
    context.fillStyle = 'rgba(255, 247, 232, 0.85)';
    for (let index = 0; index < 5; index += 1) {
      const span = FIELD.width + 400;
      const x = ((hash(index, 3) * span - state.scroll * 0.12) % span + span) % span - 200;
      const y = 60 + hash(index, 7) * 150;
      ellipse(x, y, 70, 22);
      ellipse(x + 40, y + 8, 50, 18);
      ellipse(x - 44, y + 10, 46, 16);
    }
    // Distant hills.
    context.fillStyle = stage.hillDark;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      context.lineTo(x, FIELD.groundY - 90 - hash(Math.floor(x / 80), 11) * 50 - Math.sin((x + state.scroll * 0.25) / 260) * 24);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
    // Stage props on the horizon: barn, scarecrow, kitchen roof, pines.
    if (state.stageIndex === 0) {
      const barnX = 980 - ((state.scroll * 0.5) % 1400);
      context.fillStyle = '#a83c22';
      context.fillRect(barnX, FIELD.groundY - 150, 150, 150);
      context.fillStyle = '#7a2a16';
      context.beginPath();
      context.moveTo(barnX - 12, FIELD.groundY - 150);
      context.lineTo(barnX + 75, FIELD.groundY - 205);
      context.lineTo(barnX + 162, FIELD.groundY - 150);
      context.closePath();
      context.fill();
      context.fillStyle = '#ffe9c4';
      context.fillRect(barnX + 58, FIELD.groundY - 90, 34, 90);
    } else if (state.stageIndex === 1) {
      const scareX = 900 - ((state.scroll * 0.5) % 1300);
      context.strokeStyle = '#5a3a22';
      context.lineWidth = 8;
      context.beginPath();
      context.moveTo(scareX, FIELD.groundY - 130);
      context.lineTo(scareX, FIELD.groundY);
      context.moveTo(scareX - 40, FIELD.groundY - 100);
      context.lineTo(scareX + 40, FIELD.groundY - 100);
      context.stroke();
      context.fillStyle = '#e8a33c';
      context.beginPath();
      context.arc(scareX, FIELD.groundY - 146, 20, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#4a7c59';
      roundRect(scareX - 42, FIELD.groundY - 104, 84, 46, 8);
    } else if (state.stageIndex === 2) {
      context.fillStyle = '#38200e';
      context.fillRect(0, FIELD.groundY - 120, FIELD.width, 14);
      for (let index = 0; index < 6; index += 1) {
        const x = 80 + index * 210 - ((state.scroll * 0.4) % 210);
        context.fillStyle = '#5a3a22';
        context.fillRect(x, FIELD.groundY - 190, 120, 70);
        context.fillStyle = '#c65a1e';
        context.fillRect(x + 18, FIELD.groundY - 172, 84, 34);
      }
    } else {
      context.fillStyle = stage.hillDark;
      for (let index = 0; index < 7; index += 1) {
        const x = 60 + index * 190 - ((state.scroll * 0.5) % 190);
        context.beginPath();
        context.moveTo(x, FIELD.groundY);
        context.lineTo(x + 55, FIELD.groundY - 190 - hash(index, 5) * 60);
        context.lineTo(x + 110, FIELD.groundY);
        context.closePath();
        context.fill();
      }
    }
  }

  function drawGround(state) {
    const stage = state.stage;
    context.fillStyle = stage.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = stage.groundDark;
    for (let x = 0; x < FIELD.width; x += 90) {
      const offset = -((state.scroll % 90) + 90) % 90;
      context.fillRect(x + offset, FIELD.groundY + 18, 46, 6);
    }
    context.fillStyle = 'rgba(0,0,0,0.18)';
    context.fillRect(0, FIELD.groundY, FIELD.width, 8);
    // Grass tufts / tiles scrolling by.
    context.fillStyle = stage.hill;
    for (let index = 0; index < 10; index += 1) {
      const span = FIELD.width + 200;
      const x = ((hash(index, 13) * span - state.scroll) % span + span) % span - 100;
      context.beginPath();
      context.moveTo(x, FIELD.groundY);
      context.lineTo(x + 8, FIELD.groundY - 16);
      context.lineTo(x + 16, FIELD.groundY);
      context.closePath();
      context.fill();
    }
  }

  function drawObstacle(item, state) {
    const box = obstacleBox(item);
    if (item.kind === KIND_HAY) {
      context.fillStyle = '#d9a441';
      context.beginPath();
      context.arc(box.x + box.width / 2, box.y + box.height / 2, box.width / 2, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#a87c22';
      context.lineWidth = 4;
      context.beginPath();
      context.arc(box.x + box.width / 2, box.y + box.height / 2, box.width / 3, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.arc(box.x + box.width / 2, box.y + box.height / 2, box.width / 5, 0, Math.PI * 2);
      context.stroke();
    } else if (item.kind === KIND_FENCE) {
      context.fillStyle = '#8a5a2e';
      context.fillRect(box.x, box.y, 10, box.height);
      context.fillRect(box.x + box.width - 10, box.y, 10, box.height);
      context.fillRect(box.x, box.y + 12, box.width, 10);
      context.fillRect(box.x, box.y + 44, box.width, 10);
    } else if (item.kind === KIND_PIN) {
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      context.fillStyle = '#d9c1a3';
      roundRect(box.x, box.y, box.width, box.height, 12);
      context.fillStyle = '#8a5a2e';
      context.fillRect(box.x - 8, cy - 5, 10, 10);
      context.fillRect(box.x + box.width - 2, cy - 5, 10, 10);
      context.fillStyle = 'rgba(0,0,0,0.15)';
      context.fillRect(cx - 20, box.y, 8, box.height);
      context.fillRect(cx + 12, box.y, 8, box.height);
    } else if (item.kind === KIND_BRANCH) {
      context.strokeStyle = '#5a3a22';
      context.lineWidth = 12;
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(box.x - 10, box.y + 13);
      context.lineTo(box.x + box.width + 10, box.y + 13);
      context.stroke();
      context.fillStyle = '#7fae4c';
      for (let index = 0; index < 4; index += 1) {
        ellipse(box.x + 20 + index * 28, box.y - 4, 14, 9);
      }
      text('!', box.x + box.width / 2, box.y - 16, 26, PALETTE.danger, 'center');
    } else if (item.kind === KIND_KNIFE) {
      const cx = box.x + box.width / 2;
      const top = item.falling ? item.y : box.y;
      context.fillStyle = PALETTE.knifeHandle;
      context.fillRect(cx - 7, top, 14, 22);
      context.fillStyle = PALETTE.knifeBlade;
      context.beginPath();
      context.moveTo(cx - 14, top + 20);
      context.lineTo(cx + 14, top + 20);
      context.lineTo(cx, top + box.height);
      context.closePath();
      context.fill();
      context.fillStyle = 'rgba(255,255,255,0.7)';
      context.beginPath();
      context.moveTo(cx - 8, top + 24);
      context.lineTo(cx - 2, top + 24);
      context.lineTo(cx - 6, top + box.height - 12);
      context.closePath();
      context.fill();
      if (item.falling) {
        context.fillStyle = 'rgba(255, 83, 64, 0.25)';
        context.fillRect(box.x - 4, top, box.width + 8, box.height);
      }
    } else if (item.kind === KIND_OVEN) {
      context.fillStyle = '#3a3f4a';
      roundRect(box.x, box.y, box.width, box.height, 10);
      context.fillStyle = '#ff7a1a';
      roundRect(box.x + 14, box.y + 26, box.width - 28, 44, 6);
      context.fillStyle = '#ffd94d';
      context.beginPath();
      context.arc(box.x + box.width / 2, box.y + 48, 12, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#dfe6ee';
      for (let index = 0; index < 3; index += 1) {
        context.beginPath();
        context.arc(box.x + 30 + index * 28, box.y + 14, 6, 0, Math.PI * 2);
        context.fill();
      }
      text('HOT!', box.x + box.width / 2, box.y - 10, 22, PALETTE.danger, 'center');
    }
  }

  function drawPickup(item) {
    const bob = Math.sin(item.x * 0.05) * 3;
    if (item.kind === KIND_CORN) {
      context.fillStyle = PALETTE.cornHusk;
      context.beginPath();
      context.moveTo(item.x + 4, item.y + item.height + bob);
      context.lineTo(item.x + 17, item.y + item.height - 12 + bob);
      context.lineTo(item.x + 30, item.y + item.height + bob);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.corn;
      context.beginPath();
      context.ellipse(item.x + 17, item.y + 16 + bob, 12, 17, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#e8b93a';
      context.fillRect(item.x + 12, item.y + 6 + bob, 3, 22);
      context.fillRect(item.x + 19, item.y + 6 + bob, 3, 22);
    } else if (item.kind === KIND_DRUMSTICK) {
      const glow = 0.5 + Math.sin(item.x * 0.08) * 0.2;
      context.fillStyle = `rgba(255, 201, 60, ${glow})`;
      context.beginPath();
      context.arc(item.x + 22, item.y + 22 + bob, 30, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.drumstick;
      context.beginPath();
      context.ellipse(item.x + 24, item.y + 20 + bob, 15, 17, -0.5, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#fff7e8';
      context.lineWidth = 5;
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(item.x + 12, item.y + 34 + bob);
      context.lineTo(item.x + 4, item.y + 42 + bob);
      context.moveTo(item.x + 16, item.y + 36 + bob);
      context.lineTo(item.x + 10, item.y + 44 + bob);
      context.stroke();
    }
  }

  function drawParticles(state) {
    for (let index = 0; index < state.particles.particles.length; index += 1) {
      const particle = state.particles.particles[index];
      if (!particle.active) continue;
      const alpha = Math.max(0, particle.life / particle.maxLife);
      context.globalAlpha = alpha;
      context.fillStyle = particle.color;
      if (particle.kind === 'feather' || particle.kind === 'leaf') {
        context.beginPath();
        context.ellipse(particle.x, particle.y, particle.size, particle.size * 0.55, particle.life * 4, 0, Math.PI * 2);
        context.fill();
      } else {
        context.beginPath();
        context.arc(particle.x, particle.y, particle.size * alpha + 1, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.globalAlpha = 1;
  }

  function drawPopups(state) {
    for (let index = 0; index < state.popups.length; index += 1) {
      const item = state.popups[index];
      if (!item.active) continue;
      const alpha = Math.min(1, item.life / (item.maxLife * 0.5));
      context.globalAlpha = alpha;
      textOutlined(item.text, item.x, item.y, item.size, item.color, 'rgba(43,22,8,0.9)', 'left');
    }
    context.globalAlpha = 1;
  }

  function drawHud(state) {
    // Score, big, top left.
    text('SCORE', 26, 34, 20, PALETTE.muted, 'left');
    textOutlined(String(state.score), 26, 78, 46, PALETTE.text, 'rgba(43,22,8,0.9)', 'left');
    // Stage + escape progress, top centre.
    text(state.stage.name, FIELD.width / 2, 34, 20, PALETTE.muted, 'center');
    const barX = FIELD.width / 2 - 170;
    const barY = 46;
    context.fillStyle = 'rgba(43,22,8,0.55)';
    roundRect(barX - 6, barY - 6, 352, 26, 13);
    context.fillStyle = '#5a3a28';
    roundRect(barX, barY, 340, 14, 7);
    const progress = Math.min(1, state.distance / ESCAPE_DISTANCE);
    context.fillStyle = progress > 0.85 ? PALETTE.gold : '#7fae4c';
    if (progress > 0) roundRect(barX, barY, Math.max(14, 340 * progress), 14, 7);
    context.fillStyle = PALETTE.text;
    context.beginPath();
    context.arc(barX + 340 * progress, barY + 7, 10, 0, Math.PI * 2);
    context.fill();
    text('🦃', barX + 340 * progress, barY + 11, 14, '#fff', 'center');
    textOutlined(`${Math.floor(state.distance)}m / ${ESCAPE_DISTANCE}m to freedom`, FIELD.width / 2, 96, 20, PALETTE.text, 'rgba(43,22,8,0.85)', 'center');
    // Hearts, top right, on a dark pill so they read over the sun.
    const pillX = FIELD.width - 272;
    context.fillStyle = 'rgba(43,22,8,0.45)';
    roundRect(pillX, 12, 258, 118, 14);
    const heartY = 22;
    for (let life = 0; life < LIVES; life += 1) {
      const x = FIELD.width - 26 - (LIVES - life) * 44;
      context.fillStyle = life < state.hearts ? PALETTE.heart : PALETTE.heartEmpty;
      // One path: two round lobes and the point below — a whole heart.
      context.beginPath();
      context.arc(x, heartY + 8, 13, 0, Math.PI * 2);
      context.arc(x + 22, heartY + 8, 13, 0, Math.PI * 2);
      context.moveTo(x - 10, heartY + 12);
      context.lineTo(x + 32, heartY + 12);
      context.lineTo(x + 11, heartY + 34);
      context.closePath();
      context.fill();
    }
    // Farmer-o-meter: how close Gus is.
    const meterX = FIELD.width - 246;
    const meterY = 78;
    text('FARMER GUS', meterX, meterY - 8, 16, PALETTE.muted, 'left');
    context.fillStyle = 'rgba(43,22,8,0.55)';
    roundRect(meterX - 6, meterY - 2, 226, 20, 10);
    const gapRatio = state.farmer.gap / FARMER.maxGap;
    context.fillStyle = gapRatio > 0.5 ? '#7fae4c' : gapRatio > 0.25 ? PALETTE.gold : PALETTE.danger;
    roundRect(meterX, meterY + 4, Math.max(8, 214 * gapRatio), 8, 4);
    // The warning lives under the meter, never on the same line as its label.
    text(gapRatio > 0.25 ? 'BEHIND YOU' : 'HE IS CLOSE!', meterX + 220, meterY + 32, 16, gapRatio > 0.25 ? PALETTE.text : PALETTE.danger, 'right');
    // Stage banner.
    if (state.banner) {
      const alpha = Math.min(1, state.bannerTimer);
      context.globalAlpha = alpha;
      textOutlined(state.banner, FIELD.width / 2, 180, 40, PALETTE.gold, 'rgba(43,22,8,0.95)', 'center');
      context.globalAlpha = 1;
    }
    // Danger shout.
    if (state.cue) {
      textOutlined(state.cue, FIELD.width / 2, 250, 54, PALETTE.danger, 'rgba(43,22,8,0.95)', 'center');
    }
  }

  function drawField(state, screen) {
    drawSky(state);
    drawGround(state);
    // On the end screens the posed figures in drawOver stand in for the pair;
    // the field's own farmer and turkey would double them behind the panel.
    const showFigures = screen !== SCREEN_OVER;
    // Farmer Gus, when he is close enough to see.
    const farmer = state.farmer;
    const farmerGap = farmer.gap;
    if (showFigures && farmerGap < 340 && screen !== SCREEN_TITLE) {
      const box = farmerBox(farmer);
      drawFarmerFigure(box, farmer.runPhase);
      if (farmer.tauntTimer2 > 0 && farmer.taunt) {
        const bubbleX = box.x + box.width / 2;
        const bubbleY = box.y - 46;
        context.fillStyle = '#fff7e8';
        roundRect(bubbleX - 130, bubbleY - 30, 260, 44, 12);
        context.beginPath();
        context.moveTo(bubbleX - 20, bubbleY + 12);
        context.lineTo(bubbleX + 4, bubbleY + 34);
        context.lineTo(bubbleX + 10, bubbleY + 12);
        context.closePath();
        context.fill();
        text(farmer.taunt, bubbleX, bubbleY, 19, '#3a2410', 'center');
      }
    }
    // Pickups under the obstacles.
    for (let index = 0; index < state.hazards.pickups.length; index += 1) {
      const item = state.hazards.pickups[index];
      if (item.active) drawPickup(item);
    }
    for (let index = 0; index < state.hazards.obstacles.length; index += 1) {
      const item = state.hazards.obstacles[index];
      if (item.active) drawObstacle(item, state);
    }
    // Gobble himself.
    const turkey = state.turkey;
    const box = turkeyBox(turkey);
    const blink = turkey.invulnerable > 0 && Math.floor(turkey.invulnerable * 10) % 2 === 0;
    if (showFigures && !blink) {
      if (turkey.sliding) {
        context.save();
        context.translate(box.x + box.width / 2, FIELD.groundY);
        context.scale(1.25, 0.62);
        context.translate(-(box.x + box.width / 2), -FIELD.groundY);
        drawTurkeyFigure({ ...turkey, width: TURKEY.width, squash: 1 }, 0.8, FIELD.groundY, true);
        context.restore();
      } else {
        drawTurkeyFigure(turkey, 1, FIELD.groundY - turkey.feet, turkey.grounded);
      }
    }
    drawParticles(state);
    if (screen !== SCREEN_OVER) drawPopups(state);
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 660;
    const height = 150 + lines.length * 36 + 70;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, width, height, 18);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 4;
    context.beginPath();
    context.roundRect(x, y, width, height, 18);
    context.stroke();
    textOutlined(title, FIELD.width / 2, y + 78, 52, accent, 'rgba(43,22,8,0.9)', 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 128 + index * 36, 23, PALETTE.cream, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 25, PALETTE.gold, 'center');
  }

  function drawTitle(state, best) {
    drawSky(state);
    drawGround(state);
    // Gobble, huge, on the left — the first thing the eye lands on.
    const bigTurkey = { ...state.turkey, x: 150, width: TURKEY.width, squash: 1 + Math.sin(state.elapsed * 3) * 0.05, runPhase: state.elapsed * 2, invulnerable: 0 };
    drawTurkeyFigure(bigTurkey, 2.5, FIELD.groundY - 40, true);
    // Farmer Gus peeking in from the left edge, far behind.
    const peekBox = { x: -30, y: FIELD.groundY - FARMER.height, width: FARMER.width, height: FARMER.height };
    drawFarmerFigure(peekBox, state.elapsed * 2);
    const panelX = 560;
    const panelY = 120;
    const panelW = 660;
    const panelH = 480;
    context.fillStyle = PALETTE.panel;
    roundRect(panelX, panelY, panelW, panelH, 20);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 4;
    context.beginPath();
    context.roundRect(panelX, panelY, panelW, panelH, 20);
    context.stroke();
    textOutlined("GOBBLE'S", panelX + panelW / 2, panelY + 96, 74, PALETTE.gold, 'rgba(43,22,8,0.95)', 'center');
    textOutlined('GREAT ESCAPE', panelX + panelW / 2, panelY + 168, 58, PALETTE.text, 'rgba(43,22,8,0.95)', 'center');
    text('Thanksgiving morning. Farmer Gus is hungry.', panelX + panelW / 2, panelY + 232, 24, PALETTE.cream, 'center');
    text('Run 1500m through farm, cornfield and kitchen.', panelX + panelW / 2, panelY + 268, 24, PALETTE.cream, 'center');
    text('Jump the hay, slide under the branches,', panelX + panelW / 2, panelY + 304, 24, PALETTE.cream, 'center');
    text('grab the corn — and do NOT become dinner.', panelX + panelW / 2, panelY + 340, 24, PALETTE.cream, 'center');
    text('SPACE / ↑ / CLICK to jump  •  ↓ to slide  •  P to pause', panelX + panelW / 2, panelY + 398, 20, PALETTE.muted, 'center');
    if (best > 0) text(`Best escape: ${best}m`, panelX + panelW / 2, panelY + 432, 22, PALETTE.gold, 'center');
    text('PRESS SPACE OR CLICK TO RUN!', panelX + panelW / 2, panelY + 466, 26, PALETTE.gold, 'center');
  }

  function drawOver(state, best) {
    if (state.escaped) {
      const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
      gradient.addColorStop(0, '#ff9a3d');
      gradient.addColorStop(0.6, '#ffb347');
      gradient.addColorStop(1, '#2a6b4f');
      context.fillStyle = gradient;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      context.fillStyle = '#2f7a4a';
      for (let index = 0; index < 7; index += 1) {
        const x = 60 + index * 190;
        context.beginPath();
        context.moveTo(x, FIELD.groundY + 80);
        context.lineTo(x + 55, FIELD.groundY - 140);
        context.lineTo(x + 110, FIELD.groundY + 80);
        context.closePath();
        context.fill();
      }
      drawParticles(state);
      // Gobble, big and free, on the left of the panel.
      const bigTurkey = { ...state.turkey, x: 110, width: TURKEY.width, squash: 1.1, runPhase: 0, invulnerable: 0 };
      drawTurkeyFigure(bigTurkey, 2.0, FIELD.groundY - 10, false);
      drawPanel('YOU ESCAPED!', [`Score ${state.score}  •  Best ${best}`, 'Gobble lives to gobble another day.', 'Farmer Gus is still running. Somewhere.'], 'Press Space or click to run again', PALETTE.gold);
      return;
    }
    context.fillStyle = 'rgba(43,22,8,0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Gus stands left of the panel, still holding his carving knife; Gobble
    // stands right of it, very small and very nervous.
    const box = { x: 130, y: FIELD.groundY - FARMER.height, width: FARMER.width, height: FARMER.height };
    drawFarmerFigure(box, 0);
    const caughtTurkey = { ...state.turkey, x: 1060, width: TURKEY.width, squash: 1, runPhase: 0, invulnerable: 0 };
    drawTurkeyFigure(caughtTurkey, 1.1, FIELD.groundY, false);
    textOutlined('!', 1145, FIELD.groundY - 160, 54, PALETTE.danger, 'rgba(43,22,8,0.9)', 'center');
    drawPanel('CAUGHT FOR DINNER!', [`Score ${state.score}  •  Best ${best}`, `You ran ${Math.floor(state.distance)}m before Gus got you.`, 'The oven was already warm.'], 'Press Space or click to try again', PALETTE.danger);
  }

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shake = state.shakeTime > 0 ? state.shakeTime * 22 : 0;
    const shakeX = Math.sin(state.elapsed * 91) * shake;
    const shakeY = Math.cos(state.elapsed * 113) * shake;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    if (screen === SCREEN_OVER) {
      drawField(state, screen);
      drawOver(state, best);
      return;
    }
    if (state.dangerCloseup) {
      // Danger shot only: zoom the field 1.4x around the turkey and the
      // hazard ahead of him, so the frame is action, not empty sky. The HUD
      // is drawn afterwards at the normal scale, untouched.
      context.setTransform(view.scale * 1.4, 0, 0, view.scale * 1.4, view.x + (640 - 425 * 1.4) * view.scale, view.y + (360 - 470 * 1.4) * view.scale);
      drawField(state, screen);
      context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    } else {
      drawField(state, screen);
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) {
      context.fillStyle = 'rgba(43,22,8,0.55)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      drawPanel('PAUSED', ['The knives will wait for you.', 'Gus will not.'], 'Press P to keep running', PALETTE.text);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
