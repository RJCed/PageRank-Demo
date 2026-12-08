/**
 * Application entry point.
 *
 * Boots the controller against the element named in `APP_CONFIG.mountId`. The
 * only work done here is composition: create the state store, create the
 * controller, start it. Any failure -- including a missing mount element -- is
 * rendered as a readable message instead of leaving a blank page.
 *
 * @module app/main
 */

import '../styles/main.css';
import { APP_CONFIG } from '../config/app-config.js';
import { createAppState } from './app-state.js';
import { createAppController } from './app-controller.js';

/**
 * Replaces the mount element's content with a readable fatal-error message.
 * When the mount element itself is missing, the message is prepended to the
 * body instead of wiping the page.
 *
 * @param {HTMLElement} container - Element to fill.
 * @param {unknown} error - Failure to report.
 * @returns {void}
 */
function renderFatalError(container, error) {
  const message = document.createElement('p');
  message.className = 'app-fatal';
  message.setAttribute('role', 'alert');
  message.textContent = `The application failed to start: ${
    error instanceof Error ? error.message : String(error)
  }`;

  if (container === document.body) {
    container.prepend(message);
  } else {
    container.replaceChildren(message);
  }
}

/**
 * Starts the application and returns the controller so hot reloading can tear
 * it down.
 *
 * @returns {ReturnType<import('./app-controller.js').createAppController>|null}
 *   Controller handle, or `null` when startup failed.
 */
function bootstrap() {
  let controller = null;

  try {
    const mountElement = document.getElementById(APP_CONFIG.mountId);
    if (!mountElement) {
      throw new Error(`Mount element #${APP_CONFIG.mountId} was not found in index.html.`);
    }

    const state = createAppState();
    controller = createAppController({ mountElement, state });
    controller.start();
  } catch (error) {
    if (controller) {
      try {
        controller.destroy();
      } catch (cleanupError) {
        console.error('Failed to clean up a partially started application:', cleanupError);
      }
      controller = null;
    }
    renderFatalError(document.getElementById(APP_CONFIG.mountId) ?? document.body, error);
    console.error('Application failed to start:', error);
  }

  return controller;
}

const controller = bootstrap();

if (import.meta.hot) {
  import.meta.hot.dispose(() => controller?.destroy());
}
