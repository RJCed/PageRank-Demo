import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const SRC_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../src');
const PROJECT_ROOT = resolve(SRC_ROOT, '..');

/**
 * Lists every JavaScript file under a directory, recursively.
 *
 * @param {string} directory - Absolute directory to scan.
 * @returns {string[]} Absolute file paths.
 */
function listJsFiles(directory) {
  return readdirSync(directory).flatMap((entry) => {
    const fullPath = join(directory, entry);
    if (statSync(fullPath).isDirectory()) {
      return listJsFiles(fullPath);
    }
    return fullPath.endsWith('.js') ? [fullPath] : [];
  });
}

/**
 * Removes line and block comments while leaving string literals intact.
 *
 * A naive regex over the raw source reports commented-out imports as
 * violations and misses nothing useful, so the scanner tracks comments and
 * quotes explicitly. Template literals are copied as-is; the project does not
 * build import specifiers inside `${}` expressions.
 *
 * @param {string} source - Module source text.
 * @returns {string} Source without comments, with newlines preserved.
 */
function stripComments(source) {
  let output = '';
  let index = 0;

  while (index < source.length) {
    const character = source[index];
    const next = source[index + 1];

    if (character === '/' && next === '/') {
      index += 2;
      while (index < source.length && source[index] !== '\n') {
        index += 1;
      }
      continue;
    }

    if (character === '/' && next === '*') {
      index += 2;
      while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) {
        if (source[index] === '\n') {
          output += '\n';
        }
        index += 1;
      }
      index += 2;
      continue;
    }

    if (character === '"' || character === "'" || character === '`') {
      const quote = character;
      output += character;
      index += 1;
      while (index < source.length) {
        output += source[index];
        if (source[index] === '\\') {
          output += source[index + 1] ?? '';
          index += 2;
          continue;
        }
        if (source[index] === quote) {
          index += 1;
          break;
        }
        index += 1;
      }
      continue;
    }

    output += character;
    index += 1;
  }

  return output;
}

/**
 * Reads the import, re-export and dynamic-import specifiers of a module.
 *
 * Static multi-line imports are found because the whole source is scanned, not
 * one line at a time. Comments are removed first; dynamic `import('...')` is
 * included so a lazily loaded module cannot cross a layer unnoticed.
 *
 * JSDoc `import('...')` type references are not runtime dependencies and are
 * intentionally ignored. The domain layer still avoids them, so the documented
 * direction stays true by inspection as well as at runtime.
 *
 * @param {string} source - Module source text.
 * @returns {string[]} Import and re-export specifiers.
 */
function readImportSpecifiers(source) {
  const code = stripComments(source);
  const specifiers = new Set();
  const patterns = [
    /\bfrom\s*(['"])([^'"]+)\1/g,
    /\bimport\s*(['"])([^'"]+)\1/g,
    /\bimport\s*\(\s*(['"])([^'"]+)\1\s*\)/g,
  ];

  for (const pattern of patterns) {
    for (const match of code.matchAll(pattern)) {
      specifiers.add(match[2]);
    }
  }

  return [...specifiers];
}

/**
 * Resolves an import to a path relative to `src/`, keeping the leading layer
 * name, for example `math/pagerank/iteration.js`.
 *
 * @param {string} file - Absolute importer path.
 * @param {string} specifier - Import specifier as written.
 * @returns {string|null} Relative path, or null for bare, external and
 *   unresolvable specifiers.
 */
function resolveLayer(file, specifier) {
  if (specifier.startsWith('/src/')) {
    return relative(SRC_ROOT, join(PROJECT_ROOT, specifier.slice(1))).split('\\').join('/');
  }
  if (!specifier.startsWith('.')) {
    return null;
  }
  const absolute = resolve(dirname(file), specifier);
  return relative(SRC_ROOT, absolute).split('\\').join('/');
}

/**
 * Collects imports that violate the documented dependency direction.
 *
 * @param {string} layerPrefix - Layer under test, for example `math/`.
 * @param {string[]} forbiddenPrefixes - Layers the layer may not import.
 * @returns {string[]} Human-readable violations.
 */
function findLayerViolations(layerPrefix, forbiddenPrefixes) {
  const violations = [];

  for (const file of listJsFiles(SRC_ROOT)) {
    const relativeFile = relative(SRC_ROOT, file).split('\\').join('/');
    if (!relativeFile.startsWith(layerPrefix)) {
      continue;
    }

    const source = readFileSync(file, 'utf8');
    for (const specifier of readImportSpecifiers(source)) {
      const target = resolveLayer(file, specifier);
      if (target && forbiddenPrefixes.some((prefix) => target.startsWith(prefix))) {
        violations.push(`${relativeFile} imports ${target}`);
      }
    }
  }

  return violations;
}

describe('architectural boundaries', () => {
  it('the mathematical engine does not depend on UI, visualization, services or the app', () => {
    expect(findLayerViolations('math/', ['ui/', 'visualization/', 'app/', 'services/'])).toEqual([]);
  });

  it('the domain layer does not depend on UI, visualization, math, services or the app', () => {
    expect(
      findLayerViolations('domain/', ['ui/', 'visualization/', 'app/', 'services/', 'math/']),
    ).toEqual([]);
  });

  it('the visualization layer does not import mathematics or services', () => {
    expect(findLayerViolations('visualization/', ['math/', 'services/', 'app/'])).toEqual([]);
  });

  it('the UI layer does not import mathematics or services', () => {
    expect(findLayerViolations('ui/', ['math/', 'services/'])).toEqual([]);
  });

  it('the service layer does not import UI, visualization or the app', () => {
    expect(findLayerViolations('services/', ['ui/', 'visualization/', 'app/'])).toEqual([]);
  });

  it('utils and config are leaves that import no project layer', () => {
    const layers = ['app/', 'config/', 'domain/', 'math/', 'services/', 'ui/', 'utils/', 'visualization/'];

    expect(findLayerViolations('utils/', layers)).toEqual([]);
    expect(findLayerViolations('config/', layers)).toEqual([]);
  });

  it('detects dynamic imports and ignores commented-out imports', () => {
    const source = [
      "// import { forbidden } from '../services/forbidden.js';",
      "/* import { alsoForbidden } from '../ui/forbidden.js'; */",
      "const lazy = await import('../math/pagerank/ranking.js');",
      "import { real } from '../domain/graph/graph-model.js';",
    ].join('\n');

    expect(readImportSpecifiers(source).sort()).toEqual([
      '../domain/graph/graph-model.js',
      '../math/pagerank/ranking.js',
    ]);
  });

  it('every module uses named exports only', () => {
    const defaultExports = listJsFiles(SRC_ROOT)
      .filter((file) => /^\s*export\s+default\b/m.test(stripComments(readFileSync(file, 'utf8'))))
      .map((file) => relative(SRC_ROOT, file).split('\\').join('/'));

    expect(defaultExports).toEqual([]);
  });
});
