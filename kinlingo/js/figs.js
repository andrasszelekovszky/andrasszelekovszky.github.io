// The four Explore figures, drawn with the Hairline kernel (js/hl/kernel.js, loaded as a plain script).
import {} from './hl/def.js?v=202612171223';
import {} from './hl/notebook.js?v=202612171223';
import {} from './hl/train.js?v=202612171223';
import {} from './hl/keyring.js?v=202612171223';
import {} from './hl/belt.js?v=202612171223';

const live = new Set();

/** Mounts the figure called `name` into `el`, at the slider's middle value. */
export function figure(box, name) {
  const f = window.HLF?.[name], HL = window.HL;
  if (!f || !HL || box.firstChild) return;
  // the stage keeps the kernel's 5:4 (the pointer is read against it); the box crops it to a band
  const el = document.createElement('div');
  el.className = 'xstage';
  box.appendChild(el);
  HL.inject(document);
  el.setAttribute('data-hairline', name);
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', f.means);
  const svg = HL.mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, el);
  const read = { textContent: '' };
  try { live.add(f.mount({ stage: el, svg, read }, f.range[1])); } catch (e) { box.remove(); }
}

/** Stops every mounted figure: called before each new screen. */
export function dropFigures() {
  live.forEach(h => { try { h.destroy(); } catch (e) { /* already gone */ } });
  live.clear();
}
