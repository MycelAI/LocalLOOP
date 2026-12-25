#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// Renders the still images of the hero scene with the same code that animates it.
// Usage: node scripts/render-hero-still.mjs                 writes all of public/assets/hero/
//        node scripts/render-hero-still.mjs --only <name>…  writes only these (still-1 … still-5, materialdna …)
//        node scripts/render-hero-still.mjs <dir> [t|name…] writes PNG frames to look at
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { ASPECT, CHAPTERS, chapterStill } from '../app/components/hero/timeline.js';
import { CARD_ASPECT, CARDS } from './card-scenes.mjs';
import { PICTURES, PICTURE_ASPECT } from './scene-pictures.mjs';

const root = join(import.meta.dirname, '..');
const args = process.argv.slice(2);
const only = args[0] === '--only' ? args.slice(1) : null;
const previewDir = only ? undefined : args[0];

// Name, moment, view and widths of every file. Changed pictures need a new
// name: browsers keep /assets/ for seven days.
const FILES = [
  ...CHAPTERS.map((_, i) => ({ name: `still-${i + 1}`, time: chapterStill(i), aspect: ASPECT, widths: i ? [480, 800] : [480, 800, 1400] })),
  ...Object.entries(PICTURES).map(([name, picture]) => ({ name: `view-${name}`, ...picture, aspect: PICTURE_ASPECT, widths: [560, 1120] })),
  ...Object.entries(CARDS).map(([name, card]) => ({ name: `card-${name}`, card: name, time: 1, ...card, aspect: CARD_ASPECT, widths: [560, 1120] })),
];

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('console', (message) => console.log('page:', message.text()));
page.on('pageerror', (error) => console.log('page error:', error.message));
await page.route('http://hero.test/**', (route) => {
  const { pathname } = new URL(route.request().url());
  if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><canvas></canvas>' });
  return route.fulfill({ contentType: 'text/javascript', body: readFileSync(join(root, pathname)) });
});
await page.goto('http://hero.test/');

const frame = async (picture, width) => Buffer.from(await page.evaluate(async ([{ time, at, aspect, card, ...view }, w]) => {
  const [{ createRenderer }, { cameraFrom }] = await Promise.all([import('/app/components/hero/renderer.js'), import('/app/components/hero/timeline.js')]);
  if (!window.hero || window.shown !== card) {
    window.hero?.dispose();
    window.shown = card;
    const { buildCard } = card ? await import('/scripts/card-scenes.mjs') : {};
    document.querySelector('canvas').replaceWith(document.createElement('canvas'));
    const start = performance.now();
    window.hero = createRenderer(document.querySelector('canvas'), card && (() => buildCard(card)));
    console.log(`setup ${Math.round(performance.now() - start)} ms, ${JSON.stringify(window.hero.count)}`);
  }
  window.hero.resize(w, w / aspect);
  window.hero.draw(time, [0, 0], at && cameraFrom({ ...at, ...view }, aspect));
  return document.querySelector('canvas').toDataURL('image/png').split(',')[1];
}, [picture, width]), 'base64');

if (previewDir) {
  mkdirSync(previewDir, { recursive: true });
  for (const wanted of args.slice(1)) {
    const picture = FILES.find(({ name }) => name === wanted || name === `view-${wanted}`) ?? { time: Number(wanted), aspect: ASPECT };
    writeFileSync(join(previewDir, `${wanted}.png`), await sharp(await frame(picture, 1000)).flatten({ background: '#e6f0ec' }).png().toBuffer());
  }
} else {
  const target = join(root, 'public/assets/hero');
  mkdirSync(target, { recursive: true });
  for (const { widths, ...picture } of FILES) {
    if (only && !only.includes(picture.name.replace('view-', ''))) continue;
    // Drawn at twice the largest size and scaled down, which smooths every edge.
    const master = await frame(picture, widths.at(-1) * 2);
    for (const width of widths) {
      const image = sharp(master).resize(width);
      for (const [type, options] of [['avif', { quality: 58, effort: 7 }], ['webp', { quality: 78, alphaQuality: 80, effort: 6 }]]) {
        const { size } = await image.clone()[type](options).toFile(join(target, `${picture.name}-${width}.${type}`));
        console.log(`${picture.name}-${width}.${type}: ${size} bytes`);
      }
    }
  }
}
await browser.close();
