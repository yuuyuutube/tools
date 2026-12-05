// 台詞跟操作分開，讓三個舞台共用同一個 Otama 的口吻。
export const otamaLines = {
  virtual: ['按住琴頸，滑一下～', '越靠近我，音就越高喔。', '想聽的話，點一下喇叭。'],
  live: ['開麥克風，吹奏一個音喔。', '滑過去的音會畫成線！', '我很會聽，偶爾會聽到風。'],
  wah: ['一指滑琴頸，一指捏我。', '往下拖，我就張嘴啦～', '用滑鼠也可以先開持續發聲。'],
};

export function bindOtamaTips(button, stage, lines) {
  if (!button || !stage?.querySelector('.otama-tip')) return;
  const bubble = stage.querySelector('.otama-tip');
  const message = bubble.querySelector('[role=status]') || bubble;
  const face = stage.querySelector('.face');
  let index = 0;
  let timer;
  const reset = () => {
    clearTimeout(timer);
    bubble.hidden = true;
    face.classList.remove('otama-speaking');
    index = 0;
  };
  button.addEventListener('click', () => {
    clearTimeout(timer);
    if (index === lines.length) { reset(); return; }
    bubble.hidden = false;
    message.textContent = lines[index++];
    face.classList.remove('otama-speaking');
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // 重啟短動畫，讓連續點選也能看到每句話的起拍。
      void face.offsetWidth;
      face.classList.add('otama-speaking');
    }
    if (!bubble.querySelector('button')) timer = setTimeout(reset, 4200);
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') reset(); });
}

export function blockArtworkDragging() {
  document.addEventListener('dragstart', event => {
    if (event.target instanceof Element && event.target.closest('img, svg, .face')) event.preventDefault();
  });
}
