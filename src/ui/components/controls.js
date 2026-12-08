/**
 * Small native button factories.
 *
 * Every control is a real `<button>`: keyboard activation, focus rings and
 * disabled semantics come from the browser. Icon-only buttons always carry an
 * `aria-label` and a visible-on-hover tooltip.
 *
 * @module ui/components/controls
 */

import { createIcon } from './icons.js';

/**
 * Creates a labelled button.
 *
 * @param {object} options - Button options.
 * @param {string} options.label - Visible label.
 * @param {string} [options.icon] - Optional icon name.
 * @param {'primary'|'secondary'|'ghost'|'danger'} [options.variant] - Visual weight.
 * @param {string} [options.className] - Extra class names.
 * @param {() => void} [options.onClick] - Click handler.
 * @param {boolean} [options.pressed] - Initial `aria-pressed` state; omit for normal buttons.
 * @param {string} [options.title] - Optional tooltip.
 * @returns {HTMLButtonElement} Button element.
 */
export function createButton({
  label,
  icon = '',
  variant = 'secondary',
  className = '',
  onClick = null,
  pressed = undefined,
  title = '',
}) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `button button--${variant} ${className}`.trim();
  if (icon) {
    button.append(createIcon(icon, { size: 17 }));
  }
  const text = document.createElement('span');
  text.textContent = label;
  button.append(text);
  if (title) {
    button.title = title;
  }
  if (typeof pressed === 'boolean') {
    button.setAttribute('aria-pressed', String(pressed));
  }
  if (onClick) {
    button.addEventListener('click', onClick);
  }
  return button;
}

/**
 * Creates an icon-only button with an accessible name and a tooltip.
 *
 * @param {object} options - Button options.
 * @param {string} options.icon - Icon name.
 * @param {string} options.label - Accessible name and tooltip text.
 * @param {() => void} [options.onClick] - Click handler.
 * @param {'ghost'|'secondary'|'danger'} [options.variant] - Visual weight.
 * @param {string} [options.className] - Extra class names.
 * @returns {HTMLButtonElement} Button element.
 */
export function createIconButton({
  icon,
  label,
  onClick = null,
  variant = 'ghost',
  className = '',
}) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `icon-button icon-button--${variant} ${className}`.trim();
  button.setAttribute('aria-label', label);
  button.dataset.tooltip = label;
  button.append(createIcon(icon, { size: 18 }));
  if (onClick) {
    button.addEventListener('click', onClick);
  }
  return button;
}

/**
 * Sets a button's pressed state.
 *
 * @param {HTMLButtonElement} button - Button to update.
 * @param {boolean} pressed - New state.
 * @returns {void}
 */
export function setPressed(button, pressed) {
  button.setAttribute('aria-pressed', String(Boolean(pressed)));
  button.classList.toggle('is-active', Boolean(pressed));
}

/**
 * Enables or disables a button.
 *
 * @param {HTMLButtonElement} button - Button to update.
 * @param {boolean} disabled - New state.
 * @returns {void}
 */
export function setDisabled(button, disabled) {
  button.disabled = Boolean(disabled);
}
