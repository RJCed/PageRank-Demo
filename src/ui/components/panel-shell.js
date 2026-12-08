/**
 * Panel shell: the shared frame used by the sections below the graph.
 *
 * It creates a labelled section with a title, an optional description, an
 * optional action slot, a body slot and a live status line. It renders no data
 * and contains no business logic, so each panel stays free to decide what to put
 * inside.
 *
 * @module ui/components/panel-shell
 */

let panelInstanceCount = 0;

/**
 * Handle returned by {@link createPanel}.
 *
 * @typedef {object} PanelShell
 * @property {HTMLElement} element - Section element to mount.
 * @property {HTMLElement} body - Container for panel content.
 * @property {(text: string) => void} setStatus - Sets the live status text;
 *   an empty string hides the line.
 * @property {() => void} destroy - Removes the element from the document.
 */

/**
 * Builds a panel shell.
 *
 * @param {object} options - Panel content.
 * @param {string} options.id - Panel identifier, also used as a CSS modifier and
 *   as the `data-panel` attribute for tests.
 * @param {string} options.title - Visible panel title.
 * @param {string} [options.eyebrow] - Small label above the title.
 * @param {string} [options.description] - One-line explanation of the panel.
 * @param {string} [options.placeholder] - Optional honest empty-state text.
 * @param {HTMLElement[]} [options.actions] - Buttons placed at the end of the header.
 * @param {string} [options.className] - Extra classes on the section.
 * @returns {PanelShell} Panel handle.
 */
export function createPanel({
  id,
  title,
  eyebrow = '',
  description = '',
  placeholder = '',
  actions = [],
  className = '',
}) {
  panelInstanceCount += 1;
  const titleId = `panel-${id}-${panelInstanceCount}-title`;

  const element = document.createElement('section');
  element.className = `panel panel--${id} ${className}`.trim();
  element.dataset.panel = id;
  element.setAttribute('aria-labelledby', titleId);

  const header = document.createElement('header');
  header.className = 'panel__header';

  const headingGroup = document.createElement('div');
  headingGroup.className = 'panel__heading-group';

  if (eyebrow) {
    const eyebrowElement = document.createElement('p');
    eyebrowElement.className = 'eyebrow';
    eyebrowElement.textContent = eyebrow;
    headingGroup.append(eyebrowElement);
  }

  const heading = document.createElement('h2');
  heading.className = 'panel__title';
  heading.id = titleId;
  heading.textContent = title;
  headingGroup.append(heading);

  if (description) {
    const descriptionElement = document.createElement('p');
    descriptionElement.className = 'panel__description';
    descriptionElement.textContent = description;
    headingGroup.append(descriptionElement);
  }

  header.append(headingGroup);
  if (actions.length > 0) {
    const actionGroup = document.createElement('div');
    actionGroup.className = 'panel__actions';
    actionGroup.append(...actions);
    header.append(actionGroup);
  }

  const body = document.createElement('div');
  body.className = 'panel__body';

  if (placeholder) {
    const placeholderElement = document.createElement('p');
    placeholderElement.className = 'empty-state';
    placeholderElement.textContent = placeholder;
    body.append(placeholderElement);
  }

  const statusElement = document.createElement('p');
  statusElement.className = 'panel__status';
  statusElement.setAttribute('role', 'status');
  statusElement.setAttribute('aria-live', 'polite');
  statusElement.hidden = true;

  element.append(header, body, statusElement);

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
