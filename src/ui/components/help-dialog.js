/**
 * Help dialog: concise instructions, shortcuts and visual conventions.
 *
 * Built on the native `<dialog>` element so focus trapping, Escape and the
 * backdrop come from the browser.
 *
 * @module ui/components/help-dialog
 */

import { createIconButton } from './controls.js';
import { createPagerankFormula } from './mathml.js';

/**
 * Creates the help dialog.
 *
 * @returns {{ element: HTMLDialogElement, open: () => void, close: () => void, destroy: () => void }}
 *   Dialog handle.
 */
export function createHelpDialog() {
  const dialog = document.createElement('dialog');
  dialog.className = 'help-dialog';
  dialog.setAttribute('aria-labelledby', 'help-dialog-title');

  const header = document.createElement('header');
  header.className = 'help-dialog__header';
  const titleGroup = document.createElement('div');
  const eyebrow = document.createElement('p');
  eyebrow.className = 'eyebrow';
  eyebrow.textContent = 'Quick guide';
  const title = document.createElement('h2');
  title.id = 'help-dialog-title';
  title.textContent = 'How to use PageRank Studio';
  titleGroup.append(eyebrow, title);
  const closeButton = createIconButton({
    icon: 'close',
    label: 'Close help',
    onClick: () => dialog.close(),
  });
  header.append(titleGroup, closeButton);

  const body = document.createElement('div');
  body.className = 'help-dialog__body';

  const steps = document.createElement('ol');
  steps.className = 'help-steps';
  const stepContent = [
    [
      'Add pages.',
      'The network starts with six pages. Add up to eight with the Add page button. Every new page joins the shared page set of all three experiments.',
    ],
    [
      'Connect them.',
      'Select a page, then drag one of the four + handles onto another page. You can also use Create link from this page in the inspector, or the toolbar Create link button, then choose the destination. Click a link to inspect or delete it. Drag a page body to move it; the layout keeps your position.',
    ],
    [
      'Run the math.',
      'Run PageRank computes the full result. Step performs one real iteration. Play replays the computed frames and Pause keeps the current one.',
    ],
    [
      'Compare experiments.',
      'Baseline, Mod 1 and Mod 2 share pages and settings; only their links differ. Run once and the comparison table appears below the ranking.',
    ],
  ];
  for (const [heading, text] of stepContent) {
    const item = document.createElement('li');
    const headingElement = document.createElement('h3');
    headingElement.textContent = heading;
    const textElement = document.createElement('p');
    textElement.textContent = text;
    item.append(headingElement, textElement);
    steps.append(item);
  }

  const shortcuts = document.createElement('section');
  shortcuts.className = 'help-section';
  const shortcutsHeading = document.createElement('h3');
  shortcutsHeading.textContent = 'Keyboard';
  const shortcutList = document.createElement('dl');
  shortcutList.className = 'shortcut-list';
  const shortcutRows = [
    ['Tab', 'Move through pages and links'],
    ['Enter / Space', 'Select the focused page or link'],
    ['Delete', 'Delete the selected item (Undo restores it)'],
    ['Esc', 'Cancel link creation or close the inspector'],
    ['?', 'Open this help dialog'],
  ];
  for (const [key, description] of shortcutRows) {
    const dt = document.createElement('dt');
    const kbd = document.createElement('kbd');
    kbd.textContent = key;
    dt.append(kbd);
    const dd = document.createElement('dd');
    dd.textContent = description;
    shortcutList.append(dt, dd);
  }
  shortcuts.append(shortcutsHeading, shortcutList);

  const visual = document.createElement('section');
  visual.className = 'help-section';
  const visualHeading = document.createElement('h3');
  visualHeading.textContent = 'Reading the graph';
  const visualList = document.createElement('ul');
  visualList.className = 'help-list';
  const visualItems = [
    'Circle size follows PageRank score; the score is printed inside the circle.',
    'Arrows point from the page that contains the link to the page it links to.',
    'Blue links leave the selected page; orange links arrive at it.',
    'A dashed outer ring marks a page with no outgoing links.',
    'The small rank badge shows the page’s position in the current ranking.',
  ];
  for (const item of visualItems) {
    const li = document.createElement('li');
    li.textContent = item;
    visualList.append(li);
  }
  visual.append(visualHeading, visualList);

  const math = document.createElement('section');
  math.className = 'help-section help-section--math';
  const mathHeading = document.createElement('h3');
  mathHeading.textContent = 'The algorithm in one line';
  const formula = document.createElement('p');
  formula.className = 'formula formula--compact';
  formula.append(createPagerankFormula({ className: 'formula__math' }));
  const mathText = document.createElement('p');
  mathText.textContent =
    'M is the column-stochastic transition matrix, r is the probability vector and v is the uniform teleportation vector. The damping factor d defaults to 0.85 and can be changed in the algorithm panel. The full derivation, matrices and iteration history live in Mathematical details below the graph.';
  math.append(mathHeading, formula, mathText);

  body.append(steps, shortcuts, visual, math);

  const footer = document.createElement('footer');
  footer.className = 'help-dialog__footer';
  const footerText = document.createElement('p');
  footerText.textContent = 'Everything runs locally in your browser. There is no account and no server.';
  const closeFooter = document.createElement('button');
  closeFooter.type = 'button';
  closeFooter.className = 'button button--primary';
  closeFooter.textContent = 'Start exploring';
  closeFooter.addEventListener('click', () => dialog.close());
  footer.append(footerText, closeFooter);

  dialog.append(header, body, footer);

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  return {
    element: dialog,
    open() {
      if (!dialog.open) {
        dialog.showModal();
        closeButton.focus();
      }
    },
    close() {
      if (dialog.open) {
        dialog.close();
      }
    },
    destroy() {
      dialog.remove();
    },
  };
}
