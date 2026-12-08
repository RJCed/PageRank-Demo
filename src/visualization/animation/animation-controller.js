/**
 * Animation controller.
 *
 * Sequences already-computed states (for example the vectors in
 * `iterationHistory`) and calls back on each frame. It never computes the next
 * state: the mathematics has already happened before playback starts.
 *
 * @module visualization/animation/animation-controller
 */

/**
 * Handle returned by {@link createAnimationController}.
 *
 * @typedef {object} AnimationController
 * @property {(steps: unknown[], onFrame: (step: unknown, index: number) => void) => void} play
 *   Playback of a pre-computed sequence.
 * @property {() => void} pause - Stops playback, keeping the current frame.
 * @property {() => void} stop - Stops playback and resets to the first frame.
 * @property {() => boolean} isPlaying - True while a timer is pending.
 * @property {() => void} destroy - Cancels timers and releases listeners.
 */

/**
 * Creates the animation controller.
 *
 * @param {object} [options] - Animation options.
 * @param {number} [options.frameDurationMs] - Delay between frames.
 * @returns {AnimationController} Controller handle.
 *
 * @throws {RangeError} If `frameDurationMs` is negative or not finite.
 */
export function createAnimationController(options = {}) {
  const { frameDurationMs = 520 } = options;
  if (!Number.isFinite(frameDurationMs) || frameDurationMs < 0) {
    throw new RangeError('frameDurationMs must be a non-negative finite number.');
  }

  let timer = null;
  let playing = false;
  let steps = [];
  /** @type {((step: unknown, index: number) => void)|null} */
  let onFrame = null;
  let index = 0;

  function clearTimer() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  function scheduleNext() {
    clearTimer();
    if (!playing || index >= steps.length) {
      playing = false;
      return;
    }
    timer = setTimeout(() => {
      if (!playing) {
        return;
      }
      const currentIndex = index;
      index += 1;
      try {
        onFrame?.(steps[currentIndex], currentIndex);
      } catch (error) {
        playing = false;
        clearTimer();
        throw error;
      }
      scheduleNext();
    }, frameDurationMs);
  }

  return {
    play(nextSteps, frameCallback) {
      if (!Array.isArray(nextSteps) || nextSteps.length === 0) {
        return;
      }
      if (typeof frameCallback !== 'function') {
        throw new TypeError('play expects a frame callback.');
      }
      clearTimer();
      steps = nextSteps;
      onFrame = frameCallback;
      index = 0;
      playing = true;

      const firstIndex = 0;
      index = 1;
      frameCallback(steps[firstIndex], firstIndex);
      scheduleNext();
    },
    pause() {
      playing = false;
      clearTimer();
    },
    stop() {
      playing = false;
      clearTimer();
      index = 0;
    },
    isPlaying() {
      return playing;
    },
    destroy() {
      playing = false;
      clearTimer();
      steps = [];
      onFrame = null;
      index = 0;
    },
  };
}
