/**
 * Panel shell: the shared frame used by every dashboard panel.
 *
 * It creates a labelled section with a title, a short description and a body
 * slot. It renders no data and contains no business logic, so each panel stays
 * free to decide what to put inside.
 *
 * @module ui/components/panel-shell
 */

/**
 * Handle returned by {@link createPanel}.
 *
 * @typedef {object} PanelShell
 * @property {HTMLElement} element - Section element to mount.
 * @property {(text: string) => void} setStatus - Replaces the placeholder text.
 * @property {HTMLElement} body - Empty container for future panel content.
 * @property {() => void} destroy - Removes the element from the document.
 */

/**
 * Builds a panel shell.
 *
 * @param {object} options - Panel content.
 * @param {string} options.id - Panel identifier, also used as a CSS modifier and
 *   as the `data-panel` attribute for tests.
 * @param {string} options.title - Visible panel title.
 * @param {string} options.description - One-line explanation of the panel.
 * @param {string} options.placeholder - Honest status text shown while the
 *   feature is not implemented.
 * @returns {PanelShell} Panel handle.
 */
export function createPanel({ id, title, description, placeholder }) {
  const element = document.createElement('section');
  element.className = `panel panel--${id}`;
  element.dataset.panel = id;
  element.setAttribute('aria-labelledby', `panel-${id}-title`);

  const heading = document.createElement('h2');
  heading.className = 'panel__title';
  heading.id = `panel-${id}-title`;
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

  element.append(heading, descriptionElement, body);

  return {
    element,
    body,
    setStatus(text) {
      placeholderElement.textContent = text;
    },
    destroy() {
      element.remove();
    },
  };
}
