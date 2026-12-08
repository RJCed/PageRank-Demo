import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const SRC_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../src');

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
 * Reads the import specifiers of a module.
 *
 * @param {string} source - Module source text.
 * @returns {string[]} Import and re-export specifiers.
 */
function readImportSpecifiers(source) {
  const specifiers = [];
  for (const line of source.split('\n')) {
    const fromClause = line.match(/\bfrom\s+['"]([^'"]+)['"]/);
    if (fromClause) {
      specifiers.push(fromClause[1]);
      continue;
    }
    const sideEffect = line.match(/^\s*import\s+['"]([^'"]+)['"]/);
    if (sideEffect) {
      specifiers.push(sideEffect[1]);
    }
  }
  return specifiers;
}

/**
 * Resolves a relative import to a path relative to `src/`, keeping the leading
 * layer name, for example `math/pagerank/iteration.js`.
 *
 * @param {string} file - Absolute importer path.
 * @param {string} specifier - Import specifier as written.
 * @returns {string|null} Relative path, or null for bare and asset specifiers.
 */
function resolveLayer(file, specifier) {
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

  it('every module uses named exports only', () => {
    const defaultExports = listJsFiles(SRC_ROOT)
      .filter((file) => /^\s*export\s+default\b/m.test(readFileSync(file, 'utf8')))
      .map((file) => relative(SRC_ROOT, file).split('\\').join('/'));

    expect(defaultExports).toEqual([]);
  });
});
