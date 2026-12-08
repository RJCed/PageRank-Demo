/**
 * Educational explanation panel.
 *
 * Kept below the mathematical details and collapsed by default, so a beginner
 * meets the graph first and the theory only when they ask for it.
 *
 * @module ui/panels/explanation-panel
 */

import { createDisclosure } from '../components/disclosure.js';
import { createButton } from '../components/controls.js';

/**
 * @typedef {object} ExplanationPanelActions
 * @property {(experimentId: string) => void} onExploreExperiment
 */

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
      'A link is a vote, but not every vote counts equally — and a bored surfer keeps the system moving.',
    className: 'explanation-details',
    id: 'explanation',
  });
  details.element.querySelector('.disclosure__title').id = 'explanation-title';
  section.append(details.element);

  const intro = document.createElement('p');
  intro.className = 'explanation-lead';
  intro.textContent =
    'PageRank asks a simple question: if someone clicked links at random forever, which page would they spend the most time on? The answer is a probability for every page, and those probabilities are the scores.';

  const steps = document.createElement('ol');
  steps.className = 'explanation-steps';
  const stepContent = [
    [
      'Links are votes.',
      'A page becomes important when other pages link to it. A link from an already important page is worth more than a link from an obscure one, so importance propagates through the network.',
    ],
    [
      'The surfer gets bored.',
      'With the default damping factor of 0.85 the surfer follows a random outgoing link. With probability 0.15 they teleport to a uniformly random page. The jump prevents closed cycles from hoarding all the probability.',
    ],
    [
      'Dead ends need a rule.',
      'A page with no outgoing links would leak probability out of the system. This project uses uniform redistribution: a dead end behaves as if it linked to every page equally. That keeps every column of the transition matrix summing to 1.',
    ],
    [
      'One link can move a ranking.',
      'Switch between the three experiments and compare. Adding Home → Support lifts Support; removing Home → Docs makes Docs fall. All three networks use the same pages, order and algorithm settings, so the link is the only variable.',
    ],
  ];
  for (const [title, text] of stepContent) {
    const item = document.createElement('li');
    const heading = document.createElement('h3');
    heading.textContent = title;
    const description = document.createElement('p');
    description.textContent = text;
    item.append(heading, description);
    steps.append(item);
  }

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

  return {
    element: section,
    render() {
      // This panel is static; the disclosure keeps its own open state.
    },
    destroy() {
      details.destroy();
    },
  };
}
