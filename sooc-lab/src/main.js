import { Engine } from './engine/engine.js';
import { CAMERAS, cameraById, filterById, controlsFor, filterDefaults, resolveParams, cropFor } from './data/cameras.js';
import { decodeFile, resample, squareCrop } from './ui/image.js';
import { slider, segment } from './ui/controls.js';
import { icon } from './ui/icons.js';
import { drawOverlay, hasOverlay } from './ui/overlay.js';
import { parseCube } from './engine/cube.js';

const $ = (id) => document.getElementById(id);
const h = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
};
const narrow = matchMedia('(max-width: 860px)');
const coarse = matchMedia('(pointer: coarse)');

const stage = $('stage'), frame = $('frame'), view = $('view'), divider = $('divider');
const drop = $('drop'), liveUi = $('liveUi'), strip = $('strip'), video = $('video'), flipBtn = $('flip'), liveCam = $('liveCam');
const tools = $('tools'), fileInput = $('file'), panel = $('panel'), overlay = $('overlay');
const lutInput = $('lutFile');

const state = {
  cameraId: CAMERAS[0].id,
  filterId: CAMERAS[0].filters[0],
  strength: 100,
  adjust: {},
  compare: false,
  splitPos: 0.5,
  photo: null, // { img, url, W, H, crop, name, date }
  lut: null,   // { name, amount } — custom .cube applied as pipeline step 3.5
  busy: false,
  mode: 'start', // start | live | edit
  source: null, // 'camera' locks camera + look after the shot, 'file' keeps them open
  facing: 'environment',
};
const hasCamera = !!navigator.mediaDevices?.getUserMedia;

// ---------- engine ----------
let engine;
try {
  engine = new Engine(view);
} catch {
  $('dropMsg').textContent = '此瀏覽器不支援 WebGL2，請改用最新版 Chrome、Safari、Edge 或 Firefox';
  $('dropMsg').hidden = false;
  $('startCam').disabled = $('startFile').disabled = true;
}

const camera = () => cameraById(state.cameraId);
function withLut(p) {
  if (state.lut) { p.lut = 'custom'; p.lutAmount = state.lut.amount / 100; }
  return p;
}
const params = () => withLut(resolveParams(camera(), state.filterId, state.strength / 100, state.adjust));

// Print finishing (Charmera frames / date imprint), drawn over the processed image.
function overlayOpts() {
  const ids = controlsFor(camera(), state.filterId).filter((c) => c.overlay).map((c) => c.id);
  if (!ids.length || state.mode === 'start') return null;
  const date = state.mode === 'edit' && state.photo ? state.photo.date : new Date();
  return { frame: state.adjust.chFrame || 0, date: state.adjust.chDate ? date : null };
}
function redrawOverlay() {
  const o = overlayOpts();
  const g = overlay.getContext('2d');
  if (overlay.width !== view.width || overlay.height !== view.height) { overlay.width = view.width; overlay.height = view.height; }
  g.clearRect(0, 0, overlay.width, overlay.height);
  overlay.hidden = !hasOverlay(o);
  if (!overlay.hidden) drawOverlay(g, overlay.width, overlay.height, o);
}

let raf = 0;
function scheduleRender() {
  if (state.mode !== 'edit' || !state.photo || raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    engine.render(params());
    engine.present(splitValue());
  });
}

// ---------- toast / progress ----------
let toastTimer;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), 3200);
}
function progress(v) {
  const p = $('progress');
  p.classList.toggle('on', v != null);
  p.firstElementChild.style.transform = `scaleX(${v ?? 0})`;
}

// ---------- loading ----------
async function load(file) {
  if (!file || !engine || state.busy) return;
  state.busy = true;
  progress(0.15);
  try {
    const { img, url, W, H } = await decodeFile(file);
    usePhoto({ img, url, W, H, name: (file.name || 'photo').replace(/\.[^.]+$/, ''), date: new Date(file.lastModified || Date.now()) }, 'file');
  } catch (e) {
    toast(e.message === 'HEIC' ? '此瀏覽器無法讀取 HEIC，請先轉成 JPG 再上傳' : '無法讀取這個檔案');
  } finally {
    state.busy = false;
    progress(null);
    updateDownload();
  }
}

function usePhoto(ph, source) {
  stopStream();
  state.source = source;
  if (state.photo?.url) URL.revokeObjectURL(state.photo.url);
  state.photo = { crop: null, ...ph };
  showPhoto();
}
// (Re)load the current photo into the engine and show the editor.
function showPhoto() {
  state.photo.crop = null;
  setMode('edit');
  applySource();
  redrawOverlay();
  fit();
  engine.render(params());
  engine.present(splitValue());
  renderThumbs();
}

function setMode(m) {
  state.mode = m;
  document.body.dataset.mode = m;
  frame.hidden = m === 'start';
  drop.hidden = m !== 'start';
  tools.hidden = m !== 'edit';
  liveUi.hidden = m !== 'live';
  if (m !== 'edit' && state.compare) setCompare(false);
  renderLock();
  updateDownload();
  fit();
}

// Preview + thumbnail sources for the current crop (aspect ratio is a camera setting on GFX).
function applySource() {
  const ph = state.photo;
  if (!ph || state.mode !== 'edit') return false;
  const crop = cropFor(camera(), state.filterId, state.adjust, ph.W, ph.H);
  const key = crop.join(',');
  if (ph.crop && ph.crop.join(',') === key) return false;
  ph.crop = crop;
  const maxLong = Math.min(coarse.matches ? 1600 : 2048, engine.maxTex);
  const s = Math.min(1, maxLong / Math.max(crop[2], crop[3]));
  const pw = Math.max(1, Math.round(crop[2] * s)), phh = Math.max(1, Math.round(crop[3] * s));
  const preview = resample(ph.img, ph.W, ph.H, pw, phh, crop[0], crop[1], crop[2], crop[3]);
  engine.setSource(preview);
  engine.setSmallSource(squareCrop(preview, pw, phh, 192));
  return true;
}
function refreshSource() {
  if (applySource()) { fit(); renderThumbs(); }
  redrawOverlay();
}

fileInput.addEventListener('change', () => { load(fileInput.files[0]); fileInput.value = ''; });
$('startCam').innerHTML = icon('camera', 30);
$('startFile').innerHTML = icon('image', 22);
$('startCam').addEventListener('click', () => startCamera());
$('startFile').addEventListener('click', () => fileInput.click());
if (!hasCamera) $('startCam').hidden = true;

let dragDepth = 0;
window.addEventListener('dragenter', (e) => { e.preventDefault(); dragDepth++; stage.classList.add('dragover'); });
window.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; stage.classList.remove('dragover'); } });
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => {
  e.preventDefault();
  dragDepth = 0;
  stage.classList.remove('dragover');
  const files = [...(e.dataTransfer?.files || [])];
  const cube = files.find((x) => /\.cube$/i.test(x.name));
  if (cube) loadLut(cube);
  const f = files.find((x) => /^image\//.test(x.type) || /\.(heic|heif)$/i.test(x.name));
  if (f) load(f);
});
window.addEventListener('paste', (e) => {
  const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
  if (item) load(item.getAsFile());
});

// ---------- stage fit ----------
function fit() {
  if (state.mode === 'start') return;
  const r = stage.getBoundingClientRect();
  let pad;
  if (state.mode === 'live') {
    const b = liveUi.querySelector('.live-bottom').offsetHeight;
    pad = narrow.matches ? { t: 56, r: 0, b: b + 6, l: 0 } : { t: 64, r: 64, b: b + 12, l: 64 };
  } else pad = narrow.matches ? { t: 48, r: 16, b: 18, l: 16 } : { t: 64, r: 64, b: 78, l: 64 };
  const aw = Math.max(40, r.width - pad.l - pad.r), ah = Math.max(40, r.height - pad.t - pad.b);
  const ar = view.width / view.height;
  let w = aw, hh = aw / ar;
  if (hh > ah) { hh = ah; w = ah * ar; }
  w = Math.round(w); hh = Math.round(hh);
  Object.assign(frame.style, {
    width: `${w}px`, height: `${hh}px`,
    left: `${Math.round(pad.l + (aw - w) / 2)}px`, top: `${Math.round(pad.t + (ah - hh) / 2)}px`,
  });
  placeDivider();
}
new ResizeObserver(fit).observe(stage);

// ---------- compare ----------
let holding = false;
const splitValue = () => (holding ? 1 : state.compare ? state.splitPos : 0);
function placeDivider() {
  divider.hidden = !state.compare || holding;
  divider.style.left = `${state.splitPos * 100}%`;
  overlay.style.clipPath = `inset(0 0 0 ${splitValue() * 100}%)`;
}
function setCompare(on) {
  state.compare = on;
  frame.classList.toggle('comparing', on);
  compareBtn.setAttribute('aria-pressed', String(on));
  placeDivider();
  engine.present(splitValue());
}
function setHold(on) {
  if (holding === on) return;
  holding = on;
  $('origTag').hidden = !on;
  frame.classList.toggle('holding', on);
  placeDivider();
  engine.present(splitValue());
}

let press = null;
frame.addEventListener('pointerdown', (e) => {
  if (e.button > 0) return;
  const r = frame.getBoundingClientRect();
  if (state.compare) {
    frame.setPointerCapture(e.pointerId);
    press = { id: e.pointerId, mode: 'split' };
    state.splitPos = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    placeDivider();
    engine.present(splitValue());
    return;
  }
  press = { id: e.pointerId, mode: 'hold', x: e.clientX, y: e.clientY, timer: setTimeout(() => setHold(true), e.pointerType === 'mouse' ? 160 : 260) };
});
frame.addEventListener('pointermove', (e) => {
  if (!press || press.id !== e.pointerId) return;
  if (press.mode === 'split') {
    const r = frame.getBoundingClientRect();
    state.splitPos = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    placeDivider();
    engine.present(splitValue());
  } else if (!holding && !press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) {
    clearTimeout(press.timer);
    press.moved = true;
  }
});
const release = (e) => {
  if (!press) return;
  clearTimeout(press.timer);
  // live view: a horizontal swipe steps through looks, like story filters
  if (e.type === 'pointerup' && press.mode === 'hold' && press.moved && !holding && state.mode === 'live') {
    const dx = e.clientX - press.x, dy = e.clientY - press.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) stepFilter(dx < 0 ? 1 : -1);
  }
  press = null;
  setHold(false);
};
frame.addEventListener('pointerup', release);
frame.addEventListener('pointercancel', release);
frame.addEventListener('contextmenu', (e) => e.preventDefault());
divider.querySelector('.grip').innerHTML = icon('grip', 16);

// ---------- stage tools ----------
function toolBtn(name, label, onClick, extra = '') {
  const b = h('button', `tool ${extra}`.trim(), icon(name));
  b.type = 'button';
  b.title = label;
  b.setAttribute('aria-label', label);
  b.addEventListener('click', onClick);
  tools.append(b);
  return b;
}
const camTool = toolBtn('camera', '相機', () => startCamera());
if (!hasCamera) camTool.hidden = true;
toolBtn('open', '更換照片', () => fileInput.click());
const compareBtn = toolBtn('compare', '前後對比', () => setCompare(!state.compare));
compareBtn.setAttribute('aria-pressed', 'false');
const mobileDl = toolBtn('download', '下載', () => download(), 'mobile-only');

// ---------- panel ----------
// camera / looks (only the look list scrolls, inside itself) / one adjustment at a time / download
const foot = h('div', 'panel-foot');

const secCamera = h('section', 'section sec-camera');
const camBtn = h('button', 'cam-btn');
camBtn.type = 'button';
camBtn.setAttribute('aria-haspopup', 'dialog');
// shot with the camera: camera + look were chosen in the viewfinder and stay fixed
const lockInfo = h('div', 'cam-lock');
lockInfo.hidden = true;
secCamera.append(h('div', 'label', '<span>相機</span>'), camBtn, lockInfo);

const secLooks = h('section', 'section sec-looks');
const looks = h('div', 'looks-wrap');
secLooks.append(h('div', 'label', '<span>風格</span>'), looks);

const secAdjust = h('section', 'section sec-adjust');
const navBtn = (name, label) => {
  const b = h('button', 'icon-btn', icon(name, 16));
  b.type = 'button';
  b.title = label;
  b.setAttribute('aria-label', label);
  return b;
};
const prevBtn = navBtn('left', '上一項');
const nextBtn = navBtn('right', '下一項');
const resetBtn = navBtn('reset', '全部重設');
const dots = h('div', 'adj-dots');
const adjNav = h('div', 'adj-nav');
adjNav.append(prevBtn, dots, nextBtn, h('span', 'adj-gap'), resetBtn);
const pages = h('div', 'adj-pages');
secAdjust.append(adjNav, pages);

panel.append(secCamera, secLooks, secAdjust, foot);

const dlBtn = h('button', 'btn-primary', `${icon('download', 18)}<span class="dl-label">下載</span>`);
dlBtn.type = 'button';
dlBtn.addEventListener('click', () => download());
const legal = h('p', 'legal', '本站為非官方趣味致敬作品，與各相機品牌無關，濾鏡效果為模擬詮釋。');
foot.append(dlBtn);
// desktop: under the download button; phone: on the start screen so the editor stays one screen tall
function placeLegal() { (narrow.matches ? drop : foot).append(legal); }
narrow.addEventListener('change', placeLegal);
placeLegal();
const dlLabel = dlBtn.querySelector('.dl-label');

function updateDownload() {
  const off = !state.photo || state.busy || state.mode !== 'edit';
  dlBtn.disabled = off;
  mobileDl.disabled = off;
  dlBtn.classList.toggle('working', state.busy && !!state.photo);
  if (!state.busy) dlLabel.textContent = '下載';
}

function renderCamera() {
  const c = camera();
  camBtn.innerHTML = `<span class="cam-name">${c.name}</span><span class="cam-meta">${c.focal ? `<span>${c.focal}</span>` : ''}${icon('chevron', 16)}</span>`;
  camBtn.setAttribute('aria-label', `相機：${c.name}，點選更換`);
  liveCam.innerHTML = `<span>${c.name}</span>${icon('chevron', 16)}`;
  renderLock();
  liveCam.setAttribute('aria-label', `相機：${c.name}，點選更換`);
}

const thumbCanvases = new Map();
const stripCanvases = new Map();
function renderLooks() {
  looks.innerHTML = '';
  thumbCanvases.clear();
  const c = camera();
  renderStrip();
  const groups = c.groups || [[null, c.filters.length]];
  let i = 0;
  for (const [title, n] of groups) {
    if (title) looks.append(h('div', 'looks-group', title));
    const grid = h('div', 'looks');
    for (const id of c.filters.slice(i, i + n)) {
      const f = filterById(id);
      const b = h('button', 'look');
      b.type = 'button';
      b.dataset.id = id;
      b.title = f.name;
      b.setAttribute('aria-pressed', String(id === state.filterId));
      const t = h('div', 'look-thumb');
      const cv = document.createElement('canvas');
      cv.width = cv.height = 192;
      t.append(cv);
      b.append(t, h('span', 'look-name', f.name));
      b.addEventListener('click', () => selectFilter(id));
      grid.append(b);
      thumbCanvases.set(id, cv);
    }
    looks.append(grid);
    i += n;
  }
  renderThumbs();
}

function renderThumbs() {
  if (!engine?.small || state.mode === 'start') return;
  const c = camera();
  for (const [id, cv] of thumbCanvases) {
    const data = engine.renderSmall(withLut(resolveParams(c, id, 1, {})));
    cv.getContext('2d').putImageData(data, 0, 0);
    cv.classList.add('ready');
    const sc = stripCanvases.get(id);
    if (sc) { sc.getContext('2d').putImageData(data, 0, 0); sc.classList.add('ready'); }
  }
}

// ---------- live look strip (story-style ring around the shutter) ----------
function renderStrip() {
  strip.innerHTML = '';
  stripCanvases.clear();
  for (const id of camera().filters) {
    const f = filterById(id);
    const b = h('button', 'strip-item');
    b.type = 'button';
    b.dataset.id = id;
    b.setAttribute('aria-label', f.name);
    b.setAttribute('aria-pressed', String(id === state.filterId));
    const cv = document.createElement('canvas');
    cv.width = cv.height = 192;
    b.append(cv);
    b.addEventListener('click', () => (id === state.filterId ? capture() : selectFilter(id)));
    strip.append(b);
    stripCanvases.set(id, cv);
  }
  $('liveName').textContent = filterById(state.filterId).name;
  centerStrip(false);
}
function centerStrip(smooth) {
  const b = strip.querySelector(`[data-id="${CSS.escape(state.filterId)}"]`);
  if (!b || !strip.clientWidth) return;
  strip.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - strip.clientWidth / 2, behavior: smooth ? 'smooth' : 'instant' });
}
let stripRaf = 0;
strip.addEventListener('scroll', () => {
  if (stripRaf) return;
  stripRaf = requestAnimationFrame(() => {
    stripRaf = 0;
    const mid = strip.scrollLeft + strip.clientWidth / 2;
    let best = null, bd = Infinity;
    for (const b of strip.children) {
      const d = Math.abs(b.offsetLeft + b.offsetWidth / 2 - mid);
      if (d < bd) { bd = d; best = b; }
    }
    if (best && best.dataset.id !== state.filterId) selectFilter(best.dataset.id, true);
  });
}, { passive: true });
function stepFilter(dir) {
  const list = camera().filters;
  const i = list.indexOf(state.filterId) + dir;
  if (i >= 0 && i < list.length) selectFilter(list[i]);
}

function renderLock() {
  const locked = state.mode === 'edit' && state.source === 'camera';
  camBtn.hidden = locked;
  lockInfo.hidden = !locked;
  secLooks.hidden = locked;
  panel.classList.toggle('locked', locked);
  if (locked) lockInfo.innerHTML = `<span class="cam-name">${camera().name}</span><span class="lock-look">${filterById(state.filterId).name}</span>`;
}

// ---------- adjustments: one page per control, swipe / arrows / dots ----------
let pageIds = [], pageIdx = 0;
function renderAdjust() {
  const keep = pageIds[pageIdx];
  pages.innerHTML = '';
  dots.innerHTML = '';
  pageIds = [];
  const add = (id, el, label) => {
    const pg = h('div', 'adj-page');
    pg.append(el);
    pages.append(pg);
    const d = h('button', 'adj-dot');
    d.type = 'button';
    d.title = label;
    d.setAttribute('aria-label', label);
    const i = pageIds.length;
    d.addEventListener('click', () => goPage(i));
    dots.append(d);
    pageIds.push(id);
  };
  const strength = slider({
    label: '濾鏡強度', min: 0, max: 100, step: 1, value: state.strength, def: 100, suffix: '%',
    onInput: (v) => { state.strength = v; updateReset(); scheduleRender(); },
  });
  add('strength', strength.el, '濾鏡強度');
  const defaults = filterDefaults(camera(), state.filterId);
  for (const c of controlsFor(camera(), state.filterId)) {
    if (c.type === 'slider') {
      const s = slider({
        label: c.label, min: c.min, max: c.max, step: c.step, value: state.adjust[c.id] ?? 0, def: 0,
        onInput: (v) => { if (v === 0) delete state.adjust[c.id]; else state.adjust[c.id] = v; updateReset(); scheduleRender(); },
      });
      add(c.id, s.el, c.label);
    } else {
      const def = c.from(defaults);
      const s = segment({
        label: c.label, options: c.options, value: state.adjust[c.id] ?? def, def,
        onChange: (i) => {
          if (c.reroll === i) { state.adjust.crossSeed = Math.random(); state.adjust[c.id] = i; }
          else if (i === def) delete state.adjust[c.id];
          else state.adjust[c.id] = i;
          if (c.geometry) refreshSource();
          if (c.overlay) redrawOverlay();
          updateReset(); scheduleRender();
        },
      });
      add(c.id, s.el, c.label);
    }
  }
  add('lut', lutBlock(camera().id === 'panasonic-lumix-l10' ? 'REAL TIME LUT' : 'LUT'), 'LUT');
  pageIdx = Math.max(0, pageIds.indexOf(keep));
  pages.scrollLeft = pageIdx * pages.clientWidth;
  paintNav();
  updateReset();
}
function goPage(i, smooth = true) {
  i = Math.max(0, Math.min(pageIds.length - 1, i));
  pages.scrollTo({ left: i * pages.clientWidth, behavior: smooth ? 'smooth' : 'instant' });
  if (!smooth || !pages.clientWidth) { pageIdx = i; paintNav(); }
}
function paintNav() {
  [...dots.children].forEach((d, i) => d.setAttribute('aria-current', String(i === pageIdx)));
  prevBtn.disabled = pageIdx <= 0;
  nextBtn.disabled = pageIdx >= pageIds.length - 1;
}
pages.addEventListener('scroll', () => {
  if (!pages.clientWidth) return;
  const i = Math.round(pages.scrollLeft / pages.clientWidth);
  if (i !== pageIdx) { pageIdx = i; paintNav(); }
}, { passive: true });
new ResizeObserver(() => { if (pages.clientWidth) pages.scrollLeft = pageIdx * pages.clientWidth; }).observe(pages);
prevBtn.addEventListener('click', () => goPage(pageIdx - 1));
nextBtn.addEventListener('click', () => goPage(pageIdx + 1));
// mouse users: drag the page sideways like a touch swipe (sliders and buttons keep their own drags)
let pageDrag = null;
pages.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' || e.button > 0 || e.target.closest('.track, button')) return;
  pageDrag = { x: e.clientX, left: pages.scrollLeft, id: e.pointerId };
});
window.addEventListener('pointermove', (e) => {
  if (!pageDrag || e.pointerId !== pageDrag.id) return;
  pages.style.scrollSnapType = 'none';
  pages.scrollLeft = pageDrag.left - (e.clientX - pageDrag.x);
});
window.addEventListener('pointerup', (e) => {
  if (!pageDrag || e.pointerId !== pageDrag.id) return;
  const dx = e.clientX - pageDrag.x;
  pageDrag = null;
  pages.style.scrollSnapType = '';
  if (Math.abs(dx) > 30) goPage(pageIdx + (dx < 0 ? 1 : -1) * (Math.round(Math.abs(dx) / pages.clientWidth) || 1));
  else goPage(pageIdx);
});

function lutBlock(title) {
  const box = h('div', 'ctl lut');
  const head = h('div', 'ctl-head');
  head.append(h('span', 'ctl-name', title));
  box.append(head);
  if (!state.lut) {
    const b = h('button', 'btn-ghost', `${icon('open', 16)}<span>載入 .cube</span>`);
    b.type = 'button';
    b.addEventListener('click', () => lutInput.click());
    box.append(b);
    return box;
  }
  const row = h('div', 'lut-file');
  row.append(h('span', 'lut-name', state.lut.name));
  const swap = h('button', 'icon-btn', icon('open', 16));
  swap.type = 'button';
  swap.title = '更換 LUT';
  swap.setAttribute('aria-label', '更換 LUT');
  swap.addEventListener('click', () => lutInput.click());
  const rm = h('button', 'icon-btn', icon('close', 16));
  rm.type = 'button';
  rm.title = '移除 LUT';
  rm.setAttribute('aria-label', '移除 LUT');
  rm.addEventListener('click', () => { state.lut = null; renderAdjust(); renderThumbs(); scheduleRender(); });
  row.append(swap, rm);
  box.append(row);
  const amt = slider({
    label: 'LUT 強度', min: 0, max: 100, step: 1, value: state.lut.amount, def: 100, suffix: '%',
    onInput: (v) => { state.lut.amount = v; scheduleRender(); },
  });
  box.append(amt.el);
  return box;
}

async function loadLut(file) {
  if (!file || !engine) return;
  try {
    const parsed = parseCube(await file.text());
    engine.registerLut('custom', parsed);
    state.lut = { name: (file.name || 'LUT').replace(/\.cube$/i, ''), amount: state.lut ? state.lut.amount : 100 };
    renderAdjust();
    renderThumbs();
    scheduleRender();
  } catch {
    toast('無法讀取這個 .cube 檔（僅支援 3D LUT）');
  }
}
lutInput.addEventListener('change', () => { loadLut(lutInput.files[0]); lutInput.value = ''; });

function updateReset() {
  resetBtn.disabled = state.strength === 100 && Object.keys(state.adjust).length === 0;
  const changed = (id) => (id === 'strength' ? state.strength !== 100 : id === 'lut' ? !!state.lut : state.adjust[id] !== undefined);
  [...dots.children].forEach((d, i) => d.classList.toggle('changed', changed(pageIds[i])));
}
resetBtn.addEventListener('click', () => {
  state.strength = 100;
  state.adjust = {};
  refreshSource();
  renderAdjust();
  redrawOverlay();
  scheduleRender();
});

function selectFilter(id, fromStrip = false) {
  if (id === state.filterId) return;
  state.filterId = id;
  // keep only adjustments this filter still offers
  const allowed = new Set(controlsFor(camera(), id).map((c) => c.id));
  for (const k of Object.keys(state.adjust)) if (!allowed.has(k)) delete state.adjust[k];
  for (const b of looks.querySelectorAll('.look')) {
    const on = b.dataset.id === id;
    b.setAttribute('aria-pressed', String(on));
    if (on && narrow.matches && state.mode === 'edit') b.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  }
  for (const b of strip.children) b.setAttribute('aria-pressed', String(b.dataset.id === id));
  $('liveName').textContent = filterById(id).name;
  if (!fromStrip) centerStrip(true);
  renderAdjust();
  redrawOverlay();
  scheduleRender();
}

function selectCamera(id) {
  closeSheet();
  if (id === state.cameraId) return;
  state.cameraId = id;
  state.filterId = camera().filters[0];
  state.adjust = {};
  state.strength = 100;
  applySource();
  fit();
  renderCamera();
  renderLooks();
  renderAdjust();
  redrawOverlay();
  scheduleRender();
}

// camera sheet
let sheet = null, scrim = null, sheetOpener = camBtn;
function openSheet(e) {
  if (sheet) return;
  sheetOpener = e?.currentTarget || camBtn;
  scrim = h('div', 'scrim');
  scrim.addEventListener('click', closeSheet);
  sheet = h('div', 'sheet');
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-label', '選擇相機');
  const head = h('div', 'sheet-head', '<span>選擇相機</span>');
  const close = h('button', 'icon-btn', icon('close', 18));
  close.type = 'button';
  close.setAttribute('aria-label', '關閉');
  close.addEventListener('click', closeSheet);
  head.append(close);
  const list = h('div', 'sheet-list');
  for (const c of CAMERAS) {
    const b = h('button', 'cam');
    b.type = 'button';
    b.setAttribute('aria-current', String(c.id === state.cameraId));
    b.innerHTML = `<span class="cam-row-name">${c.name}</span><span class="cam-row-focal">${c.focal}</span><span class="cam-row-desc">${c.desc}</span>`;
    b.addEventListener('click', () => selectCamera(c.id));
    list.append(b);
  }
  sheet.append(head, list);
  document.body.append(scrim);
  (narrow.matches || state.mode === 'live' && sheetOpener === liveCam ? document.body : panel).append(sheet);
  list.querySelector('[aria-current="true"]')?.focus({ preventScroll: true });
}
function closeSheet() {
  if (!sheet) return;
  const s = sheet, sc = scrim;
  sheet = scrim = null;
  s.classList.add('closing');
  sc.classList.add('closing');
  const done = () => { s.remove(); sc.remove(); };
  s.addEventListener('animationend', done, { once: true });
  setTimeout(done, 400);
  sheetOpener.focus({ preventScroll: true });
}
camBtn.addEventListener('click', openSheet);
liveCam.addEventListener('click', openSheet);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeSheet();
  if (state.mode !== 'live' || sheet || e.target.closest?.('.panel')) return;
  if (e.code === 'Space') { e.preventDefault(); capture(); }
  else if (e.key === 'ArrowRight') stepFilter(1);
  else if (e.key === 'ArrowLeft') stepFilter(-1);
});

// ---------- live camera ----------
let stream = null, mirror = false, camBusy = false, resumeLive = false, lastSmall = 0;
const liveCanvas = document.createElement('canvas');
const liveCtx = liveCanvas.getContext('2d');

function stopStream() {
  if (stream) for (const t of stream.getTracks()) t.stop();
  stream = null;
  video.srcObject = null;
}

async function startCamera(facing = state.facing) {
  if (!engine || !hasCamera || camBusy) return;
  camBusy = true;
  try {
    stopStream();
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: facing }, width: { ideal: 2560 }, height: { ideal: 1920 } },
    });
    state.facing = facing;
    video.srcObject = stream;
    await video.play();
    const st = stream.getVideoTracks()[0].getSettings();
    mirror = st.facingMode ? st.facingMode === 'user' : !coarse.matches;
    lastSmall = 0;
    setMode('live');
    centerStrip(false);
    redrawOverlay();
    tick();
    updateFlip();
  } catch (e) {
    stopStream();
    toast(e?.name === 'NotAllowedError' ? '無法使用相機：未取得權限' : '找不到可用的相機');
    if (state.mode === 'live') state.photo ? showPhoto() : setMode('start');
  } finally {
    camBusy = false;
  }
}

async function updateFlip() {
  let n = 0;
  try { n = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput').length; } catch {}
  flipBtn.classList.toggle('off', n < 2);
}

function tick() {
  if (state.mode !== 'live' || !stream) return;
  if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(tick);
  else requestAnimationFrame(tick);
  const vw = video.videoWidth, vh = video.videoHeight;
  if (video.readyState < 2 || !vw) return;
  const [cx, cy, cw, ch] = cropFor(camera(), state.filterId, state.adjust, vw, vh);
  const s = Math.min(1, (coarse.matches ? 960 : 1280) / Math.max(cw, ch));
  const w = Math.max(1, Math.round(cw * s)), hh = Math.max(1, Math.round(ch * s));
  if (liveCanvas.width !== w || liveCanvas.height !== hh) { liveCanvas.width = w; liveCanvas.height = hh; }
  liveCtx.setTransform(mirror ? -1 : 1, 0, 0, 1, mirror ? w : 0, 0);
  liveCtx.drawImage(video, cx, cy, cw, ch, 0, 0, w, hh);
  if (engine.updateSource(liveCanvas)) { fit(); redrawOverlay(); }
  const now = performance.now();
  if (now - lastSmall > 1500) {
    lastSmall = now;
    engine.setSmallSource(squareCrop(liveCanvas, w, hh, 192));
    renderThumbs();
  }
  engine.render(params());
  engine.present(splitValue());
}

function capture() {
  if (state.mode !== 'live' || !video.videoWidth) return;
  const W = video.videoWidth, H = video.videoHeight;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (mirror) g.setTransform(-1, 0, 0, 1, W, 0);
  g.drawImage(video, 0, 0, W, H);
  const fl = $('flash');
  fl.classList.remove('on');
  void fl.offsetWidth;
  fl.classList.add('on');
  const d = new Date();
  const p2 = (n) => String(n).padStart(2, '0');
  const name = `SOOC_${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
  usePhoto({ img: c, url: null, W, H, name, date: d }, 'camera');
}

$('shutter').addEventListener('click', capture);
$('liveFile').innerHTML = icon('image', 22);
$('liveFile').addEventListener('click', () => fileInput.click());
flipBtn.innerHTML = icon('flip', 22);
flipBtn.addEventListener('click', () => startCamera(state.facing === 'user' ? 'environment' : 'user'));

document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.mode === 'live' && stream) { stopStream(); resumeLive = true; }
  else if (!document.hidden && resumeLive) { resumeLive = false; if (state.mode === 'live') startCamera(); }
});

// ---------- download ----------
function fileName() {
  const slug = (s) => s.replace(/&/g, '').replace(/[^\w一-鿿-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return `${state.photo.name}_${camera().short}_${slug(filterById(state.filterId).name)}.jpg`;
}

async function download() {
  if (!state.photo || state.busy) return;
  state.busy = true;
  updateDownload();
  progress(0.02);
  const { img, W, H } = state.photo;
  try {
    const [cx, cy, cw, chh] = state.photo.crop || [0, 0, W, H];
    const step = (v) => { progress(0.04 + v * 0.86); dlLabel.textContent = `輸出中 ${Math.round(v * 100)}%`; };
    step(0);
    const out = await engine.exportFull(params(), img, cw, chh, step, [cx, cy]);
    const o = overlayOpts();
    if (hasOverlay(o)) drawOverlay(out.getContext('2d'), cw, chh, o);
    dlLabel.textContent = '編碼中';
    engine.present(splitValue());
    const blob = await new Promise((res) => out.toBlob(res, 'image/jpeg', 0.92));
    out.width = out.height = 0;
    if (!blob) throw new Error('ENCODE');
    progress(1);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = fileName();
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  } catch (e) {
    console.error(e);
    toast('輸出失敗：裝置記憶體不足或圖片過大');
  } finally {
    state.busy = false;
    updateDownload();
    setTimeout(() => progress(null), 250);
  }
}

// ---------- init ----------
if (import.meta.env.DEV) window.__sooc = { engine, state, params };
setMode('start');
renderCamera();
renderLooks();
renderAdjust();
updateDownload();
// Reopen the viewfinder straight away when the camera is already allowed.
if (hasCamera && engine) {
  navigator.permissions?.query({ name: 'camera' })
    .then((r) => { if (r.state === 'granted' && state.mode === 'start') startCamera(); })
    .catch(() => {});
}
