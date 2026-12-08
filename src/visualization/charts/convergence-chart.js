/**
 * Convergence chart: L1 distance between consecutive PageRank vectors.
 *
 * Values come from the engine's `distances` array. This module never computes
 * or estimates them.
 *
 * @module visualization/charts/convergence-chart
 */

import * as d3 from 'd3';

const HEIGHT = 224;
const MARGIN = { top: 18, right: 18, bottom: 34, left: 54 };

/**
 * Creates a convergence chart.
 *
 * @param {HTMLElement} container - Element that receives the chart.
 * @param {object} [options] - Chart options.
 * @param {string} [options.emptyMessage] - Message shown before a run.
 * @returns {{
 *   update: (context: {distances: number[]|null, iterationIndex: number, tolerance: number}) => void,
 *   destroy: () => void
 * }} Chart handle.
 *
 * @throws {TypeError} If the container is missing.
 */
export function createConvergenceChart(container, options = {}) {
  if (!container || typeof container.replaceChildren !== 'function') {
    throw new TypeError('createConvergenceChart requires a container element.');
  }
  const { emptyMessage = 'Run PageRank to see how quickly the vector settles.' } = options;

  const wrapper = document.createElement('div');
  wrapper.className = 'convergence-chart';
  container.replaceChildren(wrapper);

  let width = Math.max(container.clientWidth || 0, 320);

  /**
   * Draws an empty state.
   *
   * @param {string} message - Message to show.
   * @returns {void}
   */
  function showEmpty(message) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = message;
    wrapper.replaceChildren(empty);
  }

  /**
   * Renders the chart for one run.
   *
   * @param {{distances: number[]|null, iterationIndex: number, tolerance: number}} context - Chart data.
   * @returns {void}
   */
  function update(context) {
    const distances = Array.isArray(context.distances) ? context.distances : null;
    const points = (distances ?? [])
      .map((distance, iteration) => ({ iteration, distance }))
      .filter((point) => point.iteration > 0 && point.distance > 0 && Number.isFinite(point.distance));

    if (points.length === 0) {
      showEmpty(
        Array.isArray(distances)
          ? 'The vector stopped changing on the first comparison, so there is no curve to draw.'
          : emptyMessage,
      );
      return;
    }

    width = Math.max(container.clientWidth || width, 320);
    const innerWidth = width - MARGIN.left - MARGIN.right;
    const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
    const maxIteration = Math.max(...points.map((point) => point.iteration), 2);
    const minDistance = Math.min(...points.map((point) => point.distance));
    const maxDistance = Math.max(...points.map((point) => point.distance));
    const floor = Math.max(minDistance * 0.6, 1e-14);

    const x = d3.scaleLinear().domain([1, maxIteration]).range([0, innerWidth]);
    const y = d3.scaleLog().domain([floor, maxDistance * 1.6]).range([innerHeight, 0]).clamp(true);

    const svg = d3
      .select(wrapper)
      .append('svg')
      .attr('viewBox', `0 0 ${width} ${HEIGHT}`)
      .attr('width', '100%')
      .attr('height', String(HEIGHT))
      .attr('role', 'img')
      .attr(
        'aria-label',
        `Convergence chart: L1 distance falls from ${maxDistance.toExponential(2)} to ${minDistance.toExponential(2)} over ${maxIteration} iterations.`,
      );

    const chart = svg
      .append('g')
      .attr('transform', `translate(${MARGIN.left},${MARGIN.top})`);

    const gridTicks = y.ticks(4);
    chart
      .append('g')
      .attr('class', 'convergence-chart__grid')
      .selectAll('line')
      .data(gridTicks)
      .join('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', (tick) => y(tick))
      .attr('y2', (tick) => y(tick));

    chart
      .append('g')
      .attr('class', 'convergence-chart__axis convergence-chart__axis--x')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(d3.axisBottom(x).ticks(Math.min(6, maxIteration)).tickFormat(d3.format('d')));

    chart
      .append('g')
      .attr('class', 'convergence-chart__axis convergence-chart__axis--y')
      .call(
        d3
          .axisLeft(y)
          .ticks(4)
          .tickFormat((value) => Number(value).toExponential(0)),
      );

    chart
      .append('text')
      .attr('class', 'convergence-chart__label')
      .attr('x', innerWidth)
      .attr('y', innerHeight + 28)
      .attr('text-anchor', 'end')
      .text('Iteration');

    chart
      .append('text')
      .attr('class', 'convergence-chart__label')
      .attr('transform', 'rotate(-90)')
      .attr('x', -innerHeight)
      .attr('y', -38)
      .attr('text-anchor', 'end')
      .text('L1 change (log)');

    const tolerance = Number(context.tolerance);
    if (Number.isFinite(tolerance) && tolerance >= floor && tolerance <= maxDistance * 1.6) {
      chart
        .append('line')
        .attr('class', 'convergence-chart__tolerance')
        .attr('x1', 0)
        .attr('x2', innerWidth)
        .attr('y1', y(tolerance))
        .attr('y2', y(tolerance));
      chart
        .append('text')
        .attr('class', 'convergence-chart__tolerance-label')
        .attr('x', 4)
        .attr('y', y(tolerance) - 5)
        .text(`tolerance ${tolerance.toExponential(0)}`);
    }

    const line = d3
      .line()
      .x((point) => x(point.iteration))
      .y((point) => y(point.distance))
      .curve(d3.curveMonotoneX);

    chart
      .append('path')
      .datum(points)
      .attr('class', 'convergence-chart__line')
      .attr('d', line);

    chart
      .append('g')
      .attr('class', 'convergence-chart__points')
      .selectAll('circle')
      .data(points)
      .join('circle')
      .attr('cx', (point) => x(point.iteration))
      .attr('cy', (point) => y(point.distance))
      .attr('r', 2.4)
      .append('title')
      .text(
        (point) =>
          `Iteration ${point.iteration}: L1 distance ${point.distance.toExponential(3)}`,
      );

    const current = points.find((point) => point.iteration === context.iterationIndex);
    if (current) {
      chart
        .append('circle')
        .attr('class', 'convergence-chart__current')
        .attr('cx', x(current.iteration))
        .attr('cy', y(current.distance))
        .attr('r', 4.5);
    }
  }

  const resizeObserver =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => {
          const nextWidth = Math.max(container.clientWidth || 0, 320);
          if (Math.abs(nextWidth - width) > 2) {
            width = nextWidth;
            if (wrapper.querySelector('svg')) {
              const lastContext = wrapper.__context;
              if (lastContext) {
                wrapper.replaceChildren();
                update(lastContext);
              }
            }
          }
        })
      : null;
  resizeObserver?.observe(container);

  return {
    update(context) {
      wrapper.__context = context;
      wrapper.replaceChildren();
      update(context);
    },
    destroy() {
      resizeObserver?.disconnect();
      wrapper.remove();
    },
  };
}
