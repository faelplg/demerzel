#!/usr/bin/env node
/** Adapted from architecture-systems at the recorded pin. Review export: LikeC4 PNG + separate generated key + opaque canvas.
 * Uses only LikeC4's existing Playwright dependency and Python's standard library.
 * Usage: npx --yes --package=likec4@1.61.1 -c "node docs/architecture/tools/export-png.mjs [output-directory] [view-id]"
 */
import { existsSync, realpathSync, writeFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const binary = process.env.PATH.split(':').map(path => join(path, 'likec4')).find(path => existsSync(path));
if (!binary) throw new Error('Run through npx --package=likec4@1.61.1 -c as documented.');
const packageRoot = resolve(dirname(realpathSync(binary)), '..');
const require = createRequire(join(packageRoot, 'package.json'));
if (require('./package.json').version !== '1.61.1') throw new Error('LikeC4 1.61.1 required');
const { chromium } = require('playwright');

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
if (process.argv.length > 4) throw new Error('Usage: npx --yes --package=likec4@1.61.1 -c "node docs/architecture/tools/export-png.mjs [output-directory] [view-id]"');
const output = resolve(process.argv[2] ?? join(root, '.generated/png'));
const filter = process.argv[3];
if (filter && !/^[a-zA-Z0-9_-]+$/.test(filter)) throw new Error('View filter must be a stable view ID');
const themePath = join(root, 'docs/architecture/theme/theme-map.json');
const verification = spawnSync('bun', ['docs/architecture/tools/verify-theme.ts'], { cwd: root, stdio: 'inherit' });
if (verification.status !== 0) throw new Error('Theme verification failed');
const theme = JSON.parse(readFileSync(themePath, 'utf8'));
const fonts = readFileSync(join(packageRoot, '__app__/src/fonts.css'), 'utf8');
const temporary = mkdtempSync(join(tmpdir(), 'architecture-review-'));
const likec4 = join(packageRoot, 'bin/likec4.mjs');
const python = join(process.env.ARCHITECTURE_SYSTEMS_ROOT, 'tools/flatten-png-background.py');

function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} failed: ${result.signal ?? result.status}`);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}

// Every boundary notation entry of the view, outer system first; labels come from model.c4.
function boundaryLabels(view) {
  return (view.notation?.nodes ?? [])
    .filter(entry => entry.color === theme.group.color)
    .sort((a, b) => Number(b.kinds.includes('system')) - Number(a.kinds.includes('system')))
    .map(entry => entry.title);
}

function keyHtml(labels) {
  const relationships = Object.entries(theme.relationships).map(([kind, rel]) => `
    <div class="entry" data-kind="${escapeHtml(kind)}">
      <span class="sample" style="color:${escapeHtml(rel.line.hex)}">${escapeHtml(rel.sample)}</span>
      <span>${escapeHtml(rel.notation)}</span>
    </div>`).join('');
  const boundary = labels.length ? `<div class="boundaries">${labels.map(label => `
    <div class="entry boundary">
      <span class="boundary-sample"></span><span>${escapeHtml(label)}</span>
    </div>`).join('')}</div>` : '';
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Diagram key</title>
    <style>${fonts}
      * { box-sizing: border-box; }
      body { margin: 0; background: ${theme.canvas.hex}; color: ${theme.legendText.hex};
        font: 28px/1.4 'IBM Plex Sans Variable', sans-serif; }
      main { width: 100%; padding: 28px 36px; background: ${theme.legendPanel.hex}; }
      h2 { margin: 0 0 12px; font-size: 30px; font-weight: 600; }
      .entry { display: flex; gap: 20px; align-items: center; margin-top: 8px; }
      .sample { width: 140px; flex-shrink: 0; font-family: monospace; letter-spacing: 2px; }
      .boundaries { margin-bottom: 20px; }
      .boundary { margin: 0 0 8px; }
      .boundary-sample { display: block; width: 140px; height: 40px; flex-shrink: 0;
        border: 3px ${theme.group.border} ${theme.group.stroke.hex};
        background: color-mix(in srgb, ${theme.group.stroke.hex} ${theme.group.opacity}%, transparent); }
    </style><main>${boundary}<h2>Relationship key</h2>${relationships}</main></html>`;
}

let browser;
try {
  const modelPath = join(temporary, 'model.json');
  const rawDirectory = join(temporary, 'raw');
  run(process.execPath, [likec4, 'export', 'json', 'docs/architecture',
    '--pretty', '--skip-layout', '--project', 'demerzel-current', '-o', modelPath]);
  run(process.execPath, [likec4, 'export', 'png', 'docs/architecture',
    ...(filter ? ['--filter', filter] : []), '--project', 'demerzel-current', '--dark', '--notation', '--notation-text', 'full', '--flat', '-o', rawDirectory]);
  const data = JSON.parse(readFileSync(modelPath, 'utf8'));
  const models = Array.isArray(data) ? data : [data];
  const views = models.flatMap(model => Object.values(model.views)).filter(view => view.nodes.length);
  if (!views.length) throw new Error('No product views exported');
  mkdirSync(output, { recursive: true });
  if (filter && !views.some(view => view.id === filter)) throw new Error(`Unknown view: ${filter}`);
  // One list drives both the PNGs and the review.html sections, so a filtered export has no broken images.
  const selected = views.filter(view => !filter || view.id === filter);
  browser = await chromium.launch({ headless: true });
  for (const view of selected) {
    if (!/^[a-zA-Z0-9_-]+$/.test(view.id)) throw new Error(`Unsupported view filename: ${view.id}`);
    const source = join(rawDirectory, 'demerzel-current', `${view.id}.png`);
    // Width from IHDR; the Python post-step validates the complete PNG.
    const width = readFileSync(source).readUInt32BE(16);
    const labels = boundaryLabels(view);
    const page = await browser.newPage({ viewport: { width, height: 1024 }, deviceScaleFactor: 1 });
    const strip = join(temporary, `${view.id}-key.png`);
    try {
      await page.setContent(keyHtml(labels));
      await page.evaluate(() => document.fonts.ready);
      await page.locator('main').screenshot({ path: strip, omitBackground: false, animations: 'disabled' });
    } finally {
      await page.close();
    }
    const destination = join(output, `${view.id}.png`);
    run('python3', [python, source, destination, '--theme', themePath, '--append', strip]);
    // Independent re-read after the post-step. Never report unchecked output.
    run('python3', [python, destination, '--check']);
    console.log(`${view.id}: generated key in appended strip; boundaries=${labels.length ? labels.join(' | ') : 'none'}`);
  }
  const alternatives = readFileSync(join(root, 'docs/architecture/generated/text-alternatives.md'), 'utf8');
  const sections = selected.map(view => `<section><h2>${escapeHtml(view.title)}</h2><img src="${escapeHtml(view.id)}.png" alt="${escapeHtml(view.title)}; full text alternative below"><h3>Text alternative and legend</h3><pre>${escapeHtml(alternatives.split('\n# ').find(section => section.startsWith(view.title + '\n')) ?? alternatives)}</pre></section>`).join('');
  writeFileSync(join(output, 'review.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><title>Demerzel architecture review</title><style>body{background:${theme.canvas.hex};color:${theme.legendText.hex};font:18px/1.6 sans-serif;margin:32px}img{max-width:100%;height:auto}pre{white-space:pre-wrap}section{margin-bottom:48px}</style><h1>Demerzel current architecture</h1><p>Local review artifacts. Cdo review and Rafael approval are pending.</p>${sections}</html>`);
  console.log(`Review PNGs and review.html: ${output}`);
} finally {
  await browser?.close();
  rmSync(temporary, { recursive: true, force: true });
}
