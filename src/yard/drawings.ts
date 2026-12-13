import type { Analysis } from '../design/analysis';
import type { Design } from '../design/types';

const fmt = (n: number, d = 0) => n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });

function path(points: Array<[number, number]>, close = true): string {
  if (!points.length) return '';
  return `${points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')}${close ? ' Z' : ''}`;
}

function superellipse(a: number, b: number, p: number, n = 72): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const s = Math.sin(t);
    const c = Math.cos(t);
    out.push([
      b * Math.sign(c) * Math.pow(Math.abs(c), 2 / p),
      a * Math.sign(s) * Math.pow(Math.abs(s), 2 / p),
    ]);
  }
  return out;
}

function safeId(s: string): string {
  return s.replace(/[^a-z0-9-]/gi, '');
}

function infoRow(x: number, y: number, label: string, value: string, note = ''): string {
  return `<g>
    <text x="${x}" y="${y}" class="dwg-label">${label}</text>
    <text x="${x}" y="${y + 20}" class="dwg-value">${value}</text>
    ${note ? `<text x="${x}" y="${y + 36}" class="dwg-note">${note}</text>` : ''}
    <line x1="${x}" y1="${y + 12}" x2="${x + 210}" y2="${y + 12}" class="dwg-rule-soft"/>
  </g>`;
}

export function sideSvg(a: Analysis): string {
  const d = a.design;
  const L = d.hull.length;
  const D = d.hull.diameter;
  const x0 = 80;
  const w = 800;
  const cy = 344;
  const sx = w / L;
  const sy = Math.min(200 / D, sx * 0.92);
  const px = (m: number) => x0 + (m / L + 0.5) * w;
  const py = (h: number) => cy - (h - D / 2) * sy;
  const stations = a.hull.stations;
  const top = stations.map((st) => [px(st.x), py(D / 2 + st.a)] as [number, number]);
  const bot = [...stations].reverse().map((st) => [px(st.x), py(D / 2 - st.a)] as [number, number]);
  const hullPath = path([...top, ...bot]);
  const clip = `clip-${safeId(d.id)}-${d.hull.form}`;
  const wl = py(a.mass.waterline.draft);
  const sailTop = py(D / 2 + (d.crew.count > 0 ? D * 0.52 : 0));
  const sailW = Math.min(L * 0.22, D * 0.92) * sx;
  const sailX = px(L * 0.05);

  const tankRects = d.ballast.tanks.map((t, i) => {
    const tw = Math.min(w * 0.18, t.volumeL / 1000 / (D * 0.3) * w * 0.55);
    const tx = px(t.station * L) - tw / 2;
    const th = Math.max(18, D * 0.16 * sy);
    const ty = py(D * 0.26) - th / 2;
    const fill = th * t.fill;
    return `<g>
      <rect x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" width="${tw.toFixed(1)}" height="${th.toFixed(1)}" rx="3" fill="rgba(9,20,22,0.5)" stroke="rgba(127,181,138,0.8)" stroke-width="1.1"/>
      <rect x="${tx.toFixed(1)}" y="${(ty + th - fill).toFixed(1)}" width="${tw.toFixed(1)}" height="${Math.max(0, fill).toFixed(1)}" rx="2" fill="rgba(84,158,158,0.62)"/>
      <text x="${(tx + tw / 2).toFixed(1)}" y="${(ty + th / 2 + 3).toFixed(1)}" text-anchor="middle" class="dwg-part">${fmt(t.volumeL)} L</text>
    </g>`;
  }).join('');

  const marker = (x: number, y: number, label: string, cls: string) => `
    <g class="${cls}">
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <line x1="${(x - 12).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + 12).toFixed(1)}" y2="${y.toFixed(1)}" stroke="currentColor"/>
      <line x1="${x.toFixed(1)}" y1="${(y - 12).toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + 12).toFixed(1)}" stroke="currentColor"/>
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="currentColor"/>
      <text x="${(x + 15).toFixed(1)}" y="${(y + 4).toFixed(1)}" class="dwg-marker-text">${label}</text>
    </g>`;

  const cgx = px(a.mass.cgX);
  const cbx = px(a.mass.cbX);
  const cgy = py(a.mass.cgY);
  const cby = py(a.mass.cbY);

  return `<svg class="dwg" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Side elevation drawing">
    <defs>
      <clipPath id="${clip}"><path d="${hullPath}"/></clipPath>
      <pattern id="grid-${safeId(d.id)}" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M40 0 H0 V40" fill="none" stroke="rgba(233,228,215,0.045)" stroke-width="1"/>
      </pattern>
      <linearGradient id="hullfill-${safeId(d.id)}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="rgba(232,227,216,0.2)"/>
        <stop offset="0.5" stop-color="rgba(206,201,187,0.13)"/>
        <stop offset="1" stop-color="rgba(80,110,106,0.24)"/>
      </linearGradient>
      <pattern id="hatch-${safeId(d.id)}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="9" stroke="rgba(232,227,216,0.05)" stroke-width="1"/>
      </pattern>
    </defs>
    <rect width="1200" height="720" fill="url(#grid-${safeId(d.id)})"/>
    <g>
      <text x="72" y="58" class="dwg-kicker">SIDE ELEVATION</text>
      <text x="72" y="82" class="dwg-title">${d.name}</text>
      <text x="1120" y="58" class="dwg-kicker" text-anchor="end">${d.hullNumber} · 1:${Math.max(1, Math.round(L * 8))}</text>
      <text x="1120" y="82" class="dwg-mono" text-anchor="end">${d.hull.form.toUpperCase()} · ${fmt(L, 2)} × ${fmt(D, 2)} M</text>
      <line x1="72" y1="100" x2="1128" y2="100" class="dwg-rule"/>
    </g>

    <!-- water -->
    <line x1="${x0 - 24}" y1="${wl}" x2="${x0 + w + 24}" y2="${wl}" class="dwg-waterline"/>
    <text x="${x0 - 14}" y="${wl - 7}" text-anchor="end" class="dwg-note">WL ${fmt(a.mass.waterline.draft * 100, 0)} CM</text>
    <g clip-path="url(#${clip})">
      <rect x="${x0 - 20}" y="${wl}" width="${w + 40}" height="${Math.max(0, cy + 240 - wl)}" fill="rgba(42,92,94,0.4)"/>
    </g>
    <path d="${hullPath}" fill="url(#hullfill-${safeId(d.id)})" stroke="rgba(232,227,216,0.7)" stroke-width="1.6"/>
    <path d="${hullPath}" fill="url(#hatch-${safeId(d.id)})" stroke="none"/>

    <!-- boot stripe at nominal paint line -->
    <line x1="${x0}" y1="${py(D * 0.3)}" x2="${x0 + w}" y2="${py(D * 0.3)}" stroke="rgba(217,164,65,0.72)" stroke-width="1" clip-path="url(#${clip})"/>

    <!-- sail -->
    ${d.crew.count > 0 ? `
      <rect x="${(sailX - sailW / 2).toFixed(1)}" y="${sailTop.toFixed(1)}" width="${sailW.toFixed(1)}" height="${(py(D / 2) - sailTop).toFixed(1)}" rx="${Math.min(8, sailW * 0.12).toFixed(1)}" fill="rgba(228,222,208,0.9)" stroke="rgba(10,14,15,0.6)" stroke-width="1.4"/>
      <rect x="${(sailX - sailW * 0.3).toFixed(1)}" y="${(sailTop + 8).toFixed(1)}" width="${(sailW * 0.6).toFixed(1)}" height="${Math.max(5, (py(D / 2) - sailTop) * 0.26).toFixed(1)}" rx="2" fill="rgba(17,30,32,0.86)"/>
      <line x1="${sailX.toFixed(1)}" y1="${sailTop.toFixed(1)}" x2="${sailX.toFixed(1)}" y2="${(sailTop - 34).toFixed(1)}" stroke="rgba(233,228,215,0.55)" stroke-width="1.2"/>
      <circle cx="${sailX.toFixed(1)}" cy="${(sailTop - 36).toFixed(1)}" r="2.4" fill="var(--signal)"/>
    ` : ''}

    <!-- fins -->
    <path d="M${px(-L * 0.31).toFixed(1)} ${py(D * 0.5).toFixed(1)} L${px(-L * 0.44).toFixed(1)} ${py(D * 0.76).toFixed(1)} L${px(-L * 0.46).toFixed(1)} ${py(D * 0.54).toFixed(1)} L${px(-L * 0.34).toFixed(1)} ${py(D * 0.46).toFixed(1)} Z" fill="rgba(205,200,186,0.8)" stroke="rgba(10,14,15,0.55)" stroke-width="1.1"/>
    <path d="M${px(-L * 0.31).toFixed(1)} ${py(D * 0.5).toFixed(1)} L${px(-L * 0.44).toFixed(1)} ${py(D * 0.24).toFixed(1)} L${px(-L * 0.46).toFixed(1)} ${py(D * 0.46).toFixed(1)} L${px(-L * 0.34).toFixed(1)} ${py(D * 0.54).toFixed(1)} Z" fill="rgba(205,200,186,0.8)" stroke="rgba(10,14,15,0.55)" stroke-width="1.1"/>
    <line x1="${px(-L / 2).toFixed(1)}" y1="${py(D / 2).toFixed(1)}" x2="${px(-L / 2 - D * 0.16).toFixed(1)}" y2="${py(D / 2).toFixed(1)}" stroke="rgba(233,228,215,0.5)" stroke-width="2"/>
    <circle cx="${px(-L / 2 - D * 0.16).toFixed(1)}" cy="${py(D / 2).toFixed(1)}" r="4" fill="none" stroke="rgba(233,228,215,0.5)"/>

    <!-- tanks + internals -->
    ${tankRects}
    <g>
      <rect x="${px(-L * 0.2).toFixed(1)}" y="${py(D * 0.3).toFixed(1)}" width="${Math.min(58, w * 0.07).toFixed(1)}" height="${Math.max(18, D * 0.11 * sy).toFixed(1)}" fill="rgba(201,162,90,0.3)" stroke="rgba(201,162,90,0.8)" stroke-width="1"/>
      <text x="${(px(-L * 0.2) + Math.min(58, w * 0.07) / 2).toFixed(1)}" y="${(py(D * 0.3) + Math.max(18, D * 0.11 * sy) / 2 + 3).toFixed(1)}" text-anchor="middle" class="dwg-part">BATT</text>
    </g>
    <circle cx="${px(L * 0.26).toFixed(1)}" cy="${py(D * 0.62).toFixed(1)}" r="${Math.max(5, D * 0.055 * sy).toFixed(1)}" fill="none" stroke="rgba(233,228,215,0.55)" stroke-dasharray="2 3"/>
    <text x="${px(L * 0.26).toFixed(1)}" y="${(py(D * 0.62) - Math.max(5, D * 0.055 * sy) - 6).toFixed(1)}" class="dwg-note" text-anchor="middle">CREW</text>

    <!-- CG/CB -->
    <line x1="${cgx.toFixed(1)}" y1="${cgy.toFixed(1)}" x2="${cgx.toFixed(1)}" y2="${cby.toFixed(1)}" stroke="rgba(127,181,138,0.72)" stroke-width="1.6" stroke-dasharray="4 3"/>
    ${marker(cgx, cgy, 'CG', 'dwg-cg')}
    ${marker(cbx, cby, 'CB', 'dwg-cb')}
    <line x1="${(cgx - 26).toFixed(1)}" y1="${cgy.toFixed(1)}" x2="${(cgx - 26).toFixed(1)}" y2="${cby.toFixed(1)}" stroke="rgba(232,227,216,0.5)" stroke-width="1"/>
    <line x1="${(cgx - 31).toFixed(1)}" y1="${((cgy + cby) / 2).toFixed(1)}" x2="${(cgx - 26).toFixed(1)}" y2="${((cgy + cby) / 2).toFixed(1)}" stroke="rgba(232,227,216,0.5)" stroke-width="1"/>

    <!-- dimensions -->
    <line x1="${x0}" y1="${cy + 248}" x2="${x0 + w}" y2="${cy + 248}" class="dwg-dim"/>
    <line x1="${x0}" y1="${cy + 240}" x2="${x0}" y2="${cy + 256}" class="dwg-dim"/>
    <line x1="${x0 + w}" y1="${cy + 240}" x2="${x0 + w}" y2="${cy + 256}" class="dwg-dim"/>
    <text x="${x0 + w / 2}" y="${cy + 240}" text-anchor="middle" class="dwg-mono">L ${fmt(L, 2)} m</text>
    <line x1="${x0 + w + 30}" y1="${py(D)}" x2="${x0 + w + 30}" y2="${py(0)}" class="dwg-dim"/>
    <text x="${x0 + w + 25}" y="${py(D / 2)}" text-anchor="middle" transform="rotate(-90 ${x0 + w + 25} ${py(D / 2)})" class="dwg-mono">Ø ${fmt(D, 2)} m</text>

    <!-- stations -->
    ${Array.from({ length: Math.floor(L / 0.5) + 1 }, (_, i) => {
      const x = px(-L / 2 + i * 0.5);
      return `<line x1="${x.toFixed(1)}" y1="${(cy + 264).toFixed(1)}" x2="${x.toFixed(1)}" y2="${(cy + 272).toFixed(1)}" class="dwg-dim"/>`;
    }).join('')}
    <text x="${x0}" y="${cy + 288}" class="dwg-note">STATIONS AT 0.5 M</text>

    <!-- data column -->
    <line x1="944" y1="132" x2="944" y2="640" class="dwg-rule"/>
    ${infoRow(966, 162, 'DISPLACEMENT', `${fmt(a.mass.displacedKg)} kg`, `${fmt(a.mass.displacedVolume, 3)} m³ envelope`)}
    ${infoRow(966, 228, 'DRY MASS', `${fmt(a.mass.dryMassKg)} kg`, `${fmt(a.mass.dryCostKcr)} kcr`)}
    ${infoRow(966, 294, 'RESERVE', `${a.mass.netEmptyKg >= 0 ? '+' : ''}${fmt(a.mass.netEmptyKg)} kg`, 'with tanks blown')}
    ${infoRow(966, 360, 'BALLAST', `${fmt(a.mass.tankLitre)} L`, `${fmt(a.design.ballast.tanks.length)} tank${a.design.ballast.tanks.length === 1 ? '' : 's'} · neutral ${Math.round(a.mass.neutralFill * 100)}%`)}
    ${infoRow(966, 426, 'STABILITY', `BG ${fmt(a.mass.bg * 100, 1)} cm`, `GM ${fmt(a.mass.waterline.gm * 100, 1)} cm surfaced`)}
    ${infoRow(966, 492, 'TRIM', `${fmt(a.mass.trimKgM)} kg·m`, a.mass.trimKgM > 0 ? 'bow up' : a.mass.trimKgM < 0 ? 'bow down' : 'level')}
    ${infoRow(966, 558, 'WETTED', `${fmt(a.hull.wettedArea, 1)} m²`, `CP ${fmt(a.hull.cp, 2)} · block ${fmt(a.hull.block, 2)}`)}

    <text x="72" y="688" class="dwg-note">COMPUTED FROM ${a.hull.stations.length} STATIONS · NOT A CERTIFIED NAVAL ARCHITECTURE PRODUCT</text>
  </svg>`;
}

export function sectionSvg(a: Analysis): string {
  const d = a.design;
  const D = d.hull.diameter;
  const frame = d.hull.form === 'frame';
  const r = a.hull.radiusAt(0.5);
  const maxA = Math.max(0.01, r.a);
  const scale = 210 / maxA;
  const cx = 370;
  const cy = 356;
  const clip = `sect-${safeId(d.id)}`;
  const secPts = superellipse(r.a, r.b, r.p).map(([x, y]) => [cx + x * scale, cy - y * scale] as [number, number]);
  const hullPath = path(secPts);
  const wlLocal = a.mass.waterline.draft - D / 2;
  const wl = cy - wlLocal * scale;
  const internal = Math.max(0.02, 1 - (d.material.thickness / 1000) / maxA);
  const innerPts = superellipse(r.a * internal, r.b * internal, r.p).map(([x, y]) => [cx + x * scale, cy - y * scale] as [number, number]);

  const tankW = Math.min(78, r.b * scale * 0.52);
  const tankH = 44;
  const tanks = d.ballast.tanks.slice(0, 2).map((t, i) => {
    const x = cx + (i === 0 ? -1 : 1) * (r.b * scale * 0.48);
    const y = cy + r.a * scale * 0.44;
    const fillH = tankH * t.fill;
    return `<g>
      <rect x="${(x - tankW / 2).toFixed(1)}" y="${(y - tankH / 2).toFixed(1)}" width="${tankW.toFixed(1)}" height="${tankH}" rx="5" fill="rgba(74,139,139,0.14)" stroke="rgba(127,181,138,0.6)" stroke-width="1.2"/>
      <rect x="${(x - tankW / 2).toFixed(1)}" y="${(y + tankH / 2 - fillH).toFixed(1)}" width="${tankW.toFixed(1)}" height="${fillH.toFixed(1)}" rx="4" fill="rgba(74,139,139,0.4)"/>
      <text x="${x.toFixed(1)}" y="${(y + tankH / 2 + 16).toFixed(1)}" text-anchor="middle" class="dwg-note">${fmt(t.volumeL)} L</text>
    </g>`;
  }).join('');

  const miniStations = [-0.34, -0.18, 0, 0.18, 0.34];
  const minis = miniStations.map((s, i) => {
    const rr = a.hull.radiusAt(0.5 + s);
    const scaleM = 34 / Math.max(0.01, rr.a);
    const mx = 686 + i * 92;
    const my = 548;
    const pts = superellipse(rr.a, rr.b, rr.p, 48).map(([x, y]) => [mx + x * scaleM, my - y * scaleM] as [number, number]);
    const wlM = my - (a.mass.waterline.draft - D / 2) * scaleM;
    return `<g>
      <path d="${path(pts)}" fill="rgba(233,228,215,0.06)" stroke="rgba(233,228,215,0.5)" stroke-width="1.1"/>
      <line x1="${mx - 42}" y1="${wlM}" x2="${mx + 42}" y2="${wlM}" stroke="rgba(217,164,65,0.55)" stroke-width="1" stroke-dasharray="3 3"/>
      <text x="${mx}" y="${my + 56}" text-anchor="middle" class="dwg-note">${s >= 0 ? '+' : ''}${(s * d.hull.length).toFixed(1)} m</text>
      <text x="${mx}" y="${my + 70}" text-anchor="middle" class="dwg-note">${Math.round((rr.a / (D / 2)) * 100)}%</text>
    </g>`;
  }).join('');

  return `<svg class="dwg" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Midship section drawing">
    <defs>
      <clipPath id="${clip}"><path d="${hullPath}"/></clipPath>
      <pattern id="sgrid-${safeId(d.id)}" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M40 0 H0 V40" fill="none" stroke="rgba(233,228,215,0.045)" stroke-width="1"/>
      </pattern>
    </defs>
    <rect width="1200" height="720" fill="url(#sgrid-${safeId(d.id)})"/>
    <text x="72" y="58" class="dwg-kicker">MIDSHIP SECTION</text>
    <text x="72" y="82" class="dwg-title">${d.name} · ${d.hullNumber}</text>
    <text x="1120" y="58" class="dwg-kicker" text-anchor="end">STATION 0.50 L</text>
    <line x1="72" y1="100" x2="1128" y2="100" class="dwg-rule"/>

    <g clip-path="url(#${clip})">
      <rect x="${cx - 300}" y="${wl}" width="600" height="400" fill="rgba(61,111,111,0.2)"/>
    </g>
    <path d="${hullPath}" fill="rgba(225,220,207,0.10)" stroke="rgba(233,228,215,0.85)" stroke-width="1.8"/>
    <path d="${path(innerPts)}" fill="none" stroke="rgba(233,228,215,0.24)" stroke-width="1" stroke-dasharray="3 4"/>
    <line x1="${cx - 270}" y1="${wl}" x2="${cx + 270}" y2="${wl}" class="dwg-waterline"/>
    <text x="${(cx + r.b * scale + 8).toFixed(1)}" y="${(wl - 7).toFixed(1)}" class="dwg-note">WL</text>

    ${frame ? `
      <rect x="${cx - r.b * scale}" y="${cy - r.a * scale * 0.55}" width="${r.b * scale * 2}" height="${r.a * scale * 0.8}" fill="none" stroke="rgba(217,164,65,0.75)" stroke-width="6"/>
      <circle cx="${cx - r.b * scale * 0.45}" cy="${cy}" r="${r.a * scale * 0.18}" fill="rgba(233,228,215,0.1)" stroke="rgba(233,228,215,0.7)" stroke-width="2"/>
      <circle cx="${cx + r.b * scale * 0.45}" cy="${cy}" r="${r.a * scale * 0.18}" fill="rgba(233,228,215,0.1)" stroke="rgba(233,228,215,0.7)" stroke-width="2"/>
    ` : `
      ${tanks}
      <rect x="${(cx - 130).toFixed(1)}" y="${(cy - 42).toFixed(1)}" width="68" height="48" rx="4" fill="rgba(201,162,90,0.16)" stroke="rgba(201,162,90,0.65)" stroke-width="1.2"/>
      <text x="${(cx - 96).toFixed(1)}" y="${(cy - 14)}" text-anchor="middle" class="dwg-note">BATT</text>
      ${d.crew.count > 0 ? `<circle cx="${cx + 58}" cy="${(cy - 76).toFixed(1)}" r="16" fill="none" stroke="rgba(233,228,215,0.55)" stroke-dasharray="2 3"/>
        <text x="${cx + 58}" y="${(cy - 52)}" text-anchor="middle" class="dwg-note">CREW</text>` : ''}
      <rect x="${(cx + 104).toFixed(1)}" y="${(cy - 48).toFixed(1)}" width="42" height="30" rx="3" fill="rgba(127,181,138,0.12)" stroke="rgba(127,181,138,0.55)" stroke-width="1"/>
      <text x="${(cx + 125).toFixed(1)}" y="${(cy - 29)}" text-anchor="middle" class="dwg-note">LS</text>
    `}

    <!-- CG / CB on centreline -->
    <g class="dwg-cg">
      <circle cx="${cx}" cy="${(cy - (a.mass.cgY - D / 2) * scale).toFixed(1)}" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <text x="${cx + 12}" y="${(cy - (a.mass.cgY - D / 2) * scale - 5).toFixed(1)}" class="dwg-marker-text">CG</text>
    </g>
    <g class="dwg-cb">
      <circle cx="${cx}" cy="${(cy - (a.mass.cbY - D / 2) * scale).toFixed(1)}" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <text x="${cx + 12}" y="${(cy - (a.mass.cbY - D / 2) * scale + 15).toFixed(1)}" class="dwg-marker-text">CB</text>
    </g>
    <line x1="${cx - 44}" y1="${(cy - (a.mass.cgY - D / 2) * scale).toFixed(1)}" x2="${cx - 44}" y2="${(cy - (a.mass.cbY - D / 2) * scale).toFixed(1)}" stroke="rgba(127,181,138,0.8)" stroke-width="1.5"/>
    <text x="${cx - 50}" y="${(cy - ((a.mass.cgY + a.mass.cbY) / 2 - D / 2) * scale + 3).toFixed(1)}" text-anchor="end" class="dwg-note">BG ${(a.mass.bg * 100).toFixed(0)} CM</text>

    <!-- dimensions -->
    <line x1="${cx - r.b * scale}" y1="${cy + r.a * scale + 34}" x2="${cx + r.b * scale}" y2="${cy + r.a * scale + 34}" class="dwg-dim"/>
    <text x="${cx}" y="${cy + r.a * scale + 28}" text-anchor="middle" class="dwg-mono">BEAM ${fmt(r.b * 2, 2)} m</text>
    <line x1="${cx + r.b * scale + 44}" y1="${cy - r.a * scale}" x2="${cx + r.b * scale + 44}" y2="${cy + r.a * scale}" class="dwg-dim"/>
    <text x="${cx + r.b * scale + 38}" y="${cy}" text-anchor="end" transform="rotate(-90 ${cx + r.b * scale + 38} ${cy})" class="dwg-mono">DEPTH ${fmt(r.a * 2, 2)} m</text>

    <!-- right data -->
    <line x1="640" y1="128" x2="640" y2="640" class="dwg-rule"/>
    ${infoRow(672, 162, 'SECTION AREA', `${fmt(a.hull.maxSectionArea, 3)} m²`, 'maximum at midship')}
    ${infoRow(672, 228, 'WATERPLANE', `${fmt(a.mass.waterline.waterplaneArea, 2)} m²`, `I ${fmt(a.mass.waterline.waterplaneI, 3)} m⁴`)}
    ${infoRow(672, 294, 'KB / BM', `${fmt(a.mass.waterline.kb * 100, 0)} / ${fmt(a.mass.waterline.bm * 100, 0)} cm`, `KM ${fmt((a.mass.waterline.kb + a.mass.waterline.bm) * 100, 0)} cm`)}
    ${infoRow(672, 360, 'GM SURFACED', `${fmt(a.mass.waterline.gm * 100, 1)} cm`, a.mass.waterline.gm >= 0.03 ? 'positive righting moment' : 'tender or inverted')}
    ${infoRow(672, 426, 'COEFFICIENTS', `CP ${fmt(a.hull.cp, 2)}`, `block ${fmt(a.hull.block, 2)} · CB ${fmt(a.mass.cbX, 2)} m`)}

    <!-- mini sections -->
    <text x="672" y="492" class="dwg-kicker">SECTIONS ALONG THE HULL</text>
    <line x1="672" y1="506" x2="1128" y2="506" class="dwg-rule"/>
    ${minis}
    <text x="672" y="640" class="dwg-note">SHADED WATER = BELOW THE SURFACED WATERLINE</text>
    <text x="72" y="688" class="dwg-note">SECTION COMPUTED FROM THE SAME STATION TABLE AS THE 3D HULL</text>
  </svg>`;
}
