#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// Renders the still image of the hero with the same code that animates it.
// Usage: node scripts/render-hero-still.mjs            writes public/assets/hero/
//        node scripts/render-hero-still.mjs <dir> [t…]  writes PNG frames to look at
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const root = join(import.meta.dirname, '..');
const [previewDir, ...times] = process.argv.slice(2);
const WIDTHS = [480, 800, 1400];

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('console', (message) => console.log('page:', message.text()));
page.on('pageerror', (error) => console.log('page error:', error.message));
await page.route('http://hero.test/**', (route) => {
  const { pathname } = new URL(route.request().url());
  if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><canvas></canvas>' });
  return route.fulfill({ contentType: 'text/javascript', body: readFileSync(join(root, 'app/components/hero', pathname)) });
});
await page.goto('http://hero.test/');

const frame = async (time, width) => Buffer.from(await page.evaluate(async ([t, w]) => {
  const [{ createRenderer }, { ASPECT, POSTER_TIME }] = await Promise.all([import('/renderer.js'), import('/timeline.js')]);
  if (!window.hero) {
    const start = performance.now();
    window.hero = createRenderer(document.querySelector('canvas'));
    console.log(`setup ${Math.round(performance.now() - start)} ms, ${JSON.stringify(window.hero.count)}`);
  }
  window.hero.resize(w, w / ASPECT);
  window.hero.draw(t ?? POSTER_TIME, [0, 0]);
  return document.querySelector('canvas').toDataURL('image/png').split(',')[1];
}, [time, width]), 'base64');

if (previewDir) {
  mkdirSync(previewDir, { recursive: true });
  for (const time of times.map(Number)) {
    writeFileSync(join(previewDir, `t${String(time).padStart(4, '0')}.png`), await sharp(await frame(time, 1000)).flatten({ background: '#f6f7f5' }).png().toBuffer());
  }
} else {
  const target = join(root, 'public/assets/hero');
  mkdirSync(target, { recursive: true });
  // Drawn at twice the largest size and scaled down, which smooths every edge.
  const master = await frame(null, 2800);
  for (const width of WIDTHS) {
    const image = sharp(master).resize(width);
    for (const [type, options] of [['avif', { quality: 58, effort: 7 }], ['webp', { quality: 78, alphaQuality: 80, effort: 6 }]]) {
      const { size } = await image.clone()[type](options).toFile(join(target, `still-1-${width}.${type}`));
      console.log(`still-1-${width}.${type}: ${size} bytes`);
    }
  }
}
await browser.close();
