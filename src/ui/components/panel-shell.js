/**
 * Panel shell: the shared frame used by every dashboard panel.
 *
 * It creates a labelled section with a title, a short description, a body slot
 * and a live status line. It renders no data and contains no business logic, so
 * each panel stays free to decide what to put inside.
 *
 * The status line is outside the body on purpose: a panel may replace the
 * body's children with real content, and an error must still be visible and
 * announced. `role="status"` makes it a polite live region, which is the only
 * way a screen-reader user learns that a run was blocked.
 *
 * @module ui/components/panel-shell
 */

let panelInstanceCount = 0;

/**
 * Handle returned by {@link createPanel}.
 *
 * @typedef {object} PanelShell
 * @property {HTMLElement} element - Section element to mount.
 * @property {(text: string) => void} setStatus - Sets the live status text;
 *   an empty string hides the line.
 * @property {HTMLElement} body - Empty container for future panel content.
 * @property {() => void} destroy - Removes the element from the document.
 */

/**
 * Builds a panel shell.
 *
 * @param {object} options - Panel content.
 * @param {string} options.id - Panel identifier, also used as a CSS modifier and
 *   as the `data-panel` attribute for tests. It does not have to be unique: a
 *   per-instance suffix keeps the title id and `aria-labelledby` unique when the
 *   same panel type is created twice.
 * @param {string} options.title - Visible panel title.
 * @param {string} options.description - One-line explanation of the panel.
 * @param {string} options.placeholder - Honest status text shown while the
 *   feature is not implemented.
 * @returns {PanelShell} Panel handle.
 */
export function createPanel({ id, title, description, placeholder }) {
  panelInstanceCount += 1;
  const titleId = `panel-${id}-${panelInstanceCount}-title`;

  const element = document.createElement('section');
  element.className = `panel panel--${id}`;
  element.dataset.panel = id;
  element.setAttribute('aria-labelledby', titleId);

  const heading = document.createElement('h2');
  heading.className = 'panel__title';
  heading.id = titleId;
  heading.textContent = title;

  const descriptionElement = document.createElement('p');
  descriptionElement.className = 'panel__description';
  descriptionElement.textContent = description;

  const body = document.createElement('div');
  body.className = 'panel__body';

  const placeholderElement = document.createElement('p');
  placeholderElement.className = 'panel__placeholder';
  placeholderElement.textContent = placeholder;
  body.append(placeholderElement);

  const statusElement = document.createElement('p');
  statusElement.className = 'panel__status';
  statusElement.setAttribute('role', 'status');
  statusElement.setAttribute('aria-live', 'polite');
  statusElement.hidden = true;

  element.append(heading, descriptionElement, body, statusElement);

  return {
    element,
    body,
    setStatus(text) {
      const value = typeof text === 'string' ? text.trim() : '';
      statusElement.textContent = value;
      statusElement.hidden = value === '';
    },
    destroy() {
      element.remove();
    },
  };
}
