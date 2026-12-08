/**
 * Application entry point.
 *
 * Boots the controller against the element named in `APP_CONFIG.mountId`. The
 * only work done here is composition: create the state store, create the
 * controller, start it. Any failure is rendered as a readable message instead of
 * leaving a blank page.
 *
 * @module app/main
 */

import '../styles/main.css';
import { APP_CONFIG } from '../config/app-config.js';
import { createAppState } from './app-state.js';
import { createAppController } from './app-controller.js';

/**
 * Replaces the mount element's content with a readable fatal-error message.
 *
 * @param {HTMLElement} mountElement - Element to fill.
 * @param {unknown} error - Failure to report.
 * @returns {void}
 */
function renderFatalError(mountElement, error) {
  const message = document.createElement('p');
  message.className = 'app-fatal';
  message.setAttribute('role', 'alert');
  message.textContent = `The application failed to start: ${
    error instanceof Error ? error.message : String(error)
  }`;
  mountElement.replaceChildren(message);
}

/**
 * Starts the application.
 *
 * @returns {void}
 */
function bootstrap() {
  const mountElement = document.getElementById(APP_CONFIG.mountId);
  if (!mountElement) {
    throw new Error(`Mount element #${APP_CONFIG.mountId} was not found in index.html.`);
  }

  try {
    const state = createAppState();
    const controller = createAppController({ mountElement, state });
    controller.start();
  } catch (error) {
    renderFatalError(mountElement, error);
    throw error;
  }
}

bootstrap();
