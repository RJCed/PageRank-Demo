/**
 * Mathematical details panel.
 *
 * A collapsed section containing the adjacency matrix, the raw and repaired
 * transition matrices, the current probability vector, the formula, the full
 * iteration history and the convergence report. Every number is produced by the
 * engine and passed in through application state.
 *
 * @module ui/panels/matrix-panel
 */

import { createDisclosure } from '../components/disclosure.js';
import { createMath, createPagerankFormula } from '../components/mathml.js';
import { createMatrixRenderer } from '../../visualization/matrices/matrix-renderer.js';
import { createConvergenceChart } from '../../visualization/charts/convergence-chart.js';

/**
 * Creates a paragraph of explanatory text.
 *
 * @param {string} text - Text content.
 * @param {string} [className] - Extra class.
 * @returns {HTMLParagraphElement} Paragraph.
 */
function paragraph(text, className = 'math-explanation') {
  const element = document.createElement('p');
  element.className = className;
  element.textContent = text;
  return element;
}

/**
 * Creates a paragraph that mixes prose with inline MathML.
 *
 * @param {Array<string|Node>} parts - Text and nodes in reading order.
 * @param {string} [className] - Extra class.
 * @returns {HTMLParagraphElement} Paragraph.
 */
function mathParagraph(parts, className = 'math-explanation') {
  const element = document.createElement('p');
  element.className = className;
  element.append(...parts);
  return element;
}

/**
 * Renders one matrix into a host element, replacing any previous table.
 *
 * @param {HTMLElement} host - Host element.
 * @param {number[][]} matrix - Matrix.
 * @param {object} options - Matrix renderer options.
 * @returns {void}
 */
function renderMatrix(host, matrix, options) {
  host.replaceChildren();
  const renderer = createMatrixRenderer(host, options);
  renderer.update(matrix);
}

/**
 * Creates the mathematical details panel.
 *
 * @returns {{ element: HTMLElement, render: Function, destroy: () => void }} Panel.
 */
export function createMatrixPanel() {
  const section = document.createElement('section');
  section.className = 'math-section';
  section.setAttribute('aria-labelledby', 'math-details-title');

  const details = createDisclosure({
    title: 'Mathematical details',
    description:
      'The matrices, the probability vector, the formula, every iteration and the convergence report.',
    className: 'math-details',
    id: 'math-details',
  });
  details.element.querySelector('.disclosure__title').id = 'math-details-title';
  section.append(details.element);

  details.body.append(
    mathParagraph([
      'This project uses column vectors and a column-stochastic matrix. ',
      createMath(
        '<mrow><mi>M</mi><mo>[</mo><mi>i</mi><mo>]</mo><mo>[</mo><mi>j</mi><mo>]</mo></mrow>',
        { label: 'M of i and j' },
      ),
      ' is the probability of moving from page j to page i, so every column of the repaired matrix sums to 1.',
    ]),
  );

  // 1. Adjacency matrix
  const adjacencySection = createDisclosure({
    title: '1. Adjacency matrix',
    description: 'Which pages link to which: 1 if a link exists, 0 otherwise.',
  });
  const adjacencyHost = document.createElement('div');
  adjacencyHost.className = 'math-matrix-host';
  adjacencySection.body.append(
    mathParagraph([
      createMath(
        '<mrow><mi>A</mi><mo>[</mo><mi>i</mi><mo>]</mo><mo>[</mo><mi>j</mi><mo>]</mo><mo>=</mo><mn>1</mn></mrow>',
        { label: 'A of i and j equals one' },
      ),
      ' when page j links to page i. Rows are targets, columns are sources. The matrix contains no probabilities yet.',
    ]),
    adjacencyHost,
  );

  // 2. Transition matrix
  const transitionSection = createDisclosure({
    title: '2. Transition matrix',
    description: 'Each page splits its vote equally across its outgoing links.',
  });
  const rawHeading = document.createElement('h4');
  rawHeading.className = 'math-subheading';
  rawHeading.textContent = 'Raw matrix';
  const rawHost = document.createElement('div');
  rawHost.className = 'math-matrix-host';
  const policyNote = document.createElement('p');
  policyNote.className = 'policy-note';
  const repairedHeading = document.createElement('h4');
  repairedHeading.className = 'math-subheading';
  repairedHeading.textContent = 'After the dangling-page policy';
  const repairedHost = document.createElement('div');
  repairedHost.className = 'math-matrix-host';

  transitionSection.body.append(
    mathParagraph([
      createMath(
        `
          <mrow>
            <mi>M</mi><mo>[</mo><mi>i</mi><mo>]</mo><mo>[</mo><mi>j</mi><mo>]</mo>
            <mo>=</mo>
            <mfrac>
              <mn>1</mn>
              <mrow><mi mathvariant="normal">outdegree</mi><mo>(</mo><mi>j</mi><mo>)</mo></mrow>
            </mfrac>
          </mrow>
        `,
        { label: 'M of i and j equals one over outdegree of j' },
      ),
      ' when page j links to page i, otherwise 0. A page with two links contributes 0.5 to each target.',
    ]),
    rawHeading,
    paragraph(
      'Before the dangling-page repair, a page with no outgoing links contributes an all-zero column. The column sum row exposes that leak.',
      'math-note',
    ),
    rawHost,
    policyNote,
    repairedHeading,
    repairedHost,
  );

  // 3. Probability vector
  const vectorSection = createDisclosure({
    title: '3. Probability vector',
    description: 'Where the random surfer is likely to be after the current iteration.',
  });
  const vectorHost = document.createElement('div');
  vectorHost.className = 'vector-host';
  vectorSection.body.append(
    mathParagraph([
      'Every entry is a probability. The vector starts uniform at ',
      createMath('<mfrac><mn>1</mn><mi>n</mi></mfrac>', { label: 'one over n' }),
      ' and must keep summing to 1 after every multiplication.',
    ]),
    vectorHost,
  );

  // 4. Formula
  const formulaSection = createDisclosure({
    title: '4. PageRank formula',
    description: 'Follow a link with probability d, teleport with probability 1 − d.',
  });
  const formula = document.createElement('div');
  formula.className = 'formula';
  const formulaBase = document.createElement('div');
  formulaBase.className = 'formula__line';
  formulaBase.append(createPagerankFormula({ className: 'formula__math' }));
  const formulaApplied = document.createElement('div');
  formulaApplied.className = 'formula__line formula__line--applied';
  const formulaAppliedCaption = document.createElement('span');
  formulaAppliedCaption.className = 'formula__caption';
  formulaApplied.append(formulaAppliedCaption);
  formula.append(formulaBase, formulaApplied);
  let renderedFormulaDamping = null;
  const formulaDescription = paragraph('');
  const symbols = document.createElement('dl');
  symbols.className = 'symbol-list';
  const symbolRows = [
    [
      '<msup><mi>r</mi><mrow><mo>(</mo><mi>k</mi><mo>)</mo></mrow></msup>',
      'r at k',
      'the PageRank column vector after k iterations',
    ],
    ['<mi>M</mi>', 'M', 'the column-stochastic transition matrix after the dangling repair'],
    ['<mi>d</mi>', 'd', 'the damping factor: 0.85 by default'],
    [
      '<mi>v</mi>',
      'v',
      'the teleportation vector: uniform, so every page has probability 1/n',
    ],
    [
      '<mrow><mn>1</mn><mo>−</mo><mi>d</mi></mrow>',
      'one minus d',
      'the teleport probability: 0.15 at the default',
    ],
  ];
  for (const [markup, label, definition] of symbolRows) {
    const dt = document.createElement('dt');
    dt.append(createMath(markup, { label, className: 'formula__symbol' }));
    const dd = document.createElement('dd');
    dd.textContent = definition;
    symbols.append(dt, dd);
  }
  formulaSection.body.append(formula, formulaDescription, symbols);

  // 5. Iteration history
  const historySection = createDisclosure({
    title: '5. Iteration history',
    description: 'Every computed vector, with the L1 change that followed it.',
  });
  const historyHost = document.createElement('div');
  historyHost.className = 'history-host';
  historySection.body.append(
    paragraph(
      'Row 0 is the initial uniform vector. Each later row is one exact application of the formula. The last column is the L1 distance from the previous row — the quantity the tolerance is defined on.',
    ),
    historyHost,
  );

  // 6. Convergence
  const convergenceSection = createDisclosure({
    title: '6. Convergence',
    description: 'Why the loop stopped and how the change decayed.',
  });
  const convergenceStatus = document.createElement('dl');
  convergenceStatus.className = 'convergence-status';
  const chartHost = document.createElement('div');
  chartHost.className = 'convergence-chart-host';
  convergenceSection.body.append(
    paragraph(
      'Tolerance mode stops when the L1 change between consecutive vectors is at most the tolerance. A fixed iteration limit is a hard stop, not a proof of convergence. Both modes keep the iteration cap as a safety limit.',
    ),
    convergenceStatus,
    chartHost,
  );
  const chart = createConvergenceChart(chartHost);

  details.body.append(
    adjacencySection.element,
    transitionSection.element,
    vectorSection.element,
    formulaSection.element,
    historySection.element,
    convergenceSection.element,
  );

  let lastMatrixSignature = '';
  let lastHistorySignature = '';
  let lastVectorSignature = '';

  /**
   * Renders the probability-vector table.
   *
   * @param {import('../../app/app-state.js').AppState} state - State.
   * @param {Map<string, string>} labels - Page labels.
   * @param {string[]} nodeIds - Canonical node order.
   * @returns {void}
   */
  function renderVector(state, labels, nodeIds) {
    const vector = state.currentVector;
    const signature = `${nodeIds.join('|')}::${nodeIds.map((id) => labels.get(id)).join('|')}::${vector?.map((value) => value.toFixed(12)).join('|') ?? 'none'}`;
    if (signature === lastVectorSignature) {
      return;
    }
    lastVectorSignature = signature;
    vectorHost.replaceChildren();

    if (!Array.isArray(vector) || nodeIds.length !== vector.length) {
      const empty = document.createElement('p');
      empty.className = 'empty-state';
      empty.textContent = 'No vector yet. Run PageRank or step once.';
      vectorHost.append(empty);
      return;
    }

    const table = document.createElement('table');
    table.className = 'vector-table';
    const caption = document.createElement('caption');
    caption.textContent = `PageRank vector r(${state.iterationIndex})`;
    table.append(caption);
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    for (const heading of ['Index', 'Page', 'Probability', 'Share']) {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = heading;
      headRow.append(cell);
    }
    thead.append(headRow);
    table.append(thead);
    const tbody = document.createElement('tbody');
    vector.forEach((value, index) => {
      const row = document.createElement('tr');
      const indexCell = document.createElement('td');
      indexCell.className = 'mono';
      indexCell.textContent = String(index);
      const pageCell = document.createElement('th');
      pageCell.scope = 'row';
      pageCell.textContent = labels.get(nodeIds[index]) ?? nodeIds[index];
      const valueCell = document.createElement('td');
      valueCell.className = 'mono';
      valueCell.textContent = value.toFixed(6);
      const shareCell = document.createElement('td');
      shareCell.className = 'mono';
      shareCell.textContent = `${(value * 100).toFixed(2)}%`;
      row.append(indexCell, pageCell, valueCell, shareCell);
      tbody.append(row);
    });
    table.append(tbody);
    const foot = document.createElement('tfoot');
    const footRow = document.createElement('tr');
    const labelCell = document.createElement('th');
    labelCell.scope = 'row';
    labelCell.colSpan = 2;
    labelCell.textContent = 'Sum';
    const sumCell = document.createElement('td');
    sumCell.className = 'mono';
    sumCell.textContent = vector.reduce((sum, value) => sum + value, 0).toFixed(12);
    const percentCell = document.createElement('td');
    percentCell.className = 'mono';
    percentCell.textContent = '100.00%';
    footRow.append(labelCell, sumCell, percentCell);
    foot.append(footRow);
    table.append(foot);
    vectorHost.append(table);
  }

  /**
   * Renders the iteration-history table when its data changes.
   *
   * @param {import('../../app/app-state.js').AppState} state - State.
   * @param {Map<string, string>} labels - Page labels.
   * @param {string[]} nodeIds - Canonical node order.
   * @returns {void}
   */
  function renderHistory(state, labels, nodeIds) {
    const history = state.iterationHistory;
    if (!Array.isArray(history) || nodeIds.length === 0) {
      if (lastHistorySignature !== 'empty') {
        historyHost.replaceChildren();
        const empty = document.createElement('p');
        empty.className = 'empty-state';
        empty.textContent = 'No iterations recorded yet.';
        historyHost.append(empty);
        lastHistorySignature = 'empty';
      }
      return;
    }

    const distances = state.distances ?? [];
    const signature = [
      nodeIds.join('|'),
      nodeIds.map((id) => labels.get(id)).join('|'),
      history.map((vector) => vector.map((value) => value.toFixed(9)).join(',')).join(';'),
      distances.map((value) => Number(value).toExponential(6)).join(','),
    ].join('::');
    if (signature !== lastHistorySignature) {
      lastHistorySignature = signature;
      historyHost.replaceChildren();
      const scroll = document.createElement('div');
      scroll.className = 'history-scroll';
      const table = document.createElement('table');
      table.className = 'history-table';
      const caption = document.createElement('caption');
      caption.textContent = 'Score vector and L1 change per iteration';
      table.append(caption);
      const thead = document.createElement('thead');
      const headRow = document.createElement('tr');
      for (const heading of [
        'Iteration',
        ...nodeIds.map((id) => labels.get(id) ?? id),
        'L1 change',
      ]) {
        const cell = document.createElement('th');
        cell.scope = 'col';
        cell.textContent = heading;
        headRow.append(cell);
      }
      thead.append(headRow);
      table.append(thead);
      const tbody = document.createElement('tbody');
      history.forEach((vector, index) => {
        const row = document.createElement('tr');
        row.dataset.iteration = String(index);
        const iterationCell = document.createElement('th');
        iterationCell.scope = 'row';
        iterationCell.className = 'mono';
        iterationCell.textContent = String(index);
        row.append(iterationCell);
        vector.forEach((value) => {
          const cell = document.createElement('td');
          cell.className = 'mono';
          cell.textContent = value.toFixed(6);
          row.append(cell);
        });
        const distanceCell = document.createElement('td');
        distanceCell.className = 'mono';
        const distance = distances[index];
        distanceCell.textContent =
          typeof distance === 'number' && distance > 0 ? distance.toExponential(2) : '0';
        row.append(distanceCell);
        tbody.append(row);
      });
      table.append(tbody);
      scroll.append(table);
      historyHost.append(scroll);
    }

    historyHost.querySelectorAll('tr[data-iteration]').forEach((row) => {
      const isCurrent = Number(row.dataset.iteration) === state.iterationIndex;
      row.classList.toggle('is-current', isCurrent);
      if (isCurrent) {
        row.setAttribute('aria-current', 'step');
      } else {
        row.removeAttribute('aria-current');
      }
    });
  }

  /**
   * Renders the convergence report.
   *
   * @param {import('../../app/app-state.js').AppState} state - State.
   * @returns {void}
   */
  function renderConvergence(state) {
    const meta = state.resultMeta;
    const distances = state.distances;
    convergenceStatus.replaceChildren();

    if (!meta || !Array.isArray(distances) || distances.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'empty-state';
      empty.textContent = 'No run yet.';
      convergenceStatus.append(empty);
      chart.update({ distances: null, iterationIndex: 0, tolerance: 1e-9 });
      return;
    }

    const options = meta.options ?? {};
    const finalDistance = distances[distances.length - 1] ?? 0;
    const rows = [
      [
        'Status',
        meta.converged
          ? 'Converged'
          : meta.convergedBy === 'iterations'
            ? 'Stopped at the configured iteration limit'
            : meta.finished
              ? 'Finished without meeting the tolerance'
              : 'In progress',
      ],
      ['Stopped by', meta.convergedBy ?? 'in progress'],
      ['Iterations', String(meta.iterationCount ?? distances.length - 1)],
      ['Tolerance', (options.tolerance ?? 1e-9).toExponential(0)],
      ['Final L1 change', Number(finalDistance).toExponential(3)],
      ['Max iterations', String(options.maxIterations ?? 100)],
      ['Damping factor', String(options.dampingFactor ?? 0.85)],
      ['Dangling policy', String(options.danglingPolicy ?? '—')],
    ];
    for (const [term, value] of rows) {
      const dt = document.createElement('dt');
      dt.textContent = term;
      const dd = document.createElement('dd');
      dd.textContent = value;
      convergenceStatus.append(dt, dd);
    }

    chart.update({
      distances,
      iterationIndex: state.iterationIndex,
      tolerance: options.tolerance ?? 1e-9,
    });
  }

  return {
    element: section,

    /**
     * Renders the mathematical details.
     *
     * @param {import('../../app/app-state.js').AppState} state - Application state.
     * @returns {void}
     */
    render(state) {
      const dampingFactor =
        typeof state.pagerankOptions?.dampingFactor === 'number' &&
        Number.isFinite(state.pagerankOptions.dampingFactor)
          ? state.pagerankOptions.dampingFactor
          : 0.85;
      const dampingText = dampingFactor.toFixed(2);
      const teleportText = (1 - dampingFactor).toFixed(2);
      if (renderedFormulaDamping !== dampingText) {
        renderedFormulaDamping = dampingText;
        formulaAppliedCaption.textContent = `With d = ${dampingText}`;
        formulaApplied.replaceChildren(
          formulaAppliedCaption,
          createPagerankFormula({
            dampingFactor,
            className: 'formula__math formula__math--applied',
          }),
        );
      }
      formulaDescription.textContent =
        `Read it as: with probability ${dampingText} the surfer follows a random ` +
        `outgoing link, and with probability ${teleportText} they jump to a page ` +
        'drawn uniformly at random. That jump keeps dead ends and closed link ' +
        'cycles from trapping all the probability.';

      const matrixView = state.matrixView;
      const nodeIds = matrixView?.nodeIds ?? [];
      const labels = new Map((state.graph?.nodes ?? []).map((node) => [node.id, node.label]));
      const danglingNames = (matrixView?.danglingIndices ?? []).map(
        (index) => labels.get(nodeIds[index]) ?? nodeIds[index],
      );
      const matrixSignature = matrixView
        ? `${nodeIds.join('|')}::${nodeIds.map((id) => labels.get(id)).join('|')}::${JSON.stringify(matrixView.adjacency)}::${JSON.stringify(matrixView.transition)}`
        : 'none';

      if (matrixSignature !== lastMatrixSignature) {
        lastMatrixSignature = matrixSignature;
        lastHistorySignature = '';
        lastVectorSignature = '';

        if (matrixView) {
          const matrixLabels = {
            rowLabels: nodeIds.map((id) => labels.get(id) ?? id),
            columnLabels: nodeIds.map((id) => labels.get(id) ?? id),
          };
          renderMatrix(adjacencyHost, matrixView.adjacency, {
            ...matrixLabels,
            precision: 0,
            caption: 'Adjacency matrix A',
            rowPrefix: 'to ',
            columnPrefix: 'from ',
            columnSumsLabel: 'Column sum',
          });
          renderMatrix(rawHost, matrixView.transition, {
            ...matrixLabels,
            precision: 3,
            caption: 'Raw transition matrix M',
            rowPrefix: 'to ',
            columnPrefix: 'from ',
            columnSums: matrixView.rawColumnSums,
            columnSumsLabel: 'Column sum',
            highlightColumns: matrixView.danglingIndices,
            highlightNote:
              'No outgoing links. This column is all zeros and is repaired by the uniform dangling policy.',
          });
          renderMatrix(repairedHost, matrixView.resolvedTransition, {
            ...matrixLabels,
            precision: 3,
            caption: 'Repaired transition matrix M',
            rowPrefix: 'to ',
            columnPrefix: 'from ',
            columnSums: matrixView.resolvedColumnSums,
            columnSumsLabel: 'Column sum',
          });

          policyNote.textContent =
            danglingNames.length > 0
              ? `Dangling ${danglingNames.length === 1 ? 'page' : 'pages'}: ${danglingNames.join(', ')}. Policy: uniform redistribution — each dead end is treated as linking to every page equally.`
              : 'There are no dangling pages in this network, so the raw matrix is already column-stochastic.';
          policyNote.classList.toggle('is-warning', danglingNames.length > 0);
          repairedHeading.hidden = danglingNames.length === 0;
          repairedHost.hidden = danglingNames.length === 0;
        } else {
          adjacencyHost.replaceChildren();
          rawHost.replaceChildren();
          repairedHost.replaceChildren();
          const empty = document.createElement('p');
          empty.className = 'empty-state';
          empty.textContent = 'No matrices yet.';
          adjacencyHost.append(empty);
          rawHost.append(empty.cloneNode(true));
        }
      }

      renderVector(state, labels, nodeIds);
      renderHistory(state, labels, nodeIds);
      renderConvergence(state);
    },

    destroy() {
      chart.destroy();
      details.destroy();
    },
  };
}
