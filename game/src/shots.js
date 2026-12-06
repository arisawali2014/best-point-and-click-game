// Deterministic shot staging for ?shot=start|play|mid|end&seed=1.
import { createRng } from './random.js';
import { resetWorld } from './world.js';

export function stageShot(name, world, seed = 1) {
  resetWorld(world, seed);
  const rng = createRng(seed);
  world.time = 1.8 + rng.next() * 0.4;

  if (name === 'start') {
    world.mode = 'title';
    world.scene = 'hearth';
    world.ivy.x = 520;
    world.ivy.targetX = 520;
    world.ivy.facing = 1;
    return world;
  }

  if (name === 'play') {
    world.mode = 'play';
    world.scene = 'hearth';
    world.ivy.x = 610;
    world.ivy.targetX = 610;
    world.ivy.facing = 1;
    world.flags.tookMatches = true;
    world.flags.tookKey = true;
    world.inventory = ['matches', 'small_key'];
    world.dialogue = {
      speaker: 'Ivy',
      text: 'Brrr. The lock is frozen solid. Think, Ivy — what would Grandma do?',
      italic: false,
    };
    world.glowingHotspots = ['fireplace', 'front_door', 'mantel'];
    return world;
  }

  if (name === 'mid') {
    world.mode = 'play';
    world.scene = 'kitchen';
    world.ivy.x = 460;
    world.ivy.targetX = 460;
    world.ivy.facing = -1;
    world.flags.tookMatches = true;
    world.flags.tookKey = true;
    world.flags.tookLamp = true;
    world.flags.tookOil = true;
    world.flags.stoveLit = true;
    world.inventory = ['matches', 'small_key', 'oil_lamp_lit'];
    world.dialogue = {
      speaker: 'Ivy',
      text: 'The stove is blazing nicely! Now I just need a kettle to boil water.',
      italic: false,
    };
    world.glowingHotspots = ['stove', 'barrel', 'drawer'];
    return world;
  }

  if (name === 'end') {
    world.mode = 'win';
    world.scene = 'porch';
    world.flags.doorThawed = true;
    world.won = true;
    world.elapsed = 194;
    world.clicks = 24;
    world.dialogue = null;
    world.glowingHotspots = [];
    return world;
  }

  return world;
}
