import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function stripModuleSyntax(source, label) {
  const cleaned = source
    .replace(/^\s*import\s+[\s\S]*?from\s+['"]\.\/[^'"]+['"];\s*$/gm, '')
    .replace(/^export\s+(?=(const|let|var|function|async\s+function|class)\b)/gm, '');

  if (/^\s*(import|export)\s/m.test(cleaned)) {
    throw new Error(`Leftover import/export syntax found in ${label}`);
  }
  return cleaned;
}

const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, 'styles.css'), 'utf8');
const dataJs = stripModuleSyntax(fs.readFileSync(path.join(__dirname, 'src/data.js'), 'utf8'), 'data.js');
const engineJs = stripModuleSyntax(fs.readFileSync(path.join(__dirname, 'src/engine.js'), 'utf8'), 'engine.js');
const uiJs = stripModuleSyntax(fs.readFileSync(path.join(__dirname, 'src/ui.js'), 'utf8'), 'ui.js');

const bundleJs = `(() => {\n'use strict';\n\n// --- data.js ---\n${dataJs}\n\n// --- engine.js ---\n${engineJs}\n\n// --- ui.js ---\n${uiJs}\n})();\n`;

// Validate bundled JavaScript parses cleanly with zero syntax errors.
new vm.Script(bundleJs, { filename: 'standalone-bundle.js' });

const styleTag = `<style>\n${css}\n</style>`;
const scriptTag = `<script>\n${bundleJs.replace(/<\/script>/gi, '<\\/script>')}\n</script>`;

if (!html.includes('<link rel="stylesheet" href="./styles.css" />')) {
  throw new Error('Could not find stylesheet link tag in index.html');
}
if (!html.includes('<script type="module" src="./src/ui.js"></script>')) {
  throw new Error('Could not find module script tag in index.html');
}

const standalone = html
  .replace('<link rel="stylesheet" href="./styles.css" />', () => styleTag)
  .replace('<script type="module" src="./src/ui.js"></script>', () => scriptTag);

const outPath = path.join(__dirname, 'standalone.html');
fs.writeFileSync(outPath, standalone, 'utf8');

console.log(`Built ${outPath} (${Buffer.byteLength(standalone, 'utf8')} bytes)`);
