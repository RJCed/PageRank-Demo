/**
 * Native disclosure widgets built on `<details>` and `<summary>`.
 *
 * The browser supplies the expanded/collapsed semantics, keyboard operation and
 * screen-reader announcement. The chevron is decorative and rotates with the
 * open state.
 *
 * @module ui/components/disclosure
 */

import { createIcon } from './icons.js';

/**
 * Handle returned by {@link createDisclosure}.
 *
 * @typedef {object} Disclosure
 * @property {HTMLDetailsElement} element - Details element to mount.
 * @property {HTMLElement} body - Content container.
 * @property {() => void} destroy - Removes the element.
 */

/**
 * Creates a disclosure section.
 *
 * @param {object} options - Disclosure options.
 * @param {string} options.title - Summary label.
 * @param {string} [options.description] - Short explanation under the summary.
 * @param {boolean} [options.open] - Whether it starts expanded.
 * @param {string} [options.className] - Extra classes.
 * @param {string} [options.id] - Optional id used for the content region.
 * @returns {Disclosure} Disclosure handle.
 */
export function createDisclosure({
  title,
  description = '',
  open = false,
  className = '',
  id = '',
}) {
  const details = document.createElement('details');
  details.className = `disclosure ${className}`.trim();
  details.open = open;
  if (id) {
    details.id = id;
  }

  const summary = document.createElement('summary');
  summary.className = 'disclosure__summary';

  const summaryMain = document.createElement('span');
  summaryMain.className = 'disclosure__summary-main';
  const titleElement = document.createElement('span');
  titleElement.className = 'disclosure__title';
  titleElement.textContent = title;
  summaryMain.append(titleElement);
  if (description) {
    const descriptionElement = document.createElement('span');
    descriptionElement.className = 'disclosure__description';
    descriptionElement.textContent = description;
    summaryMain.append(descriptionElement);
  }

  const chevron = createIcon('chevronDown', { size: 16, className: 'disclosure__chevron' });
  summary.append(summaryMain, chevron);

  const body = document.createElement('div');
  body.className = 'disclosure__body';

  details.append(summary, body);

  return {
    element: details,
    body,
    destroy() {
      details.remove();
    },
  };
}
