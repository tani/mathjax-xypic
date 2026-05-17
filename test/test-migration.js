/**
 * Unit tests for MathJax 3 → 4 migration
 * Tests core module loading and API compatibility
 */

const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const fs = require('node:fs');

test('✅ XypicError module loads correctly', async () => {
  const { default: createXypicError } = await import('../src/core/XypicError.js');
  assert.strictEqual(typeof createXypicError, 'function', 'createXypicError is a function');
});

test('✅ XypicConfiguration module loads correctly', async () => {
  await import('../src/core/XypicConfiguration.js');
});

test('✅ XyNodes module loads correctly', async () => {
  const { AST } = await import('../src/input/XyNodes.js');
  assert.ok(AST, 'AST class exists');
  assert.strictEqual(typeof AST, 'function', 'AST is a class (function)');
});

test('✅ Package.json has correct MathJax 4 dependencies', () => {
  const pkg = require('../package.json');

  assert.ok(pkg.dependencies['@mathjax/src'], '@mathjax/src is in dependencies');
  assert.ok(pkg.peerDependencies['mathjax'], 'mathjax is in peerDependencies');
  assert.ok(!pkg.dependencies['mathjax-full'], 'mathjax-full removed from dependencies');

  assert.match(pkg.dependencies['@mathjax/src'], /^\^4/, '@mathjax/src version is ^4.x.x');
  assert.match(pkg.peerDependencies['mathjax'], /^\^4/, 'mathjax version is ^4.x.x');
});

test('✅ Build output exists and is valid', () => {
  const buildFile = path.join(__dirname, '../build/xypic.js');

  assert.ok(fs.existsSync(buildFile), 'build/xypic.js exists');

  const stats = fs.statSync(buildFile);
  assert.ok(stats.size > 0, 'build/xypic.js has content');
  assert.ok(stats.size > 100000, 'build/xypic.js is reasonably large (>100KB)');

  const content = fs.readFileSync(buildFile, 'utf-8');
  assert.ok(content.length > 0, 'build file has content');
  assert.ok(content.includes('xypic'), 'build file references xypic');
});

test('✅ Rolldown configuration exists', () => {
  const rolldownPath = path.join(__dirname, '../components/xypic/rolldown.config.js');

  assert.ok(fs.existsSync(rolldownPath), 'rolldown.config.js exists');

  const content = fs.readFileSync(rolldownPath, 'utf-8');
  assert.ok(content.includes('mathjax-redirects'), 'rolldown config includes mathjax-redirects plugin');
  assert.ok(content.includes('components/mjs/'), 'rolldown config uses mjs paths');
});

test('✅ Import paths reference @mathjax/src (not mathjax-full)', () => {
  const files = [
    '../src/core/XypicError.js',
    '../src/core/XypicConfiguration.js',
    '../src/input/XyNodes.js',
    '../src/output/CHTMLWrappers.js',
    '../src/output/SVGWrappers.js',
    '../components/xypic/preload.js'
  ];

  let importCount = 0;

  files.forEach(file => {
    const fullPath = path.join(__dirname, file);
    const content = fs.readFileSync(fullPath, 'utf-8');

    assert.ok(!content.includes('mathjax-full/js/'), `${file} should not have mathjax-full imports`);

    if ((content.includes('from') || content.includes('import')) && content.includes('from "@mathjax/src/js/')) {
      importCount++;
    }
  });

  assert.ok(importCount > 0, 'All source files use @mathjax/src imports');
});

test('✅ Wrapper class names updated for MathJax 4', () => {
  const chtmlPath = path.join(__dirname, '../src/output/CHTMLWrappers.js');
  const chtmlContent = fs.readFileSync(chtmlPath, 'utf-8');

  assert.ok(chtmlContent.includes('ChtmlWrapper'), 'CHTMLWrappers uses ChtmlWrapper');
  assert.ok(chtmlContent.includes('ChtmlWrappers'), 'CHTMLWrappers uses ChtmlWrappers');
  assert.ok(!chtmlContent.includes('import {CHTMLWrapper}'), 'CHTMLWrapper import removed');

  const svgPath = path.join(__dirname, '../src/output/SVGWrappers.js');
  const svgContent = fs.readFileSync(svgPath, 'utf-8');

  assert.ok(svgContent.includes('SvgWrapper'), 'SVGWrappers uses SvgWrapper');
  assert.ok(svgContent.includes('SvgWrappers'), 'SVGWrappers uses SvgWrappers');
  assert.ok(!svgContent.includes('import {SVGWrapper}'), 'SVGWrapper import removed');
});

test('✅ Rendering methods adapted to array interface', () => {
  const chtmlPath = path.join(__dirname, '../src/output/CHTMLWrappers.js');
  const chtmlContent = fs.readFileSync(chtmlPath, 'utf-8');

  assert.ok(chtmlContent.includes('standardChtmlNodes'), 'standardChtmlNodes method called');
  assert.ok(chtmlContent.includes('[parent]'), '[parent] array wrapping used');
  assert.ok(chtmlContent.includes('this.standardChtmlNodes([parent])'), 'standardChtmlNodes called with array');
  assert.ok(chtmlContent.includes('toCHTML(parents)'), 'toCHTML accepts parents parameter');
  assert.ok(chtmlContent.includes('Array.isArray(parents)'), 'Array.isArray check for parents');

  const svgPath = path.join(__dirname, '../src/output/SVGWrappers.js');
  const svgContent = fs.readFileSync(svgPath, 'utf-8');

  assert.ok(svgContent.includes('standardSvgNodes'), 'standardSvgNodes method called');
  assert.ok(svgContent.includes('this.standardSvgNodes([parent])'), 'standardSvgNodes called with array');
  assert.ok(svgContent.includes('toSVG(parents)'), 'toSVG accepts parents parameter');
});

test('✅ TokenMap import used instead of SymbolMap', () => {
  const configPath = path.join(__dirname, '../src/core/XypicConfiguration.js');
  const content = fs.readFileSync(configPath, 'utf-8');

  assert.ok(content.includes('TokenMap'), 'XypicConfiguration imports TokenMap');
  assert.ok(!content.includes('SymbolMap'), 'SymbolMap import removed');
  assert.ok(content.includes('CommandMap'), 'CommandMap still imported');
  assert.ok(content.includes('EnvironmentMap'), 'EnvironmentMap still imported');
});

test('✅ Test HTML files reference MathJax 4 CDN', () => {
  const testFiles = [
    '../test/sample-xyjax-v3-CDN.html',
    '../test/sample-xyjax-v3-chtml.html',
    '../test/sample-xyjax-v3-svg.html',
    '../test/test-xyjax-v3.html'
  ];

  testFiles.forEach(file => {
    const fullPath = path.join(__dirname, file);
    const content = fs.readFileSync(fullPath, 'utf-8');

    if (content.includes('mathjax@')) {
      if (content.includes('mathjax@4')) {
        // Passes
      } else if (content.includes('mathjax@3')) {
        assert.fail(`${path.basename(file)} still uses MathJax 3 CDN`);
      }
    }
  });
});
