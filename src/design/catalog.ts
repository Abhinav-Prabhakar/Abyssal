import type { ComponentDef, MaterialDef, Mission, StorageDef } from './types';

export const MATERIALS: MaterialDef[] = [
  {
    id: 'acrylic', name: 'Acrylic', eGpa: 3.2, yieldMpa: 70, density: 1190,
    frameFactor: 1.1, fabKcrM2: 3.0, matKcrKg: 0.09,
    look: { color: '#cfc4a8', roughness: 0.28, metalness: 0.05, clearcoat: 0.7 },
  },
  {
    id: 'aluminium', name: 'Aluminium', eGpa: 70, yieldMpa: 240, density: 2700,
    frameFactor: 1.25, fabKcrM2: 2.2, matKcrKg: 0.006,
    look: { color: '#a8b0b2', roughness: 0.38, metalness: 0.72, clearcoat: 0.25 },
  },
  {
    id: 'steel', name: 'Steel', eGpa: 200, yieldMpa: 355, density: 7850,
    frameFactor: 1.3, fabKcrM2: 1.6, matKcrKg: 0.003,
    look: { color: '#6d777c', roughness: 0.5, metalness: 0.85, clearcoat: 0.1 },
  },
  {
    id: 'composite', name: 'Composite', eGpa: 40, yieldMpa: 400, density: 1600,
    frameFactor: 1.15, fabKcrM2: 3.5, matKcrKg: 0.045,
    look: { color: '#c9c3b4', roughness: 0.42, metalness: 0.08, clearcoat: 0.55 },
  },
];

export const STORAGE: StorageDef[] = [
  { id: 'lead', name: 'Lead-acid', whKg: 30, whL: 80, kcrKwh: 0.08, usable: 0.8, cRate: 0.2 },
  { id: 'life', name: 'LiFePO₄', whKg: 110, whL: 200, kcrKwh: 0.35, usable: 0.9, cRate: 0.5 },
  { id: 'ion', name: 'Li-ion', whKg: 180, whL: 350, kcrKwh: 0.45, usable: 0.9, cRate: 1.0 },
  { id: 'fuel', name: 'Fuel cell', whKg: 400, whL: 300, kcrKwh: 0.9, usable: 0.95, cRate: 0.1 },
];

export const DENSITIES = { fresh: 1000, brackish: 1012, salt: 1025 } as const;
export const DENSITY_LABEL = { fresh: 'Fresh', brackish: 'Brackish', salt: 'Salt' } as const;

export const MISSIONS: Mission[] = [
  {
    id: 'm-kelp', name: 'Kelp Survey', depth: 30, holdMinutes: 20, crew: 1,
    tags: ['camera'], rangeKm: 6, budgetKcr: 90, density: 'salt',
  },
  {
    id: 'm-wreck', name: 'Wreck Inspection', depth: 120, holdMinutes: 30, crew: 2,
    tags: ['camera', 'sonar'], rangeKm: 25, budgetKcr: 180, density: 'salt',
  },
  {
    id: 'm-vent', name: 'Vent Sampling', depth: 320, holdMinutes: 20, crew: 3,
    tags: ['sampler', 'sonar'], rangeKm: 15, budgetKcr: 320, density: 'salt',
  },
  {
    id: 'm-transect', name: 'Shelf Transect', depth: 150, holdMinutes: 120, crew: 0,
    tags: ['sonar', 'science'], rangeKm: 30, budgetKcr: 180, density: 'salt',
  },
];

const tank = (l: number, pump: number, watts: number): ComponentDef => ({
  id: `tank-${l}`, name: `Main tank · ${l.toLocaleString('en-US')} L`, category: 'tank',
  massKg: 0.05 * l + 6, volumeL: l * 1.06, costKcr: 0.015 * l + 3,
  powerW: watts, station: 0, mount: 'low',
  blurb: 'Shell, valves and diaphragm. Pump included; flooding is free.',
});

const battery = (kwh: number, storage: 'lead' | 'life' | 'ion' | 'fuel'): ComponentDef => {
  const s = STORAGE.find((x) => x.id === storage)!;
  return {
    id: `bat-${storage}-${kwh}`, name: `${s.name} pack · ${kwh} kWh`, category: 'battery',
    massKg: Math.round((kwh * 1000) / s.whKg), volumeL: Math.round((kwh * 1000) / s.whL),
    costKcr: +(kwh * s.kcrKwh).toFixed(2), powerW: 0, peakW: kwh * s.cRate * 1000,
    station: -0.05, mount: 'low',
    blurb: `${s.name}: ${s.usable * 100}% usable, ${s.cRate}C continuous.`,
  };
};

export const CATALOG: ComponentDef[] = [
  // ---------------------------------------------------------------- tanks
  tank(60, 8, 80), tank(140, 15, 150), tank(300, 30, 300),
  tank(500, 40, 400), tank(780, 55, 550), tank(1200, 90, 900),
  { ...tank(1500, 110, 1100), name: 'Main tank · 1,500 L' },
  { ...tank(2000, 140, 1400), name: 'Main tank · 2,000 L' },

  // ------------------------------------------------------------- batteries
  battery(2.4, 'lead'), battery(4.8, 'lead'),
  battery(2, 'life'), battery(5, 'life'), battery(10, 'life'), battery(20, 'life'),
  battery(3, 'ion'), battery(8, 'ion'), battery(15, 'fuel'),

  // ---------------------------------------------------------------- motors
  { id: 'mot-06', name: 'Motor · 0.6 kW', category: 'motor', massKg: 7, volumeL: 8, costKcr: 0.5, powerW: 0, peakKw: 0.9, maxRpm: 2200, station: 0.33, mount: 'low', blurb: 'Small direct-drive thruster motor.' },
  { id: 'mot-12', name: 'Motor · 1.2 kW', category: 'motor', massKg: 11, volumeL: 12, costKcr: 1.1, powerW: 0, peakKw: 1.8, maxRpm: 2500, station: 0.33, mount: 'low', blurb: 'The sensible small-sub motor.' },
  { id: 'mot-25', name: 'Motor · 2.5 kW', category: 'motor', massKg: 21, volumeL: 20, costKcr: 2.3, powerW: 0, peakKw: 3.8, maxRpm: 2000, station: 0.33, mount: 'low', blurb: 'Enough for a 6 m survey boat.' },
  { id: 'mot-50', name: 'Motor · 5.0 kW', category: 'motor', massKg: 38, volumeL: 34, costKcr: 4.5, powerW: 0, peakKw: 7.5, maxRpm: 1800, station: 0.36, mount: 'low', blurb: 'Crewed survey speed, with margin.' },
  { id: 'mot-100', name: 'Motor · 10 kW', category: 'motor', massKg: 73, volumeL: 62, costKcr: 9.0, powerW: 0, peakKw: 15, maxRpm: 1500, station: 0.37, mount: 'low', blurb: 'Heavy work-class propulsion.' },
  { id: 'mot-180', name: 'Motor · 18 kW', category: 'motor', massKg: 129, volumeL: 108, costKcr: 16.0, powerW: 0, peakKw: 27, maxRpm: 1200, station: 0.38, mount: 'low', blurb: 'Deep ROV muscle; thirsty.' },

  // ------------------------------------------------------------ propellers
  { id: 'prop-20', name: 'Prop · 0.20 m · 3 blade', category: 'prop', massKg: 1.0, volumeL: 1, costKcr: 0.25, powerW: 0, diameterM: 0.2, pitchRatio: 0.8, blades: 3, station: 0.47, mount: 'mid', blurb: 'A small prop for a small AUV.' },
  { id: 'prop-28', name: 'Prop · 0.28 m · 3 blade', category: 'prop', massKg: 1.6, volumeL: 2, costKcr: 0.35, powerW: 0, diameterM: 0.28, pitchRatio: 0.8, blades: 3, station: 0.47, mount: 'mid', blurb: 'Quiet, efficient, low thrust.' },
  { id: 'prop-35', name: 'Prop · 0.35 m · 3 blade', category: 'prop', massKg: 2.2, volumeL: 3, costKcr: 0.45, powerW: 0, diameterM: 0.35, pitchRatio: 0.8, blades: 3, station: 0.47, mount: 'mid', blurb: 'The default for a 3–4 m boat.' },
  { id: 'prop-45', name: 'Prop · 0.45 m · 4 blade', category: 'prop', massKg: 3.6, volumeL: 5, costKcr: 0.7, powerW: 0, diameterM: 0.45, pitchRatio: 0.9, blades: 4, station: 0.47, mount: 'mid', blurb: 'More blade area, less cavitation.' },
  { id: 'prop-60', name: 'Prop · 0.60 m · 4 blade', category: 'prop', massKg: 6.8, volumeL: 11, costKcr: 1.2, powerW: 0, diameterM: 0.6, pitchRatio: 1.0, blades: 4, station: 0.47, mount: 'mid', blurb: 'Shrouded work-class prop.' },
  { id: 'prop-90', name: 'Prop · 0.90 m · 5 blade', category: 'prop', massKg: 17, volumeL: 34, costKcr: 3.2, powerW: 0, diameterM: 0.9, pitchRatio: 1.1, blades: 5, station: 0.47, mount: 'mid', blurb: 'Large, slow, quiet.' },

  // ---------------------------------------------------------- life support
  { id: 'ls-1', name: 'Life-support unit · 1', category: 'lifeSupport', massKg: 22, volumeL: 28, costKcr: 3.5, powerW: 240, crew: 1, o2Kg: 2.52, scrubberKg: 3, station: -0.08, mount: 'mid', blurb: '72 h of O₂ and scrubbing for one.' },
  { id: 'ls-2', name: 'Life-support unit · 2', category: 'lifeSupport', massKg: 34, volumeL: 42, costKcr: 5.5, powerW: 330, crew: 2, o2Kg: 5.04, scrubberKg: 6, station: -0.08, mount: 'mid', blurb: '72 h for two; the all-rounder default.' },
  { id: 'ls-4', name: 'Life-support unit · 4', category: 'lifeSupport', massKg: 58, volumeL: 72, costKcr: 9.5, powerW: 510, crew: 4, o2Kg: 10.08, scrubberKg: 12, station: -0.08, mount: 'mid', blurb: '72 h for a survey crew of four.' },
  { id: 'ls-6', name: 'Life-support unit · 6', category: 'lifeSupport', massKg: 82, volumeL: 104, costKcr: 14.0, powerW: 690, crew: 6, o2Kg: 15.12, scrubberKg: 18, station: -0.08, mount: 'mid', blurb: 'The full boat: six souls, three days.' },

  // --------------------------------------------------------------- payload
  { id: 'pay-cam', name: 'Survey camera', category: 'payload', massKg: 6, volumeL: 4, costKcr: 2, powerW: 25, station: 0.44, mount: 'low', tags: ['camera'], blurb: 'Low-light 4K camera in a pressure can.' },
  { id: 'pay-cam4k', name: '4K camera + lights', category: 'payload', massKg: 12, volumeL: 8, costKcr: 6, powerW: 90, station: 0.44, mount: 'low', tags: ['camera', 'light'], blurb: 'Camera and a pair of flood pods.' },
  { id: 'pay-sonar', name: 'Forward sonar', category: 'payload', massKg: 14, volumeL: 10, costKcr: 8, powerW: 60, station: 0.45, mount: 'low', tags: ['sonar'], blurb: 'Obstacle avoidance and ranging.' },
  { id: 'pay-sidescan', name: 'Side-scan sonar', category: 'payload', massKg: 18, volumeL: 12, costKcr: 11, powerW: 80, station: 0.1, mount: 'low', tags: ['sonar'], blurb: 'Two towfish arrays on the flanks.' },
  { id: 'pay-arm', name: 'Manipulator arm', category: 'payload', massKg: 26, volumeL: 18, costKcr: 14, powerW: 120, station: 0.46, mount: 'low', tags: ['sampler'], blurb: 'Five-function arm; needs a pilot.' },
  { id: 'pay-sampler', name: 'Sediment sampler', category: 'payload', massKg: 15, volumeL: 9, costKcr: 6.5, powerW: 40, station: 0.4, mount: 'low', tags: ['sampler'], blurb: 'Coring tube and a rotary carousel.' },
  { id: 'pay-ctd', name: 'CTD probe', category: 'payload', massKg: 5, volumeL: 3, costKcr: 2.5, powerW: 10, station: 0.34, mount: 'low', tags: ['science'], blurb: 'Conductivity, temperature, depth.' },
  { id: 'pay-box', name: 'Science rack', category: 'payload', massKg: 40, volumeL: 60, costKcr: 4, powerW: 0, station: 0.02, mount: 'low', tags: ['science'], blurb: 'A dry rack for whatever you bolt on.' },
  { id: 'pay-drop', name: 'Droppable weight · 25 kg', category: 'payload', massKg: 25, volumeL: 6, costKcr: 0.3, powerW: 0, station: 0.1, mount: 'keel', tags: ['emergency'], blurb: 'One-shot ascent. Cheaper than air at depth.' },
  { id: 'pay-o2', name: 'O₂ bottle · 2.4 kg', category: 'payload', massKg: 5, volumeL: 6, costKcr: 0.8, powerW: 0, station: -0.1, mount: 'mid', tags: ['life'], blurb: 'Adds 2.4 kg of oxygen to the endurance.' },

  // ---------------------------------------------------------- hotel & kit
  { id: 'hot-lights', name: 'Interior + flood lighting', category: 'hotel', massKg: 6, volumeL: 3, costKcr: 1.2, powerW: 40, station: 0.1, mount: 'mid', kind: 'lights', blurb: 'Three flood pods and the cabin lights.' },
  { id: 'hot-elec', name: 'Navigation & displays', category: 'hotel', massKg: 9, volumeL: 5, costKcr: 6, powerW: 90, station: 0.15, mount: 'mid', kind: 'electronics', blurb: 'Sonar, nav, radios and the glass cockpit.' },
  { id: 'hot-comp', name: 'Air compressor', category: 'hotel', massKg: 12, volumeL: 8, costKcr: 3, powerW: 300, station: 0.2, mount: 'low', kind: 'compressor', blurb: 'Recharges the air bank while surfaced.' },
  { id: 'hot-air', name: 'Air reservoir · 25 L', category: 'hotel', massKg: 40, volumeL: 25, costKcr: 5, powerW: 0, station: -0.2, mount: 'low', kind: 'air', blurb: '5,000 free litres. A 30 m boat, not a 120 m one.' },
  { id: 'hot-air-75', name: 'Air reservoir · 75 L', category: 'hotel', massKg: 90, volumeL: 75, costKcr: 12, powerW: 0, station: -0.2, mount: 'low', kind: 'air', blurb: '15,000 free litres. Covers a deep blow.' },
  { id: 'hot-air-120', name: 'Air reservoir · 120 L', category: 'hotel', massKg: 140, volumeL: 118, costKcr: 18, powerW: 0, station: -0.2, mount: 'low', kind: 'air', blurb: 'A full 120 m blow with margin.' },
  { id: 'hot-beacon', name: 'Acoustic beacon', category: 'hotel', massKg: 2, volumeL: 1.5, costKcr: 1.5, powerW: 5, station: -0.3, mount: 'deck', kind: 'beacon', blurb: 'Pings for 30 days if you lose her.' },
  { id: 'hot-heater', name: 'Cabin heater', category: 'hotel', massKg: 5, volumeL: 4, costKcr: 1.4, powerW: 60, station: 0, mount: 'mid', kind: 'heater', blurb: 'For long holds in cold water.' },
  { id: 'fit-sail', name: 'Sail + bridge hatch', category: 'fitting', massKg: 14, volumeL: 30, costKcr: 3, powerW: 0, station: 0.08, mount: 'deck', blurb: 'Access, a window and somewhere to stand.' },
  { id: 'fit-view', name: 'Viewport · 120 mm', category: 'fitting', massKg: 5, volumeL: 1, costKcr: 1.8, powerW: 0, station: 0.42, mount: 'mid', blurb: 'A conical acrylic window.' },
  { id: 'fit-skid', name: 'Landing skids', category: 'fitting', massKg: 18, volumeL: 12, costKcr: 2.2, powerW: 0, station: 0, mount: 'keel', blurb: 'Lets her sit on the bottom without damage.' },
  { id: 'fit-thruster', name: 'Bow thruster · 0.8 kW', category: 'fitting', massKg: 9, volumeL: 7, costKcr: 2.4, powerW: 800, station: 0.42, mount: 'low', blurb: 'Sideways authority in a tight berth.' },
  { id: 'fit-snorkel', name: 'Snorkel mast', category: 'fitting', massKg: 7, volumeL: 6, costKcr: 1, powerW: 0, station: 0.1, mount: 'deck', blurb: 'Diesel air while awash. Not for deep work.' },

  // ------------------------------------------------------------ trim lead
  { id: 'trim-5', name: 'Lead slug · 5 kg', category: 'trim', massKg: 5, volumeL: 0.45, costKcr: 0.01, powerW: 0, mount: 'keel', blurb: 'The cheapest way to move a centre of gravity.' },
  { id: 'trim-10', name: 'Lead slug · 10 kg', category: 'trim', massKg: 10, volumeL: 0.9, costKcr: 0.02, powerW: 0, mount: 'keel', blurb: 'The cheapest way to move a centre of gravity.' },
  { id: 'trim-25', name: 'Lead block · 25 kg', category: 'trim', massKg: 25, volumeL: 2.2, costKcr: 0.05, powerW: 0, mount: 'keel', blurb: 'The cheapest way to move a centre of gravity.' },
  { id: 'trim-50', name: 'Lead block · 50 kg', category: 'trim', massKg: 50, volumeL: 4.4, costKcr: 0.1, powerW: 0, mount: 'keel', blurb: 'The cheapest way to move a centre of gravity.' },
];

export const BY_ID = new Map(CATALOG.map((c) => [c.id, c]));
export const byCategory = (category: ComponentDef['category']) =>
  CATALOG.filter((c) => c.category === category);

export const MISSION_BY_ID = new Map(MISSIONS.map((m) => [m.id, m]));

export function tankDef(volumeL: number): ComponentDef {
  return {
    id: `tank-${Math.round(volumeL)}`, name: `Main tank · ${Math.round(volumeL).toLocaleString('en-US')} L`,
    category: 'tank', massKg: 0.05 * volumeL + 6, volumeL: volumeL * 1.06,
    costKcr: 0.015 * volumeL + 3,
    powerW: Math.round(7 + volumeL * 0.65), station: 0, mount: 'low',
    blurb: 'Shell, valves and diaphragm. Pump included; flooding is free.',
  };
}

export function motorDef(id: string) {
  return BY_ID.get(id) ?? BY_ID.get('mot-12')!;
}
export function propDef(id: string) {
  return BY_ID.get(id) ?? BY_ID.get('prop-35')!;
}
