import type { Me } from './types';

/** Built-in mannequin used until you upload a photo of yourself. */
export const STANDIN: Me = {
  image: '/standin.svg',
  width: 600,
  height: 1500,
  points: {
    headL: { x: 246, y: 140 },
    headR: { x: 354, y: 140 },
    shoulderL: { x: 190, y: 292 },
    shoulderR: { x: 410, y: 292 },
    waistL: { x: 220, y: 700 },
    waistR: { x: 380, y: 700 },
    ankleL: { x: 228, y: 1372 },
    ankleR: { x: 372, y: 1372 },
  },
};
