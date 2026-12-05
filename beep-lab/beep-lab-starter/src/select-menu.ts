import { icon } from './icons';

function enhance(select: HTMLSelectElement) {
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'select-trigger';
  trigger.id = select.id + '-trigger';
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-expanded', 'false');
  const value = document.createElement('span');
  trigger.append(value);
  trigger.insertAdjacentHTML('beforeend', icon('chevron'));

  const labels = Array.from(select.labels ?? []);
  for (const label of labels) {
    if (label.htmlFor === select.id) label.htmlFor = trigger.id;
  }
  const labelText = () => labels.map(label =>
    [...label.childNodes].filter(node => node !== select && node !== trigger)
      .map(node => node.textContent).join('').trim()
  ).join(' ') || '選擇';

  // 隱藏原控制項，讓既有編輯器共用同一份選項與 change 事件。
  select.hidden = true;
  select.after(trigger);
  const menu = document.createElement('dialog');
  menu.className = 'select-menu';
  menu.id = select.id + '-menu';
  trigger.setAttribute('aria-controls', menu.id);
  const choices = document.createElement('div');
  choices.setAttribute('role', 'listbox');
  menu.append(choices);
  const parent = select.closest('dialog') ?? document.body;
  parent.append(menu);

  const refresh = () => {
    const text = select.selectedOptions[0]?.textContent ?? '';
    if (value.textContent !== text) value.textContent = text;
    trigger.disabled = select.disabled;
    trigger.setAttribute('aria-label', [labelText(), text].filter(Boolean).join('，'));
  };
  trigger.addEventListener('click', () => {
    refresh();
    choices.replaceChildren();
    const label = labelText();
    menu.setAttribute('aria-label', label);
    choices.setAttribute('aria-label', label);
    const options = [...select.options].filter(option => !option.disabled);
    const buttons = options.map(option => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('role', 'option');
      button.setAttribute('aria-selected', String(option.selected));
      button.tabIndex = -1;
      const text = document.createElement('span');
      text.textContent = option.text;
      button.innerHTML = icon('check');
      button.append(text);
      button.onclick = () => {
        select.value = option.value;
        menu.close();
        select.dispatchEvent(new Event('change', { bubbles: true }));
        refresh();
      };
      choices.append(button);
      return button;
    });
    if (!buttons.length) return;
    const rect = trigger.getBoundingClientRect();
    const width = Math.min(innerWidth - 16, Math.max(168, rect.width));
    const spaceBelow = innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const above = spaceBelow < 220 && spaceAbove > spaceBelow;
    menu.style.setProperty('--menu-left', Math.max(8, Math.min(rect.left, innerWidth - width - 8)) + 'px');
    menu.style.setProperty('--menu-width', width + 'px');
    menu.style.setProperty('--menu-top', above ? 'auto' : rect.bottom + 4 + 'px');
    menu.style.setProperty('--menu-bottom', above ? innerHeight - rect.top + 4 + 'px' : 'auto');
    menu.style.setProperty('--menu-height', Math.max(48, above ? spaceAbove : spaceBelow) + 'px');
    menu.showModal();
    trigger.setAttribute('aria-expanded', 'true');
    (buttons.find(button => button.getAttribute('aria-selected') === 'true') ?? buttons[0]).focus();
    menu.onkeydown = event => {
      const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        buttons[index]?.click();
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        menu.close();
        return;
      }
      const next = { ArrowDown: (index + 1) % buttons.length,
        ArrowUp: (index + buttons.length - 1) % buttons.length,
        Home: 0, End: buttons.length - 1 }[event.key];
      if (next !== undefined || event.key === 'Tab') {
        event.preventDefault();
        if (next !== undefined) buttons[next].focus();
      }
    };
  });
  menu.onclick = event => { if (event.target === menu) menu.close(); };
  menu.onclose = () => {
    trigger.setAttribute('aria-expanded', 'false');
    if (!trigger.closest('dialog') || trigger.closest('dialog')?.open) trigger.focus();
  };
  refresh();
  return refresh;
}

export function mountSelectMenus() {
  const controls = new Map<HTMLSelectElement, () => void>();
  const refresh = () => {
    for (const select of controls.keys()) if (!select.isConnected) controls.delete(select);
    document.querySelectorAll('select').forEach(select => {
      if (!controls.has(select)) controls.set(select, enhance(select));
    });
    controls.forEach(update => update());
  };
  // 各頁會重建選項；鍵盤或指標操作也可能直接設定 value 屬性。
  new MutationObserver(records => {
    if (records.some(record => !(record.target instanceof Element) ||
      !record.target.closest('.select-trigger, .select-menu'))) refresh();
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'selected'] });
  for (const event of ['input', 'change', 'click', 'keydown', 'pointerup']) {
    document.addEventListener(event, () => queueMicrotask(refresh));
  }
  refresh();
}
