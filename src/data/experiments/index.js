/**
 * Shipped experiment definitions.
 *
 * The JSON files contain networks only. Scores, rankings and iteration counts
 * are computed in the browser at run time and are never committed.
 *
 * @module data/experiments
 */

import baseline from './baseline.json' with { type: 'json' };
import modificationOne from './modification-1.json' with { type: 'json' };
import modificationTwo from './modification-2.json' with { type: 'json' };

/**
 * The three experiment specifications in display order.
 *
 * @type {ReadonlyArray<object>}
 */
export const EXPERIMENT_SPECS = Object.freeze([
  Object.freeze(baseline),
  Object.freeze(modificationOne),
  Object.freeze(modificationTwo),
]);
