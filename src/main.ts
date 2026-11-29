import './style.css';
import { render } from './app';
import { parseNamesParam } from './names';

const root = document.getElementById('app');
if (root) {
  render(root, parseNamesParam(window.location.search) ?? undefined);
}
