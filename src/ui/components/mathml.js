/**
 * MathML factory for the formulas shown in the interface.
 *
 * MathML is part of the browser platform, so the application can display real
 * fractions, superscripts and operator spacing without shipping a math
 * typesetting library. Markup passed here is static and authored in this
 * module; dynamic values are numeric strings produced by `toFixed`.
 *
 * @module ui/components/mathml
 */

const MATHML_NAMESPACE = 'http://www.w3.org/1998/Math/MathML';

/**
 * Creates an inline MathML expression.
 *
 * @param {string} markup - Child markup for the `<math>` element.
 * @param {object} [options] - Presentation options.
 * @param {string} [options.label] - Accessible description of the expression.
 * @param {string} [options.className] - Extra class names.
 * @returns {MathMLElement} MathML root element.
 *
 * @throws {TypeError} When the markup does not produce a MathML element.
 */
export function createMath(markup, { label = '', className = '' } = {}) {
  const template = document.createElement('template');
  template.innerHTML = `<math xmlns="${MATHML_NAMESPACE}">${markup}</math>`;
  const element = template.content.firstElementChild;
  if (!element || element.namespaceURI !== MATHML_NAMESPACE) {
    throw new TypeError('createMath expects valid MathML markup.');
  }
  if (label) {
    element.setAttribute('aria-label', label);
    element.setAttribute('role', 'math');
  }
  if (className) {
    element.className = className;
  }
  return element;
}

/**
 * Creates the damped PageRank recurrence, optionally with substituted values.
 *
 * @param {object} [options] - Formula options.
 * @param {number|null} [options.dampingFactor] - When set, replaces `d` and
 *   `1 - d` with their two-decimal values.
 * @param {string} [options.className] - Extra class names.
 * @returns {MathMLElement} PageRank formula.
 */
export function createPagerankFormula({ dampingFactor = null, className = '' } = {}) {
  const hasValue =
    typeof dampingFactor === 'number' && Number.isFinite(dampingFactor);
  const coefficient = hasValue
    ? `<mn>${dampingFactor.toFixed(2)}</mn>`
    : '<mi>d</mi>';
  const teleport = hasValue
    ? `<mn>${(1 - dampingFactor).toFixed(2)}</mn>`
    : '<mrow><mo>(</mo><mn>1</mn><mo>−</mo><mi>d</mi><mo>)</mo></mrow>';
  const label = hasValue
    ? `PageRank recurrence with d equal to ${dampingFactor.toFixed(2)}: r at k plus one equals ${dampingFactor.toFixed(2)} times M times r at k plus ${(1 - dampingFactor).toFixed(2)} times v.`
    : 'PageRank recurrence: r at k plus one equals d times M times r at k plus one minus d times v.';

  return createMath(
    `
      <mrow>
        <msup>
          <mi>r</mi>
          <mrow><mo>(</mo><mi>k</mi><mo>+</mo><mn>1</mn><mo>)</mo></mrow>
        </msup>
        <mo>=</mo>
        ${coefficient}
        <mo>·</mo>
        <mi>M</mi>
        <mo>·</mo>
        <msup>
          <mi>r</mi>
          <mrow><mo>(</mo><mi>k</mi><mo>)</mo></mrow>
        </msup>
        <mo>+</mo>
        ${teleport}
        <mo>·</mo>
        <mi>v</mi>
      </mrow>
    `,
    { label, className },
  );
}
