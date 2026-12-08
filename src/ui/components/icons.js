/**
 * Inline SVG icon factory.
 *
 * Icons are decorative: the surrounding button always has a text label or an
 * `aria-label`. No icon font, no external asset, no network request.
 *
 * @module ui/components/icons
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

/** @type {Readonly<Record<string, string>>} */
const PATHS = Object.freeze({
  plus: '<path d="M12 5v14M5 12h14"/>',
  link: '<path d="M10.5 13.5a4.5 4.5 0 0 0 6.36 0l2.12-2.12a4.5 4.5 0 0 0-6.36-6.36L11.2 6.4"/><path d="M13.5 10.5a4.5 4.5 0 0 0-6.36 0L5.02 12.62a4.5 4.5 0 0 0 6.36 6.36l1.41-1.41"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 11v6M14 11v6"/>',
  fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.34 5.66M20 4v7h-7"/>',
  undo: '<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
  play: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M9 5v14M15 5v14" stroke-width="3"/>',
  step: '<path d="M5 5v14l9-7z" fill="currentColor" stroke="none"/><path d="M17 5v14" stroke-width="2.5"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.2 9.2a2.9 2.9 0 1 1 5.6 1.2c-.4 1.2-2.8 1.6-2.8 3.4M12 17.2h.01"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  check: '<path d="m5 13 4 4L19 7"/>',
  warning: '<path d="M12 3 2.5 20h19L12 3z"/><path d="M12 9v5M12 17.5h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/>',
  pages: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/><path d="M7.5 11v2.5h9"/>',
  graph: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="7" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="m8.4 6.7 7.1.2M7.5 8.3l3.2 7.2M16.6 9.2l-3.2 6.4"/>',
});

/**
 * Creates an SVG icon element.
 *
 * @param {string} name - One of the keys in {@link PATHS}.
 * @param {object} [options] - Icon options.
 * @param {number} [options.size] - Width and height in pixels.
 * @param {string} [options.className] - Extra CSS class.
 * @returns {SVGElement} Icon element with `aria-hidden="true"`.
 *
 * @throws {RangeError} If the icon name is unknown.
 */
export function createIcon(name, options = {}) {
  if (!Object.prototype.hasOwnProperty.call(PATHS, name)) {
    throw new RangeError(`Unknown icon: ${name}.`);
  }
  const { size = 18, className = '' } = options;

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', `icon ${className}`.trim());
  svg.innerHTML = PATHS[name];
  return svg;
}
