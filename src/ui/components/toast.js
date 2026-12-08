/**
 * Transient notice region for limits, errors and confirmations.
 *
 * One polite live region, one message at a time. The controller owns the text;
 * this component owns the timer and the DOM.
 *
 * @module ui/components/toast
 */

/**
 * Creates the toast region.
 *
 * @returns {{ element: HTMLElement, show: (message: string, tone?: 'info'|'warning'|'error') => void, clear: () => void, destroy: () => void }}
 *   Toast handle.
 */
export function createToastRegion() {
  const element = document.createElement('div');
  element.className = 'toast-region';
  element.setAttribute('role', 'status');
  element.setAttribute('aria-live', 'polite');
  element.setAttribute('aria-atomic', 'true');

  let timer = null;

  function clear() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    element.replaceChildren();
  }

  return {
    element,

    /**
     * Shows a message.
     *
     * @param {string} message - Text to announce.
     * @param {'info'|'warning'|'error'} [tone] - Visual and semantic tone.
     * @returns {void}
     */
    show(message, tone = 'info') {
      clear();
      const toast = document.createElement('p');
      toast.className = `toast toast--${tone}`;
      toast.textContent = message;
      element.append(toast);
      timer = setTimeout(() => {
        clear();
      }, tone === 'error' ? 6500 : 4500);
    },

    clear,

    destroy() {
      clear();
      element.remove();
    },
  };
}
