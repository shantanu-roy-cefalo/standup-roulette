import './style.css';
import { render } from './app';
import { parseNamesParam } from './names';
import { formatFooterText } from './footer';

const root = document.getElementById('app');
if (root) {
  render(root, parseNamesParam(window.location.search) ?? undefined);
}

const footer = document.createElement('footer');
footer.className = 'app-footer';
footer.textContent = formatFooterText(__APP_VERSION__);
document.body.appendChild(footer);
