// Shared constants, layout geometry, and warm color palette for Ember & Ivy.

export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;
export const FIXED_DT = 1 / 60;

export const IVY_SPEED = 290;
export const IVY_FLOOR_Y = 528;

export const INVENTORY_Y = 604;
export const INVENTORY_H = 116;

export const DIALOGUE_RECT = { x: 140, y: 496, w: 1000, h: 98 };
export const MUTE_RECT = { x: 1216, y: 18, w: 44, h: 44 };
export const PLAY_AGAIN_RECT = { x: 680, y: 524, w: 240, h: 54 };

export const STORAGE_KEY = 'ember_ivy_cabin_v1';

export const PALETTE = {
  bgDark: '#120d0a',
  woodDeep: '#2b1b12',
  woodMid: '#4c2e1c',
  woodWarm: '#6e4529',
  woodLight: '#92613b',
  plasterWarm: '#563c2c',
  hearthGlow: '#ff9b3d',
  hearthCore: '#ffe6a3',
  emberRed: '#d9572b',
  ivyCoat: '#b8352d',
  ivyCoatShadow: '#84201b',
  ivyScarf: '#4b7e53',
  ivyScarfLight: '#6ca06f',
  ivyHair: '#5a3122',
  ivySkin: '#f1c7a6',
  misoOrange: '#d87e38',
  misoStripe: '#9c4e1c',
  misoCream: '#f7e6cf',
  brass: '#d8ad56',
  brassBright: '#f5d27d',
  frostLight: '#dceef8',
  frostMid: '#9ac4de',
  nightSkyTop: '#0d192c',
  nightSkyBot: '#213954',
  dawnTop: '#2c2f59',
  dawnMid: '#c46c72',
  dawnLow: '#f6bd78',
  parchment: '#f5e8cf',
  uiPanel: 'rgba(26, 17, 12, 0.92)',
  uiBorder: '#c99c52',
  uiText: '#faefd9',
  uiMuted: '#ceb897',
};
