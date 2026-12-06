// Warm painted HTML5 Canvas renderer for EMBER & IVY — The Snowed-In Cabin.
import {
  DIALOGUE_RECT,
  INVENTORY_H,
  INVENTORY_Y,
  IVY_FLOOR_Y,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  MUTE_RECT,
  PALETTE,
  PLAY_AGAIN_RECT,
} from './config.js';
import { getInventorySlots, getObjective, getSceneHotspots, ITEMS } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawSparkle(ctx, x, y, size, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#fff5c8';
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.18, -size * 0.18, size, 0);
  ctx.quadraticCurveTo(size * 0.18, size * 0.18, 0, size);
  ctx.quadraticCurveTo(-size * 0.18, size * 0.18, -size, 0);
  ctx.quadraticCurveTo(-size * 0.18, -size * 0.18, 0, -size);
  ctx.fill();
  ctx.restore();
}

function drawCabinShell(ctx, wallTop, wallBot, floorTop, floorBot) {
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 466);
  wallGrad.addColorStop(0, wallTop);
  wallGrad.addColorStop(1, wallBot);
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, 466);

  // Subtle vertical timber wall planks
  ctx.strokeStyle = 'rgba(20, 10, 5, 0.22)';
  ctx.lineWidth = 2;
  for (let x = 64; x < LOGICAL_WIDTH; x += 88) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 466);
    ctx.stroke();
  }

  // Ceiling timber beam
  const beamGrad = ctx.createLinearGradient(0, 0, 0, 38);
  beamGrad.addColorStop(0, '#362014');
  beamGrad.addColorStop(1, '#24140c');
  ctx.fillStyle = beamGrad;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, 34);
  ctx.fillStyle = 'rgba(255, 200, 140, 0.08)';
  ctx.fillRect(0, 32, LOGICAL_WIDTH, 3);

  // Baseboard molding
  ctx.fillStyle = '#331e12';
  ctx.fillRect(0, 452, LOGICAL_WIDTH, 16);

  // Wooden floorboards
  const floorGrad = ctx.createLinearGradient(0, 466, 0, INVENTORY_Y);
  floorGrad.addColorStop(0, floorTop);
  floorGrad.addColorStop(1, floorBot);
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, 466, LOGICAL_WIDTH, INVENTORY_Y - 466);

  ctx.strokeStyle = 'rgba(18, 10, 5, 0.35)';
  ctx.lineWidth = 2;
  for (let y = 490; y < INVENTORY_Y; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(LOGICAL_WIDTH, y);
    ctx.stroke();
  }
}

function drawExitSign(ctx, x, y, w, h, label, dir) {
  ctx.save();
  // Dark doorway alcove
  const alc = ctx.createLinearGradient(x, y, x, y + h);
  alc.addColorStop(0, '#1f120b');
  alc.addColorStop(1, '#311d12');
  ctx.fillStyle = alc;
  roundRect(ctx, x + 10, y - 6, w - 20, h + 6, 12);
  ctx.fill();
  ctx.strokeStyle = '#5c3822';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Warm light spill from adjoining room
  const spill = ctx.createRadialGradient(
    dir === 'left' ? x + 22 : x + w - 22,
    y + h * 0.5,
    6,
    x + w * 0.5,
    y + h * 0.5,
    w * 0.75,
  );
  spill.addColorStop(0, 'rgba(255, 196, 120, 0.28)');
  spill.addColorStop(1, 'rgba(255, 196, 120, 0)');
  ctx.fillStyle = spill;
  ctx.fillRect(x + 12, y, w - 24, h);

  // Wooden arrow plaque
  ctx.fillStyle = '#472a19';
  roundRect(ctx, x + 6, y + 48, w - 12, 38, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = PALETTE.uiText;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w * 0.5, y + 67);
  ctx.restore();
}

function drawSnowyWindow(ctx, x, y, w, h, time, variant = 'blizzard') {
  ctx.save();
  // Sky outside
  const sky = ctx.createLinearGradient(x, y, x, y + h);
  if (variant === 'moon') {
    sky.addColorStop(0, PALETTE.nightSkyTop);
    sky.addColorStop(1, PALETTE.nightSkyBot);
  } else {
    sky.addColorStop(0, '#3a5373');
    sky.addColorStop(1, '#83a5c4');
  }
  ctx.fillStyle = sky;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();

  ctx.save();
  roundRect(ctx, x, y, w, h, 8);
  ctx.clip();

  if (variant === 'moon') {
    // Stars + crescent moon
    ctx.fillStyle = '#fff5d6';
    const stars = [[0.2, 0.2], [0.76, 0.16], [0.58, 0.34], [0.3, 0.44]];
    for (const [sx, sy] of stars) {
      ctx.beginPath();
      ctx.arc(x + w * sx, y + h * sy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x + w * 0.72, y + h * 0.28, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.nightSkyTop;
    ctx.beginPath();
    ctx.arc(x + w * 0.72 + 7, y + h * 0.28 - 4, 15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Snow-covered hills and pines outside
  ctx.fillStyle = variant === 'moon' ? '#243c52' : '#4a6a7d';
  const trees = [0.16, 0.42, 0.68, 0.88];
  for (const tx of trees) {
    const px = x + w * tx;
    const py = y + h * 0.78;
    ctx.beginPath();
    ctx.moveTo(px, py - 46);
    ctx.lineTo(px - 18, py);
    ctx.lineTo(px + 18, py);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = variant === 'moon' ? '#9cbdd4' : '#e6f2fa';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + h * 0.94, w * 0.72, h * 0.22, 0, Math.PI, 0);
  ctx.fill();

  // Falling snowflakes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < 16; i++) {
    const fx = x + (((i * 37 + time * 14) % w) + w) % w;
    const fy = y + (((i * 53 + time * 26) % h) + h) % h;
    ctx.beginPath();
    ctx.arc(fx, fy, (i % 2) + 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Frosty edges on glass
  const frost = ctx.createRadialGradient(x + w * 0.5, y + h * 0.5, w * 0.2, x + w * 0.5, y + h * 0.5, w * 0.75);
  frost.addColorStop(0, 'rgba(220, 240, 255, 0)');
  frost.addColorStop(1, 'rgba(215, 238, 255, 0.48)');
  ctx.fillStyle = frost;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  // Wooden window frame & mullions
  ctx.strokeStyle = '#472a18';
  ctx.lineWidth = 8;
  roundRect(ctx, x, y, w, h, 8);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5, y);
  ctx.lineTo(x + w * 0.5, y + h);
  ctx.moveTo(x, y + h * 0.5);
  ctx.lineTo(x + w, y + h * 0.5);
  ctx.stroke();

  // Snow sill
  ctx.fillStyle = '#5c3822';
  roundRect(ctx, x - 8, y + h - 2, w + 16, 14, 4);
  ctx.fill();
  ctx.restore();
}

function drawBraidedRug(ctx, cx, cy, rx, ry, colors) {
  ctx.save();
  for (let i = 0; i < colors.length; i++) {
    const scale = 1 - i * 0.2;
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * scale, ry * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(25, 14, 8, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawHearthScene(ctx, world) {
  const t = world.time;
  const f = world.flags;
  drawCabinShell(ctx, '#472c1c', '#633d27', '#5f3b24', '#3d2415');

  // Warm ambient firelight glow across room
  const pulse = Math.sin(t * 5.2) * 0.04 + Math.sin(t * 11.7) * 0.02;
  const fireLight = ctx.createRadialGradient(572, 370, 20, 572, 370, 440);
  fireLight.addColorStop(0, `rgba(255, 168, 72, ${0.42 + pulse})`);
  fireLight.addColorStop(0.55, `rgba(235, 110, 42, ${0.16 + pulse * 0.5})`);
  fireLight.addColorStop(1, 'rgba(255, 140, 50, 0)');
  ctx.fillStyle = fireLight;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, INVENTORY_Y);

  // Oval braided rug
  drawBraidedRug(ctx, 572, 534, 210, 44, ['#7f3428', '#c68948', '#4f6d49', '#994732']);

  // Left exit to Bedroom
  drawExitSign(ctx, 14, 318, 118, 152, '← Bedroom', 'left');

  // Snowy window + curtains
  drawSnowyWindow(ctx, 52, 92, 162, 196, t, 'blizzard');
  ctx.fillStyle = '#993a2e';
  roundRect(ctx, 44, 84, 26, 204, 8);
  ctx.fill();
  roundRect(ctx, 196, 84, 26, 204, 8);
  ctx.fill();

  // Bookshelf
  ctx.save();
  ctx.fillStyle = '#472917';
  roundRect(ctx, 236, 120, 144, 334, 6);
  ctx.fill();
  ctx.strokeStyle = '#29150b';
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let sy = 140; sy <= 390; sy += 82) {
    ctx.fillStyle = '#2c170c';
    ctx.fillRect(248, sy, 120, 68);
    ctx.fillStyle = '#683f24';
    ctx.fillRect(244, sy + 64, 128, 10);
  }
  const bookColors = ['#a63a31', '#486b51', '#c78c3a', '#465d78', '#8c5230', '#6d4b6e'];
  for (let row = 0; row < 3; row++) {
    const baseY = 148 + row * 82;
    let bx = 254;
    for (let b = 0; b < 6; b++) {
      const bw = 13 + ((b + row) % 3) * 3;
      const bh = 46 + ((b * 7 + row * 5) % 12);
      ctx.fillStyle = bookColors[(b + row * 2) % bookColors.length];
      ctx.fillRect(bx, baseY + (56 - bh), bw, bh);
      bx += bw + 3;
    }
  }
  // Herb jars on bottom shelf
  for (let j = 0; j < 3; j++) {
    ctx.fillStyle = 'rgba(210, 232, 224, 0.72)';
    roundRect(ctx, 258 + j * 36, 404, 24, 44, 5);
    ctx.fill();
    ctx.fillStyle = j === 0 ? '#5c7c49' : j === 1 ? '#b8763e' : '#7b5f87';
    ctx.fillRect(262 + j * 36, 420, 16, 24);
    ctx.fillStyle = '#8b5b34';
    ctx.fillRect(260 + j * 36, 399, 20, 6);
  }
  ctx.restore();

  // Stone Chimney & Fireplace
  ctx.save();
  const chimneyGrad = ctx.createLinearGradient(462, 34, 682, 34);
  chimneyGrad.addColorStop(0, '#574c45');
  chimneyGrad.addColorStop(0.5, '#6e6058');
  chimneyGrad.addColorStop(1, '#4d433d');
  ctx.fillStyle = chimneyGrad;
  ctx.fillRect(466, 34, 212, 160);

  // Stone hearth surround
  ctx.fillStyle = '#5c5048';
  roundRect(ctx, 454, 220, 236, 236, 10);
  ctx.fill();
  ctx.strokeStyle = '#362d28';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Stone blocks texture
  ctx.strokeStyle = 'rgba(30, 22, 18, 0.45)';
  ctx.lineWidth = 2;
  for (let sy = 56; sy < 450; sy += 38) {
    ctx.beginPath();
    ctx.moveTo(466, sy);
    ctx.lineTo(678, sy);
    ctx.stroke();
  }

  // Firebox opening
  ctx.fillStyle = '#1b110d';
  roundRect(ctx, 496, 282, 152, 168, 22);
  ctx.fill();

  // Hearthstone slab
  ctx.fillStyle = '#73655c';
  roundRect(ctx, 440, 448, 264, 20, 6);
  ctx.fill();

  // Birch logs
  ctx.fillStyle = '#3d2214';
  roundRect(ctx, 514, 412, 114, 20, 8);
  ctx.fill();
  ctx.fillStyle = '#54321e';
  roundRect(ctx, 526, 396, 94, 18, 7);
  ctx.fill();

  // Layered animated fire
  for (let i = 0; i < 5; i++) {
    const fx = 526 + i * 22;
    const sway = Math.sin(t * 6.5 + i * 1.4) * 7;
    const fh = 58 + Math.sin(t * 8 + i * 2) * 14;
    ctx.fillStyle = i % 2 === 0 ? '#e35b26' : '#f28729';
    ctx.beginPath();
    ctx.moveTo(fx - 18, 420);
    ctx.quadraticCurveTo(fx - 12 + sway, 420 - fh * 0.6, fx + sway * 0.7, 420 - fh);
    ctx.quadraticCurveTo(fx + 14 + sway, 420 - fh * 0.5, fx + 18, 420);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.hearthCore;
  ctx.beginPath();
  ctx.ellipse(572, 405, 34, 22 + Math.sin(t * 9) * 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mantel shelf
  ctx.fillStyle = '#59331c';
  roundRect(ctx, 432, 190, 280, 26, 5);
  ctx.fill();
  ctx.strokeStyle = '#2d180c';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Mantel props: candlesticks & matches (if not taken)
  for (const cx of [464, 678]) {
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(cx - 8, 182, 16, 8);
    ctx.fillStyle = '#f3ead3';
    ctx.fillRect(cx - 4, 160, 8, 22);
    ctx.fillStyle = '#ffcf63';
    ctx.beginPath();
    ctx.ellipse(cx, 154 + Math.sin(t * 7 + cx) * 1.5, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Pinecones
  ctx.fillStyle = '#6b4125';
  ctx.beginPath();
  ctx.ellipse(534, 184, 10, 7, 0.2, 0, Math.PI * 2);
  ctx.ellipse(552, 185, 8, 6, -0.2, 0, Math.PI * 2);
  ctx.fill();

  if (!f.tookMatches) {
    ctx.fillStyle = '#b9442f';
    roundRect(ctx, 594, 174, 38, 16, 3);
    ctx.fill();
    ctx.fillStyle = '#f2d99b';
    ctx.fillRect(600, 177, 26, 9);
    ctx.strokeStyle = '#401810';
    ctx.lineWidth = 1.5;
    roundRect(ctx, 594, 174, 38, 16, 3);
    ctx.stroke();
  }
  ctx.restore();

  // Poker Stand beside fireplace
  ctx.save();
  ctx.fillStyle = '#262426';
  ctx.fillRect(720, 444, 38, 10);
  ctx.fillRect(736, 326, 6, 120);
  ctx.beginPath();
  ctx.arc(739, 324, 10, Math.PI, 0);
  ctx.strokeStyle = '#262426';
  ctx.lineWidth = 4;
  ctx.stroke();
  if (!f.tookPoker) {
    ctx.strokeStyle = '#4c494e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(745, 328);
    ctx.lineTo(745, 442);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(745, 325, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Grandma's Armchair
  ctx.save();
  ctx.fillStyle = '#8b372c';
  roundRect(ctx, 796, 304, 106, 126, 20);
  ctx.fill();
  ctx.fillStyle = '#a4483a';
  roundRect(ctx, 788, 372, 122, 68, 14);
  ctx.fill();
  ctx.fillStyle = '#6f2920';
  roundRect(ctx, 786, 356, 24, 84, 10);
  ctx.fill();
  roundRect(ctx, 888, 356, 24, 84, 10);
  ctx.fill();
  // Knit throw blanket
  ctx.fillStyle = '#537e58';
  roundRect(ctx, 816, 342, 68, 52, 8);
  ctx.fill();
  ctx.fillStyle = '#472a18';
  ctx.fillRect(796, 438, 10, 18);
  ctx.fillRect(892, 438, 10, 18);
  ctx.restore();

  // Front Door (frozen or thawed)
  ctx.save();
  ctx.fillStyle = '#4a2b17';
  roundRect(ctx, 962, 118, 160, 344, 8);
  ctx.fill();
  ctx.fillStyle = '#693f22';
  roundRect(ctx, 974, 130, 136, 330, 4);
  ctx.fill();
  ctx.strokeStyle = '#331d0e';
  ctx.lineWidth = 2;
  for (let px = 1004; px <= 1080; px += 34) {
    ctx.beginPath();
    ctx.moveTo(px, 132);
    ctx.lineTo(px, 458);
    ctx.stroke();
  }
  // Small frosted upper door window
  ctx.fillStyle = f.doorThawed ? '#b5d6eb' : '#96bad4';
  roundRect(ctx, 1004, 158, 76, 62, 6);
  ctx.fill();
  ctx.strokeStyle = '#3d2414';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Brass lockplate & handle
  ctx.fillStyle = PALETTE.brass;
  roundRect(ctx, 984, 286, 22, 46, 5);
  ctx.fill();
  ctx.fillStyle = '#3a2714';
  ctx.beginPath();
  ctx.arc(995, 314, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.brassBright;
  ctx.beginPath();
  ctx.arc(995, 297, 6, 0, Math.PI * 2);
  ctx.fill();

  if (!f.doorThawed) {
    // Frost glaze & hanging icicles
    const ice = ctx.createLinearGradient(974, 130, 1110, 450);
    ice.addColorStop(0, 'rgba(220, 242, 255, 0.35)');
    ice.addColorStop(0.5, 'rgba(176, 218, 244, 0.25)');
    ice.addColorStop(1, 'rgba(220, 242, 255, 0.5)');
    ctx.fillStyle = ice;
    ctx.fillRect(974, 130, 136, 330);

    // Icicles along top frame and lock
    ctx.fillStyle = '#d9f0ff';
    const icicles = [982, 1000, 1022, 1044, 1068, 1094];
    icicles.forEach((ix, idx) => {
      const len = 18 + (idx % 3) * 11;
      ctx.beginPath();
      ctx.moveTo(ix - 6, 130);
      ctx.lineTo(ix + 6, 130);
      ctx.lineTo(ix, 130 + len);
      ctx.closePath();
      ctx.fill();
    });
    // Ice clump around lock
    ctx.fillStyle = 'rgba(220, 244, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(995, 306, 20, 28, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Subtle warm gleam on unlocked door
    ctx.fillStyle = 'rgba(255, 224, 145, 0.16)';
    ctx.fillRect(974, 130, 136, 330);
  }
  ctx.restore();

  // Miso sleeping/waiting near the front door
  drawMiso(ctx, 944, 496, 'sleeping', t);

  // Right exit to Kitchen
  drawExitSign(ctx, 1140, 318, 126, 152, 'Kitchen →', 'right');
}

function drawKitchenScene(ctx, world) {
  const t = world.time;
  const f = world.flags;
  drawCabinShell(ctx, '#4f3728', '#6b4a34', '#633e27', '#432717');

  // Warm stove glow when lit
  if (f.stoveLit) {
    const glow = ctx.createRadialGradient(272, 376, 14, 272, 376, 280);
    glow.addColorStop(0, 'rgba(255, 148, 56, 0.42)');
    glow.addColorStop(1, 'rgba(255, 148, 56, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 120, 620, 440);
  }

  // Exit to Hearth
  drawExitSign(ctx, 14, 318, 126, 152, '← Hearth', 'left');

  // Small window
  drawSnowyWindow(ctx, 170, 108, 146, 146, t, 'morning');

  // Hanging herbs from beam
  ctx.save();
  ctx.fillStyle = '#382012';
  ctx.fillRect(348, 54, 240, 14);
  const herbColors = ['#7c6596', '#567c4e', '#c9a64c', '#5e8860'];
  for (let i = 0; i < 4; i++) {
    const hx = 382 + i * 52;
    ctx.strokeStyle = '#c8aa79';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx, 68);
    ctx.lineTo(hx, 92);
    ctx.stroke();

    ctx.fillStyle = herbColors[i];
    ctx.beginPath();
    ctx.moveTo(hx, 90);
    ctx.lineTo(hx - 15, 158);
    ctx.quadraticCurveTo(hx, 170, hx + 15, 158);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Cast-iron Stove + Chimney Pipe
  ctx.save();
  ctx.fillStyle = '#262427';
  ctx.fillRect(256, 34, 34, 252);
  ctx.fillStyle = '#3a373c';
  ctx.fillRect(262, 34, 8, 252);

  // Stove body
  ctx.fillStyle = '#2d2a2f';
  roundRect(ctx, 184, 294, 176, 150, 10);
  ctx.fill();
  ctx.fillStyle = '#3e3a40';
  roundRect(ctx, 176, 284, 192, 18, 6);
  ctx.fill();
  // Stove legs
  ctx.fillStyle = '#222024';
  ctx.fillRect(198, 440, 16, 24);
  ctx.fillRect(330, 440, 16, 24);

  // Grate window
  ctx.fillStyle = f.stoveLit ? '#ff7d26' : '#171518';
  roundRect(ctx, 214, 326, 116, 74, 8);
  ctx.fill();
  if (f.stoveLit) {
    ctx.fillStyle = '#ffe58c';
    ctx.beginPath();
    ctx.ellipse(272, 376, 36, 18 + Math.sin(t * 9) * 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Iron grate bars
  ctx.strokeStyle = '#222024';
  ctx.lineWidth = 5;
  for (let gx = 236; gx <= 310; gx += 24) {
    ctx.beginPath();
    ctx.moveTo(gx, 326);
    ctx.lineTo(gx, 400);
    ctx.stroke();
  }
  ctx.restore();

  // Kitchen Table
  ctx.save();
  ctx.fillStyle = '#7b4c2d';
  roundRect(ctx, 394, 358, 176, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#52301a';
  ctx.fillRect(412, 376, 16, 94);
  ctx.fillRect(536, 376, 16, 94);
  // Teacup and mortar
  ctx.fillStyle = '#dfd5c3';
  roundRect(ctx, 434, 336, 24, 22, 4);
  ctx.fill();
  ctx.fillStyle = '#9b8d7e';
  roundRect(ctx, 496, 338, 32, 20, 6);
  ctx.fill();
  ctx.restore();

  // Wall Cupboard
  ctx.save();
  ctx.fillStyle = '#54331d';
  roundRect(ctx, 608, 94, 184, 156, 8);
  ctx.fill();
  ctx.fillStyle = '#2f1b0f';
  ctx.fillRect(622, 110, 156, 124);
  ctx.fillStyle = '#6c4327';
  ctx.fillRect(622, 172, 156, 8);
  // Mugs / spice jars
  ctx.fillStyle = '#c85a43';
  roundRect(ctx, 636, 146, 20, 26, 4);
  ctx.fill();
  ctx.fillStyle = '#5c8364';
  roundRect(ctx, 666, 144, 20, 28, 4);
  ctx.fill();
  if (!f.tookOil) {
    // Visible oil bottle inside cupboard
    ctx.fillStyle = '#385c48';
    roundRect(ctx, 728, 124, 24, 48, 6);
    ctx.fill();
    ctx.fillStyle = '#d79e3b';
    ctx.fillRect(732, 140, 16, 26);
    ctx.fillStyle = '#9e744b';
    ctx.fillRect(735, 116, 10, 10);
  }
  // Half-open cupboard doors
  ctx.fillStyle = 'rgba(136, 90, 54, 0.45)';
  ctx.strokeStyle = '#3a2112';
  ctx.lineWidth = 3;
  ctx.strokeRect(622, 110, 76, 124);
  ctx.strokeRect(702, 110, 76, 124);
  ctx.restore();

  // Drawer Counter Unit
  ctx.save();
  ctx.fillStyle = '#5a3620';
  roundRect(ctx, 590, 286, 220, 176, 6);
  ctx.fill();
  ctx.fillStyle = '#7a4b2d';
  roundRect(ctx, 582, 278, 236, 16, 4);
  ctx.fill();
  // Drawer faces
  ctx.fillStyle = '#472a18';
  ctx.fillRect(606, 304, 188, 42);
  ctx.fillRect(606, 358, 188, 90);
  // Top drawer slightly ajar if key hasn't been taken yet
  if (!f.tookKey) {
    ctx.fillStyle = '#6c4226';
    ctx.fillRect(610, 308, 180, 38);
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(700, 326, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(700, 325, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(700, 400, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Oak Water Barrel
  ctx.save();
  const bx = 862;
  const by = 294;
  ctx.fillStyle = '#6c4224';
  roundRect(ctx, bx + 12, by + 18, 122, 148, 28);
  ctx.fill();
  // Iron hoops
  ctx.fillStyle = '#373438';
  ctx.fillRect(bx + 12, by + 56, 122, 10);
  ctx.fillRect(bx + 12, by + 122, 122, 10);
  // Barrel top rim
  ctx.fillStyle = '#492b17';
  ctx.beginPath();
  ctx.ellipse(bx + 73, by + 26, 58, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!f.barrelCracked) {
    // Frozen ice crust
    ctx.fillStyle = '#cbe7f8';
    ctx.beginPath();
    ctx.ellipse(bx + 73, by + 26, 48, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7fb0cf';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx + 44, by + 24);
    ctx.lineTo(bx + 98, by + 28);
    ctx.stroke();
  } else {
    // Open dark blue water with ripples
    ctx.fillStyle = '#255373';
    ctx.beginPath();
    ctx.ellipse(bx + 73, by + 26, 48, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#91d0f2';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(bx + 73, by + 26, 22 + Math.sin(t * 2) * 3, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBedroomScene(ctx, world) {
  const t = world.time;
  const f = world.flags;
  drawCabinShell(ctx, '#312321', '#4b3329', '#533523', '#352014');

  // Silvery moonlight wash from bedroom window
  const moonBeam = ctx.createRadialGradient(392, 180, 20, 410, 340, 360);
  moonBeam.addColorStop(0, 'rgba(154, 198, 240, 0.28)');
  moonBeam.addColorStop(1, 'rgba(154, 198, 240, 0)');
  ctx.fillStyle = moonBeam;
  ctx.fillRect(140, 40, 620, 480);

  // Round braided rug
  drawBraidedRug(ctx, 680, 526, 175, 36, ['#4e6b5e', '#c9a36a', '#8c4438']);

  // Wooden Wardrobe
  ctx.save();
  ctx.fillStyle = '#4c2c19';
  roundRect(ctx, 72, 114, 184, 348, 10);
  ctx.fill();
  ctx.fillStyle = '#361e10';
  roundRect(ctx, 64, 106, 200, 16, 6);
  ctx.fill();
  ctx.strokeStyle = '#2c170c';
  ctx.lineWidth = 3;
  ctx.strokeRect(86, 132, 74, 304);
  ctx.strokeRect(168, 132, 74, 304);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(152, 286, 5, 0, Math.PI * 2);
  ctx.arc(176, 286, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Moonlit Window
  drawSnowyWindow(ctx, 306, 94, 172, 196, t, 'moon');

  // Locked Wooden Trunk
  ctx.save();
  ctx.fillStyle = '#5f391f';
  roundRect(ctx, 296, 378, 188, 86, 8);
  ctx.fill();
  // Iron straps
  ctx.fillStyle = '#332f33';
  ctx.fillRect(322, 378, 12, 86);
  ctx.fillRect(446, 378, 12, 86);

  if (!f.trunkOpen) {
    ctx.fillStyle = '#754728';
    roundRect(ctx, 292, 356, 196, 30, 10);
    ctx.fill();
    // Brass padlock
    ctx.fillStyle = PALETTE.brass;
    roundRect(ctx, 380, 382, 20, 22, 4);
    ctx.fill();
  } else {
    // Open trunk lid tilted back
    ctx.fillStyle = '#472814';
    roundRect(ctx, 294, 326, 192, 52, 8);
    ctx.fill();
    ctx.fillStyle = '#a84f3f';
    ctx.fillRect(306, 336, 168, 34);
  }
  ctx.restore();

  // Quilted Bed
  ctx.save();
  // Headboard & footboard posts
  ctx.fillStyle = '#4c2c18';
  roundRect(ctx, 824, 228, 22, 234, 6);
  ctx.fill();
  roundRect(ctx, 526, 282, 22, 180, 6);
  ctx.fill();
  ctx.fillStyle = '#5e3820';
  roundRect(ctx, 540, 360, 292, 92, 8);
  ctx.fill();
  // Pillows
  ctx.fillStyle = '#f2e8d5';
  roundRect(ctx, 744, 314, 78, 42, 14);
  ctx.fill();
  // Patchwork quilt
  ctx.fillStyle = '#9e3e34';
  roundRect(ctx, 546, 336, 224, 72, 12);
  ctx.fill();
  const patchColors = ['#d29446', '#4c7557', '#6a4b6e', '#b74d3d'];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 5; col++) {
      ctx.fillStyle = patchColors[(row + col) % patchColors.length];
      ctx.fillRect(558 + col * 40, 346 + row * 28, 34, 22);
    }
  }
  ctx.restore();

  // Nightstand
  ctx.save();
  ctx.fillStyle = '#5a351e';
  roundRect(ctx, 874, 328, 140, 134, 6);
  ctx.fill();
  ctx.fillStyle = '#734628';
  roundRect(ctx, 868, 320, 152, 14, 4);
  ctx.fill();
  ctx.fillStyle = '#422513';
  ctx.fillRect(888, 344, 112, 34);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(944, 361, 5, 0, Math.PI * 2);
  ctx.fill();

  // Grandma's Journal on nightstand
  ctx.fillStyle = '#6c3428';
  roundRect(ctx, 944, 288, 60, 32, 4);
  ctx.fill();
  ctx.fillStyle = '#f2e6cc';
  ctx.fillRect(948, 292, 52, 22);
  ctx.fillStyle = '#a83c32';
  ctx.fillRect(972, 292, 5, 28);

  // Oil Lamp on nightstand if not taken
  if (!f.tookLamp) {
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.ellipse(902, 312, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(894, 294, 16, 16);
    ctx.fillStyle = 'rgba(222, 240, 248, 0.6)';
    ctx.beginPath();
    ctx.ellipse(902, 270, 11, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(896, 244, 12, 6);
  }
  ctx.restore();

  // Exit right to Hearth
  drawExitSign(ctx, 1140, 318, 126, 152, 'Hearth →', 'right');
}

function drawPorchScene(ctx, world) {
  const t = world.time;

  // Dawn sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, 440);
  sky.addColorStop(0, PALETTE.dawnTop);
  sky.addColorStop(0.48, PALETTE.dawnMid);
  sky.addColorStop(1, PALETTE.dawnLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, 460);

  // Rising morning sun
  const sunGlow = ctx.createRadialGradient(840, 290, 18, 840, 290, 220);
  sunGlow.addColorStop(0, 'rgba(255, 244, 198, 0.95)');
  sunGlow.addColorStop(0.35, 'rgba(255, 196, 120, 0.45)');
  sunGlow.addColorStop(1, 'rgba(255, 196, 120, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(580, 60, 520, 420);

  // Rolling snow hills
  ctx.fillStyle = '#c8d6e6';
  ctx.beginPath();
  ctx.moveTo(0, 380);
  ctx.quadraticCurveTo(380, 290, 740, 340);
  ctx.quadraticCurveTo(1060, 380, LOGICAL_WIDTH, 310);
  ctx.lineTo(LOGICAL_WIDTH, 500);
  ctx.lineTo(0, 500);
  ctx.closePath();
  ctx.fill();

  // Distant pine trees
  ctx.fillStyle = '#405d66';
  for (const [px, py, s] of [[310, 344, 1.0], [360, 352, 0.8], [690, 336, 0.9], [1040, 330, 1.1], [1110, 344, 0.85]]) {
    ctx.beginPath();
    ctx.moveTo(px, py - 68 * s);
    ctx.lineTo(px - 24 * s, py);
    ctx.lineTo(px + 24 * s, py);
    ctx.closePath();
    ctx.fill();
  }

  // Foreground snow meadow
  const snowField = ctx.createLinearGradient(0, 350, 0, 540);
  snowField.addColorStop(0, '#eef5fb');
  snowField.addColorStop(1, '#d3e4f2');
  ctx.fillStyle = snowField;
  ctx.beginPath();
  ctx.moveTo(0, 396);
  ctx.quadraticCurveTo(640, 352, LOGICAL_WIDTH, 404);
  ctx.lineTo(LOGICAL_WIDTH, 560);
  ctx.lineTo(0, 560);
  ctx.closePath();
  ctx.fill();

  // Split-rail wooden fence
  ctx.strokeStyle = '#6e4931';
  ctx.lineWidth = 8;
  for (let fx = 280; fx <= 1160; fx += 150) {
    ctx.beginPath();
    ctx.moveTo(fx, 368);
    ctx.lineTo(fx, 434);
    ctx.stroke();
  }
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(260, 386);
  ctx.lineTo(1220, 394);
  ctx.moveTo(260, 412);
  ctx.lineTo(1220, 420);
  ctx.stroke();

  // Cabin wall & wide-open warm front door on left
  ctx.fillStyle = '#53331e';
  ctx.fillRect(0, 0, 224, 520);
  ctx.fillStyle = '#ffd187';
  roundRect(ctx, 42, 130, 128, 330, 6);
  ctx.fill();
  const warmSpill = ctx.createLinearGradient(42, 320, 310, 540);
  warmSpill.addColorStop(0, 'rgba(255, 198, 108, 0.42)');
  warmSpill.addColorStop(1, 'rgba(255, 198, 108, 0)');
  ctx.fillStyle = warmSpill;
  ctx.fillRect(42, 130, 280, 420);

  // Swung-open wooden door leaf
  ctx.fillStyle = '#6f4225';
  roundRect(ctx, 168, 134, 42, 324, 4);
  ctx.fill();

  // Wooden porch deck
  const deck = ctx.createLinearGradient(0, 468, 0, LOGICAL_HEIGHT);
  deck.addColorStop(0, '#72462a');
  deck.addColorStop(1, '#3b2112');
  ctx.fillStyle = deck;
  ctx.fillRect(0, 468, LOGICAL_WIDTH, LOGICAL_HEIGHT - 468);

  // Gentle morning snow flurries
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  for (let i = 0; i < 36; i++) {
    const sx = ((i * 89 + t * 18) % LOGICAL_WIDTH + LOGICAL_WIDTH) % LOGICAL_WIDTH;
    const sy = ((i * 61 + t * 24) % 480 + 480) % 480;
    ctx.beginPath();
    ctx.arc(sx, sy, (i % 2) + 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ivy & Miso standing happily side by side
  drawIvy(ctx, 258, 548, 1, 0, true);
  drawMiso(ctx, 354, 544, 'sitting', t);
}

function drawIvy(ctx, x, footY, facing, walkPhase, smiling = false) {
  ctx.save();
  ctx.translate(x, footY);
  ctx.scale(facing, 1);

  const bob = walkPhase === 0 ? 0 : Math.abs(Math.sin(walkPhase)) * -5;
  const stride = walkPhase === 0 ? 0 : Math.sin(walkPhase) * 11;

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 8, 4, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob);

  // Boots & legs
  ctx.strokeStyle = '#332016';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, -38);
  ctx.lineTo(-9 - stride * 0.6, -6);
  ctx.moveTo(7, -38);
  ctx.lineTo(9 + stride * 0.6, -6);
  ctx.stroke();

  ctx.fillStyle = '#3a2216';
  roundRect(ctx, -18 - stride * 0.6, -12, 16, 10, 4);
  ctx.fill();
  roundRect(ctx, 2 + stride * 0.6, -12, 16, 10, 4);
  ctx.fill();

  // Red flared winter coat
  ctx.fillStyle = PALETTE.ivyCoat;
  ctx.beginPath();
  ctx.moveTo(-16, -98);
  ctx.lineTo(16, -98);
  ctx.lineTo(28, -32);
  ctx.quadraticCurveTo(0, -24, -28, -32);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.ivyCoatShadow;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Coat buttons
  ctx.fillStyle = '#e7c68d';
  for (const by of [-82, -64, -46]) {
    ctx.beginPath();
    ctx.arc(4, by, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Green knitted scarf + trailing tail
  ctx.fillStyle = PALETTE.ivyScarf;
  roundRect(ctx, -17, -104, 34, 14, 6);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-12, -94);
  ctx.lineTo(-22, -62);
  ctx.lineTo(-10, -58);
  ctx.lineTo(-2, -92);
  ctx.closePath();
  ctx.fill();

  // Head
  ctx.fillStyle = PALETTE.ivySkin;
  ctx.beginPath();
  ctx.arc(0, -122, 19, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheek & eye
  ctx.fillStyle = 'rgba(220, 102, 92, 0.45)';
  ctx.beginPath();
  ctx.ellipse(8, -116, 5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2d1c15';
  ctx.beginPath();
  ctx.arc(7, -123, 2.4, 0, Math.PI * 2);
  ctx.fill();

  if (smiling) {
    ctx.strokeStyle = '#6c382a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(7, -114, 5, 0.15, Math.PI - 0.3);
    ctx.stroke();
  }

  // Chestnut-auburn hair & side braid
  ctx.fillStyle = PALETTE.ivyHair;
  ctx.beginPath();
  ctx.arc(-2, -126, 20, Math.PI * 0.85, Math.PI * 2.08);
  ctx.quadraticCurveTo(6, -135, -18, -114);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(-16, -108, 7, 15, 0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawMiso(ctx, x, y, mode, time) {
  ctx.save();
  ctx.translate(x, y);

  if (mode === 'sleeping') {
    const breath = Math.sin(time * 2.2) * 1.5;
    // Shadow
    ctx.fillStyle = 'rgba(15, 8, 4, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Curled body
    ctx.fillStyle = PALETTE.misoOrange;
    ctx.beginPath();
    ctx.ellipse(-2, -4 - breath * 0.3, 26, 16 + breath * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tabby stripes
    ctx.strokeStyle = PALETTE.misoStripe;
    ctx.lineWidth = 3;
    for (const sx of [-12, -2, 8]) {
      ctx.beginPath();
      ctx.moveTo(sx, -17);
      ctx.lineTo(sx - 2, -6);
      ctx.stroke();
    }

    // Curled tail
    ctx.strokeStyle = PALETTE.misoOrange;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 2, 24, 0.1, Math.PI * 0.85);
    ctx.stroke();

    // Head resting on paws
    ctx.fillStyle = PALETTE.misoOrange;
    ctx.beginPath();
    ctx.arc(16, -8, 12, 0, Math.PI * 2);
    ctx.fill();
    // Ears
    ctx.beginPath();
    ctx.moveTo(8, -16);
    ctx.lineTo(12, -26);
    ctx.lineTo(17, -18);
    ctx.moveTo(19, -18);
    ctx.lineTo(25, -26);
    ctx.lineTo(27, -15);
    ctx.fill();
    // Closed sleepy eye
    ctx.strokeStyle = '#3c1e0e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(19, -8, 3, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else {
    // Happy sitting pose on dawn porch
    const sway = Math.sin(time * 2.8) * 4;
    ctx.fillStyle = 'rgba(15, 8, 4, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tail swaying
    ctx.strokeStyle = PALETTE.misoOrange;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(12, -6);
    ctx.quadraticCurveTo(32 + sway, -18, 26 + sway, -38);
    ctx.stroke();

    // Sitting body
    ctx.fillStyle = PALETTE.misoOrange;
    ctx.beginPath();
    ctx.ellipse(0, -18, 16, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cream chest & front paws
    ctx.fillStyle = PALETTE.misoCream;
    ctx.beginPath();
    ctx.ellipse(-4, -14, 8, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = PALETTE.misoOrange;
    ctx.beginPath();
    ctx.arc(-2, -44, 13, 0, Math.PI * 2);
    ctx.fill();
    // Ears
    ctx.beginPath();
    ctx.moveTo(-12, -52);
    ctx.lineTo(-10, -64);
    ctx.lineTo(-2, -55);
    ctx.moveTo(2, -55);
    ctx.lineTo(9, -64);
    ctx.lineTo(10, -51);
    ctx.fill();
    // Happy eyes
    ctx.fillStyle = '#2d1c12';
    ctx.beginPath();
    ctx.arc(-7, -45, 2, 0, Math.PI * 2);
    ctx.arc(3, -45, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawItemIcon(ctx, itemId, cx, cy, size = 44) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 44;
  ctx.scale(s, s);

  if (itemId === 'matches') {
    ctx.fillStyle = '#b9442f';
    roundRect(ctx, -16, -11, 32, 22, 4);
    ctx.fill();
    ctx.fillStyle = '#f2d99b';
    ctx.fillRect(-10, -6, 20, 12);
    // Single matchstick peeking out
    ctx.strokeStyle = '#e7c68d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(10, -8);
    ctx.lineTo(19, -16);
    ctx.stroke();
    ctx.fillStyle = '#d9452c';
    ctx.beginPath();
    ctx.arc(19, -16, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (itemId === 'small_key') {
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.fillStyle = PALETTE.brass;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(-9, -6, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-3, -1);
    ctx.lineTo(14, 14);
    ctx.moveTo(8, 8);
    ctx.lineTo(13, 3);
    ctx.moveTo(12, 12);
    ctx.lineTo(17, 7);
    ctx.stroke();
  } else if (itemId === 'oil_bottle') {
    ctx.fillStyle = '#385c48';
    roundRect(ctx, -10, -8, 20, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#e3a63b';
    roundRect(ctx, -7, 0, 14, 14, 3);
    ctx.fill();
    ctx.fillStyle = '#385c48';
    ctx.fillRect(-4, -16, 8, 9);
    ctx.fillStyle = '#9e744b';
    ctx.fillRect(-4, -20, 8, 5);
  } else if (itemId.startsWith('oil_lamp')) {
    if (itemId === 'oil_lamp_lit') {
      const g = ctx.createRadialGradient(0, -6, 2, 0, -6, 24);
      g.addColorStop(0, 'rgba(255, 224, 120, 0.85)');
      g.addColorStop(1, 'rgba(255, 160, 50, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -6, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.ellipse(0, 15, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-7, 5, 14, 10);
    ctx.fillStyle = itemId === 'oil_lamp_empty' ? 'rgba(210, 234, 245, 0.5)' : 'rgba(255, 210, 120, 0.55)';
    ctx.beginPath();
    ctx.ellipse(0, -5, 9, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    if (itemId === 'oil_lamp_filled' || itemId === 'oil_lamp_lit') {
      ctx.fillStyle = '#e3a033';
      ctx.fillRect(-6, 6, 12, 6);
    }
    if (itemId === 'oil_lamp_lit') {
      ctx.fillStyle = '#fff1a6';
      ctx.beginPath();
      ctx.ellipse(0, -5, 4, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(-5, -19, 10, 4);
  } else if (itemId === 'fire_poker') {
    ctx.strokeStyle = '#9ba1ab';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, 14);
    ctx.lineTo(12, -12);
    ctx.lineTo(18, -7);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(-14, 14, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (itemId.startsWith('kettle')) {
    ctx.strokeStyle = '#4c3224';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -4, 13, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#c86f42';
    ctx.beginPath();
    ctx.ellipse(0, 7, 14, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Spout
    ctx.strokeStyle = '#c86f42';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(11, 5);
    ctx.lineTo(19, -4);
    ctx.stroke();
    // Lid knob
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(0, -4, 3, 0, Math.PI * 2);
    ctx.fill();
    if (itemId === 'kettle_water') {
      ctx.fillStyle = '#5eb6e6';
      ctx.beginPath();
      ctx.arc(19, -4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (itemId === 'kettle_boiling') {
      ctx.strokeStyle = 'rgba(245, 250, 255, 0.85)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(19, -8);
      ctx.quadraticCurveTo(22, -14, 17, -19);
      ctx.moveTo(12, -10);
      ctx.quadraticCurveTo(15, -16, 10, -21);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const ratio = p.life / p.maxLife;
    const alpha = Math.max(0, 1 - ratio);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'heart') {
      ctx.fillStyle = '#f26a63';
      ctx.translate(p.x, p.y);
      const s = p.size * 0.55;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.4);
      ctx.bezierCurveTo(-s, -s * 0.5, -s * 1.1, s * 0.6, 0, s * 1.2);
      ctx.bezierCurveTo(s * 1.1, s * 0.6, s, -s * 0.5, 0, s * 0.4);
      ctx.fill();
    } else if (p.kind === 'steam') {
      ctx.fillStyle = 'rgba(240, 248, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffdf88';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawHotspotHighlights(ctx, world, hoveredHotspot) {
  const spots = getSceneHotspots(world);
  const glowSet = new Set(world.glowingHotspots || []);
  const pulse = 0.55 + Math.sin(world.time * 4) * 0.25;

  for (const spot of spots) {
    const isHovered = hoveredHotspot && hoveredHotspot.id === spot.id;
    const isForcedGlow = glowSet.has(spot.id);
    if (!isHovered && !isForcedGlow) continue;

    const r = spot.rect;
    ctx.save();
    const glow = ctx.createRadialGradient(
      r.x + r.w * 0.5,
      r.y + r.h * 0.5,
      Math.min(r.w, r.h) * 0.1,
      r.x + r.w * 0.5,
      r.y + r.h * 0.5,
      Math.max(r.w, r.h) * 0.72,
    );
    glow.addColorStop(0, isHovered ? 'rgba(255, 224, 130, 0.32)' : 'rgba(255, 214, 118, 0.22)');
    glow.addColorStop(1, 'rgba(255, 214, 118, 0)');
    ctx.fillStyle = glow;
    roundRect(ctx, r.x - 10, r.y - 10, r.w + 20, r.h + 20, 16);
    ctx.fill();

    ctx.strokeStyle = isHovered ? `rgba(255, 232, 160, ${0.85})` : `rgba(245, 206, 122, ${0.58 * pulse})`;
    ctx.lineWidth = isHovered ? 2.5 : 2;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.stroke();

    drawSparkle(ctx, r.x + r.w - 8, r.y + 10, isHovered ? 10 : 8, isHovered ? 0.95 : 0.78);
    drawSparkle(ctx, r.x + 12, r.y + r.h - 12, 6, 0.7);
    ctx.restore();
  }
}

function drawTooltip(ctx, world, ui) {
  if (!ui.hoveredHotspot || world.mode !== 'play') return;
  const spot = ui.hoveredHotspot;
  const text = world.selectedItemId
    ? `Use ${ITEMS[world.selectedItemId]?.name} on ${spot.label}`
    : spot.label;

  ctx.save();
  ctx.font = 'bold 15px Georgia, serif';
  const padding = 14;
  const tw = ctx.measureText(text).width + padding * 2;
  const th = 32;
  let tx = ui.cursorX + 16;
  let ty = ui.cursorY - 40;
  if (tx + tw > LOGICAL_WIDTH - 12) tx = ui.cursorX - tw - 12;
  if (ty < 12) ty = ui.cursorY + 24;

  ctx.fillStyle = PALETTE.uiPanel;
  roundRect(ctx, tx, ty, tw, th, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.uiBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = PALETTE.uiText;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, tx + padding, ty + th / 2);
  ctx.restore();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawDialogueBox(ctx, dialogue) {
  if (!dialogue) return;
  const { x, y, w, h } = DIALOGUE_RECT;
  ctx.save();
  ctx.fillStyle = PALETTE.uiPanel;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.uiBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Speaker badge
  ctx.font = 'bold 15px Georgia, serif';
  const sw = Math.max(82, ctx.measureText(dialogue.speaker).width + 26);
  ctx.fillStyle = '#4f2f1c';
  roundRect(ctx, x + 22, y - 14, sw, 26, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.uiBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = PALETTE.brassBright;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(dialogue.speaker, x + 22 + sw / 2, y - 1);

  // Dialogue lines
  ctx.font = `${dialogue.italic ? 'italic ' : ''}19px Georgia, serif`;
  ctx.fillStyle = PALETTE.uiText;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const lines = wrapText(ctx, dialogue.text, w - 56);
  lines.slice(0, 3).forEach((line, idx) => {
    ctx.fillText(line, x + 28, y + 22 + idx * 24);
  });

  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = PALETTE.uiMuted;
  ctx.textAlign = 'right';
  ctx.fillText('Click to continue ▾', x + w - 20, y + h - 22);
  ctx.restore();
}

function drawInventoryStrip(ctx, world, ui) {
  ctx.save();
  const shelfGrad = ctx.createLinearGradient(0, INVENTORY_Y, 0, LOGICAL_HEIGHT);
  shelfGrad.addColorStop(0, '#2a180e');
  shelfGrad.addColorStop(1, '#160c07');
  ctx.fillStyle = shelfGrad;
  ctx.fillRect(0, INVENTORY_Y, LOGICAL_WIDTH, INVENTORY_H);

  ctx.fillStyle = PALETTE.uiBorder;
  ctx.fillRect(0, INVENTORY_Y, LOGICAL_WIDTH, 2);

  const slots = getInventorySlots(world);
  const slotW = 112;
  const slotH = 88;
  const gap = 14;
  const maxSlots = Math.max(slots.length, 6);
  const totalW = maxSlots * slotW + (maxSlots - 1) * gap;
  const startX = Math.round((LOGICAL_WIDTH - totalW) / 2);
  const slotY = INVENTORY_Y + Math.round((INVENTORY_H - slotH) / 2);

  // Empty placeholder slots
  for (let i = 0; i < maxSlots; i++) {
    const sx = startX + i * (slotW + gap);
    ctx.fillStyle = 'rgba(255, 232, 195, 0.05)';
    roundRect(ctx, sx, slotY, slotW, slotH, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(201, 156, 82, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  for (const slot of slots) {
    const { x, y, w, h } = slot.rect;
    const selected = world.selectedItemId === slot.itemId;
    const hovered = ui.hoveredSlotId === slot.itemId;

    ctx.fillStyle = selected ? 'rgba(201, 156, 82, 0.24)' : 'rgba(65, 38, 22, 0.72)';
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.brassBright : hovered ? '#e6c57c' : PALETTE.uiBorder;
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();

    drawItemIcon(ctx, slot.itemId, x + w / 2, y + 32, 42);

    ctx.font = 'bold 12px Georgia, serif';
    ctx.fillStyle = selected ? '#fff6d8' : PALETTE.uiText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(slot.item.name, x + w / 2, y + h - 14);
  }
  ctx.restore();
}

function drawObjectiveAndMute(ctx, world, ui) {
  ctx.save();
  if (world.mode === 'play') {
    const obj = getObjective(world);
    ctx.font = '15px Georgia, serif';
    const w = Math.min(820, ctx.measureText(obj).width + 38);
    ctx.fillStyle = 'rgba(22, 13, 8, 0.78)';
    roundRect(ctx, 18, 18, w, 36, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(201, 156, 82, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = PALETTE.brassBright;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('✦ ' + obj, 32, 36);
  }

  // Mute toggle button
  const m = MUTE_RECT;
  ctx.fillStyle = ui.hoveredMute ? 'rgba(72, 43, 24, 0.92)' : 'rgba(24, 14, 9, 0.82)';
  roundRect(ctx, m.x, m.y, m.w, m.h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.uiBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const cx = m.x + m.w / 2;
  const cy = m.y + m.h / 2;
  ctx.fillStyle = PALETTE.uiText;
  ctx.beginPath();
  ctx.moveTo(cx - 10, cy - 5);
  ctx.lineTo(cx - 4, cy - 5);
  ctx.lineTo(cx + 3, cy - 11);
  ctx.lineTo(cx + 3, cy + 11);
  ctx.lineTo(cx - 4, cy + 5);
  ctx.lineTo(cx - 10, cy + 5);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = ui.muted ? '#d9624f' : PALETTE.brassBright;
  ctx.lineWidth = 2.2;
  if (ui.muted) {
    ctx.beginPath();
    ctx.moveTo(cx + 7, cy - 6);
    ctx.lineTo(cx + 15, cy + 6);
    ctx.moveTo(cx + 15, cy - 6);
    ctx.lineTo(cx + 7, cy + 6);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx + 5, cy, 5, -0.8, 0.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 5, cy, 9, -0.8, 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTitleOverlay(ctx, world) {
  ctx.save();
  const vig = ctx.createRadialGradient(640, 320, 140, 640, 360, 740);
  vig.addColorStop(0, 'rgba(18, 11, 7, 0.36)');
  vig.addColorStop(1, 'rgba(12, 7, 4, 0.78)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  ctx.fillStyle = 'rgba(26, 16, 10, 0.86)';
  roundRect(ctx, 290, 140, 700, 350, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.uiBorder;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBER & IVY', 640, 224);

  ctx.fillStyle = PALETTE.parchment;
  ctx.font = 'italic 28px Georgia, serif';
  ctx.fillText('The Snowed-In Cabin', 640, 280);

  const pulse = 0.72 + Math.sin(world.time * 3) * 0.25;
  ctx.fillStyle = `rgba(255, 228, 158, ${pulse})`;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('Click to begin', 640, 372);

  ctx.fillStyle = PALETTE.uiMuted;
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Click to walk and examine. Click an item, then a place, to use it.', 640, 444);
  ctx.restore();
}

function formatDuration(sec) {
  const total = Math.max(0, Math.round(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function drawWinOverlay(ctx, world, ui) {
  ctx.save();
  ctx.fillStyle = 'rgba(22, 14, 10, 0.82)';
  roundRect(ctx, 430, 88, 740, 548, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.uiBorder;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText('THE END', 800, 166);

  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '22px Georgia, serif';
  ctx.fillText('Ivy: "Look, Miso — crisp winter air and a golden sunrise!"', 800, 254);

  ctx.fillStyle = '#f2cfa0';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('Miso: *Mrrr!* "Snowflakes first, then warm milk by the fire."', 800, 304);

  // Stats divider
  ctx.strokeStyle = 'rgba(201, 156, 82, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(560, 368);
  ctx.lineTo(1040, 368);
  ctx.stroke();

  ctx.fillStyle = PALETTE.uiText;
  ctx.font = '20px Georgia, serif';
  ctx.fillText(`Time played: ${formatDuration(world.elapsed)}    •    Clicks used: ${world.clicks}`, 800, 424);

  // Play again button
  const btn = PLAY_AGAIN_RECT;
  // Center button inside the win card cleanly at x=680..920, y=514..568?
  // Note: PLAY_AGAIN_RECT in config.js is checked by input.js — draw at exact PLAY_AGAIN_RECT!
  ctx.fillStyle = ui.hoveredPlayAgain ? '#8f4a29' : '#6b371e';
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#fff5db';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Play again', btn.x + btn.w / 2, btn.y + btn.h / 2);
  ctx.restore();
}

export function render(ctx, world, ui = {}) {
  ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  if (world.scene === 'hearth') {
    drawHearthScene(ctx, world);
  } else if (world.scene === 'kitchen') {
    drawKitchenScene(ctx, world);
  } else if (world.scene === 'bedroom') {
    drawBedroomScene(ctx, world);
  } else if (world.scene === 'porch') {
    drawPorchScene(ctx, world);
  }

  if (world.mode === 'play') {
    drawHotspotHighlights(ctx, world, ui.hoveredHotspot || null);
    drawIvy(ctx, world.ivy.x, IVY_FLOOR_Y, world.ivy.facing, world.ivy.walkPhase, false);
    drawParticles(ctx, world.particles);
    drawDialogueBox(ctx, world.dialogue);
    drawInventoryStrip(ctx, world, ui);
    drawTooltip(ctx, world, ui);
  } else if (world.mode === 'title') {
    drawIvy(ctx, world.ivy.x, IVY_FLOOR_Y, world.ivy.facing, 0, false);
    drawInventoryStrip(ctx, world, ui);
    drawTitleOverlay(ctx, world);
  } else if (world.mode === 'win') {
    drawWinOverlay(ctx, world, ui);
  }

  drawObjectiveAndMute(ctx, world, ui);
}
