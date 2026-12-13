import type { Design } from './types';
import type { Analysis } from './analysis';
import { clampDesign } from './defaults';

const ORIGIN = 'https://abhinav-prabhakar.github.io/Abyssal';

/* ------------------------------------------------------------------- codec */

function bytesToB64Url(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64UrlToBytes(s: string): Uint8Array {
  const pad = s.length % 4 ? '='.repeat(4 - (s.length % 4)) : '';
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deflate(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as unknown as BlobPart]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function inflate(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as unknown as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function encodeDesign(d: Design): Promise<string> {
  const json = JSON.stringify(d);
  const bytes = new TextEncoder().encode(json);
  if (typeof CompressionStream === 'undefined') {
    return `u${bytesToB64Url(bytes)}`;
  }
  const packed = await deflate(bytes);
  return `z${bytesToB64Url(packed)}`;
}

export async function decodeDesign(payload: string): Promise<Design | null> {
  try {
    const mode = payload[0];
    const bytes = b64UrlToBytes(payload.slice(1));
    const raw = mode === 'z' && typeof DecompressionStream !== 'undefined'
      ? await inflate(bytes)
      : bytes;
    const json = new TextDecoder().decode(raw);
    const parsed = JSON.parse(json) as Design;
    if (!parsed || parsed.v !== 1) return null;
    return clampDesign(parsed);
  } catch {
    return null;
  }
}

export function shareLink(payload: string, origin = ORIGIN): string {
  return `${origin.replace(/\/$/, '')}/#/d/${payload}`;
}

/* ---------------------------------------------------------------- the card */

const CARD_W = 1600;
const CARD_H = 1000;
const SCALE = 2;

interface Palette {
  ink: string;
  bone: string;
  dim: string;
  rule: string;
  signal: string;
  good: string;
  bad: string;
}

const P: Palette = {
  ink: '#090d0e',
  bone: '#e9e4d7',
  dim: '#999b91',
  rule: 'rgba(233,228,215,0.16)',
  signal: '#d9a441',
  good: '#7fb58a',
  bad: '#c05b45',
};

function hairline(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color = P.rule) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function mono(ctx: CanvasRenderingContext2D, size: number, weight = 500, color = P.dim) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "JetBrains Mono Variable", "SFMono-Regular", Menlo, monospace`;
  ctx.textBaseline = 'alphabetic';
}

function sans(ctx: CanvasRenderingContext2D, size: number, weight = 400, color = P.bone) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Instrument Sans Variable", "Helvetica Neue", Arial, sans-serif`;
}

function serif(ctx: CanvasRenderingContext2D, size: number, color = P.bone) {
  ctx.fillStyle = color;
  ctx.font = `400 ${size}px "Instrument Serif", Georgia, serif`;
}

function upper(text: string, max = 34): string {
  const t = text.trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

function drawSide(
  ctx: CanvasRenderingContext2D,
  a: Analysis,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const hull = a.hull;
  const L = hull.length;
  const D = hull.diameter;
  const stations = hull.stations;
  const sx = w / L;
  const sy = Math.min(h * 0.56 / D, sx * 0.9);
  const cy = y + h * 0.52;
  const px = (s: number) => x + s * w;
  const py = (v: number) => cy - (v - D / 2) * sy;

  ctx.save();
  // underwater wash
  const wl = py(a.mass.waterline.draft);
  const grad = ctx.createLinearGradient(0, wl, 0, py(-D * 0.05));
  grad.addColorStop(0, 'rgba(61, 111, 111, 0.30)');
  grad.addColorStop(1, 'rgba(31, 63, 66, 0.06)');
  ctx.fillStyle = grad;
  ctx.fillRect(x - 8, wl, w + 16, Math.max(0, py(-D * 0.05) - wl));

  // hull silhouette
  ctx.beginPath();
  stations.forEach((st, i) => {
    const X = px(st.s);
    const Y = py(D / 2 + st.a);
    if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
  });
  for (let i = stations.length - 1; i >= 0; i--) {
    const st = stations[i]!;
    ctx.lineTo(px(st.s), py(D / 2 - st.a));
  }
  ctx.closePath();
  const hullGrad = ctx.createLinearGradient(0, y, 0, y + h);
  hullGrad.addColorStop(0, 'rgba(233,228,215,0.96)');
  hullGrad.addColorStop(0.6, 'rgba(210,205,192,0.9)');
  hullGrad.addColorStop(1, 'rgba(120,133,129,0.55)');
  ctx.fillStyle = hullGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(9,13,14,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // waterline
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = 'rgba(217,164,65,0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 16, wl);
  ctx.lineTo(x + w + 16, wl);
  ctx.stroke();
  ctx.setLineDash([]);

  // sail
  if (a.design.crew.count > 0) {
    const sailW = w * 0.16;
    const sailH = D * 0.5 * sy;
    const sailX = px(0.58);
    ctx.fillStyle = 'rgba(226,220,207,0.95)';
    ctx.strokeStyle = 'rgba(9,13,14,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(sailX - sailW / 2, py(D / 2 + 0.06 * D) - sailH, sailW, sailH, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(26,37,38,0.85)';
    ctx.beginPath();
    ctx.roundRect(sailX - sailW * 0.32, py(D / 2 + 0.06 * D) - sailH * 0.66, sailW * 0.64, sailH * 0.18, 4);
    ctx.fill();
  }

  // fins + prop
  ctx.fillStyle = 'rgba(200,195,182,0.9)';
  ctx.strokeStyle = 'rgba(9,13,14,0.5)';
  ctx.beginPath();
  ctx.moveTo(px(0.83), py(D * 0.52));
  ctx.lineTo(px(0.94), py(D * 0.72));
  ctx.lineTo(px(0.94), py(D * 0.55));
  ctx.lineTo(px(0.86), py(D * 0.48));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(px(0.83), py(D * 0.48));
  ctx.lineTo(px(0.94), py(D * 0.28));
  ctx.lineTo(px(0.94), py(D * 0.45));
  ctx.lineTo(px(0.86), py(D * 0.52));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ballast tanks and internals
  a.design.ballast.tanks.forEach((t) => {
    const tw = w * 0.15;
    const tx = px(0.5 + t.station) - tw / 2;
    const th = h * 0.16;
    const ty = py(D * 0.31) - th / 2;
    ctx.strokeStyle = 'rgba(9,13,14,0.34)';
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(tx, ty, tw, th);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(47,100,110,0.42)';
    ctx.fillRect(tx, ty + th * (1 - t.fill), tw, th * t.fill);
    mono(ctx, 11, 400, 'rgba(9,13,14,0.55)');
    ctx.fillText(`${Math.round(t.volumeL)} L`, tx + 4, ty - 5);
  });

  // CG / CB
  const cgX = px(0.5 + a.mass.cgX / L);
  const cbX = px(0.5 + a.mass.cbX / L);
  const cgY = py(a.mass.cgY);
  const cbY = py(a.mass.cbY);
  const marker = (X: number, Y: number, label: string, color: string, up: boolean) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(X, Y, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(X - 11, Y); ctx.lineTo(X + 11, Y);
    ctx.moveTo(X, Y - 11); ctx.lineTo(X, Y + 11);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(X, Y, 2.5, 0, Math.PI * 2);
    ctx.fill();
    mono(ctx, 12, 600, color);
    ctx.fillText(label, X + 12, Y + (up ? -5 : 14));
  };
  // righting arrow from CG towards CB
  ctx.strokeStyle = 'rgba(127,181,138,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cgX, cgY - 8);
  ctx.lineTo(cgX, cbY + 8);
  ctx.stroke();
  if (Math.abs(cbY - cgY) > 10) {
    const dir = cbY < cgY ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(cgX, cbY + 8);
    ctx.lineTo(cgX - 4, cbY + 8 + 7 * dir);
    ctx.lineTo(cgX + 4, cbY + 8 + 7 * dir);
    ctx.closePath();
    ctx.fillStyle = 'rgba(127,181,138,0.8)';
    ctx.fill();
  }
  marker(cgX, cgY, 'CG', P.bad, true);
  marker(cbX, cbY, 'CB', P.good, false);

  // baseline + length dimension
  const base = y + h - 34;
  hairline(ctx, x, base, x + w, base, 'rgba(233,228,215,0.32)');
  hairline(ctx, x, base - 7, x, base + 7);
  hairline(ctx, x + w, base - 7, x + w, base + 7);
  mono(ctx, 12, 500, P.dim);
  ctx.textAlign = 'center';
  ctx.fillText(`${L.toFixed(2)} m`, x + w / 2, base - 10);
  ctx.textAlign = 'left';

  mono(ctx, 11, 400, 'rgba(153,155,145,0.7)');
  ctx.fillText('SIDE ELEVATION · 1:1', x, y + 12);

  ctx.restore();
}

function stat(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number,
  label: string, value: string, note?: string,
) {
  mono(ctx, 11, 500, 'rgba(153,155,145,0.86)');
  ctx.fillText(label.toUpperCase(), x, y);
  sans(ctx, 27, 500, P.bone);
  ctx.fillText(value, x, y + 30);
  if (note) {
    mono(ctx, 10, 400, 'rgba(153,155,145,0.62)');
    ctx.fillText(note, x, y + 46);
  }
  hairline(ctx, x, y + 22, x + w, y + 22, 'rgba(233,228,215,0.10)');
}

export async function renderCard(a: Analysis): Promise<HTMLCanvasElement> {
  try { await document.fonts.ready; } catch { /* fonts optional */ }
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W * SCALE;
  canvas.height = CARD_H * SCALE;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(SCALE, SCALE);

  // ground
  ctx.fillStyle = P.ink;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  const glow = ctx.createRadialGradient(CARD_W * 0.28, CARD_H * 0.55, 0, CARD_W * 0.28, CARD_H * 0.55, 780);
  glow.addColorStop(0, 'rgba(47, 81, 79, 0.28)');
  glow.addColorStop(0.55, 'rgba(27, 48, 48, 0.10)');
  glow.addColorStop(1, 'rgba(9, 13, 14, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // grid
  ctx.strokeStyle = 'rgba(233,228,215,0.035)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= CARD_W; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CARD_H); ctx.stroke();
  }
  for (let y = 0; y <= CARD_H; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CARD_W, y); ctx.stroke();
  }

  // top rule
  ctx.fillStyle = P.signal;
  ctx.fillRect(72, 64, 54, 3);
  mono(ctx, 12, 600, P.bone);
  ctx.fillText('ABYSSAL', 72, 100);
  mono(ctx, 10, 500, P.dim);
  ctx.fillText('THE YARD · DESIGN CARD', 160, 100);
  ctx.textAlign = 'right';
  mono(ctx, 10, 500, P.dim);
  ctx.fillText(`NO. ${a.design.hullNumber}`, CARD_W - 72, 100);
  ctx.textAlign = 'left';
  hairline(ctx, 72, 122, CARD_W - 72, 122, 'rgba(233,228,215,0.2)');

  // title
  const name = upper(a.design.name, 30);
  serif(ctx, 92, P.bone);
  ctx.fillText(name, 68, 232);
  mono(ctx, 12, 500, P.signal);
  ctx.fillText(`${a.mission.name.toUpperCase()} · ${Math.round(a.design.water.targetDepth)} M · ${a.design.crew.count} CREW · ${a.design.water.density.toUpperCase()} WATER`, 72, 268);
  hairline(ctx, 72, 300, CARD_W - 72, 300, 'rgba(233,228,215,0.2)');

  // side drawing
  drawSide(ctx, a, 72, 324, 900, 380);
  hairline(ctx, 72, 742, 972, 742, 'rgba(233,228,215,0.2)');

  // stats
  const x0 = 1048;
  const col2 = 1300;
  stat(ctx, x0, 336, 230, 'Displacement', `${Math.round(a.mass.displacedKg).toLocaleString('en-US')} kg`, `${a.mass.displacedVolume.toFixed(2)} m³ envelope`);
  stat(ctx, col2, 336, 200, 'Dry mass', `${Math.round(a.mass.dryMassKg).toLocaleString('en-US')} kg`, `${Math.round(a.mass.dryCostKcr)} kcr`);
  stat(ctx, x0, 420, 230, 'Reserve', `${a.mass.netEmptyKg >= 0 ? '+' : ''}${Math.round(a.mass.netEmptyKg)} kg`, 'blown tanks');
  stat(ctx, col2, 420, 200, 'BG / GM', `${(a.mass.bg * 100).toFixed(0)} / ${(a.mass.waterline.gm * 100).toFixed(0)} cm`, 'submerged / surfaced');
  stat(ctx, x0, 504, 230, 'Depth rating', `${Math.round(a.strength.maxDepth)} m`, `SI ${Math.round(a.strength.si)} · ${a.strength.word.toLowerCase()}`);
  stat(ctx, col2, 504, 200, 'Endurance', `${a.power.enduranceH.toFixed(1)} h`, `${a.power.rangeKm.toFixed(0)} km at cruise`);
  stat(ctx, x0, 588, 230, 'Speed', `${a.power.topSpeedKn.toFixed(1)} kn`, `cruise ${a.power.cruiseKn.toFixed(1)} kn`);
  stat(ctx, col2, 588, 200, 'Waterline', `${(a.mass.waterline.draft * 100).toFixed(0)} cm`, `AW ${a.mass.waterline.waterplaneArea.toFixed(1)} m²`);

  // score
  hairline(ctx, 1048, 690, 1528, 690, 'rgba(233,228,215,0.2)');
  mono(ctx, 10, 500, P.dim);
  ctx.fillText('WILL IT DIVE / SURFACE / STAY STABLE', 1048, 718);
  const bars: Array<[string, number]> = [
    ['DIVE', a.score.dive], ['SURFACE', a.score.surface], ['STABLE', a.score.stability],
  ];
  bars.forEach(([label, v], i) => {
    const bx = 1048 + i * 162;
    mono(ctx, 10, 600, v >= 75 ? P.good : v >= 50 ? P.signal : P.bad);
    ctx.fillText(label, bx, 748);
    sans(ctx, 30, 500, P.bone);
    ctx.fillText(String(v), bx + 58, 750);
    ctx.fillStyle = 'rgba(233,228,215,0.12)';
    ctx.fillRect(bx, 760, 132, 3);
    ctx.fillStyle = v >= 75 ? P.good : v >= 50 ? P.signal : P.bad;
    ctx.fillRect(bx, 760, 132 * (v / 100), 3);
  });

  // verdict + issue
  const verdict = a.score.verdict === 'pass' ? 'CLEARED TO DIVE' : a.score.verdict === 'marginal' ? 'CONDITIONAL' : 'NOT CLEARED';
  const vcolor = a.score.verdict === 'pass' ? P.good : a.score.verdict === 'marginal' ? P.signal : P.bad;
  ctx.strokeStyle = vcolor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(1048, 796, 480, 58, 2);
  ctx.stroke();
  mono(ctx, 11, 600, vcolor);
  ctx.fillText(verdict, 1064, 820);
  mono(ctx, 10, 400, P.dim);
  ctx.fillText(upper(a.issues[0]?.title ?? 'All checks clear · no outstanding issues', 56), 1064, 840);

  // footer
  hairline(ctx, 72, 892, CARD_W - 72, 892, 'rgba(233,228,215,0.2)');
  mono(ctx, 10, 500, P.dim);
  ctx.fillText(`${a.design.hull.form.toUpperCase()} · ${a.design.hull.length.toFixed(2)} × ${a.design.hull.diameter.toFixed(2)} M · ${a.design.material.id.toUpperCase()} ${a.design.material.thickness} MM`, 72, 924);
  ctx.textAlign = 'right';
  ctx.fillText('ABHINAV-PRABHAKAR.GITHUB.IO/ABYSSAL', CARD_W - 72, 924);
  ctx.textAlign = 'left';
  mono(ctx, 9, 400, 'rgba(153,155,145,0.55)');
  ctx.fillText('DRAWINGS AND MASSES ARE COMPUTED FROM THE STATION TABLE. NOT A CERTIFIED NAVAL ARCHITECTURE PRODUCT.', 72, 948);

  return canvas;
}

export function downloadCanvas(canvas: HTMLCanvasElement, filename: string) {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const aEl = document.createElement('a');
    aEl.href = url;
    aEl.download = filename;
    document.body.appendChild(aEl);
    aEl.click();
    aEl.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, 'image/png');
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
