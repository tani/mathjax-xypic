const path = require('path');
const fs = require('fs');

const dir = __dirname;
const mjRoot = path.dirname(require.resolve('@mathjax/src/package.json'));
const mjMjs = path.resolve(mjRoot, 'mjs') + path.sep;
const rootPack = require.resolve('@mathjax/src/components/root-pack.js');
const srePack = require.resolve('@mathjax/src/components/sre-pack.js');

const libDirs = [
  'components/mjs/input/tex-base/lib',
  'components/mjs/core/lib',
  'components/mjs/output/chtml/lib',
  'components/mjs/output/svg/lib',
].map(lib => path.join(mjRoot, lib) + path.sep);

module.exports = {
  input: path.join(dir, 'xypic.js'),
  platform: 'browser',
  output: {
    file: path.resolve(dir, '../../build/xypic.js'),
    format: 'iife',
    minify: true,
  },
  plugins: [
    {
      name: 'mathjax-redirects',
      async resolveId(id, importer) {
        const rewritten = id.replace(/@mathjax\/src\/js\//g, '@mathjax/src/mjs/');
        const resolved = await this.resolve(rewritten, importer, { skipSelf: true });
        if (!resolved) return null;
        const file = resolved.id;

        if (/[/\\]mjs[/\\]components[/\\]mjs[/\\]root\.js$/.test(file)) return rootPack;
        if (/[/\\]mjs[/\\]components[/\\]mjs[/\\]sre-root\.js$/.test(file)) return srePack;

        if (file.startsWith(mjMjs)) {
          const rel = file.slice(mjMjs.length);
          for (const libDir of libDirs) {
            const candidate = libDir + rel;
            if (fs.existsSync(candidate)) return candidate;
          }
        }

        return rewritten !== id ? file : null;
      },
    },
  ],
};
