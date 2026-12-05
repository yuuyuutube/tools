const soundPreferenceKey = 'otama-lab-sound';

export function prefersLabSound() {
  try { return localStorage.getItem(soundPreferenceKey) === 'on'; }
  catch { return false; }
}

export function rememberLabSound(on) {
  try { localStorage.setItem(soundPreferenceKey, on ? 'on' : 'off'); }
  catch { /* 私密瀏覽或本機檔案仍可使用當次設定。 */ }
}

export function bindPaperDialog(trigger, dialog, close) {
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-controls', dialog.id);
  trigger.addEventListener('click', () => dialog.showModal());
  close?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => trigger.focus({ preventScroll: true }));
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
}

// 用原來的選項與 change 事件，保留模型、網址和舊快取頁面的相容性。
export function bindPaperChoice(select) {
  if (!select.hidden) return;
  const label = select.labels[0];
  const trigger = document.createElement('button');
  const value = document.createElement('span');
  const dialog = document.createElement('dialog');
  const title = document.createElement('h2');
  const group = document.createElement('div');
  trigger.type = 'button';
  trigger.className = 'btn choice-trigger';
  trigger.id = `choose-${select.id}`;
  trigger.append(value);
  trigger.insertAdjacentHTML('beforeend', '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>');
  label.htmlFor = trigger.id;
  label.id = `${trigger.id}-label`;
  value.id = `${trigger.id}-value`;
  trigger.setAttribute('aria-labelledby', `${label.id} ${value.id}`);
  dialog.id = `${trigger.id}-dialog`;
  dialog.className = 'choice-sheet';
  title.id = `${dialog.id}-title`;
  title.textContent = label.textContent;
  dialog.setAttribute('aria-labelledby', title.id);
  group.setAttribute('role', 'radiogroup');
  group.setAttribute('aria-labelledby', title.id);
  dialog.append(title, group);
  select.after(trigger, dialog);

  const options = Array.from(select.options, option => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice-option';
    button.setAttribute('role', 'radio');
    button.textContent = option.textContent;
    button.addEventListener('click', () => {
      select.value = option.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      dialog.close();
    });
    group.append(button);
    return button;
  });
  function sync() {
    value.textContent = select.selectedOptions[0].textContent;
    options.forEach((button, index) => {
      const checked = index === select.selectedIndex;
      button.setAttribute('aria-checked', String(checked));
      button.tabIndex = checked ? 0 : -1;
    });
  }
  bindPaperDialog(trigger, dialog);
  trigger.addEventListener('click', () => options[select.selectedIndex].focus());
  dialog.addEventListener('keydown', event => {
    const current = options.indexOf(document.activeElement);
    if (event.key === 'Tab' && current >= 0) {
      event.preventDefault();
      return;
    }
    if ((event.key === 'Enter' || event.key === ' ') && current >= 0) {
      event.preventDefault();
      options[current].click();
      return;
    }
    const steps = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 };
    const step = steps[event.key];
    if (!step && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 :
      (current + step + options.length) % options.length;
    options.forEach((button, i) => { button.tabIndex = i === index ? 0 : -1; });
    options[index].focus();
  });
  select.addEventListener('change', sync);
  sync();
}

const otamaColors = [
  { name: '原色', tones: [] },
  { name: '櫻花粉', tones: ['#f5b9d4', '#d68aae', '#b9668e', '#ffd7e8', '#d68aae'] },
  { name: '晴空藍', tones: ['#aed7e9', '#79afcb', '#598ea9', '#ccecf6', '#79afcb'] },
  { name: '檸檬黃', tones: ['#f5d464', '#c8a545', '#a9842b', '#fff1a7', '#c8a545'] },
  { name: '炭黑', tones: ['#34363a', '#4b4e54', '#25272b', '#303236', '#4b4e54', '#fbfaf6'] },
];
const otamaColorKey = 'otama-lab-color';
const otamaColorProperties = ['neck', 'neck-edge', 'neck-shadow', 'face', 'face-edge', 'eye'];

export function bindOtamaColor() {
  const root = document.documentElement;
  const button = document.querySelector('.otama-color');
  const status = document.querySelector('.otama-color-status');
  function render(index) {
    const { tones } = otamaColors[index];
    otamaColorProperties.forEach((part, i) => {
      const property = `--otama-${part}`;
      if (tones[i]) root.style.setProperty(property, tones[i]);
      else root.style.removeProperty(property);
    });
  }
  let index = 0;
  function load() {
    try {
      const stored = Number(localStorage.getItem(otamaColorKey));
      if (Number.isInteger(stored) && otamaColors[stored]) index = stored;
    } catch { /* 儲存空間停用時仍可在當頁換色。 */ }
    render(index);
  }
  load();
  // 從瀏覽器上一頁返回時，也使用最後一次選的顏色。
  window.addEventListener('pageshow', event => { if (event.persisted) load(); });
  window.addEventListener('storage', event => { if (event.key === otamaColorKey) load(); });
  button?.addEventListener('click', () => {
    index = (index + 1) % otamaColors.length;
    render(index);
    status.textContent = `Otama 換成${otamaColors[index].name}`;
    try { localStorage.setItem(otamaColorKey, String(index)); }
    catch { /* 當頁的顏色已經換好。 */ }
  });
}
