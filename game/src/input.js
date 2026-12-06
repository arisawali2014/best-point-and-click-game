// Mouse and keyboard input mapped to logical 1280x720 canvas coordinates.
import {
  DIALOGUE_RECT,
  INVENTORY_Y,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  MUTE_RECT,
  PLAY_AGAIN_RECT,
} from './config.js';
import { getHotspotAt, getInventorySlotAt } from './world.js';

function pointInRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function attachInput(canvas, world, ui, handlers) {
  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = LOGICAL_WIDTH / (rect.width || LOGICAL_WIDTH);
    const scaleY = LOGICAL_HEIGHT / (rect.height || LOGICAL_HEIGHT);
    return {
      x: Math.max(0, Math.min(LOGICAL_WIDTH, (clientX - rect.left) * scaleX)),
      y: Math.max(0, Math.min(LOGICAL_HEIGHT, (clientY - rect.top) * scaleY)),
    };
  }

  function updateHover(lx, ly) {
    ui.cursorX = lx;
    ui.cursorY = ly;
    ui.hoveredMute = pointInRect(lx, ly, MUTE_RECT);
    ui.hoveredPlayAgain = world.mode === 'win' && pointInRect(lx, ly, PLAY_AGAIN_RECT);
    ui.hoveredSlotId = null;
    ui.hoveredHotspot = null;

    if (world.mode === 'play' && !ui.hoveredMute) {
      if (ly >= INVENTORY_Y) {
        const slot = getInventorySlotAt(world, lx, ly);
        ui.hoveredSlotId = slot ? slot.itemId : null;
      } else if (!(world.dialogue && pointInRect(lx, ly, DIALOGUE_RECT))) {
        ui.hoveredHotspot = getHotspotAt(world, lx, ly);
      }
    }

    const interactive =
      world.mode === 'title' ||
      ui.hoveredMute ||
      ui.hoveredPlayAgain ||
      Boolean(ui.hoveredSlotId) ||
      Boolean(ui.hoveredHotspot) ||
      (world.mode === 'play' && Boolean(world.dialogue) && pointInRect(lx, ly, DIALOGUE_RECT));

    canvas.style.cursor = interactive ? 'pointer' : 'default';
  }

  function onPointerMove(e) {
    const { x, y } = toLogical(e.clientX, e.clientY);
    updateHover(x, y);
  }

  function onPointerDown(e) {
    if (e.button === 2) return;
    const { x, y } = toLogical(e.clientX, e.clientY);
    updateHover(x, y);
    handlers.onClick(x, y);
    updateHover(x, y);
  }

  function onContextMenu(e) {
    e.preventDefault();
    handlers.onRightClick();
    updateHover(ui.cursorX ?? 0, ui.cursorY ?? 0);
  }

  function onKeyDown(e) {
    if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
      handlers.onActionKey(e.key);
    }
  }

  canvas.addEventListener('mousemove', onPointerMove);
  canvas.addEventListener('mousedown', onPointerDown);
  canvas.addEventListener('contextmenu', onContextMenu);
  window.addEventListener('keydown', onKeyDown);

  return () => {
    canvas.removeEventListener('mousemove', onPointerMove);
    canvas.removeEventListener('mousedown', onPointerDown);
    canvas.removeEventListener('contextmenu', onContextMenu);
    window.removeEventListener('keydown', onKeyDown);
  };
}
