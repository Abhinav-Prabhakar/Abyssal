import type { Analysis } from '../design/analysis';
import { analyze, dragAt } from '../design/analysis';
import { autoThickness } from '../design/analysis/hull';
import { fmtDuration } from '../design/analysis/power';
import { BY_ID, DENSITIES, DENSITY_LABEL, MATERIALS, MISSION_BY_ID, MISSIONS, STORAGE } from '../design/catalog';
import { clamp } from '../design/defaults';
import { PRESET_META } from '../design/presets';
import type { Design, Fix, Issue, TabId, ViewId } from '../design/types';
import type { DesignStore } from '../design/store';
import {
  addPayload, addTankVolume, addTrim, fillTanks, fitBlow, growHullForVolume,
  nextMotor, nextProp, removePayload, removeTank, removeTrim, setAir, setCapacity,
  setCrew, setItemMount, setItemStation, setLayoutStation, setStorage, setTankField,
  setTankStation, setThickness, setTrimMass, setTrimMount, toggleHotel,
} from '../design/doctor/fixes';
import { copyText, downloadCanvas, encodeDesign, renderCard, shareLink } from '../design/share';
import { DiveSim } from './dive';
import { sectionSvg, sideSvg } from './drawings';

/* ------------------------------------------------------------------ helpers */

type Tag = keyof HTMLElementTagNameMap;

function el<K extends Tag>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
}

function button(label: string, cls: string, onClick: () => void): HTMLButtonElement {
  const b = el('button', cls, label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

function setClass(node: HTMLElement, cls: string, on: boolean) {
  node.classList.toggle(cls, on);
}

const fmt = (n: number, d = 0) => n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
const sign = (n: number, d = 0) => `${n > 0 ? '+' : ''}${fmt(n, d)}`;
const clockText = (minutes: number) => {
  const total = Math.max(0, Math.round(minutes * 60));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const TAB_META: Record<TabId, { index: string; kicker: string; title: string; sub: string }> = {
  hull: { index: '01', kicker: 'HULL', title: 'Shape & shell', sub: 'Every later number starts here.' },
  mass: { index: '02', kicker: 'MASS BUDGET', title: 'What she weighs', sub: 'Mass, buoyancy and the distance between CG and CB.' },
  ballast: { index: '03', kicker: 'BALLAST', title: 'Going down, coming up', sub: 'Tanks, pumps and the reserve that gets you home.' },
  power: { index: '04', kicker: 'POWER', title: 'Speed & stamina', sub: 'Pack, motor, propeller and the mission energy budget.' },
  crew: { index: '05', kicker: 'CREW & PAYLOAD', title: 'People & tools', sub: 'Life support, cabin volume and the science kit.' },
  water: { index: '06', kicker: 'WATER & MISSION', title: 'Where she works', sub: 'Density, depth, hold time and the brief.' },
};

const SEV_LABEL = { blocker: 'Blocker', warning: 'Warning', note: 'Note' } as const;

/* -------------------------------------------------------------------- panel */

interface Binding {
  input: HTMLInputElement;
  out: HTMLElement;
  get: (a: Analysis) => number;
  fmt: (v: number) => string;
}

class Panel {
  root = el('div', 'ypanel');
  private bindings: Binding[] = [];
  protected updaters: Array<(a: Analysis) => void> = [];

  constructor(protected ui: YardUI) {}

  section(title: string, note = ''): HTMLElement {
    const sec = el('section', 'psec');
    const head = el('div', 'psec-head');
    head.append(el('span', '', title));
    if (note) head.append(el('em', '', note));
    const body = el('div', 'psec-body');
    sec.append(head, body);
    this.root.append(sec);
    return body;
  }

  slider(o: {
    label: string;
    min: number;
    max: number;
    step: number;
    get: (a: Analysis) => number;
    apply: (d: Design, v: number) => Design;
    fmt: (v: number) => string;
    hint?: string;
    disabled?: boolean;
  }): HTMLInputElement {
    const row = el('label', 'ctl');
    const top = el('div', 'ctl-top');
    top.append(el('span', 'ctl-label', o.label));
    const out = el('span', 'ctl-value');
    top.append(out);
    const input = el('input', 'range');
    input.type = 'range';
    input.min = String(o.min);
    input.max = String(o.max);
    input.step = String(o.step);
    input.disabled = !!o.disabled;
    input.addEventListener('input', () => {
      const v = +input.value;
      out.textContent = o.fmt(v);
      this.ui.apply((d) => o.apply(d, v), true);
    });
    input.addEventListener('change', () => this.ui.endGesture());
    row.append(top, input);
    if (o.hint) row.append(el('div', 'ctl-hint', o.hint));
    this.root.append(row);
    this.bindings.push({ input, out, get: o.get, fmt: o.fmt });
    return input;
  }

  segmented(
    options: Array<{ value: string; label: string; note?: string }>,
    get: (a: Analysis) => string,
    apply: (d: Design, value: string) => Design,
    cls = '',
  ): HTMLElement {
    const wrap = el('div', `seg ${cls}`.trim());
    const buttons = options.map((o) => {
      const b = button(o.label, 'seg-btn', () => {
        this.ui.apply((d) => apply(d, o.value));
      });
      b.dataset.value = o.value;
      if (o.note) b.title = o.note;
      wrap.append(b);
      return b;
    });
    this.updaters.push((a) => {
      const cur = get(a);
      buttons.forEach((b) => setClass(b, 'on', b.dataset.value === cur));
    });
    return wrap;
  }

  toggleRow(label: string, note: string, get: (a: Analysis) => boolean, apply: (d: Design) => Design): HTMLElement {
    const row = el('div', 'toggle-row');
    const text = el('div', 'toggle-text');
    text.append(el('span', '', label), el('em', '', note));
    const sw = el('button', 'switch');
    sw.type = 'button';
    sw.setAttribute('role', 'switch');
    sw.addEventListener('click', () => this.ui.apply(apply));
    row.append(text, sw);
    this.updaters.push((a) => {
      const on = get(a);
      setClass(sw, 'on', on);
      sw.setAttribute('aria-checked', String(on));
    });
    return row;
  }

  addUpdate(fn: (a: Analysis) => void) {
    this.updaters.push(fn);
  }

  update(a: Analysis) {
    for (const b of this.bindings) {
      const v = b.get(a);
      if (document.activeElement !== b.input) {
        const s = String(v);
        if (b.input.value !== s) b.input.value = s;
      }
      b.out.textContent = b.fmt(v);
    }
    for (const fn of this.updaters) fn(a);
  }
}

/* ----------------------------------------------------------------------- UI */

export interface YardUICallbacks {
  onView: (v: ViewId) => void;
  onPreset: (id: string) => void;
  onDiveMode: (active: boolean) => void;
  onDiveDepth: (depth: number) => void;
}

export class YardUI {
  readonly stage: HTMLElement;
  readonly stage3d: HTMLElement;
  private stageDrawings: HTMLElement;
  private stageDive: HTMLElement;
  private stageHint: HTMLElement;
  private stageTag: HTMLElement;
  private panelHost: HTMLElement;
  private sheet: HTMLElement;
  private sheetHead: HTMLElement;
  private sheetScroll: HTMLElement;
  private doctorHost: HTMLElement;
  private footReads: HTMLElement;
  private footDive: HTMLButtonElement;
  private presetSelect: HTMLSelectElement;
  private nameEl: HTMLElement;
  private numberEl: HTMLElement;
  private missionEl: HTMLElement;
  private verdictEl: HTMLButtonElement;
  private scorePop: HTMLElement;
  private rail: HTMLElement;
  private viewBtns: HTMLButtonElement[] = [];
  private undoBtn: HTMLButtonElement;
  private redoBtn: HTMLButtonElement;
  private shareLayer: HTMLElement;
  private shareImg: HTMLImageElement;
  private shareLinkInput: HTMLInputElement;
  private shareDownload: HTMLButtonElement;
  private shareClose: HTMLButtonElement;
  private shareStatus: HTMLElement;
  private shareCanvas: HTMLCanvasElement | null = null;

  private latest: Analysis | null = null;
  private tab: TabId = 'hull';
  private view: ViewId = '3d';
  private panel: Panel | null = null;
  private panelSig = '';
  private expandedIssue: string | null = null;
  private previewCache = new Map<string, string>();

  private dive: DiveSim | null = null;
  private diveMode: 'idle' | 'running' | 'result' = 'idle';
  private diveRaf = 0;
  private diveLast = 0;
  private diveDesign: Design | null = null;
  private viewBeforeDive: ViewId = '3d';

  onViewRequest: (v: ViewId) => void = () => {};
  private onDiveModeRequest: (active: boolean) => void = () => {};
  private onDiveDepthRequest: (depth: number) => void = () => {};

  constructor(private store: DesignStore, cb: YardUICallbacks) {
    this.onViewRequest = cb.onView;
    this.onDiveModeRequest = cb.onDiveMode;
    this.onDiveDepthRequest = cb.onDiveDepth;
    const app = document.getElementById('app')!;
    app.innerHTML = '';
    app.className = 'yard-app';

    const root = el('div', 'yard');
    app.append(root);

    const top = el('header', 'ytop');
    const brand = el('a', 'ybrand');
    brand.href = '#/';
    brand.innerHTML = '<b>ABYSSAL</b><span>THE YARD</span>';
    const dp = el('div', 'design-pick');
    const dpText = el('div', 'dp-text');
    this.nameEl = el('span', 'dp-name', '—');
    const dpMeta = el('div', 'dp-meta');
    this.numberEl = el('i', 'dp-number', '—');
    this.presetSelect = el('select', 'dp-select');
    this.presetSelect.setAttribute('aria-label', 'Load a preset');
    const custom = el('option', '', 'Load preset…');
    custom.value = '';
    this.presetSelect.append(custom);
    PRESET_META.forEach((p) => {
      const o = el('option', '', `${p.index} · ${p.name}`);
      o.value = p.id;
      this.presetSelect.append(o);
    });
    this.presetSelect.addEventListener('change', () => {
      const id = this.presetSelect.value;
      if (id) cb.onPreset(id);
    });
    dpMeta.append(this.numberEl, el('span', 'dp-sep', '·'), this.presetSelect);
    dpText.append(this.nameEl, dpMeta);
    dp.append(dpText);

    const topCenter = el('div', 'top-center');
    const viewSwitch = el('div', 'view-switch');
    viewSwitch.setAttribute('role', 'tablist');
    ([['3d', '3D'], ['side', 'SIDE'], ['section', 'SECTION'], ['exploded', 'EXPLODED']] as Array<[ViewId, string]>)
      .forEach(([id, label]) => {
        const b = button(label, 'view-btn', () => this.setView(id));
        b.dataset.view = id;
        viewSwitch.append(b);
        this.viewBtns.push(b);
      });
    this.missionEl = el('span', 'mission-chip', '—');
    topCenter.append(viewSwitch, this.missionEl);

    const topRight = el('div', 'top-right');
    this.undoBtn = button('↺', 'icon-btn', () => this.store.undo());
    this.undoBtn.title = 'Undo (⌘Z)';
    this.redoBtn = button('↻', 'icon-btn', () => this.store.redo());
    this.redoBtn.title = 'Redo (⇧⌘Z)';
    this.verdictEl = button('—', 'verdict', () => this.toggleScore());
    this.verdictEl.setAttribute('aria-expanded', 'false');
    const shareBtn = button('SHARE CARD', 'share-btn', () => this.openShare());
    topRight.append(this.undoBtn, this.redoBtn, this.verdictEl, shareBtn);
    top.append(brand, dp, topCenter, topRight);

    this.scorePop = el('div', 'score-pop');
    this.scorePop.hidden = true;

    this.rail = el('nav', 'rail');
    this.rail.setAttribute('aria-label', 'Design sections');
    (Object.keys(TAB_META) as TabId[]).forEach((id) => {
      const meta = TAB_META[id];
      const b = button('', 'rail-btn', () => this.setTab(id));
      b.dataset.tab = id;
      b.innerHTML = `<b>${meta.index}</b><span>${meta.kicker.split(' ')[0]}</span>`;
      b.title = meta.kicker;
      this.rail.append(b);
    });
    const railFoot = el('div', 'rail-foot');
    const reset = button('NEW', 'rail-new', () => this.newDesign());
    reset.title = 'Start from a blank boat';
    railFoot.append(reset);
    this.rail.append(railFoot);

    this.stage = el('main', 'stage');
    this.stage3d = el('div', 'stage3d');
    this.stageDrawings = el('div', 'stage-drawings');
    this.stageDive = el('div', 'stage-dive');
    this.stageTag = el('div', 'stage-tag');
    this.stageHint = el('div', 'stage-hint', 'drag to orbit · scroll to zoom');
    this.stage.append(this.stage3d, this.stageDrawings, this.stageDive, this.stageTag, this.stageHint);

    const sheet = el('aside', 'sheet');
    this.sheet = sheet;
    this.sheetHead = el('div', 'sheet-head');
    const kicker = el('div', 'sheet-kicker', '01 / HULL');
    const title = el('h2', '', 'Shape & shell');
    const sub = el('div', 'sheet-sub', 'Every later number starts here.');
    this.sheetHead.append(kicker, title, sub);
    const scroll = el('div', 'sheet-scroll');
    this.sheetScroll = scroll;
    this.panelHost = el('div', 'panel-host');
    scroll.append(this.panelHost);
    this.doctorHost = el('div', 'doctor-host');
    sheet.append(this.sheetHead, scroll, this.doctorHost);

    const foot = el('footer', 'yfoot');
    this.footReads = el('div', 'foot-reads');
    const footActions = el('div', 'foot-actions');
    this.footDive = button('RUN DIVE TEST →', 'dive-btn', () => this.startDive());
    footActions.append(this.footDive);
    foot.append(this.footReads, footActions);

    root.append(top, this.scorePop, this.rail, this.stage, sheet, foot);
    this.shareLayer = el('div', 'share-layer');
    this.shareLayer.hidden = true;
    const sharePanel = el('div', 'share-panel');
    const shareHead = el('header', 'share-head');
    shareHead.append(el('span', '', 'DESIGN CARD'), el('b', '', 'ABYSSAL / THE YARD'));
    this.shareClose = button('CLOSE ×', 'share-close', () => this.closeShare());
    shareHead.append(this.shareClose);
    const shareBody = el('div', 'share-body');
    const preview = el('div', 'share-preview');
    this.shareImg = el('img', 'share-img');
    this.shareImg.alt = 'Design card preview';
    preview.append(this.shareImg);
    const shareInfo = el('aside', 'share-info');
    shareInfo.append(el('div', 'share-kicker', 'LINK'));
    this.shareLinkInput = el('input', 'share-link');
    this.shareLinkInput.readOnly = true;
    const linkRow = el('div', 'share-link-row');
    const copyBtn = button('COPY LINK', 'share-action', () => this.copyShareLink());
    linkRow.append(copyBtn);
    this.shareDownload = button('DOWNLOAD PNG', 'share-action solid', () => {
      if (this.shareCanvas) {
        downloadCanvas(this.shareCanvas, `abyssal-${this.store.design.hullNumber.toLowerCase()}.png`);
      }
    });
    linkRow.append(this.shareDownload);
    shareInfo.append(this.shareLinkInput, linkRow);
    this.shareStatus = el('div', 'share-status', 'Rendering card…');
    shareInfo.append(this.shareStatus);
    shareInfo.append(el('p', 'share-note', 'The link encodes the whole design in the URL. No account, no server, no expiry.'));
    shareInfo.append(el('div', 'share-kicker', 'SPEC'));
    const spec = el('div', 'share-spec');
    shareInfo.append(spec);
    shareBody.append(preview, shareInfo);
    sharePanel.append(shareHead, shareBody);
    this.shareLayer.append(sharePanel);
    root.append(this.shareLayer);

    this.bindKeys();
    this.setTab('hull', true);
    this.setView('3d', true);
  }

  /* --------------------------------------------------------------- controller */

  apply(fn: (d: Design) => Design, transient = false) {
    if (this.diveMode !== 'idle') this.endDive();
    this.store.set(fn, { transient });
    this.previewCache.clear();
  }

  endGesture() {
    this.store.endGesture();
  }

  private setTab(tab: TabId, silent = false) {
    if (this.diveMode !== 'idle') this.endDive();
    this.tab = tab;
    // A new tab always starts at its heading, never at the previous tab's offset.
    this.sheetScroll.scrollTop = 0;
    this.rail.querySelectorAll<HTMLButtonElement>('.rail-btn').forEach((b) => {
      setClass(b, 'on', b.dataset.tab === tab);
    });
    this.panelSig = '';
    if (!silent && this.latest) this.setAnalysis(this.latest, true);
  }

  private setView(view: ViewId, silent = false) {
    this.view = view;
    this.viewBtns.forEach((b) => setClass(b, 'on', b.dataset.view === view));
    this.stage.classList.toggle('view-3d', view === '3d');
    this.stage.classList.toggle('view-exploded', view === 'exploded');
    this.stage.classList.toggle('view-side', view === 'side');
    this.stage.classList.toggle('view-section', view === 'section');
    this.stageDrawings.classList.toggle('visible', view === 'side' || view === 'section');
    this.stageHint.textContent = view === 'side' || view === 'section'
      ? 'technical drawing · computed live'
      : view === 'exploded' ? 'drag to orbit · components separated' : 'drag to orbit · scroll to zoom';
    if (!silent) this.onViewRequest(view);
    if (this.latest) this.renderDrawings(this.latest);
  }

  setAnalysis(a: Analysis, force = false) {
    if (this.diveMode !== 'idle' && this.dive && a.design !== this.diveDesign) {
      this.endDive();
    }
    this.latest = a;
    this.updateChrome(a);
    this.renderDoctor(a);
    if (this.diveMode !== 'idle') return;
    if (this.tab === 'hull' || this.tab === 'mass' || this.tab === 'ballast') this.previewCache.clear();
    const sig = this.panelSigFor(a);
    if (!this.panel || force || sig !== this.panelSig) {
      this.panelSig = sig;
      this.panel = this.buildPanel(this.tab, a);
      this.panelHost.replaceChildren(this.panel.root);
    }
    this.panel.update(a);
    this.renderDrawings(a);
    if (this.view === 'side' || this.view === 'section') this.renderDrawings(a);
  }

  private panelSigFor(a: Analysis): string {
    const d = a.design;
    return [
      this.tab, d.hull.form, d.crew.count, d.missionId, d.energy.storage,
      d.ballast.tanks.map((t) => t.uid).join(','),
      d.trim.map((t) => t.uid).join(','),
      d.payload.map((p) => p.uid).join(','),
      d.layout.battery?.mount, d.layout.motor?.mount, d.layout.crew?.mount,
      d.livery.palette,
    ].join('|');
  }

  private updateChrome(a: Analysis) {
    const d = a.design;
    this.nameEl.textContent = d.name;
    this.numberEl.textContent = d.hullNumber;
    this.presetSelect.value = d.presetId && PRESET_META.some((p) => p.id === d.presetId) ? d.presetId : '';
    this.missionEl.textContent = `${a.mission.name} · ${Math.round(d.water.targetDepth)} m`;
    const verdict = a.score.verdict;
    this.verdictEl.innerHTML = `<span class="v-dot ${verdict}"></span><b>${a.score.total}</b><em>${verdict === 'pass' ? 'CLEAR' : verdict === 'marginal' ? 'MARGINAL' : 'NOT CLEAR'}</em>`;
    this.verdictEl.classList.toggle('bad', verdict === 'fail');
    this.verdictEl.classList.toggle('warn', verdict === 'marginal');
    this.undoBtn.disabled = !this.store.canUndo;
    this.redoBtn.disabled = !this.store.canRedo;
    this.stageTag.innerHTML = `<b>${d.hullNumber}</b><span>${a.mission.name} · ${Math.round(d.water.targetDepth)} m · ${d.water.density.toUpperCase()} WATER</span>`;
    this.updateFoot(a);
    this.updateScorePop(a);
    this.footDive.textContent = `RUN ${Math.round(d.water.targetDepth)} M DIVE →`;
    this.sheetHead.querySelector('.sheet-kicker')!.textContent = `${TAB_META[this.tab].index} / ${TAB_META[this.tab].kicker}`;
    this.sheetHead.querySelector('h2')!.textContent = TAB_META[this.tab].title;
    this.sheetHead.querySelector('.sheet-sub')!.textContent = TAB_META[this.tab].sub;
  }

  private updateFoot(a: Analysis) {
    const m = a.mass;
    const items: Array<[string, string, string]> = [
      ['DISPLACES', `${fmt(m.displacedKg)} kg`, `${fmt(m.displacedVolume, 2)} m³`],
      ['DRY MASS', `${fmt(m.dryMassKg)} kg`, `${fmt(m.dryCostKcr)} kcr`],
      ['RESERVE', `${m.netEmptyKg >= 0 ? '+' : ''}${fmt(m.netEmptyKg)} kg`, 'blown'],
      ['BG / GM', `${fmt(m.bg * 100, 1)} / ${fmt(m.waterline.gm * 100, 1)} cm`, 'sub / surf'],
      ['RATING', `${fmt(a.strength.maxDepth)} m`, `SI ${fmt(a.strength.si)}`],
      ['ENDURANCE', fmtDuration(a.power.enduranceH), `${fmt(a.power.rangeKm)} km`],
      ['TOP SPEED', `${fmt(a.power.topSpeedKn, 1)} kn`, `cruise ${fmt(a.power.cruiseKn, 1)}`],
    ];
    this.footReads.innerHTML = items.map(([k, v, s]) =>
      `<div class="foot-read"><span>${k}</span><b>${v}</b><em>${s}</em></div>`).join('');
  }

  private updateScorePop(a: Analysis) {
    const rows: Array<[string, number, string]> = [
      ['DIVE', a.score.dive, a.score.dive >= 75 ? 'She can flood and reach the target depth.' : a.mass.netFullKg > 0 ? 'At full flood she still floats.' : a.strength.si < 85 ? 'The shell does not have the depth margin.' : 'The energy budget does not close.'],
      ['SURFACE', a.score.surface, a.score.surface >= 75 ? 'Empty tanks give positive buoyancy.' : a.mass.netEmptyKg < 0 ? 'She is heavy even with the tanks blown.' : 'No effective emergency blow.' ],
      ['STABLE', a.score.stability, a.score.stability >= 75 ? 'CG is below CB and GM is positive.' : a.mass.bg < 0 ? 'CG sits above CB when submerged.' : 'The surfaced GM margin is thin.'],
    ];
    this.scorePop.innerHTML = `<div class="sp-head"><span>WILL IT DIVE?</span><b>${a.score.total}</b><em>${a.score.verdict.toUpperCase()}</em></div>` +
      rows.map(([label, n, why]) => `<div class="sp-row">
        <div class="sp-line"><span>${label}</span><i><b style="width:${clamp(n, 0, 100)}%;--bar:${n >= 75 ? 'var(--sonar)' : n >= 50 ? 'var(--signal)' : 'var(--alarm)'}"></b></i><em>${n}</em></div>
        <p>${why}</p>
      </div>`).join('') +
      `<div class="sp-foot">${a.issues.length ? `Top issue: ${a.issues[0]!.title}` : 'No outstanding issues.'}</div>`;
  }

  private toggleScore() {
    const open = this.scorePop.hidden;
    this.scorePop.hidden = !open;
    this.verdictEl.setAttribute('aria-expanded', String(open));
    if (open) this.scorePop.classList.add('in');
    else this.scorePop.classList.remove('in');
  }

  private renderDrawings(a: Analysis) {
    if (this.view === 'side') {
      if (this.stageDrawings.dataset.kind !== 'side') {
        this.stageDrawings.dataset.kind = 'side';
      }
      this.stageDrawings.innerHTML = sideSvg(a);
    } else if (this.view === 'section') {
      if (this.stageDrawings.dataset.kind !== 'section') {
        this.stageDrawings.dataset.kind = 'section';
      }
      this.stageDrawings.innerHTML = sectionSvg(a);
    }
  }

  /* ------------------------------------------------------------------ doctor */

  private renderDoctor(a: Analysis) {
    const issues = a.issues;
    if (!issues.length) {
      this.doctorHost.innerHTML = `<div class="doc-head"><span>DESIGN DOCTOR</span><b class="clear">ALL CLEAR</b></div>
        <div class="doc-clear"><b>Nothing needs fixing.</b><p>No rule fires for this design at ${Math.round(a.design.water.targetDepth)} m. Run the dive test to see her behave.</p></div>`;
      this.expandedIssue = null;
      return;
    }
    if (!this.expandedIssue || !issues.some((i) => i.id === this.expandedIssue)) {
      this.expandedIssue = issues[0]!.id;
    }
    const head = `<div class="doc-head"><span>DESIGN DOCTOR</span><b>${issues.length} ISSUE${issues.length === 1 ? '' : 'S'}</b></div>`;
    const list = el('div', 'doc-list');
    issues.forEach((issue, idx) => list.append(this.issueRow(issue, a, idx === 0)));
    this.doctorHost.innerHTML = head;
    this.doctorHost.append(list);
  }

  private issueRow(issue: Issue, a: Analysis, top: boolean): HTMLElement {
    const wrap = el('div', `doc-issue sev-${issue.severity}`);
    const head = el('button', 'doc-item');
    head.type = 'button';
    head.setAttribute('aria-expanded', String(this.expandedIssue === issue.id));
    head.innerHTML = `<span class="doc-dot"></span>
      <span class="doc-main"><b>${issue.title}</b><em>${SEV_LABEL[issue.severity]}${top ? ' · top issue' : ''} · ${issue.domain}</em></span>
      <span class="doc-caret">${this.expandedIssue === issue.id ? '−' : '+'}</span>`;
    const body = el('div', 'doc-body');
    body.hidden = this.expandedIssue !== issue.id;
    body.innerHTML = `<p>${issue.why}</p>
      <div class="doc-formula">${issue.formula}</div>`;
    const fixes = el('div', 'doc-fixes');
    if (!issue.fixes.length) {
      fixes.append(el('div', 'doc-nofix', 'No direct fix. Change the brief or start from a larger hull.'));
    }
    issue.fixes.slice(0, 2).forEach((fix) => {
      const b = button('', 'fix-btn', () => this.applyFix(fix));
      b.innerHTML = `<span><b>${fix.label}</b><em>${fix.hint}</em></span><i class="fix-arrow">→</i>`;
      const preview = el('span', 'fix-preview');
      b.append(preview);
      b.addEventListener('mouseenter', () => {
        preview.textContent = this.previewFix(fix, a);
        b.classList.add('previewing');
      });
      b.addEventListener('mouseleave', () => b.classList.remove('previewing'));
      fixes.append(b);
    });
    body.append(fixes);
    if (issue.id === 'CANNOT_SUBMERGE' && a.design.presetId === 'kelp' && a.mass.netFullKg > 30) {
      body.append(el('div', 'doc-note', 'The Kelp Skiff demo: this is the one fix that gets her under.'));
    }
    wrap.append(head, body);
    head.addEventListener('click', () => {
      const open = this.expandedIssue === issue.id;
      this.expandedIssue = open ? null : issue.id;
      this.renderDoctor(a);
    });
    return wrap;
  }

  private previewFix(fix: Fix, a: Analysis): string {
    const key = `${fix.id}:${a.design.id}:${a.mass.dryMassKg.toFixed(1)}:${a.design.ballast.tanks.map((t) => t.volumeL).join(',')}`;
    const cached = this.previewCache.get(key);
    if (cached) return cached;
    try {
      const next = analyze(fix.apply(a.design));
      const m = next.mass;
      let line = `→ full flood ${m.netFullKg >= 0 ? '+' : ''}${Math.round(m.netFullKg)} kg · BG ${(m.bg * 100).toFixed(1)} cm`;
      if (next.score.verdict !== a.score.verdict) line += ` · ${next.score.verdict.toUpperCase()}`;
      this.previewCache.set(key, line);
      return line;
    } catch {
      return '';
    }
  }

  private applyFix(fix: Fix) {
    if (this.diveMode !== 'idle') this.endDive();
    this.store.set((d) => fix.apply(d));
    this.previewCache.clear();
    this.expandedIssue = null;
  }

  /* ------------------------------------------------------------- panel builders */

  private buildPanel(tab: TabId, a: Analysis): Panel {
    switch (tab) {
      case 'hull': return this.buildHull(a);
      case 'mass': return this.buildMass(a);
      case 'ballast': return this.buildBallast(a);
      case 'power': return this.buildPower(a);
      case 'crew': return this.buildCrew(a);
      case 'water': return this.buildWater(a);
    }
  }

  private statGrid(rows: Array<[string, string, string]>): HTMLElement {
    const g = el('div', 'stat-grid');
    rows.forEach(([k, v, s]) => {
      const item = el('div', 'stat');
      item.append(el('span', '', k), el('b', '', v), el('em', '', s));
      g.append(item);
    });
    return g;
  }

  private buildHull(a: Analysis): Panel {
    const p = new Panel(this);
    const d0 = a.design;

    const preset = p.section('Preset', 'load a boat or keep editing');
    const plist = el('div', 'preset-list');
    PRESET_META.forEach((meta) => {
      const b = button('', 'preset-btn', () => {
        window.location.hash = `#/yard/${meta.id}`;
      });
      b.innerHTML = `<b>${meta.index}</b><span>${meta.name}</span><em>${meta.line}</em>`;
      plist.append(b);
    });
    preset.append(plist);

    const identity = p.section('Identity');
    const idRow = el('div', 'field-row');
    const name = el('input', 'text-input');
    name.value = d0.name;
    name.maxLength = 40;
    name.setAttribute('aria-label', 'Design name');
    name.addEventListener('change', () => this.apply((d) => ({ ...d, name: name.value.trim() || 'Untitled boat' })));
    const num = el('input', 'text-input num');
    num.value = d0.hullNumber;
    num.maxLength = 10;
    num.setAttribute('aria-label', 'Hull number');
    num.addEventListener('change', () => this.apply((d) => ({ ...d, hullNumber: num.value.trim().toUpperCase() || 'Y-001' })));
    idRow.append(name, num);
    identity.append(idRow);

    const family = p.section('Hull family', 'the station table follows');
    family.append(p.segmented([
      { value: 'capsule', label: 'Capsule', note: 'Cylinder with rounded ends. Tender, cheap, roomy.' },
      { value: 'myring', label: 'Teardrop', note: 'Torpedo body: low drag, less volume.' },
      { value: 'superellipse', label: 'Boxy', note: 'Wide, stable work-class hull.' },
      { value: 'frame', label: 'Frame', note: 'Open-frame AUV: cylinders in a cage.' },
      { value: 'custom', label: 'Tapered', note: 'Custom taper, capsule family.' },
    ], (x) => x.design.hull.form, (d, v) => ({ ...d, hull: { ...d.hull, form: v as Design['hull']['form'] } })));

    const dims = p.section('Dimensions', 'metres');
    p.slider({
      label: 'Length', min: 1.8, max: 24, step: 0.05,
      get: (x) => x.design.hull.length,
      apply: (d, v) => ({ ...d, hull: { ...d.hull, length: +v.toFixed(2) } }),
      fmt: (v) => `${v.toFixed(2)} m`,
    });
    p.slider({
      label: 'Maximum diameter', min: 0.4, max: 3.4, step: 0.01,
      get: (x) => x.design.hull.diameter,
      apply: (d, v) => ({ ...d, hull: { ...d.hull, diameter: +v.toFixed(2) } }),
      fmt: (v) => `${v.toFixed(2)} m`,
    });
    let linked = true;
    const fineness = p.slider({
      label: 'Fineness ratio', min: 2, max: 16, step: 0.1,
      get: (x) => x.design.hull.length / x.design.hull.diameter,
      apply: (d, v) => ({ ...d, hull: { ...d.hull, diameter: +(d.hull.length / v).toFixed(2) } }),
      fmt: (v) => `${v.toFixed(1)} : 1`,
      hint: 'linked: scales diameter, holds length',
    });
    const linkBtn = button('LINKED', 'mini-action', () => {
      linked = !linked;
      fineness.disabled = !linked;
      linkBtn.textContent = linked ? 'LINKED' : 'READOUT';
      linkBtn.classList.toggle('on', linked);
    });
    linkBtn.classList.add('on');
    fineness.parentElement?.append(linkBtn);
    p.slider({
      label: 'Nose taper', min: 0, max: 1, step: 0.01,
      get: (x) => x.design.hull.noseTaper,
      apply: (d, v) => ({ ...d, hull: { ...d.hull, noseTaper: v } }),
      fmt: (v) => `${Math.round(v * 100)}%`,
    });
    p.slider({
      label: 'Tail taper', min: 0, max: 1, step: 0.01,
      get: (x) => x.design.hull.tailTaper,
      apply: (d, v) => ({ ...d, hull: { ...d.hull, tailTaper: v } }),
      fmt: (v) => `${Math.round(v * 100)}%`,
    });
    if (a.design.hull.form === 'superellipse') {
      p.slider({
        label: 'Boxiness', min: 2, max: 6, step: 0.1,
        get: (x) => x.design.hull.boxiness,
        apply: (d, v) => ({ ...d, hull: { ...d.hull, boxiness: v } }),
        fmt: (v) => `${v.toFixed(1)} (superellipse)`,
      });
    }

    const shell = p.section('Shell', 'strength vs mass');
    const mats = el('div', 'material-grid');
    MATERIALS.forEach((m) => {
      const b = button('', 'material-btn', () => this.apply((d) => ({ ...d, material: { ...d.material, id: m.id } })));
      b.innerHTML = `<b>${m.name}</b><em>${m.density} kg/m³ · ${m.yieldMpa} MPa</em>`;
      mats.append(b);
      p.addUpdate((x) => setClass(b, 'on', x.design.material.id === m.id));
    });
    shell.append(mats);
    p.slider({
      label: 'Wall thickness', min: 3, max: 60, step: 1,
      get: (x) => x.design.material.thickness,
      apply: (d, v) => setThickness(d, v),
      fmt: (v) => `${Math.round(v)} mm`,
      hint: 'the same wall gets heavier as the hull grows',
    });
    const autoRow = el('div', 'mini-row');
    const autoB = button('AUTO-THICKEN FOR DEPTH', 'mini-action', () => {
      this.apply((d) => setThickness(d, autoThickness(d)));
    });
    autoRow.append(autoB);
    shell.append(autoRow);

    const stats = p.section('Envelope');
    const grid = el('div', 'stat-grid');
    stats.append(grid);

    p.addUpdate((x) => {
      const m = x.mass;
      const tight = x.strength.si < 85;
      grid.innerHTML = [
        ['DISPLACEMENT', `${fmt(m.displacedVolume, 3)} m³`, `${fmt(m.displacedKg)} kg of seawater`],
        ['HULL MASS', `${fmt(m.hullMass.totalKg)} kg`, `${x.design.material.thickness} mm ${MATERIALS.find((y) => y.id === x.design.material.id)?.name}`],
        ['WETTED AREA', `${fmt(x.hull.wettedArea, 1)} m²`, `CP ${fmt(x.hull.cp, 2)} · block ${fmt(x.hull.block, 2)}`],
        ['DEPTH RATING', `${fmt(x.strength.maxDepth)} m`, `${x.strength.word} · SI ${fmt(x.strength.si)}`],
        ['DRY COST', `${fmt(m.dryCostKcr)} kcr`, `hull ${fmt(m.hullMass.costKcr)} · fit-out ${fmt(m.dryCostKcr - m.hullMass.costKcr)}`],
        ['NEUTRAL', `${Math.round(m.neutralFill * 100)}%`, `${fmt(m.tankLitre)} L of tanks`],
      ].map(([k, v, s]) => `<div class="stat${k === 'DEPTH RATING' && tight ? ' hot' : ''}"><span>${k}</span><b>${v}</b><em>${s}</em></div>`).join('');
      autoB.textContent = `AUTO-THICKEN TO ${autoThickness(x.design)} MM`;
    });

    return p;
  }

  private buildMass(a: Analysis): Panel {
    const p = new Panel(this);
    const compare = p.section('Weight against displacement', 'one bar, one truth');
    const cWrap = el('div', 'compare');
    cWrap.innerHTML = `<div class="compare-bar"><i class="c-dry"></i><i class="c-water"></i><i class="c-over"></i><b class="c-mark"></b></div>
      <div class="compare-legend"><span><i class="k-dry"></i>dry</span><span><i class="k-water"></i>ballast water</span><span><i class="k-reserve"></i>reserve</span></div>`;
    compare.append(cWrap);
    const cNums = el('div', 'compare-nums');
    compare.append(cNums);

    const range = p.section('Ballast range', 'empty → neutral → full');
    const rWrap = el('div', 'range-bar');
    rWrap.innerHTML = `<div class="range-track"><i class="range-fill"></i><b class="range-neutral"></b><b class="range-now"></b></div>
      <div class="range-ends"><span>empty</span><span>full</span></div>`;
    range.append(rWrap);
    const rNums = el('div', 'compare-nums');
    range.append(rNums);

    const stability = p.section('CG against CB', 'submerged righting moment');
    const sWrap = el('div', 'stability');
    stability.append(sWrap);

    const drag = p.section('Drag at cruise', 'where the resistance goes');
    const dWrap = el('div', 'drag');
    drag.append(dWrap);

    const ledger = p.section('Component ledger', 'mass · station · cost');
    const lWrap = el('div', 'ledger');
    ledger.append(lWrap);

    const place = p.section('Placement', 'move mass to move CG');
    const placeRows: Array<[ 'battery' | 'motor' | 'lifeSupport' | 'crew', string]> = [
      ['battery', 'Battery'], ['motor', 'Motor'], ['lifeSupport', 'Life support'], ['crew', 'Crew'],
    ];
    p.addUpdate((x) => {
      placeRows.forEach(([key, label]) => {
        const row = place.querySelector<HTMLElement>(`[data-place="${key}"]`);
        if (!row) return;
        const mount = x.design.layout[key]?.mount ?? (key === 'motor' ? 'low' : key === 'battery' ? 'low' : 'mid');
        row.querySelectorAll<HTMLButtonElement>('.mount-btn').forEach((b) => setClass(b, 'on', b.dataset.mount === mount));
        const read = row.querySelector<HTMLElement>('.place-station');
        if (read) {
          const st = x.design.layout[key]?.station ?? (key === 'motor' ? 0.35 : key === 'battery' ? -0.02 : key === 'lifeSupport' ? -0.08 : 0.02);
          read.textContent = `${st >= 0 ? '+' : ''}${st.toFixed(2)} L`;
        }
      });
    });
    placeRows.forEach(([key, label]) => {
      const row = el('div', 'place-row');
      row.dataset.place = key;
      const top = el('div', 'place-top');
      top.append(el('span', '', label));
      const station = el('em', 'place-station', '');
      top.append(station);
      const mounts = el('div', 'mounts');
      (['keel', 'low', 'mid', 'high', 'deck'] as const).forEach((m) => {
        const b = button(m, 'mount-btn', () => this.apply((d) => setItemMount(d, key, m)));
        b.dataset.mount = m;
        mounts.append(b);
      });
      row.append(top, mounts);
      if (key === 'battery' || key === 'crew' || key === 'lifeSupport') {
        const slider = el('input', 'range');
        slider.type = 'range';
        slider.min = '-0.4';
        slider.max = '0.4';
        slider.step = '0.01';
        slider.setAttribute('aria-label', `${label} station`);
        slider.addEventListener('input', () => {
          const v = +slider.value;
          this.apply((d) => setLayoutStation(d, key, v), true);
        });
        slider.addEventListener('change', () => this.endGesture());
        p.addUpdate((x) => {
          const st = x.design.layout[key]?.station ?? (key === 'battery' ? -0.02 : key === 'lifeSupport' ? -0.08 : 0.02);
          if (document.activeElement !== slider) slider.value = String(st);
        });
        row.append(slider);
      }
      place.append(row);
    });

    p.addUpdate((x) => {
      const m = x.mass;
      const total = Math.max(m.displacedKg, m.dryMassKg + m.waterFullKg);
      const dry = (m.dryMassKg / total) * 100;
      const water = (m.waterKg / total) * 100;
      const over = Math.max(0, (m.dryMassKg + m.waterKg - m.displacedKg) / total) * 100;
      const mark = (m.displacedKg / total) * 100;
      const bar = cWrap.querySelector<HTMLElement>('.compare-bar')!;
      bar.querySelector<HTMLElement>('.c-dry')!.style.width = `${dry}%`;
      bar.querySelector<HTMLElement>('.c-water')!.style.width = `${water}%`;
      const overEl = bar.querySelector<HTMLElement>('.c-over')!;
      overEl.style.width = `${over}%`;
      overEl.style.left = `${Math.min(100, dry + water)}%`;
      bar.querySelector<HTMLElement>('.c-mark')!.style.left = `${mark}%`;
      cNums.innerHTML = `<span><b>${fmt(m.dryMassKg)}</b> kg built</span><span><b>${fmt(m.waterKg)}</b> kg water</span><span><b>${m.netKg >= 0 ? '+' : ''}${fmt(m.netKg)}</b> kg ${m.netKg >= 0 ? 'light' : 'heavy'} now</span><span><b>${fmt(m.displacedKg)}</b> kg displaced</span>`;

      const cap = Math.max(1, m.tankLitre);
      const rFill = (m.tankWaterL / cap) * 100;
      const rNow = (m.tankWaterL / cap) * 100;
      const rNeutral = m.neutralFill * 100;
      const track = rWrap.querySelector<HTMLElement>('.range-track')!;
      track.querySelector<HTMLElement>('.range-fill')!.style.width = `${rFill}%`;
      track.querySelector<HTMLElement>('.range-neutral')!.style.left = `${rNeutral}%`;
      track.querySelector<HTMLElement>('.range-now')!.style.left = `${rNow}%`;
      rNums.innerHTML = `<span>empty <b>${fmt(m.netEmptyKg)} kg</b></span><span>neutral <b>${Math.round(rNeutral)}%</b></span><span>full <b>${fmt(m.netFullKg)} kg</b></span>`;

      const yMax = Math.max(m.cgY, m.cbY) * 1.18 + 0.05;
      const toY = (v: number) => 100 - (v / yMax) * 92;
      sWrap.innerHTML = `<svg viewBox="0 0 340 128" class="cg-svg" aria-label="CG and CB heights">
        <line x1="20" y1="110" x2="320" y2="110" class="cg-base"/>
        <path d="M70 110 Q70 34 170 34 Q270 34 270 110" fill="rgba(233,228,215,0.035)" stroke="rgba(233,228,215,0.25)"/>
        <line x1="16" y1="${toY(m.cgY)}" x2="324" y2="${toY(m.cgY)}" class="cg-rule"/>
        <line x1="16" y1="${toY(m.cbY)}" x2="324" y2="${toY(m.cbY)}" class="cb-rule"/>
        <line x1="300" y1="${toY(m.cgY)}" x2="300" y2="${toY(m.cbY)}" stroke="${m.bg >= 0 ? '#7fb58a' : '#c05b45'}" stroke-width="1.5" stroke-dasharray="4 3"/>
        <circle cx="170" cy="${toY(m.cgY)}" r="5" class="cg-dot"/>
        <circle cx="170" cy="${toY(m.cbY)}" r="5" class="cb-dot"/>
        <text x="182" y="${toY(m.cgY) + 4}" class="cg-label">CG ${(m.cgY * 100).toFixed(0)} cm</text>
        <text x="182" y="${toY(m.cbY) + 4}" class="cb-label">CB ${(m.cbY * 100).toFixed(0)} cm</text>
        <text x="20" y="20" class="cg-small">BG ${(m.bg * 100).toFixed(1)} cm · trim ${Math.round(m.trimKgM)} kg·m</text>
      </svg>`;

      const v = x.power.cruiseMs;
      const dr = dragAt(x.hull, x.design, v);
      const friction = 0.5 * (m.displacedKg / Math.max(1e-9, m.displacedVolume)) * v * v * dr.Cf * dr.k * x.hull.wettedArea;
      const append = Math.max(0, dr.resistance - friction);
      const fPct = dr.resistance > 0 ? (friction / dr.resistance) * 100 : 0;
      dWrap.innerHTML = `<div class="drag-bars">
        <div><span>FRICTION</span><i><b style="width:${fPct}%"></b></i><em>${fmt(friction, 0)} N</em></div>
        <div><span>APPENDAGE / FORM</span><i><b class="alt" style="width:${100 - fPct}%"></b></i><em>${fmt(append, 0)} N</em></div>
      </div><div class="drag-total"><span>total at ${fmt(x.power.cruiseKn, 1)} kn</span><b>${fmt(dr.resistance, 0)} N</b><span>Cd ${dr.Cd.toFixed(3)}</span></div>`;

      const max = Math.max(...m.items.map((i) => i.massKg), 1);
      lWrap.innerHTML = m.items.map((i) =>
        `<div class="led-row"><span class="led-group">${i.group}</span><span class="led-name">${i.name}</span><i class="led-bar"><b style="width:${(i.massKg / max) * 100}%"></b></i><b class="led-mass">${fmt(i.massKg, i.massKg < 10 ? 1 : 0)} kg</b><em>${i.station >= 0 ? '+' : ''}${i.station.toFixed(2)}</em><em>${i.costKcr >= 0.05 ? `${fmt(i.costKcr, 1)} kcr` : ''}</em></div>`).join('');
    });

    return p;
  }

  private buildBallast(a: Analysis): Panel {
    const p = new Panel(this);
    const d0 = a.design;

    const state = p.section('State', 'the tank is the throttle');
    const flags = el('div', 'flag-row');
    state.append(flags);
    const stateBtns = el('div', 'state-btns');
    stateBtns.append(
      button('EMPTY', 'state-btn', () => this.apply((d) => fillTanks(d, 0.02))),
      button('NEUTRAL', 'state-btn', () => this.apply((d) => fillTanks(d, this.latest?.mass.neutralFill ?? 0.5))),
      button('FULL', 'state-btn', () => this.apply((d) => fillTanks(d, 1))),
    );
    state.append(stateBtns);
    const master = p.slider({
      label: 'All tanks', min: 0.02, max: 1, step: 0.01,
      get: (x) => x.mass.tankLitre > 0 ? x.mass.tankWaterL / x.mass.tankLitre : 0,
      apply: (d, v) => fillTanks(d, v),
      fmt: (v) => `${Math.round(v * 100)}% flooded`,
      hint: 'flooding is free; pumping is not',
    });
    void master;
    const netLine = el('div', 'net-line');
    state.append(netLine);

    const tankSec = p.section('Tanks', '1–3 independent tanks');
    const tanksHost = el('div', 'tanks');
    tankSec.append(tanksHost);
    const tankActions = el('div', 'mini-row');
    tankActions.append(button(d0.ballast.tanks.length < 3 ? '+ ADD TANK (300 L)' : '+ ENLARGE LAST TANK', 'mini-action', () => {
      this.apply((d) => addTankVolume(d, 300));
    }));
    tankSec.append(tankActions);

    d0.ballast.tanks.forEach((tank, i) => {
      const uid = tank.uid;
      const card = el('div', 'tank');
      const head = el('div', 'tank-head');
      const title = el('div', 'tank-title');
      title.innerHTML = `<b>Tank ${i + 1}</b><span>${tank.volumeL >= 1000 ? `${(tank.volumeL / 1000).toFixed(1)} m³` : `${Math.round(tank.volumeL)} L`}</span>`;
      const blow = button('BLOW', 'blow-btn', () => this.apply((d) => setTankField(d, uid, 'blow', !d.ballast.tanks.find((x) => x.uid === uid)?.blow)));
      const remove = button('×', 'remove-btn', () => {
        this.apply((d) => removeTank(d, uid));
      });
      remove.title = 'Remove this tank';
      head.append(title, blow, remove);
      card.append(head);
      p.root.append(card);

      p.slider({
        label: 'Volume', min: 20, max: 2500, step: 10,
        get: (x) => x.design.ballast.tanks.find((t) => t.uid === uid)?.volumeL ?? 0,
        apply: (d, v) => setTankField(d, uid, 'volumeL', v),
        fmt: (v) => `${fmt(v)} L · ${fmt(v * 1.06)} L external`,
      });
      p.slider({
        label: 'Station', min: -0.5, max: 0.5, step: 0.01,
        get: (x) => x.design.ballast.tanks.find((t) => t.uid === uid)?.station ?? 0,
        apply: (d, v) => setTankStation(d, uid, v),
        fmt: (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)} L`,
      });
      p.slider({
        label: 'Pump rate', min: 1, max: 200, step: 1,
        get: (x) => x.design.ballast.tanks.find((t) => t.uid === uid)?.pumpLpm ?? 0,
        apply: (d, v) => setTankField(d, uid, 'pumpLpm', v),
        fmt: (v) => `${Math.round(v)} L/min`,
      });
      p.slider({
        label: 'Pump power', min: 20, max: 3000, step: 10,
        get: (x) => x.design.ballast.tanks.find((t) => t.uid === uid)?.pumpW ?? 0,
        apply: (d, v) => setTankField(d, uid, 'pumpW', v),
        fmt: (v) => `${fmt(v)} W`,
        hint: 'at depth the pump is flow-limited by power',
      });
      p.addUpdate((x) => {
        const t = x.design.ballast.tanks.find((y) => y.uid === uid);
        if (!t) return;
        title.innerHTML = `<b>Tank ${i + 1}</b><span>${t.volumeL >= 1000 ? `${(t.volumeL / 1000).toFixed(1)} m³` : `${Math.round(t.volumeL)} L`} · ${Math.round(t.fill * 100)}%</span>`;
        setClass(blow, 'on', t.blow);
      });
    });

    const airSec = p.section('Emergency air', 'the only fast way up');
    airSec.append(p.segmented([
      { value: '0', label: 'None' }, { value: '25', label: '25 L' },
      { value: '75', label: '75 L' }, { value: '120', label: '120 L' },
    ], (x) => String(x.design.hotel.airL), (d, v) => setAir(d, +v)));
    const airInfo = el('div', 'air-info');
    airSec.append(airInfo);
    const fit = button('FIT EMERGENCY BLOW TO LARGEST TANK', 'mini-action', () => this.apply(fitBlow));
    airSec.append(fit);

    const pumpSec = p.section('Pump budget', 'flow falls with depth');
    const pumpInfo = el('div', 'pump-info');
    pumpSec.append(pumpInfo);

    const trimSec = p.section('Trim ballast', 'lead, not water');
    const trimHost = el('div', 'trims');
    trimSec.append(trimHost);
    const trimActions = el('div', 'mini-row');
    trimActions.append(
      button('+25 KG KEEL', 'mini-action', () => this.apply((d) => addTrim(d, 25, 'keel'))),
      button('+100 KG KEEL', 'mini-action', () => this.apply((d) => addTrim(d, 100, 'keel'))),
      button('+25 KG DECK', 'mini-action', () => this.apply((d) => addTrim(d, 25, 'deck'))),
    );
    trimSec.append(trimActions);
    d0.trim.forEach((trim) => {
      const row = el('div', 'trim-row');
      const name = el('div', 'trim-name');
      name.innerHTML = `<b>${fmt(trim.massKg)} kg</b><span>${trim.fixed ? 'fixed lead' : 'adjustable'}</span>`;
      const sel = el('select', 'trim-select');
      (['keel', 'low', 'mid', 'high', 'deck'] as const).forEach((m) => {
        const o = el('option', '', m);
        o.value = m;
        if (trim.mount === m) o.selected = true;
        sel.append(o);
      });
      sel.addEventListener('change', () => this.apply((d) => setTrimMount(d, trim.uid, sel.value as Design['trim'][number]['mount'])));
      const station = el('input', 'range trim-range');
      station.type = 'range';
      station.min = '-0.5'; station.max = '0.5'; station.step = '0.01';
      station.value = String(trim.station);
      station.addEventListener('input', () => {
        const v = +station.value;
        this.apply((d) => ({
          ...d,
          trim: d.trim.map((t) => t.uid === trim.uid ? { ...t, station: v } : t),
        }), true);
      });
      station.addEventListener('change', () => this.endGesture());
      const del = button('×', 'remove-btn', () => this.apply((d) => removeTrim(d, trim.uid)));
      row.append(name, sel, station, del);
      p.addUpdate((x) => {
        const t = x.design.trim.find((y) => y.uid === trim.uid);
        if (!t) return;
        name.innerHTML = `<b>${fmt(t.massKg)} kg</b><span>${t.fixed ? 'fixed lead' : 'adjustable'}</span>`;
        if (document.activeElement !== sel) sel.value = t.mount;
        if (document.activeElement !== station) station.value = String(t.station);
      });
      trimHost.append(row);
    });

    p.addUpdate((x) => {
      const m = x.mass;
      const ids = new Set(x.issues.map((i) => i.id));
      const chips: Array<[string, boolean, string]> = [
        ['CAN SUBMERGE', !ids.has('CANNOT_SUBMERGE'), 'at full flood'],
        ['CAN SURFACE', !ids.has('CANNOT_SURFACE'), 'on blown tanks'],
        ['EMERGENCY BLOW', !ids.has('NO_EMERGENCY_BLOW'), 'air + valve'],
        ['WITHIN BLOW DEPTH', !ids.has('BLOW_TOO_DEEP'), '120 m limit'],
        ['TRIM NEAR CG', !ids.has('TRIM_TANK_FORWARD'), 'tank arm'],
      ];
      flags.innerHTML = chips.map(([label, ok, note]) =>
        `<span class="flag ${ok ? 'ok' : 'bad'}"><i></i>${label}<em>${note}</em></span>`).join('');
      netLine.innerHTML = `<span>At ${Math.round((m.tankLitre ? m.tankWaterL / m.tankLitre : 0) * 100)}% flood</span><b class="${m.netKg >= 0 ? 'up' : 'down'}">${m.netKg >= 0 ? '+' : ''}${fmt(m.netKg)} kg</b><em>${m.netKg > 0.2 ? 'she floats' : m.netKg < -0.2 ? 'she sinks' : 'neutral'}</em>`;
      stateBtns.querySelectorAll<HTMLButtonElement>('.state-btn').forEach((b) => {
        const label = b.textContent;
        const on = label === 'EMPTY' ? m.tankWaterL / Math.max(1, m.tankLitre) <= 0.03
          : label === 'FULL' ? m.tankWaterL / Math.max(1, m.tankLitre) >= 0.98
            : Math.abs(m.tankWaterL / Math.max(1, m.tankLitre) - m.neutralFill) < 0.015;
        setClass(b, 'on', on);
      });
      airInfo.innerHTML = `<div><span>FREE AIR</span><b>${fmt(x.design.hotel.airL * 200)} L</b></div><div><span>BLOW CAPACITY</span><b>${Math.max(...x.design.ballast.tanks.map((t) => t.blow ? t.volumeL * (1 + Math.min(x.design.water.targetDepth, 120) / 10) * 1.2 : 0), 0).toLocaleString('en-US', { maximumFractionDigits: 0 })} L used</b></div>`;
      const totalPump = x.design.ballast.tanks.reduce((s, t) => s + t.pumpW, 0);
      const rate = x.design.ballast.tanks.reduce((s, t) => s + t.pumpLpm, 0);
      const depth = Math.max(1, x.design.water.targetDepth);
      const limit = totalPump > 0 ? Math.min(rate, (totalPump / (9.81 * 1025 * depth / 0.55)) * 60000) : 0;
      const minutes = rate > 0 ? m.tankLitre / rate : 0;
      pumpInfo.innerHTML = `<div><span>PUMP RATE</span><b>${fmt(rate)} L/min</b></div>
        <div><span>AT ${Math.round(depth)} M</span><b>${fmt(limit)} L/min</b></div>
        <div><span>FULL EMPTY</span><b>${fmt(minutes, 1)} min</b></div>
        <div><span>POWER</span><b>${fmt(totalPump)} W</b></div>`;
    });

    return p;
  }

  private buildPower(a: Analysis): Panel {
    const p = new Panel(this);
    const store = p.section('Storage', 'energy is the expensive mass');
    store.append(p.segmented(STORAGE.map((s) => ({
      value: s.id, label: s.name, note: `${s.whKg} Wh/kg · ${s.cRate}C`,
    })), (x) => x.design.energy.storage, (d, v) => setStorage(d, v as Design['energy']['storage'])));

    p.slider({
      label: 'Usable pack', min: 0.5, max: 40, step: 0.1,
      get: (x) => x.design.energy.capacityKwh,
      apply: (d, v) => setCapacity(d, v),
      fmt: (v) => `${v.toFixed(1)} kWh`,
      hint: 'usable capacity after the reserve',
    });
    const packLine = el('div', 'pack-line');
    store.append(packLine);
    const autoRow = el('div', 'mini-row');
    const autoPack = button('SIZE PACK TO BRIEF', 'mini-action', () => {
      const s = STORAGE.find((y) => y.id === this.latest?.design.energy.storage) ?? STORAGE[1]!;
      const need = (this.latest?.power.missionEnergyKwh ?? 1) / s.usable;
      this.apply((d) => setCapacity(d, Math.ceil((need * 1.05) * 10) / 10));
    });
    autoRow.append(autoPack);
    store.append(autoRow);

    const drive = p.section('Drivetrain');
    const motorRow = el('div', 'select-row');
    motorRow.append(el('span', '', 'Motor'));
    const motorSel = el('select', 'select');
    ['mot-06', 'mot-12', 'mot-25', 'mot-50', 'mot-100', 'mot-180'].forEach((id) => {
      const def = BY_ID.get(id)!;
      const o = el('option', '', def.name);
      o.value = id;
      motorSel.append(o);
    });
    motorSel.addEventListener('change', () => this.apply((d) => ({ ...d, energy: { ...d.energy, motorId: motorSel.value } })));
    motorRow.append(motorSel);
    drive.append(motorRow);

    const propRow = el('div', 'select-row');
    propRow.append(el('span', '', 'Propeller'));
    const propSel = el('select', 'select');
    ['prop-20', 'prop-28', 'prop-35', 'prop-45', 'prop-60', 'prop-90'].forEach((id) => {
      const def = BY_ID.get(id)!;
      const o = el('option', '', def.name);
      o.value = id;
      propSel.append(o);
    });
    propSel.addEventListener('change', () => this.apply((d) => nextPropTo(d, propSel.value)));
    propRow.append(propSel);
    drive.append(propRow);

    p.slider({
      label: 'Pitch ratio', min: 0.5, max: 1.4, step: 0.01,
      get: (x) => x.design.energy.pitchRatio,
      apply: (d, v) => ({ ...d, energy: { ...d.energy, pitchRatio: v } }),
      fmt: (v) => `${v.toFixed(2)} D`,
    });
    drive.append(p.segmented([
      { value: '3', label: '3 blades' }, { value: '4', label: '4 blades' }, { value: '5', label: '5 blades' },
    ], (x) => String(x.design.energy.blades), (d, v) => ({ ...d, energy: { ...d.energy, blades: +v as 3 | 4 | 5 } })));

    const speed = p.section('Speed & stamina', 'the propeller curve, solved');
    const speedGrid = el('div', 'stat-grid');
    speed.append(speedGrid);
    const energySec = p.section('Mission energy', 'where the pack goes');
    const energyWrap = el('div', 'energy');
    energySec.append(energyWrap);

    const hotel = p.section('Hotel load', 'every watt is endurance');
    hotel.append(p.toggleRow('Interior + flood lights', '40 W', (x) => x.design.hotel.lights, (d) => toggleHotel(d, 'lights')));
    hotel.append(p.toggleRow('Electronics + navigation', '90 W', (x) => x.design.hotel.electronics, (d) => toggleHotel(d, 'electronics')));
    hotel.append(p.toggleRow('Beacon', '5 W · 1 kg', (x) => x.design.hotel.beacon, (d) => toggleHotel(d, 'beacon')));
    hotel.append(p.toggleRow('Folding skids', 'adds drag, saves the hull', (x) => x.design.hotel.skids, (d) => toggleHotel(d, 'skids')));
    hotel.append(p.toggleRow('Dive compressor', 'recharge air on the surface', (x) => x.design.hotel.compressor, (d) => toggleHotel(d, 'compressor')));

    p.addUpdate((x) => {
      const pw = x.power;
      const s = STORAGE.find((z) => z.id === x.design.energy.storage) ?? STORAGE[1]!;
      packLine.innerHTML = `<span><b>${fmt((x.design.energy.capacityKwh * 1000) / s.whKg, 0)} kg</b> pack</span><span><b>${fmt((x.design.energy.capacityKwh * 1000) / s.whL, 0)} L</b> volume</span><span><b>${fmt(pw.packMaxW / 1000, 1)} kW</b> peak</span><span><b>${fmt(x.design.energy.capacityKwh * s.kcrKwh, 1)} kcr</b></span>`;
      if (document.activeElement !== motorSel) motorSel.value = x.design.energy.motorId;
      if (document.activeElement !== propSel) propSel.value = x.design.energy.propId;
      speedGrid.innerHTML = [
        ['TOP SPEED', `${fmt(pw.topSpeedKn, 1)} kn`, `${fmt(pw.topSpeedMs * 1.94384, 1)} kn at the shaft limit`],
        ['CRUISE', `${fmt(pw.cruiseKn, 1)} kn`, 'least energy per kilometre'],
        ['ENDURANCE', fmtDuration(pw.enduranceH), `at cruise · ${fmt(pw.cruiseMs * 3.6, 1)} km/h`],
        ['RANGE', `${fmt(pw.rangeKm)} km`, `brief needs ${fmt(x.mission.rangeKm)} km`],
        ['PROP', `${fmt(pw.propDiameter, 2)} m · ${pw.blades} blade`, `η ${pw.etaProp.toFixed(2)} · slip ${(pw.slip * 100).toFixed(0)}%`],
        ['HOTEL', `${fmt(pw.auxW)} W`, `lights ${pw.hotelW} W · payload ${pw.payloadW} W · LS ${pw.lsW} W`],
      ].map(([k, v, sub]) => `<div class="stat"><span>${k}</span><b>${v}</b><em>${sub}</em></div>`).join('');
      const b = pw.energyBreakdown;
      const total = Math.max(pw.usableKwh, b.propulsionKwh + b.hotelKwh + b.ballastKwh + b.reserveKwh);
      const w = (n: number) => (n / total) * 100;
      energyWrap.innerHTML = `<div class="energy-bar">
        <i class="e-prop" style="width:${w(b.propulsionKwh)}%"></i>
        <i class="e-hotel" style="width:${w(b.hotelKwh)}%"></i>
        <i class="e-ballast" style="width:${w(b.ballastKwh)}%"></i>
        <i class="e-reserve" style="width:${w(b.reserveKwh)}%"></i>
      </div>
      <div class="compare-nums"><span><b>${fmt(pw.missionEnergyKwh, 2)}</b> of ${fmt(pw.usableKwh, 1)} kWh</span><span>${pw.missionEnergyKwh <= pw.usableKwh ? 'within the pack' : `${fmt(pw.missionEnergyKwh - pw.usableKwh, 2)} kWh short`}</span></div>
      <div class="energy-legend"><span><i class="e-prop"></i>transit ${fmt(b.propulsionKwh, 2)}</span><span><i class="e-hotel"></i>hold ${fmt(b.hotelKwh, 2)}</span><span><i class="e-ballast"></i>ballast ${fmt(b.ballastKwh, 2)}</span><span><i class="e-reserve"></i>reserve ${fmt(b.reserveKwh, 2)}</span></div>`;
      autoPack.textContent = `SIZE PACK TO BRIEF · ${fmt(Math.ceil((pw.missionEnergyKwh / s.usable) * 10) / 10, 1)} KWH`;
    });

    return p;
  }

  private buildCrew(a: Analysis): Panel {
    const p = new Panel(this);
    const d0 = a.design;
    const people = p.section('Crew', 'each seat is 95 kg plus support');
    const stepper = el('div', 'stepper');
    const minus = button('−', 'step-btn', () => this.apply((d) => setCrew(d, d.crew.count - 1)));
    const count = el('b', 'step-count', String(d0.crew.count));
    const plus = button('+', 'step-btn', () => this.apply((d) => setCrew(d, d.crew.count + 1)));
    stepper.append(minus, count, plus);
    people.append(stepper);
    const crewInfo = el('div', 'crew-info');
    people.append(crewInfo);

    p.slider({
      label: 'O₂ bottles', min: 0, max: 60, step: 0.5,
      get: (x) => x.design.crew.o2BottlesKg,
      apply: (d, v) => ({ ...d, crew: { ...d.crew, o2BottlesKg: v } }),
      fmt: (v) => `${v.toFixed(1)} kg`,
      hint: '0.84 kg per person-day',
    });
    p.slider({
      label: 'CO₂ scrubber', min: 0, max: 60, step: 0.5,
      get: (x) => x.design.crew.scrubberKg,
      apply: (d, v) => ({ ...d, crew: { ...d.crew, scrubberKg: v } }),
      fmt: (v) => `${v.toFixed(1)} kg`,
      hint: '1.0 kg per person-day',
    });
    const life = p.section('Life support endurance', 'oxygen and scrubbing');
    const lifeWrap = el('div', 'life');
    life.append(lifeWrap);

    const payloadSec = p.section('Payload', 'add the tools the brief asks for');
    const payGrid = el('div', 'payload-grid');
    const payIds = ['pay-cam', 'pay-cam4k', 'pay-sonar', 'pay-sidescan', 'pay-arm', 'pay-sampler', 'pay-ctd', 'pay-box', 'pay-drop', 'pay-o2'];
    payIds.forEach((id) => {
      const def = BY_ID.get(id)!;
      const b = button('', 'payload-btn', () => this.apply((d) => addPayload(d, id)));
      b.innerHTML = `<b>${def.name.replace(/ · .*/, '')}</b><span>${def.massKg} kg · ${def.powerW} W</span>`;
      payGrid.append(b);
    });
    payloadSec.append(payGrid);
    const payList = el('div', 'payload-list');
    payloadSec.append(payList);

    p.addUpdate((x) => {
      count.textContent = String(x.design.crew.count);
      minus.disabled = x.design.crew.count <= 0;
      plus.disabled = x.design.crew.count >= 6;
      const m = x.mass;
      crewInfo.innerHTML = `<div><span>HABITABLE</span><b>${fmt(m.habitableVolumeL / 1000, 2)} m³</b></div>
        <div><span>PER CREW</span><b class="${m.crewVolumePerPerson < 0.9 && x.design.crew.count > 0 ? 'alarm' : ''}">${x.design.crew.count ? `${fmt(m.crewVolumePerPerson, 2)} m³` : '—'}</b></div>
        <div><span>SUPPORT UNIT</span><b>${m.lsUnit ? m.lsUnit.name.replace('Life-support unit · ', 'LS-') : 'none'}</b></div>
        <div><span>MISSION CREW</span><b>${x.mission.crew} required</b></div>`;
      lifeWrap.innerHTML = x.design.crew.count === 0
        ? `<div class="life-empty">No crew aboard. The hull is all battery and payload.</div>`
        : `<div class="life-row"><span>O₂</span><i><b style="width:${Math.min(100, (x.power.o2Hours / Math.max(1, x.power.missionHours)) * 100)}%"></b></i><em>${fmtDuration(x.power.o2Hours)}</em></div>
          <div class="life-row"><span>CO₂</span><i><b class="alt" style="width:${Math.min(100, (x.power.co2Hours / Math.max(1, x.power.missionHours)) * 100)}%"></b></i><em>${fmtDuration(x.power.co2Hours)}</em></div>
          <div class="life-row"><span>ELECTRIC</span><i><b class="third" style="width:${Math.min(100, (x.power.elecHours / Math.max(1, x.power.missionHours)) * 100)}%"></b></i><em>${fmtDuration(x.power.elecHours)}</em></div>
          <div class="life-note">Mission needs ${fmtDuration(x.power.missionHours)} · ${fmt(x.power.o2Kg, 1)} kg O₂ + ${fmt(x.power.scrubberKg, 1)} kg scrubber aboard</div>`;
      payList.innerHTML = x.design.payload.length === 0
        ? `<div class="payload-empty">No payload. A submarine without a job.</div>`
        : x.design.payload.map((pl) => {
          const def = BY_ID.get(pl.defId);
          return `<div class="payload-row"><span>${def?.name ?? pl.defId}</span><em>${def?.massKg ?? 0} kg · ${pl.station >= 0 ? '+' : ''}${pl.station.toFixed(2)} L</em><button data-uid="${pl.uid}" class="remove-btn" title="Remove">×</button></div>`;
        }).join('');
      payList.querySelectorAll<HTMLButtonElement>('button[data-uid]').forEach((b) => {
        b.addEventListener('click', () => this.apply((d) => removePayload(d, b.dataset.uid!)));
      });
    });

    return p;
  }

  private buildWater(a: Analysis): Panel {
    const p = new Panel(this);
    const d0 = a.design;

    const missionSec = p.section('Mission brief', 'load targets, then edit freely');
    const missionList = el('div', 'mission-list');
    MISSIONS.forEach((m) => {
      const b = button('', 'mission-btn', () => this.apply((d) => ({
        ...d,
        missionId: m.id,
        water: { ...d.water, density: m.density, targetDepth: m.depth, holdMinutes: m.holdMinutes, targetRangeKm: m.rangeKm },
      })));
      b.innerHTML = `<b>${m.name}</b><span>${m.depth} m · ${m.holdMinutes} min · ${m.rangeKm} km</span><em>${m.tags.join(' · ')}</em>`;
      missionList.append(b);
      p.addUpdate((x) => setClass(b, 'on', x.design.missionId === m.id));
    });
    missionSec.append(missionList);

    const sea = p.section('Seawater', 'density changes everything');
    sea.append(p.segmented([
      { value: 'fresh', label: 'Fresh', note: '1000 kg/m³' },
      { value: 'brackish', label: 'Brackish', note: '1012 kg/m³' },
      { value: 'salt', label: 'Salt', note: '1025 kg/m³' },
    ], (x) => x.design.water.density, (d, v) => ({ ...d, water: { ...d.water, density: v as Design['water']['density'] } })));

    const dive = p.section('Depth & time', 'the target she must survive');
    p.slider({
      label: 'Target depth', min: 5, max: 500, step: 1,
      get: (x) => x.design.water.targetDepth,
      apply: (d, v) => ({ ...d, water: { ...d.water, targetDepth: Math.round(v) } }),
      fmt: (v) => `${Math.round(v)} m`,
      hint: 'checked against the 1.5× collapse pressure',
    });
    p.slider({
      label: 'Hold on station', min: 5, max: 240, step: 5,
      get: (x) => x.design.water.holdMinutes,
      apply: (d, v) => ({ ...d, water: { ...d.water, holdMinutes: Math.round(v) } }),
      fmt: (v) => `${Math.round(v)} min`,
    });
    p.slider({
      label: 'Range target', min: 1, max: 250, step: 1,
      get: (x) => x.design.water.targetRangeKm,
      apply: (d, v) => ({ ...d, water: { ...d.water, targetRangeKm: Math.round(v) } }),
      fmt: (v) => `${Math.round(v)} km`,
    });
    const env = el('div', 'env-line');
    dive.append(env);

    const checks = p.section('Brief checks', 'pass or fail, with the number');
    const checkList = el('div', 'checks');
    checks.append(checkList);

    p.addUpdate((x) => {
      const d = x.design;
      env.innerHTML = `<div><span>PRESSURE</span><b>${(1 + (DENSITIES[d.water.density] * 9.81 * d.water.targetDepth) / 101325).toFixed(2)} bar</b></div>
        <div><span>DENSITY</span><b>${DENSITIES[d.water.density]} kg/m³</b></div>
        <div><span>SEABED</span><b>${d.water.targetDepth > 200 ? 'abyssal' : d.water.targetDepth > 60 ? 'deep shelf' : 'shelf'}</b></div>`;
      checkList.innerHTML = x.checks.map((c) =>
        `<div class="check ${c.pass ? 'ok' : 'bad'}"><i></i><span>${c.label}</span><b>${c.detail}</b><em>${c.pass ? 'PASS' : 'FAIL'} · target ${c.target}</em></div>`).join('');
      missionList.querySelectorAll<HTMLButtonElement>('.mission-btn').forEach((b, i) => {
        setClass(b, 'on', MISSIONS[i]!.id === d.missionId);
      });
    });

    const brief = p.section('The brief', '');
    const briefText = el('div', 'brief');
    brief.append(briefText);
    p.addUpdate((x) => {
      const m = x.mission;
      briefText.innerHTML = `<p><b>${m.name}.</b> ${m.crew > 0 ? `${m.crew} crew` : 'Uncrewed'} to ${m.depth} m for ${m.holdMinutes} minutes, ${m.rangeKm} km of transit, carrying ${m.tags.join(' and ')}. Budget ${m.budgetKcr} kcr.</p>
        <div class="brief-meta"><span>${x.design.crew.count} aboard</span><span>${x.design.payload.length} payload items</span><span>${fmt(x.mass.dryCostKcr)} / ${m.budgetKcr} kcr</span></div>`;
    });

    return p;
  }

  /* ------------------------------------------------------------------- share */

  async openShare() {
    if (!this.latest) return;
    const a = this.latest;
    this.shareLayer.hidden = false;
    document.body.classList.add('share-open');
    this.shareStatus.textContent = 'Rendering design card…';
    this.shareImg.removeAttribute('src');
    this.shareLinkInput.value = '';
    try {
      const [payload, canvas] = await Promise.all([encodeDesign(a.design), renderCard(a)]);
      this.shareCanvas = canvas;
      this.shareImg.src = canvas.toDataURL('image/png');
      const base = `${location.origin}${location.pathname.replace(/\/index\.html$/, '/')}`;
      const link = shareLink(payload, base);
      this.shareLinkInput.value = link;
      this.shareStatus.textContent = `${(payload.length / 1024).toFixed(1)} kB encoded · ${canvas.width / 2} × ${canvas.height / 2} card`;
      const spec = this.shareLayer.querySelector<HTMLElement>('.share-spec');
      if (spec) {
        spec.innerHTML = [
          ['DISPLACES', `${fmt(a.mass.displacedKg)} kg`],
          ['DRY MASS', `${fmt(a.mass.dryMassKg)} kg`],
          ['DEPTH', `${fmt(a.strength.maxDepth)} m`],
          ['ENDURANCE', `${fmt(a.power.enduranceH, 1)} h`],
          ['RANGE', `${fmt(a.power.rangeKm)} km`],
          ['COST', `${fmt(a.mass.dryCostKcr)} kcr`],
        ].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
      }
    } catch (err) {
      console.error(err);
      this.shareStatus.textContent = 'Could not render the card in this browser.';
    }
  }

  private closeShare() {
    this.shareLayer.hidden = true;
    document.body.classList.remove('share-open');
  }

  private async copyShareLink() {
    const ok = await copyText(this.shareLinkInput.value);
    this.shareStatus.textContent = ok ? 'Link copied to clipboard.' : 'Copy failed — select the field and copy manually.';
    window.setTimeout(() => {
      if (this.shareLinkInput.value) this.shareStatus.textContent = 'The link encodes the whole design.';
    }, 2400);
  }

  /* -------------------------------------------------------------------- dive */

  startDive() {
    if (!this.latest || this.diveMode !== 'idle') return;
    const a = this.latest;
    this.dive = new DiveSim(a);
    this.diveDesign = a.design;
    this.diveMode = 'running';
    this.viewBeforeDive = this.view;
    this.onDiveModeRequest(true);
    this.stage.classList.add('diving');
    this.sheet.classList.add('diving');
    this.stageDive.classList.add('visible');
    this.rail.classList.add('locked');
    this.buildDiveStage(this.dive);
    this.buildDiveSheet(this.dive);
    this.diveLast = performance.now();
    this.diveRaf = requestAnimationFrame(this.diveTick);
  }

  private diveTick = (now: number) => {
    if (!this.dive || this.diveMode !== 'running') return;
    const dt = Math.min(0.08, (now - this.diveLast) / 1000);
    this.diveLast = now;
    this.dive.update(dt);
    this.updateDiveLive(this.dive);
    if (this.dive.done) {
      this.finishDive();
      return;
    }
    this.diveRaf = requestAnimationFrame(this.diveTick);
  };

  private buildDiveStage(sim: DiveSim) {
    const target = sim.targetDepth;
    const w = 800;
    const h = 300;
    const padL = 52;
    const padR = 24;
    const padT = 32;
    const padB = 34;
    const xOf = (t: number) => padL + (t / sim.totalDur) * (w - padL - padR);
    const yOf = (d: number) => padT + (d / Math.max(1, target)) * (h - padT - padB);
    const clipProfile = (stop: number) => {
      const out: Array<{ x: number; y: number; t: number; d: number }> = [
        { t: 0, d: 0, x: xOf(0), y: yOf(0) },
      ];
      let acc = 0;
      for (const ph of sim.phases) {
        const t0 = acc;
        const t1 = acc + ph.dur;
        if (stop >= t1) {
          out.push({ t: t1, d: ph.to, x: xOf(t1), y: yOf(ph.to) });
        } else {
          const u = ph.dur > 0 ? Math.max(0, Math.min(1, (stop - t0) / ph.dur)) : 1;
          const d = ph.from + (ph.to - ph.from) * u;
          out.push({ t: stop, d, x: xOf(stop), y: yOf(d) });
          break;
        }
        acc = t1;
      }
      return out;
    };
    const pathOf = (pts: Array<{ x: number; y: number }>) =>
      pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const planPts = clipProfile(sim.totalDur);
    const donePts = clipProfile(Math.min(sim.elapsed, sim.stopTime));
    const planLine = pathOf(planPts);
    const line = pathOf(donePts);
    const area = `${line} L${donePts[donePts.length - 1]!.x.toFixed(1)} ${(h - padB).toFixed(1)} L${xOf(0).toFixed(1)} ${(h - padB).toFixed(1)} Z`;
    const grid: string[] = [];
    const stepDepth = target > 200 ? 100 : target > 80 ? 40 : target > 30 ? 10 : 5;
    for (let d = 0; d <= target + 0.1; d += stepDepth) {
      const y = yOf(d);
      grid.push(`<line x1="${padL - 8}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" class="dp-grid"/>
        <text x="${padL - 14}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="dp-label">${Math.round(d)}</text>`);
    }
    let acc = 0;
    const bounds = sim.phases.slice(0, -1).map((ph) => {
      acc += ph.dur;
      return `<line x1="${xOf(acc).toFixed(1)}" y1="${padT}" x2="${xOf(acc).toFixed(1)}" y2="${h - padB}" class="dp-bound"/>
        <text x="${(xOf(acc) + 6).toFixed(1)}" y="${padT - 8}" class="dp-phase">${ph.id.toUpperCase()}</text>`;
    }).join('');
    const stop = sim.failure && sim.elapsed >= sim.failure.at
      ? `<g class="dp-stopfail"><circle cx="${donePts[donePts.length - 1]!.x.toFixed(1)}" cy="${donePts[donePts.length - 1]!.y.toFixed(1)}" r="6"/><text x="${(donePts[donePts.length - 1]!.x + 10).toFixed(1)}" y="${(donePts[donePts.length - 1]!.y - 9).toFixed(1)}">${sim.failure!.code}</text></g>`
      : '';

    this.stageDive.innerHTML = `<div class="dive-ui">
      <div class="dive-head">
        <div class="dive-kicker"><b>DIVE TEST</b><span>${this.latest?.design.hullNumber ?? ''} · ${target} M · ${this.latest?.design.water.holdMinutes ?? 0} MIN HOLD</span></div>
        <div class="dive-phase-name" id="dive-phase">FLOODING MAIN BALLAST</div>
      </div>
      <div class="dive-readouts">
        <div class="dive-depth"><b id="dive-depth">0.0</b><span>m</span><em>of ${target} m</em></div>
        <div class="dive-side">
          <div><span>MISSION CLOCK</span><b id="dive-clock">00:00</b></div>
          <div><span>ENERGY</span><b id="dive-energy">0.00 kWh</b></div>
          <div><span>O₂</span><b id="dive-o2">—</b></div>
        </div>
      </div>
      <div class="dive-chart">
        <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-label="Depth profile">
          <path d="${planLine}" class="dp-plan"/>
          <path d="${area}" class="dp-area"/>
          <path d="${line}" class="dp-line"/>
          ${grid.join('')}
          ${bounds}
          ${stop}
          <circle id="dive-dot" cx="${donePts[donePts.length - 1]!.x.toFixed(1)}" cy="${donePts[donePts.length - 1]!.y.toFixed(1)}" r="5" class="dp-dot"/>
          <line id="dive-dotline" x1="${donePts[donePts.length - 1]!.x.toFixed(1)}" y1="${padT}" x2="${donePts[donePts.length - 1]!.x.toFixed(1)}" y2="${h - padB}" class="dp-now"/>
        </svg>
      </div>
      <div class="dive-log" id="dive-log"></div>
    </div>`;
    this.updateDiveLive(sim);
  }

  private updateDiveLive(sim: DiveSim) {
    if (!this.stageDive || this.diveMode === 'idle') return;
    this.onDiveDepthRequest(sim.depth);
    const depthEl = this.stageDive.querySelector<HTMLElement>('#dive-depth');
    if (depthEl) depthEl.textContent = sim.depth.toFixed(1);
    const phaseEl = this.stageDive.querySelector<HTMLElement>('#dive-phase');
    if (phaseEl) {
      phaseEl.textContent = sim.done
        ? (sim.pass ? 'DIVE COMPLETE · PASS' : `DIVE FAILED · ${sim.failure?.code ?? 'STOP'}`)
        : sim.phaseLabel.toUpperCase();
    }
    const clockEl = this.stageDive.querySelector<HTMLElement>('#dive-clock');
    if (clockEl) clockEl.textContent = clockText(sim.clockMinutes);
    const completed = Math.min(1, sim.elapsed / Math.max(0.001, sim.stopTime));
    const energyEl = this.stageDive.querySelector<HTMLElement>('#dive-energy');
    if (energyEl) energyEl.textContent = `${(sim.metrics.energyKwh * completed).toFixed(2)} kWh`;
    const o2El = this.stageDive.querySelector<HTMLElement>('#dive-o2');
    if (o2El) {
      o2El.textContent = sim.analysis.design.crew.count > 0
        ? `${(sim.metrics.o2Kg * completed).toFixed(2)} kg`
        : 'uncrewed';
    }
    const dot = this.stageDive.querySelector<SVGCircleElement>('#dive-dot');
    const now = this.stageDive.querySelector<SVGLineElement>('#dive-dotline');
    if (dot && now) {
      const t = Math.min(sim.elapsed, sim.stopTime) / Math.max(0.001, sim.totalDur);
      const x = 52 + t * (800 - 52 - 24);
      const y = 24 + (sim.depth / Math.max(1, sim.targetDepth)) * (300 - 24 - 34);
      dot.setAttribute('cx', x.toFixed(1));
      dot.setAttribute('cy', y.toFixed(1));
      dot.classList.toggle('failed', sim.done && !sim.pass);
      now.setAttribute('x1', x.toFixed(1));
      now.setAttribute('x2', x.toFixed(1));
    }
    const log = this.stageDive.querySelector<HTMLElement>('#dive-log');
    if (log) {
      const evts = sim.visibleEvents().slice(-6);
      log.innerHTML = evts.map((e) =>
        `<div class="dlog ${e.kind}"><span>+${clockText(sim.missionMinuteAt(e.at))}</span><b>${e.text}</b></div>`).join('');
    }
    this.updateDiveSheetLive(sim);
  }

  private buildDiveSheet(sim: DiveSim) {
    const a = sim.analysis;
    const wrap = el('div', 'dive-sheet');
    wrap.innerHTML = `<div class="dive-sheet-head"><span class="live-dot"></span><b>LIVE DIVE</b><em>${a.design.hullNumber}</em></div>
      <h3>${a.design.name} is on her way down</h3>
      <p class="dive-sub">${a.mission.name} · ${sim.targetDepth} m · ${a.design.water.holdMinutes} min hold. The doctor stays live below.</p>
      <div class="dive-checks" id="dive-checks"></div>
      <div class="dive-metrics" id="dive-metrics"></div>
      <div class="mini-row"><button class="mini-action" id="abort-dive">ABORT DIVE</button></div>`;
    this.panelHost.replaceChildren(wrap);
    wrap.querySelector<HTMLButtonElement>('#abort-dive')!.addEventListener('click', () => this.endDive());
    this.updateDiveSheetLive(sim);
  }

  private updateDiveSheetLive(sim: DiveSim) {
    const checks = this.panelHost.querySelector<HTMLElement>('#dive-checks');
    if (!checks) return;
    const order: Array<[string, string, boolean]> = [
      ['FLOOD', 'Fill the tanks', sim.elapsed > sim.phases[0]!.dur],
      ['DESCEND', `To ${sim.targetDepth} m`, sim.elapsed > sim.phases[0]!.dur + sim.phases[1]!.dur],
      ['HOLD', `${sim.analysis.design.water.holdMinutes} min`, sim.elapsed > sim.phases[0]!.dur + sim.phases[1]!.dur + sim.phases[2]!.dur],
      ['ASCEND', 'Blow or pump', sim.elapsed > sim.phases[0]!.dur + sim.phases[1]!.dur + sim.phases[2]!.dur + sim.phases[3]!.dur],
    ];
    const active = sim.phase;
    checks.innerHTML = order.map(([label, note, done]) => {
      const isActive = (label === 'FLOOD' && active === 'flood') || (label === 'DESCEND' && active === 'descend')
        || (label === 'HOLD' && active === 'hold') || (label === 'ASCEND' && active === 'ascend');
      return `<div class="dcheck ${done ? 'done' : isActive ? 'active' : ''}"><i></i><b>${label}</b><span>${note}</span></div>`;
    }).join('');
    const metrics = this.panelHost.querySelector<HTMLElement>('#dive-metrics');
    if (!metrics) return;
    metrics.innerHTML = `<div><span>DEPTH</span><b>${sim.depth.toFixed(1)} m</b></div>
      <div><span>PHASE</span><b>${sim.phaseLabel}</b></div>
      <div><span>ENERGY</span><b>${(sim.metrics.energyKwh * Math.min(1, sim.elapsed / sim.totalDur)).toFixed(2)} kWh</b></div>
      <div><span>HOLD</span><b>${sim.analysis.design.water.holdMinutes} min</b></div>`;
  }

  private finishDive() {
    if (!this.dive) return;
    cancelAnimationFrame(this.diveRaf);
    const sim = this.dive;
    this.diveMode = 'result';
    this.updateDiveLive(sim);
    const live = this.stageDive.querySelector<HTMLElement>('#dive-phase');
    if (live) live.textContent = sim.pass ? 'DIVE COMPLETE · PASS' : `DIVE FAILED · ${sim.failure?.code ?? 'STOP'}`;
    this.buildDiveResult(sim);
    // The result sheet owns the outcome now; keeping the live card up would
    // stack two stamps and a second copy of the numbers over the boat.
    this.stageDive.classList.remove('visible');
  }

  private buildDiveResult(sim: DiveSim) {
    const a = sim.analysis;
    const pass = sim.pass;
    const fail = sim.failure;
    const minutes = sim.completedMinutes;
    const energyUsed = sim.metrics.energyKwh * Math.min(1, sim.elapsed / Math.max(0.001, sim.stopTime));
    const o2Used = sim.metrics.o2Kg * (minutes / Math.max(0.1, sim.metrics.missionMinutes));
    const wrap = el('div', 'dive-result');
    const top = el('div', `result-stamp ${pass ? 'pass' : 'fail'}`);
    top.innerHTML = `<b>${pass ? 'PASS' : 'FAIL'}</b><span>${pass ? 'CLEARED TO DIVE' : fail?.code ?? 'DIVE ABORTED'}</span>`;
    wrap.append(top);
    wrap.append(el('h3', '', pass ? `${a.design.name} made it home.` : fail?.title ?? 'The dive did not complete.'));
    wrap.append(el('p', 'result-why', pass
      ? `She flooded, reached ${sim.targetDepth} m, held for ${a.design.water.holdMinutes} minutes and surfaced with ${Math.max(0, sim.metrics.usableKwh - energyUsed).toFixed(2)} kWh in reserve.`
      : fail?.why ?? 'The simulation stopped.'));

    const actions = el('div', 'result-actions');
    if (!pass) {
      const fix = a.issues.find((i) => i.severity !== 'note')?.fixes[0];
      if (fix) {
        actions.append(button(`FIX: ${fix.label}`, 'result-btn fix', () => {
          this.endDive();
          this.applyFix(fix);
        }));
      }
    }
    actions.append(button('BACK TO DESIGN', 'result-btn solid', () => this.endDive()));
    actions.append(button('RUN AGAIN', 'result-btn', () => {
      this.endDive();
      this.startDive();
    }));
    wrap.append(actions);

    const metrics = el('div', 'result-metrics');
    metrics.innerHTML = `<div><span>MAX DEPTH</span><b>${fmt(sim.maxDepth)} m</b></div>
      <div><span>DIVE TIME</span><b>${fmtDuration(minutes / 60)}</b></div>
      <div><span>ENERGY</span><b>${energyUsed.toFixed(2)} / ${sim.metrics.usableKwh.toFixed(1)} kWh</b></div>
      <div><span>O₂ USED</span><b>${a.design.crew.count ? `${o2Used.toFixed(2)} kg` : '—'}</b></div>`;
    wrap.append(metrics);

    const timeline = el('div', 'result-timeline');
    let acc = 0;
    sim.phases.forEach((ph) => {
      const start = acc;
      const finish = acc + ph.dur;
      acc = finish;
      const failed = !!fail && fail.at > start && fail.at <= finish;
      const skipped = !!fail && fail.at < start;
      const note = failed ? fail!.code : skipped ? 'not reached' : 'complete';
      timeline.innerHTML += `<div class="tl-row ${failed ? 'failed' : skipped ? 'skipped' : ''}"><span>${ph.label}</span><em>${note}</em></div>`;
    });
    wrap.append(timeline);

    if (!pass) {
      const fix = a.issues.find((i) => i.severity !== 'note')?.fixes[0];
      if (fix) wrap.append(el('div', 'result-hint', `The doctor suggests: ${fix.label}. Apply it and run the dive again.`));
    }
    wrap.append(el('div', 'result-foot', 'SIMULATION: fixed 20 Hz solver, compressed clock. Scores are educational, not certifying.'));
    this.panelHost.replaceChildren(wrap);
    this.sheetScroll.scrollTop = 0;
  }

  private endDive() {
    cancelAnimationFrame(this.diveRaf);
    this.diveMode = 'idle';
    this.dive = null;
    this.diveRaf = 0;
    this.stage.classList.remove('diving');
    this.sheet.classList.remove('diving');
    this.stageDive.classList.remove('visible');
    this.stageDive.innerHTML = '';
    this.rail.classList.remove('locked');
    this.panelSig = '';
    if (this.latest) this.setAnalysis(this.latest, true);
  }

  /* ------------------------------------------------------------------- misc */

  private newDesign() {
    if (!confirm('Start a blank boat? The current design is saved in undo.')) return;
    this.store.set((d) => ({
      ...d,
      presetId: undefined,
      name: 'Untitled boat',
      hullNumber: `Y-${String(Math.floor(Math.random() * 900) + 100)}`,
      trim: [],
      payload: [],
      ballast: { tanks: [{ uid: `tank-${Date.now().toString(36)}`, volumeL: 300, fill: 0.02, station: 0, pumpLpm: 30, pumpW: 300, blow: true }] },
      crew: { count: 1, o2BottlesKg: 0, scrubberKg: 0 },
      livery: { ...d.livery, palette: 'survey' },
    }));
  }

  private bindKeys() {
    window.addEventListener('keydown', (e) => {
      const target = e.target as HTMLElement;
      const typing = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) this.store.redo(); else this.store.undo();
        return;
      }
      if (typing) return;
      if (e.key === 'Escape') {
        if (!this.shareLayer.hidden) this.closeShare();
        else if (!this.scorePop.hidden) this.toggleScore();
        else if (this.diveMode === 'result') this.endDive();
        return;
      }
      const tabs: TabId[] = ['hull', 'mass', 'ballast', 'power', 'crew', 'water'];
      const n = Number(e.key);
      if (n >= 1 && n <= 6) {
        this.setTab(tabs[n - 1]!);
        return;
      }
      if (e.key.toLowerCase() === 'v') {
        const views: ViewId[] = ['3d', 'side', 'section', 'exploded'];
        this.setView(views[(views.indexOf(this.view) + 1) % views.length]!);
      }
    });
  }
}

function nextPropTo(d: Design, propId: string): Design {
  const def = BY_ID.get(propId);
  if (!def) return d;
  return {
    ...d,
    energy: {
      ...d.energy,
      propId,
      pitchRatio: def.pitchRatio ?? d.energy.pitchRatio,
      blades: (def.blades ?? d.energy.blades) as 3 | 4 | 5,
    },
  };
}
