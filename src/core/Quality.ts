import type { QualitySettings, QualityTierName } from './contracts';

const TIERS: Record<QualityTierName, Omit<QualitySettings, 'tier' | 'renderScale'>> = {
  cinematic: {
    pixelRatio: 1.5,
    lifeDistance: 180,
    scatterDistance: 200,
    maxParticles: 32000,
    godRays: true,
    bloom: true,
    bloomMips: 5,
    shadows: true,
    shadowSize: 2048,
    caustics: true,
    volumetricLights: true,
  },
  high: {
    pixelRatio: 1.0,
    lifeDistance: 130,
    scatterDistance: 160,
    maxParticles: 24000,
    godRays: true,
    bloom: true,
    bloomMips: 5,
    shadows: true,
    shadowSize: 2048,
    caustics: true,
    volumetricLights: true,
  },
  balanced: {
    pixelRatio: 0.9,
    lifeDistance: 105,
    scatterDistance: 130,
    maxParticles: 16000,
    godRays: false,
    bloom: true,
    bloomMips: 4,
    shadows: true,
    shadowSize: 1536,
    caustics: true,
    volumetricLights: false,
  },
  battery: {
    pixelRatio: 0.8,
    lifeDistance: 80,
    scatterDistance: 100,
    maxParticles: 9000,
    godRays: false,
    bloom: true,
    bloomMips: 3,
    shadows: false,
    shadowSize: 1024,
    caustics: false,
    volumetricLights: false,
  },
};

export function makeQuality(tier: QualityTierName, renderScale = 1): QualitySettings {
  return { tier, renderScale, ...TIERS[tier] };
}

/**
 * Adaptive resolution: fast to drop, slow to raise. Watches a rolling frame
 * time and only touches resolution, keeping visual settings stable.
 */
export class QualityController {
  settings: QualitySettings;
  private frameTimes: number[] = [];
  private goodFrames = 0;
  private badFrames = 0;
  private warmup = 120;
  private locked = false;
  onChange: ((q: QualitySettings) => void) | null = null;

  constructor(tier: QualityTierName = 'high') {
    this.settings = makeQuality(tier);
  }

  setTier(tier: QualityTierName) {
    const scale = this.settings.renderScale;
    this.settings = { ...makeQuality(tier), renderScale: scale };
    this.onChange?.(this.settings);
  }

  setRenderScale(scale: number) {
    this.settings.renderScale = Math.min(1.0, Math.max(0.6, scale));
    this.onChange?.(this.settings);
  }

  lock() {
    this.locked = true;
  }

  sample(dtMs: number) {
    if (this.locked) return;
    // Ignore tab-hidden / compositor stalls: they are not GPU cost.
    if (dtMs > 80) {
      this.frameTimes.length = 0;
      this.badFrames = 0;
      this.goodFrames = 0;
      return;
    }
    // Model load and first-use shader compiles produce one-off spikes that
    // would otherwise drag the whole session down to a soft resolution.
    if (this.warmup > 0) {
      this.warmup--;
      return;
    }
    this.frameTimes.push(dtMs);
    if (this.frameTimes.length > 120) this.frameTimes.shift();
    if (this.frameTimes.length < 90) return;
    const sorted = [...this.frameTimes].sort((a, b) => a - b);
    const p95 = sorted[Math.floor(sorted.length * 0.95)];
    const mean = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;

    // Browser vsync jitters by a frame now and then; judge on sustained
    // average with a loose tail check so a single long frame does not cost
    // 15% of the internal resolution. The bad threshold sits just under 60:
    // a mean of 17 ms is already a visible dropout.
    if (mean > 17.0 || p95 > 20.5) {
      this.badFrames += 1;
      this.goodFrames = 0;
    } else if (mean < 15.9 && p95 < 18.0) {
      this.goodFrames += 1;
      this.badFrames = 0;
    } else {
      this.goodFrames = 0;
      this.badFrames = 0;
    }

    if (this.badFrames > 30 && this.settings.renderScale > 0.6) {
      this.setRenderScale(this.settings.renderScale - 0.04);
      this.badFrames = 0;
      this.frameTimes.length = 0;
    } else if (this.goodFrames > 300 && this.settings.renderScale < 1.0) {
      this.setRenderScale(this.settings.renderScale + 0.02);
      this.goodFrames = 0;
      this.frameTimes.length = 0;
    }
  }
}
