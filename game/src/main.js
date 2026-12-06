// Boot, fixed-step game loop, click/walk queue, and deterministic screenshot mode.
import {
  DIALOGUE_RECT,
  FIXED_DT,
  INVENTORY_Y,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  MUTE_RECT,
  PLAY_AGAIN_RECT,
} from './config.js';
import { attachInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { createSound } from './sound.js';
import {
  createWorld,
  getHotspotAt,
  getInventorySlotAt,
  interactWithHotspot,
  resetWorld,
  selectInventoryItem,
  stepWorld,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function setupCanvasScale() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(LOGICAL_WIDTH * dpr);
  canvas.height = Math.round(LOGICAL_HEIGHT * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function announce(text) {
  if (statusEl && text) {
    statusEl.textContent = text;
  }
}

function pointInRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed') ?? '1');
const seed = Number.isFinite(seedParam) && seedParam !== 0 ? seedParam : 1;

const world = createWorld(seed);
const sound = createSound();
const ui = {
  cursorX: 0,
  cursorY: 0,
  hoveredHotspot: null,
  hoveredSlotId: null,
  hoveredMute: false,
  hoveredPlayAgain: false,
  muted: false,
};

setupCanvasScale();

if (shotName) {
  stageShot(shotName, world, seed);
  render(ctx, world, ui);
  render(ctx, world, ui);
  window.__shotReady = true;
} else {
  window.addEventListener('resize', setupCanvasScale);
  announce('Ember and Ivy: The Snowed-In Cabin. Click anywhere to begin.');

  function applyFeedback(result) {
    if (!result) return;
    if (result.sound) sound.play(result.sound);
    if (result.announcement) announce(result.announcement);
  }

  attachInput(canvas, world, ui, {
    onClick(x, y) {
      sound.unlock();

      if (pointInRect(x, y, MUTE_RECT)) {
        ui.muted = sound.toggleMute();
        announce(ui.muted ? 'Sound muted.' : 'Sound unmuted.');
        return;
      }

      if (world.mode === 'title') {
        world.mode = 'play';
        sound.play('click');
        world.dialogue = {
          speaker: 'Ivy',
          text: 'Brrr... the front door is frozen shut! Better look around Grandma’s cabin for a way to thaw the lock.',
          italic: false,
        };
        announce(world.dialogue.text);
        return;
      }

      if (world.mode === 'win') {
        if (pointInRect(x, y, PLAY_AGAIN_RECT)) {
          sound.play('click');
          resetWorld(world, seed);
          world.mode = 'play';
          world.dialogue = {
            speaker: 'Ivy',
            text: 'Back inside Grandma’s warm cabin — let’s see what needs doing.',
            italic: false,
          };
          announce('Started a new game.');
        }
        return;
      }

      world.clicks += 1;

      // Clicking the inventory strip selects, deselects, or combines items.
      if (y >= INVENTORY_Y) {
        const slot = getInventorySlotAt(world, x, y);
        if (slot) {
          applyFeedback(selectInventoryItem(world, slot.itemId));
        } else if (world.selectedItemId) {
          world.selectedItemId = null;
          sound.play('click');
        }
        return;
      }

      // Clicking inside an open dialogue box dismisses it.
      if (world.dialogue && pointInRect(x, y, DIALOGUE_RECT)) {
        world.dialogue = null;
        sound.play('click');
        return;
      }

      // Any non-UI click clears stale dialogue unless a hotspot sets a new one.
      const spot = getHotspotAt(world, x, y);
      if (spot) {
        world.dialogue = null;
        const itemToUse = world.selectedItemId;
        world.pendingAction = { hotspotId: spot.id, itemId: itemToUse };
        const dx = spot.walkX - world.ivy.x;
        if (Math.abs(dx) < 6) {
          world.ivy.x = spot.walkX;
          world.ivy.targetX = spot.walkX;
          world.ivy.walking = false;
          world.ivy.walkPhase = 0;
          world.pendingAction = null;
          applyFeedback(interactWithHotspot(world, spot.id, itemToUse));
        } else {
          world.ivy.targetX = spot.walkX;
          world.ivy.facing = dx >= 0 ? 1 : -1;
          world.ivy.walking = true;
        }
        return;
      }

      // Walk along floor when clicking empty room space.
      if (world.dialogue) {
        world.dialogue = null;
        sound.play('click');
        return;
      }

      if (world.selectedItemId) {
        world.selectedItemId = null;
        sound.play('click');
        return;
      }

      const clampedX = Math.max(84, Math.min(LOGICAL_WIDTH - 84, x));
      world.pendingAction = null;
      world.ivy.targetX = clampedX;
      if (Math.abs(clampedX - world.ivy.x) > 6) {
        world.ivy.facing = clampedX >= world.ivy.x ? 1 : -1;
        world.ivy.walking = true;
      }
    },

    onRightClick() {
      if (world.mode === 'play' && world.selectedItemId) {
        world.selectedItemId = null;
        sound.play('click');
        announce('Item deselected.');
      }
    },

    onActionKey(key) {
      if (world.mode === 'play') {
        if (key === 'Escape' && world.selectedItemId) {
          world.selectedItemId = null;
          sound.play('click');
        } else if ((key === ' ' || key === 'Enter') && world.dialogue) {
          world.dialogue = null;
          sound.play('click');
        }
      }
    },
  });

  let lastTime = performance.now();
  let accumulator = 0;

  function frame(now) {
    const dt = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;
    accumulator += dt;

    while (accumulator >= FIXED_DT) {
      const event = stepWorld(world, FIXED_DT);
      applyFeedback(event);
      accumulator -= FIXED_DT;
    }

    render(ctx, world, ui);
    requestAnimationFrame(frame);
  }

  render(ctx, world, ui);
  requestAnimationFrame(frame);
}
