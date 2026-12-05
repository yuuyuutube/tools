import { technician } from './art';

export function mountCompanion(container: HTMLElement, tip: () => string) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'companion';
  button.setAttribute('aria-label', '和修鈴聲的小幫手說話');
  button.innerHTML = technician;
  const bubble = document.createElement('p');
  bubble.className = 'companion-bubble';
  bubble.setAttribute('role', 'status');
  container.prepend(button, bubble);
  let timer: ReturnType<typeof setTimeout>;
  button.onclick = () => {
    clearTimeout(timer);
    bubble.textContent = tip();
    button.classList.remove('speaking');
    requestAnimationFrame(() => button.classList.add('speaking'));
    timer = setTimeout(() => { bubble.textContent = ''; }, 3600);
  };
}
