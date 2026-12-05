import './style.css';
import './paper-ui.css';
import { mountSelectMenus } from './select-menu';

const view = new URLSearchParams(location.search).get('view');
const page = view === 'card' ? import('./card-page')
  : view === 'box' ? import('./music-box')
  : view === 'archaeology' ? import('./archaeology-page')
  : import('./main');
void page.then(mountSelectMenus);
document.addEventListener('dragstart', event => {
  if (event.target instanceof HTMLImageElement) event.preventDefault();
});
window.addEventListener('hashchange', () => location.reload());
