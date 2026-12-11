/**
 * Educational explanation panel.
 *
 * Kept below the mathematical details and collapsed by default, so a beginner
 * meets the graph first and the theory only when they ask for it.
 *
 * The walkthrough follows nine short steps: network, transition matrix,
 * starting vector, matrix-vector multiplication, damping, repetition,
 * stopping rule, ranking, and the whole loop as one line. The prose is fixed;
 * the numbers describing the current network come from application state, so
 * the panel never quotes a value the engine did not produce.
 *
 * @module ui/panels/explanation-panel
 */

import { createDisclosure } from '../components/disclosure.js';
import { createButton } from '../components/controls.js';
import { createMath, createPagerankFormula } from '../components/mathml.js';
import {
  DEFAULT_DAMPING_FACTOR,
  DEFAULT_MAX_ITERATIONS,
  DEFAULT_TOLERANCE,
} from '../../config/pagerank-config.js';

/**
 * @typedef {object} ExplanationPanelActions
 * @property {(experimentId: string) => void} onExploreExperiment
 */

/**
 * Joins names into a readable list: `A`, `A and B`, `A, B and C`.
 *
 * @param {string[]} names - Names in reading order.
 * @returns {string} Joined list.
 */
function joinNames(names) {
  if (names.length <= 1) {
    return names[0] ?? '';
  }
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/**
 * Counts a noun, pluralising it when needed.
 *
 * @param {number} count - Quantity.
 * @param {string} singular - Singular noun.
 * @param {string} plural - Plural noun.
 * @returns {string} For example `1 page`, `6 pages`.
 */
function countOf(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`;
}

/**
 * Creates the explanation panel.
 *
 * @param {ExplanationPanelActions} actions - Controller intents.
 * @returns {{ element: HTMLElement, render: Function, destroy: () => void }} Panel.
 */
export function createExplanationPanel(actions) {
  const section = document.createElement('section');
  section.className = 'explanation-section';
  section.setAttribute('aria-labelledby', 'explanation-title');

  const details = createDisclosure({
    title: 'How PageRank works',
    description:
      'Nine short steps: from a set of links to one score per page, without the full matrix arithmetic.',
    className: 'explanation-details',
    id: 'explanation',
  });
  details.element.querySelector('.disclosure__title').id = 'explanation-title';
  section.append(details.element);

  const intro = document.createElement('p');
  intro.className = 'explanation-lead';
  intro.textContent =
    'PageRank asks a simple question: if someone clicked links at random forever, which page would they spend the most time on? The answer is a probability for every page, found by repeating one multiplication until the numbers stop moving.';

  /** @type {Map<string, HTMLParagraphElement>} */
  const facts = new Map();

  /**
   * Creates a paragraph. Text and nodes are appended in reading order.
   *
   * @param {Array<string|Node>} parts - Paragraph content.
   * @returns {HTMLParagraphElement} Paragraph.
   */
  function paragraph(parts) {
    const element = document.createElement('p');
    element.append(...parts);
    return element;
  }

  /**
   * Creates the live-fact line of a step and registers it for rendering.
   *
   * @param {string} name - Fact identifier used by `render`.
   * @returns {HTMLParagraphElement} Empty paragraph, filled on render.
   */
  function fact(name) {
    const element = paragraph([]);
    element.className = 'explanation-fact';
    facts.set(name, element);
    return element;
  }

  const steps = document.createElement('ol');
  steps.className = 'explanation-steps';

  /**
   * Appends one numbered step.
   *
   * @param {string} title - Step title.
   * @param {Array<Node>} children - Step body.
   * @returns {void}
   */
  function addStep(title, children) {
    const item = document.createElement('li');
    const heading = document.createElement('h3');
    heading.textContent = title;
    item.append(heading, ...children);
    steps.append(item);
  }

  addStep('Start with the network.', [
    paragraph([
      'Pages are nodes and hyperlinks are arrows. Everything after this point is bookkeeping on that one drawing, which is why the links come first.',
    ]),
    fact('network'),
  ]);

  addStep('Turn links into probabilities.', [
    paragraph([
      'Each page splits a total of 1 equally across its outgoing links, so a page with two links sends 0.5 along each. Columns are sources and rows are destinations, so every column sums to 1 — which is also why a page with no outgoing links is treated as linking to every page equally.',
    ]),
    fact('split'),
  ]);

  addStep('Give every page the same starting score.', [
    paragraph([
      'No page is known to matter yet, so all of them start equal. Those starting values form the first probability vector and they add up to 1.',
    ]),
    fact('start'),
  ]);

  addStep('Multiply the matrix by the scores.', [
    paragraph([
      'One multiplication is the heart of the algorithm: a page receives the sum of what its incoming links hand over. A link from a page with many outgoing links hands over less.',
    ]),
    paragraph([
      createMath(
        '<mrow><msub><mi>r</mi><mi>i</mi></msub><mo>=</mo><munder><mo>∑</mo><mi>j</mi></munder><mi>M</mi><mo>[</mo><mi>i</mi><mo>]</mo><mo>[</mo><mi>j</mi><mo>]</mo><mo>·</mo><msub><mi>r</mi><mi>j</mi></msub></mrow>',
        { label: 'r sub i equals the sum over j of M of i and j times r sub j' },
      ),
    ]),
  ]);

  const formulaHost = document.createElement('div');
  formulaHost.className = 'formula formula--compact';
  formulaHost.append(createPagerankFormula({ className: 'formula__math' }));

  addStep('Add the damping factor.', [
    paragraph([
      'This is the random surfer. With probability d they follow a link, and with probability 1 − d they jump to a uniformly random page. The jump stops dead ends and closed cycles from hoarding all of the probability.',
    ]),
    formulaHost,
    fact('teleport'),
  ]);

  addStep('Repeat the calculation.', [
    paragraph([
      'The new scores become the input of the next round, so each round pushes probability one hop further along the links. Round k + 1 uses only the scores of round k.',
    ]),
    fact('iteration'),
  ]);

  addStep('Stop when the scores settle.', [
    paragraph([
      'Eventually the scores stop moving; that is convergence. The run stops when the total change between two rounds is at most the tolerance. The iteration cap is a safety net, not a promise that the numbers settled.',
    ]),
    fact('stopping'),
  ]);

  addStep('Read the ranking.', [
    paragraph([
      'Sort the settled scores from highest to lowest. A score of 0.31 means the surfer spends roughly 31% of their time on that page, so the ordering is the answer to the original question.',
    ]),
    fact('ranking'),
  ]);

  const flow = paragraph([
    'Identify the network → split each page’s vote → start every page equal → matrix × vector → damp → repeat until the change is small → sort the scores',
  ]);
  flow.className = 'explanation-flow mono';

  addStep('The whole loop in one line.', [
    paragraph([
      'Every step above is one box of this chain, and the loop in the middle is the only repetition in PageRank:',
    ]),
    flow,
  ]);

  const tryBlock = document.createElement('div');
  tryBlock.className = 'explanation-try';
  const tryHeading = document.createElement('h3');
  tryHeading.textContent = 'Try it';
  const tryText = document.createElement('p');
  tryText.textContent = 'Jump to an experiment, then run PageRank or step through the iterations.';
  const tryActions = document.createElement('div');
  tryActions.className = 'explanation-try__actions';
  tryActions.append(
    createButton({
      label: 'Add Home → Support',
      icon: 'plus',
      variant: 'secondary',
      onClick: () => actions.onExploreExperiment('modification-1'),
    }),
    createButton({
      label: 'Remove Home → Docs',
      icon: 'trash',
      variant: 'secondary',
      onClick: () => actions.onExploreExperiment('modification-2'),
    }),
    createButton({
      label: 'Back to baseline',
      icon: 'refresh',
      variant: 'ghost',
      onClick: () => actions.onExploreExperiment('baseline'),
    }),
  );
  tryBlock.append(tryHeading, tryText, tryActions);

  details.body.append(intro, steps, tryBlock);

  let renderedDamping = null;

  /**
   * Writes the live fact lines for the current state.
   *
   * Each line either quotes a value taken from application state or says
   * plainly that nothing has been computed yet; no score is invented.
   *
   * @param {import('../../app/app-state.js').AppState} state - Application state.
   * @param {number} damping - Damping factor of the displayed run.
   * @returns {void}
   */
  function renderFacts(state, damping) {
    const graph = state.graph;
    const matrixView = state.matrixView;
    const nodeIds = matrixView?.nodeIds ?? [];
    const labels = new Map((graph?.nodes ?? []).map((node) => [node.id, node.label]));
    const pageCount = graph?.nodes?.length ?? 0;
    const linkCount = graph?.edges?.length ?? 0;
    const labelOf = (id) => labels.get(id) ?? id;

    facts.get('network').textContent =
      pageCount === 0
        ? 'The network is empty, so nothing can be computed yet.'
        : `Right now it holds ${countOf(pageCount, 'page', 'pages')} and ` +
          `${countOf(linkCount, 'link', 'links')}.`;

    const outdegrees = matrixView?.outdegrees ?? [];
    let busiest = 0;
    outdegrees.forEach((degree, index) => {
      if (degree > (outdegrees[busiest] ?? 0)) {
        busiest = index;
      }
    });
    const busiestId = nodeIds[busiest];
    const outgoing = (graph?.edges ?? [])
      .filter((edge) => edge.source === busiestId)
      .map((edge) => labelOf(edge.target));
    const danglingNames = (matrixView?.danglingIndices ?? []).map((index) =>
      labelOf(nodeIds[index]),
    );
    const danglingNote =
      danglingNames.length === 0
        ? 'No page is dangling right now.'
        : danglingNames.length === 1
          ? `${danglingNames[0]} has no outgoing links, so its column is spread over every page.`
          : `${joinNames(danglingNames)} have no outgoing links, so their columns are spread over every page.`;

    let splitText = danglingNote;
    if (busiestId !== undefined && outgoing.length > 1) {
      splitText =
        `${labelOf(busiestId)} sends 1/${outgoing.length} to each of ` +
        `${joinNames(outgoing)}. ${danglingNote}`;
    } else if (busiestId !== undefined && outgoing.length === 1) {
      splitText =
        `${labelOf(busiestId)} has a single link, so all of its probability goes to ` +
        `${outgoing[0]}. ${danglingNote}`;
    }
    facts.get('split').textContent = splitText;

    facts.get('start').textContent =
      pageCount > 0
        ? `Each of the ${countOf(pageCount, 'page', 'pages')} starts at ` +
          `1/${pageCount} ≈ ${(1 / pageCount).toFixed(4)}.`
        : 'There are no pages to assign a starting score to.';

    facts.get('teleport').textContent =
      pageCount > 0
        ? `With d = ${damping.toFixed(2)} every page also receives ` +
          `(1 − ${damping.toFixed(2)}) / ${pageCount} ≈ ` +
          `${((1 - damping) / pageCount).toFixed(4)} per iteration.`
        : 'The jump term needs at least one page.';

    const meta = state.resultMeta;
    const iterationIndex = state.iterationIndex ?? 0;
    facts.get('iteration').textContent =
      iterationIndex > 0
        ? `The displayed run is at iteration ${iterationIndex}${
            meta?.finished ? '.' : ' and still changing.'
          }`
        : 'Nothing has run yet: press Run or Step and this count starts rising.';

    const tolerance = meta?.options?.tolerance ?? DEFAULT_TOLERANCE;
    const maxIterations = meta?.options?.maxIterations ?? DEFAULT_MAX_ITERATIONS;
    facts.get('stopping').textContent =
      `Tolerance ${tolerance.toExponential(0)}, cap ${maxIterations} iterations.` +
      (meta?.converged ? ' The last full run met the tolerance.' : '');

    const leader = state.ranking?.[0];
    facts.get('ranking').textContent = leader
      ? `Currently ${labelOf(leader.nodeId)} is first with ${leader.score.toFixed(4)}.`
      : 'Run the algorithm to fill in the current ranking.';
  }

  return {
    element: section,

    /**
     * Renders the explanation.
     *
     * @param {import('../../app/app-state.js').AppState} state - Application state.
     * @returns {void}
     */
    render(state) {
      const damping =
        typeof state.pagerankOptions?.dampingFactor === 'number'
          ? state.pagerankOptions.dampingFactor
          : DEFAULT_DAMPING_FACTOR;
      const dampingText = damping.toFixed(2);
      if (renderedDamping !== dampingText) {
        renderedDamping = dampingText;
        formulaHost.replaceChildren(
          createPagerankFormula({ dampingFactor: damping, className: 'formula__math' }),
        );
      }
      renderFacts(state, damping);
    },

    destroy() {
      details.destroy();
    },
  };
}
