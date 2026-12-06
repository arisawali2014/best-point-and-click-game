// Pure game state, scene definitions, puzzle rules, and dialogue logic (no DOM).
import { INVENTORY_H, INVENTORY_Y, IVY_SPEED, LOGICAL_WIDTH } from './config.js';
import { createRng } from './random.js';

export const ITEMS = {
  matches: {
    id: 'matches',
    name: 'Matches',
    description: 'A sturdy cedar box of strike-anywhere matches. Plenty left inside.',
  },
  oil_lamp_empty: {
    id: 'oil_lamp_empty',
    name: 'Oil Lamp',
    description: "Grandma's brass storm lamp. Its reservoir is completely dry.",
  },
  small_key: {
    id: 'small_key',
    name: 'Small Key',
    description: 'A tiny brass key with a clover-shaped bow.',
  },
  oil_bottle: {
    id: 'oil_bottle',
    name: 'Oil Bottle',
    description: 'A dark glass bottle sloshing with golden lamp oil.',
  },
  oil_lamp_filled: {
    id: 'oil_lamp_filled',
    name: 'Lamp (Filled)',
    description: 'The brass lamp is brimming with oil, just waiting for a spark.',
  },
  oil_lamp_lit: {
    id: 'oil_lamp_lit',
    name: 'Lamp (Lit)',
    description: 'The brass lamp glows with a steady, comforting golden flame.',
  },
  kettle_empty: {
    id: 'kettle_empty',
    name: 'Kettle',
    description: 'A stout copper kettle from Grandma’s trunk. Empty for now.',
  },
  fire_poker: {
    id: 'fire_poker',
    name: 'Fire Poker',
    description: 'A heavy wrought-iron fireplace poker with a hooked tip.',
  },
  kettle_water: {
    id: 'kettle_water',
    name: 'Kettle (Water)',
    description: 'The copper kettle is heavy with chilly well water.',
  },
  kettle_boiling: {
    id: 'kettle_boiling',
    name: 'Kettle (Boiling)',
    description: 'Piping hot! Steam curls merrily from the kettle spout.',
  },
};

const MISO_PET_LINES = [
  { purr: '*Mrrr-prrr...*', trans: '"My paws are toasty, Ivy, but that door looks frosty."' },
  { purr: '*Prrr-chirp!*', trans: '"Grandma always keeps warm secrets in her bedroom."' },
  { purr: '*Purrrrr...*', trans: '"Tea for you, sunbeam on the porch for me. Deal?"' },
];

export function createWorld(seed = 1) {
  const world = {
    seed,
    rng: createRng(seed),
    mode: 'title',
    scene: 'hearth',
    time: 0,
    elapsed: 0,
    clicks: 0,
    won: false,
    ivy: {
      x: 520,
      targetX: 520,
      facing: 1,
      walkPhase: 0,
      walking: false,
    },
    inventory: [],
    selectedItemId: null,
    dialogue: null,
    pendingAction: null,
    glowingHotspots: [],
    particles: [],
    flags: {
      tookMatches: false,
      tookLamp: false,
      tookKey: false,
      tookOil: false,
      tookPoker: false,
      tookKettle: false,
      trunkOpen: false,
      barrelCracked: false,
      stoveLit: false,
      doorThawed: false,
      readJournal: false,
      petCount: 0,
    },
  };
  return world;
}

export function resetWorld(world, seed = 1) {
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
  return world;
}

export function getObjective(world) {
  const f = world.flags;
  const has = (id) => world.inventory.includes(id);

  if (world.won || world.mode === 'win') {
    return 'Stepped out into the winter dawn.';
  }
  if (f.doorThawed) {
    return 'Open the door and step out.';
  }
  if (has('kettle_boiling')) {
    return 'Melt the frozen front door lock with the boiling kettle.';
  }
  if (has('kettle_water')) {
    return f.stoveLit
      ? 'Heat the kettle of water on the lit kitchen stove.'
      : 'Light the kitchen stove, then boil the kettle.';
  }
  if (has('kettle_empty')) {
    return f.barrelCracked
      ? 'Fill the kettle from the kitchen water barrel.'
      : 'Crack the ice on the kitchen water barrel and fill the kettle.';
  }
  if (has('oil_lamp_lit') && has('small_key')) {
    return 'Open the locked trunk in the bedroom.';
  }
  if (has('oil_lamp_filled')) {
    return 'Light the filled oil lamp with matches.';
  }
  if (has('oil_lamp_empty') && has('oil_bottle')) {
    return 'Fill the oil lamp with lamp oil in your inventory.';
  }
  return 'Find a way to open the frozen door.';
}

/**
 * Return interactive hotspots for the active scene.
 * Rectangles in each scene are strictly non-overlapping.
 */
export function getSceneHotspots(world) {
  const f = world.flags;

  if (world.scene === 'hearth') {
    return [
      { id: 'exit_bedroom', scene: 'hearth', rect: { x: 14, y: 318, w: 118, h: 152 }, label: '← Bedroom', walkX: 90, kind: 'exit' },
      { id: 'window', scene: 'hearth', rect: { x: 52, y: 92, w: 162, h: 196 }, label: 'Snowy Window', walkX: 155, kind: 'prop' },
      { id: 'bookshelf', scene: 'hearth', rect: { x: 236, y: 120, w: 144, h: 334 }, label: 'Bookshelf', walkX: 310, kind: 'prop' },
      { id: 'mantel', scene: 'hearth', rect: { x: 432, y: 174, w: 280, h: 56 }, label: f.tookMatches ? 'Fireplace Mantel' : 'Mantel (Matches)', walkX: 572, kind: 'prop' },
      { id: 'fireplace', scene: 'hearth', rect: { x: 454, y: 232, w: 236, h: 224 }, label: 'Hearth Fireplace', walkX: 572, kind: 'prop' },
      { id: 'poker_stand', scene: 'hearth', rect: { x: 706, y: 312, w: 64, h: 146 }, label: f.tookPoker ? 'Poker Stand' : 'Fire Poker', walkX: 735, kind: 'prop' },
      { id: 'armchair', scene: 'hearth', rect: { x: 786, y: 298, w: 126, h: 160 }, label: "Grandma's Armchair", walkX: 845, kind: 'prop' },
      { id: 'cat', scene: 'hearth', rect: { x: 896, y: 460, w: 96, h: 64 }, label: 'Miso the Cat', walkX: 880, kind: 'cat' },
      { id: 'front_door', scene: 'hearth', rect: { x: 966, y: 122, w: 152, h: 338 }, label: f.doorThawed ? 'Front Door (Thawed)' : 'Frozen Front Door', walkX: 955, kind: 'door' },
      { id: 'exit_kitchen', scene: 'hearth', rect: { x: 1140, y: 318, w: 126, h: 152 }, label: 'Kitchen →', walkX: 1170, kind: 'exit' },
    ];
  }

  if (world.scene === 'kitchen') {
    return [
      { id: 'exit_hearth_k', scene: 'kitchen', rect: { x: 14, y: 318, w: 126, h: 152 }, label: '← Hearth', walkX: 95, kind: 'exit' },
      { id: 'kitchen_window', scene: 'kitchen', rect: { x: 170, y: 108, w: 146, h: 146 }, label: 'Small Window', walkX: 242, kind: 'prop' },
      { id: 'stove', scene: 'kitchen', rect: { x: 176, y: 280, w: 192, h: 184 }, label: f.stoveLit ? 'Cast-Iron Stove (Lit)' : 'Cast-Iron Stove', walkX: 280, kind: 'prop' },
      { id: 'hanging_herbs', scene: 'kitchen', rect: { x: 356, y: 66, w: 220, h: 122 }, label: 'Hanging Herbs', walkX: 466, kind: 'prop' },
      { id: 'table', scene: 'kitchen', rect: { x: 394, y: 356, w: 176, h: 114 }, label: 'Kitchen Table', walkX: 482, kind: 'prop' },
      { id: 'cupboard', scene: 'kitchen', rect: { x: 608, y: 94, w: 184, h: 156 }, label: f.tookOil ? 'Wall Cupboard' : 'Wall Cupboard (Oil Bottle)', walkX: 700, kind: 'prop' },
      { id: 'drawer', scene: 'kitchen', rect: { x: 590, y: 286, w: 220, h: 176 }, label: f.tookKey ? 'Kitchen Drawer' : 'Kitchen Drawer (Ajar)', walkX: 700, kind: 'prop' },
      { id: 'barrel', scene: 'kitchen', rect: { x: 862, y: 294, w: 146, h: 174 }, label: f.barrelCracked ? 'Water Barrel (Open)' : 'Frozen Water Barrel', walkX: 935, kind: 'prop' },
    ];
  }

  if (world.scene === 'bedroom') {
    const list = [
      { id: 'wardrobe', scene: 'bedroom', rect: { x: 72, y: 114, w: 184, h: 348 }, label: 'Wooden Wardrobe', walkX: 185, kind: 'prop' },
      { id: 'moon_window', scene: 'bedroom', rect: { x: 306, y: 94, w: 172, h: 196 }, label: 'Moonlit Window', walkX: 392, kind: 'prop' },
      { id: 'trunk', scene: 'bedroom', rect: { x: 292, y: 356, w: 196, h: 112 }, label: f.trunkOpen ? 'Open Trunk' : 'Locked Wooden Trunk', walkX: 390, kind: 'prop' },
      { id: 'bed', scene: 'bedroom', rect: { x: 526, y: 244, w: 326, h: 218 }, label: 'Quilted Bed', walkX: 685, kind: 'prop' },
      { id: 'journal', scene: 'bedroom', rect: { x: 936, y: 262, w: 80, h: 64 }, label: "Grandma's Journal", walkX: 960, kind: 'prop' },
      { id: 'nightstand', scene: 'bedroom', rect: { x: 874, y: 328, w: 140, h: 134 }, label: 'Nightstand', walkX: 935, kind: 'prop' },
      { id: 'exit_hearth_b', scene: 'bedroom', rect: { x: 1140, y: 318, w: 126, h: 152 }, label: 'Hearth →', walkX: 1170, kind: 'exit' },
    ];
    if (!f.tookLamp) {
      list.splice(4, 0, {
        id: 'oil_lamp',
        scene: 'bedroom',
        rect: { x: 874, y: 230, w: 58, h: 90 },
        label: 'Oil Lamp',
        walkX: 910,
        kind: 'prop',
      });
    }
    return list;
  }

  return [];
}

export function getHotspotAt(world, x, y) {
  const spots = getSceneHotspots(world);
  for (let i = spots.length - 1; i >= 0; i--) {
    const r = spots[i].rect;
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return spots[i];
    }
  }
  return null;
}

export function getInventorySlots(world) {
  const count = world.inventory.length;
  const slotW = 112;
  const slotH = 88;
  const gap = 14;
  const maxSlots = Math.max(count, 6);
  const totalW = maxSlots * slotW + (maxSlots - 1) * gap;
  const startX = Math.round((LOGICAL_WIDTH - totalW) / 2);
  const slotY = INVENTORY_Y + Math.round((INVENTORY_H - slotH) / 2);

  return world.inventory.map((itemId, idx) => ({
    itemId,
    item: ITEMS[itemId],
    rect: {
      x: startX + idx * (slotW + gap),
      y: slotY,
      w: slotW,
      h: slotH,
    },
  }));
}

export function getInventorySlotAt(world, x, y) {
  const slots = getInventorySlots(world);
  for (const slot of slots) {
    const r = slot.rect;
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return slot;
    }
  }
  return null;
}

function setDialogue(world, speaker, text, italic = false) {
  world.dialogue = { speaker, text, italic };
}

function addItem(world, itemId) {
  if (!world.inventory.includes(itemId)) {
    world.inventory.push(itemId);
  }
}

function replaceItem(world, oldId, newId) {
  const idx = world.inventory.indexOf(oldId);
  if (idx >= 0) {
    world.inventory[idx] = newId;
  } else {
    addItem(world, newId);
  }
  if (world.selectedItemId === oldId) {
    world.selectedItemId = null;
  }
}

function removeItem(world, itemId) {
  const idx = world.inventory.indexOf(itemId);
  if (idx >= 0) world.inventory.splice(idx, 1);
  if (world.selectedItemId === itemId) world.selectedItemId = null;
}

function spawnParticles(world, kind, x, y, count = 8) {
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (world.rng.next() - 0.5) * 1.4;
    const speed = world.rng.range(24, 68);
    world.particles.push({
      kind,
      x: x + world.rng.range(-18, 18),
      y: y + world.rng.range(-12, 12),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (kind === 'steam' ? 18 : 8),
      life: 0,
      maxLife: world.rng.range(0.75, 1.45),
      size: world.rng.range(6, 13),
    });
  }
}

export function combineItems(world, idA, idB) {
  const pair = new Set([idA, idB]);
  world.selectedItemId = null;

  if (pair.has('oil_bottle') && pair.has('oil_lamp_empty')) {
    removeItem(world, 'oil_bottle');
    replaceItem(world, 'oil_lamp_empty', 'oil_lamp_filled');
    setDialogue(world, 'Ivy', 'There — I poured the oil cleanly into the lamp. Now it just needs a match.');
    return { sound: 'combine', announcement: 'Filled the oil lamp with oil.' };
  }

  if (pair.has('matches') && pair.has('oil_lamp_filled')) {
    replaceItem(world, 'oil_lamp_filled', 'oil_lamp_lit');
    setDialogue(world, 'Ivy', 'Click, strike, glow! The oil lamp casts a lovely warm light — and I still have matches left.');
    return { sound: 'pickup', announcement: 'Lit the oil lamp.' };
  }

  if (pair.has('matches') && pair.has('oil_lamp_empty')) {
    setDialogue(world, 'Ivy', 'The wick is dry — lighting it without lamp oil would only singe it.');
    return { sound: 'nope', announcement: 'The oil lamp needs oil first.' };
  }

  if (pair.has('oil_bottle') && pair.has('matches')) {
    setDialogue(world, 'Ivy', "Lighting a whole bottle of lamp oil? Grandma would have my ears! Better pour it into a lamp.");
    return { sound: 'nope', announcement: 'Cannot combine oil bottle with matches.' };
  }

  const itemA = ITEMS[idA]?.name ?? 'that';
  const itemB = ITEMS[idB]?.name ?? 'this';
  setDialogue(world, 'Ivy', `Combining ${itemA} with ${itemB} doesn't seem to help right now.`);
  return { sound: 'nope', announcement: `Cannot combine ${itemA} and ${itemB}.` };
}

export function selectInventoryItem(world, itemId) {
  if (!world.inventory.includes(itemId)) {
    return { sound: null, announcement: null };
  }

  if (world.selectedItemId === itemId) {
    world.selectedItemId = null;
    return { sound: 'click', announcement: `Deselected ${ITEMS[itemId].name}.` };
  }

  if (world.selectedItemId !== null) {
    return combineItems(world, world.selectedItemId, itemId);
  }

  world.selectedItemId = itemId;
  const item = ITEMS[itemId];
  setDialogue(world, 'Ivy', item.description);
  return { sound: 'click', announcement: `Selected ${item.name}: ${item.description}` };
}

function wrongUseMessage(world, hotspotId, itemId) {
  const itemName = ITEMS[itemId]?.name ?? 'that';

  if (hotspotId === 'front_door' && !world.flags.doorThawed) {
    if (itemId === 'fire_poker') {
      return 'Prying at the frozen lock with an iron poker might snap the brass clean off!';
    }
    if (itemId === 'matches') {
      return 'A tiny match flame won’t melt a fistful of blizzard ice.';
    }
    if (itemId === 'kettle_water') {
      return 'Cold water on an icy lock would only freeze solid! I need to boil it first.';
    }
    if (itemId === 'kettle_empty') {
      return 'An empty kettle won’t thaw anything. It needs hot water.';
    }
    if (itemId === 'oil_lamp_lit') {
      return 'Warm as the lamp is, a trickle of boiling water will thaw the lock far better.';
    }
  }

  if (hotspotId === 'barrel' && !world.flags.barrelCracked) {
    if (itemId === 'kettle_empty') {
      return 'The water barrel is capped with thick ice — I need something sturdy to crack it open first.';
    }
    if (itemId === 'small_key') {
      return 'That dainty key would bend straight away against solid ice.';
    }
  }

  if (hotspotId === 'stove') {
    if (itemId === 'kettle_water' && !world.flags.stoveLit) {
      return 'The cast-iron stove is stone cold. I should light it with matches before setting the kettle on.';
    }
    if (itemId === 'kettle_empty') {
      return 'Putting a dry kettle on the stove won’t give me hot water — better fill it first.';
    }
    if (itemId === 'oil_bottle') {
      return 'Tossing lamp oil into a kitchen stove is asking for trouble!';
    }
  }

  if (hotspotId === 'cat') {
    return `Miso sniffs the ${itemName} politely and curls his tail. "Not edible," his whiskers say.`;
  }

  return `Using the ${itemName} there doesn't do anything useful.`;
}

export function interactWithHotspot(world, hotspotId, itemId = null) {
  const f = world.flags;
  const used = itemId;
  world.selectedItemId = null;

  // --- Exits ---
  if (hotspotId === 'exit_kitchen') {
    world.scene = 'kitchen';
    world.ivy.x = 128;
    world.ivy.targetX = 128;
    world.ivy.facing = 1;
    world.ivy.walking = false;
    world.dialogue = null;
    return { sound: 'click', announcement: 'Entered the Kitchen.' };
  }
  if (hotspotId === 'exit_bedroom') {
    world.scene = 'bedroom';
    world.ivy.x = 1130;
    world.ivy.targetX = 1130;
    world.ivy.facing = -1;
    world.ivy.walking = false;
    world.dialogue = null;
    return { sound: 'click', announcement: 'Entered the Bedroom.' };
  }
  if (hotspotId === 'exit_hearth_k') {
    world.scene = 'hearth';
    world.ivy.x = 1128;
    world.ivy.targetX = 1128;
    world.ivy.facing = -1;
    world.ivy.walking = false;
    world.dialogue = null;
    return { sound: 'click', announcement: 'Returned to the Hearth Room.' };
  }
  if (hotspotId === 'exit_hearth_b') {
    world.scene = 'hearth';
    world.ivy.x = 132;
    world.ivy.targetX = 132;
    world.ivy.facing = 1;
    world.ivy.walking = false;
    world.dialogue = null;
    return { sound: 'click', announcement: 'Returned to the Hearth Room.' };
  }

  // --- Hearth Room ---
  if (hotspotId === 'mantel') {
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    if (!f.tookMatches) {
      f.tookMatches = true;
      addItem(world, 'matches');
      setDialogue(world, 'Ivy', 'Grandma always keeps a box of cedar matches on the mantel. Handier than shivering!');
      return { sound: 'pickup', announcement: 'Picked up Matches.' };
    }
    setDialogue(world, 'Ivy', 'Beeswax candlesticks and dried pine cones — the mantel smells faintly of cedar.');
    return { sound: 'click', announcement: world.dialogue.text };
  }

  if (hotspotId === 'poker_stand') {
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    if (!f.tookPoker) {
      f.tookPoker = true;
      addItem(world, 'fire_poker');
      setDialogue(world, 'Ivy', 'I’ll take the wrought-iron fire poker. Good and sturdy if anything needs a firm tap.');
      return { sound: 'pickup', announcement: 'Picked up Fire Poker.' };
    }
    setDialogue(world, 'Ivy', 'Just the empty iron stand beside the hearthstones.');
    return { sound: 'click', announcement: world.dialogue.text };
  }

  if (hotspotId === 'fireplace') {
    if (used === 'kettle_water') {
      setDialogue(world, 'Ivy', 'There’s no grate to set a kettle on here — the kitchen stove is much safer for boiling water.');
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    setDialogue(world, 'Ivy', 'Crackling birch logs keep the whole room cozy, even with last night’s blizzard howling outside.');
    return { sound: 'click', announcement: world.dialogue.text };
  }

  if (hotspotId === 'bookshelf') {
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    setDialogue(world, 'Ivy', 'Herbals, moon-tide almanacs, and jars of dried chamomile. Grandma knows every root in the woods.');
    return { sound: 'click', announcement: world.dialogue.text };
  }

  if (hotspotId === 'window') {
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    setDialogue(world, 'Ivy', 'Thick frost ferns climb the glass, and fresh snow is banked halfway up the pines.');
    return { sound: 'click', announcement: world.dialogue.text };
  }

  if (hotspotId === 'armchair') {
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    setDialogue(world, 'Ivy', 'Grandma’s patchwork armchair — still soft with Miso’s favorite wool throw.');
    return { sound: 'click', announcement: world.dialogue.text };
  }

  if (hotspotId === 'cat') {
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    const line = MISO_PET_LINES[f.petCount % MISO_PET_LINES.length];
    f.petCount += 1;
    spawnParticles(world, 'heart', 944, 462, 5);
    setDialogue(world, 'Miso', `${line.purr} ${line.trans}`, true);
    return { sound: 'purr', announcement: `Petted Miso. ${line.trans}` };
  }

  if (hotspotId === 'front_door') {
    if (!f.doorThawed) {
      if (used === 'kettle_boiling') {
        f.doorThawed = true;
        replaceItem(world, 'kettle_boiling', 'kettle_empty');
        spawnParticles(world, 'steam', 996, 294, 16);
        setDialogue(world, 'Ivy', 'Hiss! Clouds of warm steam curl around the brass lock as the ice melts away. The door is free!');
        return { sound: 'unlockDoor', announcement: 'The frozen front door lock thawed!' };
      }
      if (used) {
        setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
        return { sound: 'nope', announcement: world.dialogue.text };
      }
      setDialogue(world, 'Ivy', 'Brrr. The lock is frozen solid by the blizzard, and icicles cling to the frame. I mustn’t force it.');
      return { sound: 'nope', announcement: world.dialogue.text };
    }

    // Door is thawed: click walks Ivy out to the dawn porch win scene.
    world.scene = 'porch';
    world.mode = 'win';
    world.won = true;
    world.dialogue = null;
    world.selectedItemId = null;
    return { sound: 'success', announcement: 'Stepped out onto the dawn porch! You won!' };
  }

  // --- Kitchen ---
  if (hotspotId === 'drawer') {
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    if (!f.tookKey) {
      f.tookKey = true;
      addItem(world, 'small_key');
      setDialogue(world, 'Ivy', 'Tucked behind the wooden spoons is a small brass key! Looks like it fits a chest or trunk.');
      return { sound: 'pickup', announcement: 'Picked up Small Key.' };
    }
    setDialogue(world, 'Ivy', 'Just twine, wooden spoons, and spare tea towels left in the drawer.');
    return { sound: 'click', announcement: world.dialogue.text };
  }

  if (hotspotId === 'cupboard') {
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    if (!f.tookOil) {
      f.tookOil = true;
      addItem(world, 'oil_bottle');
      setDialogue(world, 'Ivy', 'Aha! A bottle of clear lamp oil right next to the peppermint tins.');
      return { sound: 'pickup', announcement: 'Picked up Oil Bottle.' };
    }
    setDialogue(world, 'Ivy', 'Rows of spice jars and stoneware mugs, neatly dusted.');
    return { sound: 'click', announcement: world.dialogue.text };
  }

  if (hotspotId === 'barrel') {
    if (!f.barrelCracked) {
      if (used === 'fire_poker') {
        f.barrelCracked = true;
        spawnParticles(world, 'spark', 935, 312, 10);
        setDialogue(world, 'Ivy', 'Crack! One crisp tap with the fire poker shatters the ice crust on the barrel.');
        return { sound: 'iceCrack', announcement: 'Cracked the ice on the water barrel!' };
      }
      if (used) {
        setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
        return { sound: 'nope', announcement: world.dialogue.text };
      }
      setDialogue(world, 'Ivy', 'There is clear water underneath, but a thick disc of ice seals the barrel top.');
      return { sound: 'nope', announcement: world.dialogue.text };
    }

    if (used === 'kettle_empty') {
      replaceItem(world, 'kettle_empty', 'kettle_water');
      setDialogue(world, 'Ivy', 'Glug, glug — I dipped the copper kettle deep and filled it with fresh cold water.');
      return { sound: 'pour', announcement: 'Filled Kettle with water.' };
    }
    if (used === 'kettle_water' || used === 'kettle_boiling') {
      setDialogue(world, 'Ivy', 'The kettle is already full of water.');
      return { sound: 'click', announcement: world.dialogue.text };
    }
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    setDialogue(world, 'Ivy', 'The ice crust is broken! Clear, chilly water gleams inside the oak barrel.');
    return { sound: 'click', announcement: world.dialogue.text };
  }

  if (hotspotId === 'stove') {
    if (!f.stoveLit) {
      if (used === 'matches') {
        f.stoveLit = true;
        spawnParticles(world, 'spark', 272, 372, 12);
        setDialogue(world, 'Ivy', 'Whoosh! The kindling catches right away, and the iron stove begins to radiate cozy heat.');
        return { sound: 'pickup', announcement: 'Lit the kitchen stove!' };
      }
      if (used) {
        setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
        return { sound: 'nope', announcement: world.dialogue.text };
      }
      setDialogue(world, 'Ivy', 'Grandma’s cast-iron stove is packed with dry kindling, just waiting for a match.');
      return { sound: 'click', announcement: world.dialogue.text };
    }

    if (used === 'kettle_water') {
      replaceItem(world, 'kettle_water', 'kettle_boiling');
      spawnParticles(world, 'steam', 272, 276, 12);
      setDialogue(world, 'Ivy', 'It didn’t take long at all — the kettle is singing and steaming! Now to thaw that frozen lock.');
      return { sound: 'whistle', announcement: 'Boiled the kettle on the stove!' };
    }
    if (used === 'kettle_boiling') {
      setDialogue(world, 'Ivy', 'The kettle is already boiling hot — better carry it to the front door!');
      return { sound: 'click', announcement: world.dialogue.text };
    }
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    setDialogue(world, 'Ivy', 'Warm orange embers dance behind the grate. Perfect for boiling water.');
    return { sound: 'click', announcement: world.dialogue.text };
  }

  if (hotspotId === 'hanging_herbs') {
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    setDialogue(world, 'Ivy', 'Bundles of lavender, rosemary, sage, and lemon balm drying from the rafters.');
    return { sound: 'click', announcement: world.dialogue.text };
  }

  if (hotspotId === 'table') {
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    setDialogue(world, 'Ivy', 'A stoneware mortar, crushed juniper berries, and my mug from last evening.');
    return { sound: 'click', announcement: world.dialogue.text };
  }

  if (hotspotId === 'kitchen_window') {
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    setDialogue(world, 'Ivy', 'The storm has mostly blown over — pale morning light is starting to tint the snowdrifts.');
    return { sound: 'click', announcement: world.dialogue.text };
  }

  // --- Bedroom ---
  if (hotspotId === 'oil_lamp') {
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    if (!f.tookLamp) {
      f.tookLamp = true;
      addItem(world, 'oil_lamp_empty');
      setDialogue(world, 'Ivy', "I'll take Grandma's brass oil lamp. It's completely empty, though.");
      return { sound: 'pickup', announcement: 'Picked up Oil Lamp.' };
    }
    return { sound: null, announcement: null };
  }

  if (hotspotId === 'nightstand') {
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    if (!f.tookLamp) {
      f.tookLamp = true;
      addItem(world, 'oil_lamp_empty');
      setDialogue(world, 'Ivy', "Grandma's empty brass oil lamp sits beside her journal. I'll take the lamp!");
      return { sound: 'pickup', announcement: 'Picked up Oil Lamp.' };
    }
    setDialogue(world, 'Ivy', 'A tidy cedar nightstand holding Grandma’s well-worn leather journal.');
    return { sound: 'click', announcement: world.dialogue.text };
  }

  if (hotspotId === 'journal') {
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    f.readJournal = true;
    setDialogue(world, 'Grandma’s Journal', '"When the door freezes, melt the lock with hot water — never force it."');
    return { sound: 'click', announcement: 'Read Grandma’s Journal.' };
  }

  if (hotspotId === 'trunk') {
    if (f.trunkOpen) {
      if (!f.tookKettle) {
        f.tookKettle = true;
        addItem(world, 'kettle_empty');
        setDialogue(world, 'Ivy', 'Nestled inside the quilt-lined trunk is Grandma’s copper kettle!');
        return { sound: 'pickup', announcement: 'Picked up Kettle.' };
      }
      if (used) {
        setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
        return { sound: 'nope', announcement: world.dialogue.text };
      }
      setDialogue(world, 'Ivy', 'Only folded linen and lavender sachets remain in the open trunk.');
      return { sound: 'click', announcement: world.dialogue.text };
    }

    const hasKey = used === 'small_key' || world.inventory.includes('small_key');
    const hasLitLamp = used === 'oil_lamp_lit' || world.inventory.includes('oil_lamp_lit');

    if (!hasKey) {
      setDialogue(world, 'Ivy', 'The heavy wooden trunk is locked tight with a small brass padlock.');
      return { sound: 'nope', announcement: world.dialogue.text };
    }

    if (!hasLitLamp) {
      setDialogue(world, 'Ivy', 'I have the small key, but this corner is far too dark and fiddly to line up the keyhole safely.');
      return { sound: 'nope', announcement: world.dialogue.text };
    }

    f.trunkOpen = true;
    f.tookKettle = true;
    addItem(world, 'kettle_empty');
    spawnParticles(world, 'spark', 390, 380, 10);
    setDialogue(world, 'Ivy', 'By the warm glow of the lamp, the little key turns smoothly! Inside sits Grandma’s copper kettle.');
    return { sound: 'unlockDoor', announcement: 'Unlocked the trunk and picked up the Kettle!' };
  }

  if (hotspotId === 'bed') {
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    setDialogue(world, 'Ivy', 'A plump star-pattern quilt — warm enough to make going back to sleep tempting.');
    return { sound: 'click', announcement: world.dialogue.text };
  }

  if (hotspotId === 'wardrobe') {
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    setDialogue(world, 'Ivy', 'Woolen shawls, winter aprons, and cedar blocks to keep the moths away.');
    return { sound: 'click', announcement: world.dialogue.text };
  }

  if (hotspotId === 'moon_window') {
    if (used) {
      setDialogue(world, 'Ivy', wrongUseMessage(world, hotspotId, used));
      return { sound: 'nope', announcement: world.dialogue.text };
    }
    setDialogue(world, 'Ivy', 'A pale crescent moon hangs above the spruces as the first hints of dawn approach.');
    return { sound: 'click', announcement: world.dialogue.text };
  }

  return { sound: null, announcement: null };
}

export function stepWorld(world, dt) {
  world.time += dt;
  if (world.mode === 'play') {
    world.elapsed += dt;
  }

  // Update floating effect particles.
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'steam') {
      p.vx *= 0.98;
      p.size += dt * 7;
    }
    if (p.life >= p.maxLife) {
      world.particles.splice(i, 1);
    }
  }

  // Walk Ivy horizontally along the floor line toward targetX.
  let arrivedEvent = null;
  if (world.ivy.walking) {
    const dx = world.ivy.targetX - world.ivy.x;
    const step = IVY_SPEED * dt;
    if (Math.abs(dx) <= step) {
      world.ivy.x = world.ivy.targetX;
      world.ivy.walking = false;
      world.ivy.walkPhase = 0;
      if (world.pendingAction) {
        const { hotspotId, itemId } = world.pendingAction;
        world.pendingAction = null;
        arrivedEvent = interactWithHotspot(world, hotspotId, itemId);
      }
    } else {
      world.ivy.facing = dx >= 0 ? 1 : -1;
      world.ivy.x += Math.sign(dx) * step;
      world.ivy.walkPhase += dt * 9.5;
    }
  }

  return arrivedEvent;
}
