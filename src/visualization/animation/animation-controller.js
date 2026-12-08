/**
 * Animation controller.
 *
 * Sequences already-computed states (for example the vectors in
 * `iterationHistory`) and calls back on each frame. It never computes the next
 * state: the mathematics has already happened before playback starts.
 *
 * @module visualization/animation/animation-controller
 */

import { notImplemented } from '../../utils/not-implemented.js';

/**
 * Handle returned by {@link createAnimationController}.
 *
 * @typedef {object} AnimationController
 * @property {(steps: unknown[], onFrame: (step: unknown, index: number) => void) => void} play
 *   Playback of a pre-computed sequence.
 * @property {() => void} pause - Stops playback, keeping the current frame.
 * @property {() => void} stop - Stops playback and resets to the first frame.
 * @property {() => void} destroy - Cancels timers and releases listeners.
 */

/**
 * Creates the animation controller.
 *
 * @param {object} [options] - Animation options.
 * @param {number} [options.frameDurationMs] - Delay between frames.
 * @returns {AnimationController} Controller handle.
 *
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 10, honouring `prefers-reduced-motion`.
 */
export function createAnimationController(options) {
  throw notImplemented('createAnimationController');
}
