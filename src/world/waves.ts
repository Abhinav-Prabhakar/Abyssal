// CPU mirror of the 7 Gerstner waves used by the ocean shader. Kept in sync
// manually; only used for buoyancy, bobbing and spray triggers.
export const WAVES: Array<[number, number, number, number]> = [
  [0.18, 96.0, 0.72, 0.42],
  [0.62, 58.0, 0.48, 0.45],
  [-0.34, 37.0, 0.33, 0.5],
  [1.05, 24.0, 0.22, 0.54],
  [-0.82, 15.5, 0.14, 0.58],
  [0.35, 9.4, 0.075, 0.6],
  [-1.3, 5.8, 0.04, 0.62],
];

export function waveHeight(x: number, z: number, time: number, seaState = 1): number {
  let h = 0;
  for (let i = 0; i < WAVES.length; i++) {
    const [angle, wavelength, amplitude] = WAVES[i];
    const k = (Math.PI * 2) / wavelength;
    const c = Math.sqrt(9.81 / k);
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    const phase = k * (dx * x + dz * z) - c * k * time + i * 0.73;
    h += amplitude * seaState * Math.sin(phase);
  }
  return h;
}

export function waveSlope(x: number, z: number, time: number, seaState = 1): [number, number] {
  const e = 0.6;
  const h = waveHeight(x, z, time, seaState);
  return [
    (waveHeight(x + e, z, time, seaState) - h) / e,
    (waveHeight(x, z + e, time, seaState) - h) / e,
  ];
}
