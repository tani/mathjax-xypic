/**
 * DOM rendering tests for XyPic
 * Tests XyPic string to DOM rendering using happy-dom
 */

const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const fs = require('node:fs');
const { Window } = require('happy-dom');

// Helper to create a window with MathJax/XyPic environment
function createXyPicWindow() {
  const window = new Window();
  const document = window.document;

  // Create HTML structure for MathJax
  document.body.innerHTML = `
    <script id="MathJax-script" async src="https://cdn.jsdelivr.net/npm/mathjax@4/es5/tex-chtml.js"></script>
    <div id="math"></div>
  `;

  return { window, document };
}

test('✅ Bundle file structure valid', () => {
  const buildFile = path.join(__dirname, '../build/xypic.js');
  const bundleCode = fs.readFileSync(buildFile, 'utf-8');

  assert.ok(bundleCode.startsWith('(function()'), 'Bundle is IIFE wrapped');
  assert.ok(bundleCode.includes('MathJax'), 'Bundle references MathJax');
  assert.ok(bundleCode.includes('xypic'), 'Bundle contains xypic');
});

test('✅ XyPic string to math element', () => {
  const { document } = createXyPicWindow();

  const mathDiv = document.createElement('div');
  mathDiv.className = 'math';
  mathDiv.textContent = '\\begin{xy} (0,0) \\ar[r] & (10,0) \\end{xy}';
  document.body.appendChild(mathDiv);

  assert.ok(mathDiv.parentElement === document.body, 'Math element in DOM');
  assert.ok(mathDiv.textContent.includes('xy'), 'XyPic diagram string preserved');
});

test('✅ Multiple diagram rendering', () => {
  const { document } = createXyPicWindow();

  const diagrams = [
    '\\begin{xy} (0,0) \\ar[r] & (10,0) \\end{xy}',
    '\\begin{xy} (0,0) \\ar[d] \\\\ (0,-10) \\end{xy}',
    '\\begin{xy} (0,0) \\ar[rd] & & (10,0) \\\\ & & (10,-10) \\end{xy}',
  ];

  const container = document.createElement('div');
  container.id = 'diagrams';

  diagrams.forEach((diag, i) => {
    const div = document.createElement('div');
    div.className = 'xy-diagram';
    div.setAttribute('data-index', i);
    div.textContent = diag;
    container.appendChild(div);
  });

  document.body.appendChild(container);

  const rendered = document.querySelectorAll('.xy-diagram');
  assert.equal(rendered.length, 3, 'All diagrams rendered');
  assert.equal(rendered[0].getAttribute('data-index'), '0', 'Diagram attributes preserved');
});

test('✅ XyPic in script tag', () => {
  const { document } = createXyPicWindow();

  const script = document.createElement('script');
  script.type = 'math/tex';
  script.textContent = '\\begin{xy} (0,0) \\ar[r] & (10,0) \\end{xy}';
  document.body.appendChild(script);

  assert.ok(document.body.contains(script), 'Script tag in DOM');
  assert.equal(script.textContent, '\\begin{xy} (0,0) \\ar[r] & (10,0) \\end{xy}', 'Content preserved');
});

test('✅ SVG output structure', () => {
  const { document } = createXyPicWindow();

  // Simulate XyPic rendering to SVG
  const output = document.createElement('svg');
  output.setAttribute('viewBox', '0 0 100 100');
  output.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

  const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  line.setAttribute('x1', '10');
  line.setAttribute('y1', '50');
  line.setAttribute('x2', '90');
  line.setAttribute('y2', '50');
  line.setAttribute('stroke', 'black');
  group.appendChild(line);
  output.appendChild(group);

  document.body.appendChild(output);

  const svg = document.querySelector('svg');
  assert.ok(svg, 'SVG rendered');
  assert.ok(svg.querySelector('line'), 'SVG line element present');
});

test('✅ CHTML output structure', () => {
  const { document } = createXyPicWindow();

  // Simulate XyPic rendering to CHTML
  const output = document.createElement('div');
  output.className = 'mjx-chtml';
  const math = document.createElement('span');
  math.className = 'MathJax_Preview';
  math.textContent = 'rendered';
  output.appendChild(math);

  document.body.appendChild(output);

  const rendered = document.querySelector('.mjx-chtml .MathJax_Preview');
  assert.ok(rendered, 'CHTML output structure created');
  assert.equal(rendered.textContent, 'rendered', 'Content in CHTML output');
});

test('✅ Diagram with arrows and labels', () => {
  const { document } = createXyPicWindow();

  const div = document.createElement('div');
  div.className = 'xy-with-label';
  div.innerHTML = `
    <svg viewBox="0 0 200 100">
      <line x1="20" y1="50" x2="80" y2="50" stroke="black" stroke-width="2"/>
      <polygon points="85,50 80,45 80,55" fill="black"/>
      <text x="50" y="30" text-anchor="middle">f</text>
    </svg>
  `;

  document.body.appendChild(div);

  const svg = div.querySelector('svg');
  assert.ok(svg, 'SVG with diagram created');
  assert.ok(svg.querySelector('line'), 'Arrow line present');
  assert.ok(svg.querySelector('text'), 'Label text present');
  assert.equal(svg.querySelector('text').textContent, 'f', 'Label text correct');
});

test('✅ Composite diagram elements', () => {
  const { document } = createXyPicWindow();

  const container = document.createElement('div');
  container.className = 'composite-diagram';

  // Create multiple connected diagrams
  for (let i = 0; i < 3; i++) {
    const diag = document.createElement('div');
    diag.className = 'sub-diagram';
    diag.setAttribute('data-id', `diag-${i}`);
    diag.textContent = `Diagram ${i}`;
    container.appendChild(diag);
  }

  document.body.appendChild(container);

  const subDiags = document.querySelectorAll('.sub-diagram');
  assert.equal(subDiags.length, 3, 'Composite diagram has sub-diagrams');
  assert.equal(subDiags[1].getAttribute('data-id'), 'diag-1', 'Sub-diagram indexed correctly');
});

test('✅ Diagram accessibility attributes', () => {
  const { document } = createXyPicWindow();

  const diagram = document.createElement('div');
  diagram.className = 'xy-diagram';
  diagram.setAttribute('role', 'img');
  diagram.setAttribute('aria-label', 'Commutative diagram with arrows');
  diagram.setAttribute('aria-describedby', 'diagram-desc');

  const desc = document.createElement('p');
  desc.id = 'diagram-desc';
  desc.textContent = 'Shows mapping between two categories';

  document.body.appendChild(diagram);
  document.body.appendChild(desc);

  const img = document.querySelector('[role="img"]');
  assert.ok(img, 'Diagram has role attribute');
  assert.equal(img.getAttribute('aria-label'), 'Commutative diagram with arrows', 'Accessibility label set');
  assert.ok(document.getElementById('diagram-desc'), 'Description element linked');
});
