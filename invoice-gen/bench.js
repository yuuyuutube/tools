import { icon, clerkArt, propsArt } from './art.js';
import { clerkLines, messages } from './copy.js';
import { IDLE_MS, MOBILE_SHEET, REDUCED_MOTION, SOUND_KEY } from './config.js';

const $ = id => document.getElementById(id);
document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
$('clerk').innerHTML = clerkArt;
$('props').innerHTML = propsArt;

// 保留原本的值與 change 介面，編輯器和自訂選單共用同一個狀態。
const selects = [];
for (const source of document.querySelectorAll('select')) {
  const label = document.querySelector(`label[for="${source.id}"]`);
  const name = label.textContent;
  const trigger = document.createElement('button');
  trigger.id = source.id + '-trigger';
  trigger.className = 'select-trigger';
  label.htmlFor = trigger.id;
  trigger.setAttribute('aria-label', name);
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  const value = document.createElement('span');
  trigger.append(value);
  trigger.insertAdjacentHTML('beforeend', icon('chevron'));
  source.hidden = true;
  source.after(trigger);
  const sheet = document.createElement('dialog');
  sheet.className = 'select-sheet';
  sheet.id = source.id + '-sheet';
  trigger.setAttribute('aria-controls', sheet.id);
  const list = document.createElement('div');
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', name);
  sheet.append(list);
  document.body.append(sheet);
  const sync = () => {
    value.textContent = source.selectedOptions[0]?.textContent ?? '';
    trigger.setAttribute('aria-label', `${name}，${value.textContent}`);
    trigger.disabled = source.disabled;
    trigger.toggleAttribute('data-selected', source.selectedIndex > 0);
  };
  selects.push(sync);
  const options = Array.from(source.options, option => {
    const button = document.createElement('button');
    button.className = 'select-option';
    button.setAttribute('role', 'option');
    button.tabIndex = -1;
    button.innerHTML = icon('check');
    button.append(document.createTextNode(option.textContent));
    button.onclick = () => {
      source.value = option.value;
      source.dispatchEvent(new Event('change', { bubbles:true }));
      sheet.close();
    };
    list.append(button);
    return button;
  });
  function focusOption(index) {
    for (const [i, option] of options.entries()) option.tabIndex = i === index ? 0 : -1;
    options[index]?.focus();
  }
  const position = () => {
    if (matchMedia(MOBILE_SHEET).matches) return;
    const rect = trigger.getBoundingClientRect();
    const width = Math.min(innerWidth - 16, Math.max(240, rect.width));
    const left = Math.min(rect.left, innerWidth - width - 8);
    const height = sheet.offsetHeight;
    const top = rect.bottom + height + 6 <= innerHeight ? rect.bottom + 4 : Math.max(8, rect.top - height - 4);
    Object.assign(sheet.style, { width:width+'px', left:left+'px', top:top+'px' });
  };
  function show() {
    if (sheet.open) return;
    options.forEach((option,i) => option.setAttribute('aria-selected', String(i === source.selectedIndex)));
    trigger.setAttribute('aria-expanded', 'true');
    sheet.showModal();
    position();
    focusOption(Math.max(0, source.selectedIndex));
  }
  trigger.onclick = show;
  trigger.onkeydown = event => {
    if (['ArrowDown','ArrowUp'].includes(event.key)) { event.preventDefault(); show(); }
  };
  list.onkeydown = event => {
    const index = options.indexOf(document.activeElement);
    const next = { ArrowDown:(index+1)%options.length, ArrowUp:(index+options.length-1)%options.length, Home:0, End:options.length-1 }[event.key];
    if (next !== undefined) { event.preventDefault(); focusOption(next); }
  };
  sheet.onclick = event => { if (event.target === sheet) sheet.close(); };
  sheet.onclose = () => {
    trigger.setAttribute('aria-expanded','false');
    if (trigger.getClientRects().length) trigger.focus({preventScroll:true});
  };
  addEventListener('resize', () => { if (sheet.open) position(); });
  sync();
}
function syncSelects() { selects.forEach(sync => sync()); }
document.addEventListener('change', syncSelects);
document.addEventListener('invoice:render', syncSelects);

for (const group of document.querySelectorAll('.size-grid,.tabs,.preview-modes')) {
  const buttons = [...group.querySelectorAll('button')];
  function sync() { buttons.forEach(button => { button.tabIndex = button.classList.contains('active') ? 0 : -1; }); }
  group.addEventListener('click', sync);
  document.addEventListener('invoice:render', sync);
  group.addEventListener('keydown', event => {
    const step = { ArrowLeft:-1, ArrowRight:1, ArrowUp:-1, ArrowDown:1 }[event.key];
    if (!step || !buttons.includes(event.target)) return;
    event.preventDefault();
    const next = buttons[(buttons.indexOf(event.target)+step+buttons.length)%buttons.length];
    next.click();
    next.focus();
  });
  sync();
}

const controls = $('editor-settings');
const picker = $('file-input');
$('pick-image').onclick = () => {
  if (!$('gallery-panel').hidden) $('image-step').scrollIntoView({ block:'nearest' });
  else picker.click();
};
document.addEventListener('dragstart', event => { if (event.target instanceof HTMLImageElement) event.preventDefault(); });

let line = 0;
let idleTimer, talkTimer, audio;
let sound = false;
try { sound = localStorage.getItem(SOUND_KEY) === 'on'; } catch {}
const soundButton = $('sound');
function updateSound() {
  soundButton.setAttribute('aria-pressed', String(sound));
  soundButton.innerHTML = icon(sound ? 'sound' : 'muted');
}
function tap(note = 190) {
  if (!sound || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    const tone = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
    tone.type = 'triangle';
    tone.frequency.setValueAtTime(note, now);
    tone.frequency.exponentialRampToValueAtTime(note * .62, now + .09);
    gain.gain.setValueAtTime(.065, now);
    gain.gain.exponentialRampToValueAtTime(.001, now + .12);
    tone.connect(gain).connect(audio.destination);
    tone.start(now);
    tone.stop(now + .13);
  } catch {}
}
soundButton.onclick = () => {
  sound = !sound;
  try { localStorage.setItem(SOUND_KEY, sound ? 'on' : 'off'); } catch {}
  updateSound();
  tap();
};
updateSound();
function wake() {
  clearTimeout(idleTimer);
  $('clerk').dataset.mood = '';
  idleTimer = setTimeout(() => { $('clerk').dataset.mood = 'idle'; }, IDLE_MS);
}
function say(message) {
  wake();
  $('speech').textContent = message;
  const clerk = $('clerk');
  clearTimeout(talkTimer);
  if (matchMedia(REDUCED_MOTION).matches) return;
  clerk.classList.remove('jump');
  void clerk.offsetWidth;
  clerk.classList.add('jump','talking');
  talkTimer = setTimeout(() => clerk.classList.remove('jump','talking'), 720);
}
$('clerk').onclick = () => { say(clerkLines[line++ % clerkLines.length]); tap(240); };
document.addEventListener('pointerdown', wake);
document.addEventListener('keydown', wake);
document.addEventListener('invoice:message', ({detail}) => {
  say(messages[detail] ?? detail);
  if (['complete','image'].includes(detail)) tap(detail === 'complete' ? 120 : 220);
});
$('speech').textContent = messages.start;
wake();

controls.addEventListener('click', event => {
  if (event.target.closest('button[data-source]')) tap();
});
document.addEventListener('invoice:results', () => {
  document.querySelectorAll('[data-result-icon]').forEach(el => { el.innerHTML = icon(el.dataset.resultIcon); });
});

// 原生 dialog 提供模態語意與背景隔離；在首尾手動循環，焦點不會跑到瀏覽器工具列。
document.addEventListener('keydown', event => {
  const dialog = event.target.closest('dialog[open]');
  if (!dialog || event.key !== 'Tab') return;
  const items = [...dialog.querySelectorAll('button:not(:disabled),a[href]')]
    .filter(el => el.tabIndex >= 0 && el.getClientRects().length);
  const edge = event.shiftKey ? items[0] : items.at(-1);
  if (event.target !== edge) return;
  event.preventDefault();
  (event.shiftKey ? items.at(-1) : items[0])?.focus();
});
