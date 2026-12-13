export interface Landmark {
  id: string;
  name: string;
  x: number;
  z: number;
  depth: number;
  radius: number;
  kind: 'kelp' | 'reef' | 'wreck' | 'plain' | 'vent' | 'trench' | 'surface';
  blurb: string;
}

/** Authored anchors for the whole expedition. Terrain honours these depths. */
export const LANDMARKS: Record<string, Landmark> = {
  spawn: {
    id: 'spawn',
    name: 'Kelp Bay',
    x: 0,
    z: -60,
    depth: 0,
    radius: 260,
    kind: 'surface',
    blurb: 'Sheltered water. Dawn departure.',
  },
  kelp: {
    id: 'kelp',
    name: 'The Kelp Cathedral',
    x: -120,
    z: 90,
    depth: 30,
    radius: 130,
    kind: 'kelp',
    blurb: 'Sixty-foot stipes, light in shafts.',
  },
  reef: {
    id: 'reef',
    name: 'Coral Terrace',
    x: 210,
    z: -160,
    depth: 48,
    radius: 140,
    kind: 'reef',
    blurb: 'Fossil reef ridges under a strong set.',
  },
  wreck: {
    id: 'wreck',
    name: 'The Verglas',
    x: -290,
    z: 330,
    depth: 205,
    radius: 90,
    kind: 'wreck',
    blurb: 'A 1927 freighter, broken amidships.',
  },
  plain: {
    id: 'plain',
    name: 'Abyssal Plain',
    x: 40,
    z: 260,
    depth: 320,
    radius: 320,
    kind: 'plain',
    blurb: 'Flat, cold, tracked by whales.',
  },
  whales: {
    id: 'whales',
    name: 'The Choir',
    x: -40,
    z: 480,
    depth: 245,
    radius: 120,
    kind: 'plain',
    blurb: 'A humpback road along a current-swept ridge.',
  },
  vents: {
    id: 'vents',
    name: 'Erebus Vent Field',
    x: 420,
    z: 260,
    depth: 420,
    radius: 95,
    kind: 'vent',
    blurb: 'Fourteen black smokers on the trench shoulder.',
  },
  trench: {
    id: 'trench',
    name: 'Erebus Trench',
    x: 610,
    z: 520,
    depth: 620,
    radius: 150,
    kind: 'trench',
    blurb: 'A narrow cut in the shelf, near-black.',
  },
  whalefall: {
    id: 'whalefall',
    name: 'The Fall',
    x: -70,
    z: 300,
    depth: 286,
    radius: 35,
    kind: 'plain',
    blurb: 'A whale carcass and its quiet congregation.',
  },
};

export const SPAWN = { x: 0, y: 0.4, z: -60, heading: 24 };

export function nearestLandmark(x: number, z: number): Landmark {
  let best = LANDMARKS.spawn;
  let bestD = Infinity;
  for (const l of Object.values(LANDMARKS)) {
    const d = Math.hypot(l.x - x, l.z - z);
    if (d < bestD) {
      bestD = d;
      best = l;
    }
  }
  return best;
}

export interface LandmarkPlacement {
  landmark: Landmark;
  groundY: number;
}
