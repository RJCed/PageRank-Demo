/**
 * Matrix renderer.
 *
 * Turns a numeric matrix into an accessible table. The controller obtains the
 * matrix through `services/pagerank-service.js` and passes it down through the
 * matrix panel; this module never imports the service or the math layer.
 *
 * @module visualization/matrices/matrix-renderer
 */

/**
 * Formats a matrix entry without hiding a meaningful zero.
 *
 * @param {number} value - Entry.
 * @param {number} precision - Decimal places.
 * @returns {string} Display value.
 */
function formatValue(value, precision) {
  if (!Number.isFinite(value)) {
    return '—';
  }
  if (Math.abs(value) < 1e-12) {
    return '0';
  }
  const rounded = Number(value.toFixed(precision));
  return String(rounded);
}

/**
 * Creates a table for a matrix, read-only.
 *
 * @param {HTMLElement} container - Element that receives the table.
 * @param {object} [options] - Rendering options.
 * @param {string[]} [options.rowLabels] - Labels for rows (target pages).
 * @param {string[]} [options.columnLabels] - Labels for columns (source pages).
 * @param {number} [options.precision] - Decimal places for display.
 * @param {string} [options.caption] - Table caption.
 * @param {string} [options.rowPrefix] - Prefix for row labels, for example `to `.
 * @param {string} [options.columnPrefix] - Prefix for column labels.
 * @param {number[]} [options.highlightColumns] - Columns to mark as special.
 * @param {number[]|null} [options.columnSums] - Sums displayed in the footer.
 * @param {string} [options.columnSumsLabel] - Footer row label.
 * @param {string} [options.highlightNote] - Explanation attached to highlighted columns.
 * @returns {{ update: (matrix: number[][]) => void, destroy: () => void }} Renderer handle.
 *
 * @throws {TypeError} If the container is missing.
 */
export function createMatrixRenderer(container, options = {}) {
  if (!container || typeof container.replaceChildren !== 'function') {
    throw new TypeError('createMatrixRenderer requires a container element.');
  }
  const {
    rowLabels = [],
    columnLabels = [],
    precision = 3,
    caption = 'Matrix',
    rowPrefix = '',
    columnPrefix = '',
    highlightColumns = [],
    columnSums = null,
    columnSumsLabel = 'Column sum',
    highlightNote = '',
  } = options;
  const highlighted = new Set(highlightColumns);

  const wrapper = document.createElement('div');
  wrapper.className = 'matrix-scroll';
  container.replaceChildren(wrapper);

  /**
   * Renders one matrix into the wrapper.
   *
   * @param {number[][]} matrix - Matrix to display.
   * @returns {void}
   */
  function update(matrix) {
    const table = document.createElement('table');
    table.className = 'matrix-table';

    const captionElement = document.createElement('caption');
    captionElement.textContent = caption;
    table.append(captionElement);

    const head = document.createElement('thead');
    const headRow = document.createElement('tr');
    const corner = document.createElement('th');
    corner.scope = 'col';
    corner.className = 'matrix-table__corner';
    corner.textContent = 'to ↓ / from →';
    headRow.append(corner);

    columnLabels.forEach((label, index) => {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.className = 'matrix-table__column-head';
      cell.dataset.column = String(index);
      if (highlighted.has(index)) {
        cell.classList.add('is-highlighted');
        cell.title = highlightNote || 'This column needs attention.';
      }
      const labelSpan = document.createElement('span');
      labelSpan.className = 'matrix-table__label';
      labelSpan.textContent = `${columnPrefix}${label}`;
      const indexSpan = document.createElement('span');
      indexSpan.className = 'matrix-table__index';
      indexSpan.textContent = String(index);
      cell.append(labelSpan, indexSpan);
      headRow.append(cell);
    });
    head.append(headRow);
    table.append(head);

    const body = document.createElement('tbody');
    matrix.forEach((row, rowIndex) => {
      const tableRow = document.createElement('tr');
      const rowHead = document.createElement('th');
      rowHead.scope = 'row';
      rowHead.className = 'matrix-table__row-head';
      const labelSpan = document.createElement('span');
      labelSpan.className = 'matrix-table__label';
      labelSpan.textContent = `${rowPrefix}${rowLabels[rowIndex] ?? rowIndex}`;
      const indexSpan = document.createElement('span');
      indexSpan.className = 'matrix-table__index';
      indexSpan.textContent = String(rowIndex);
      rowHead.append(labelSpan, indexSpan);
      tableRow.append(rowHead);

      row.forEach((value, columnIndex) => {
        const cell = document.createElement('td');
        cell.className = 'matrix-table__cell';
        cell.textContent = formatValue(value, precision);
        if (highlighted.has(columnIndex)) {
          cell.classList.add('is-highlighted');
        }
        if (Math.abs(value) < 1e-12) {
          cell.classList.add('is-zero');
        }
        tableRow.append(cell);
      });
      body.append(tableRow);
    });
    table.append(body);

    if (Array.isArray(columnSums)) {
      const foot = document.createElement('tfoot');
      const footRow = document.createElement('tr');
      const footHead = document.createElement('th');
      footHead.scope = 'row';
      footHead.textContent = columnSumsLabel;
      footRow.append(footHead);
      columnSums.forEach((sum, index) => {
        const cell = document.createElement('td');
        cell.textContent = formatValue(sum, precision);
        if (Math.abs(sum - 1) > 1e-9) {
          cell.classList.add('is-invalid');
          cell.title =
            'This column does not sum to 1. A dangling page is repaired before the iteration.';
        }
        if (highlighted.has(index)) {
          cell.classList.add('is-highlighted');
        }
        footRow.append(cell);
      });
      foot.append(footRow);
      table.append(foot);
    }

    wrapper.replaceChildren(table);
  }

  return {
    update,
    destroy() {
      wrapper.remove();
    },
  };
}
