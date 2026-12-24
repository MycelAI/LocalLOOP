#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// The workflows must test what ships: the Bun version of both Dockerfiles, and
// the PostGIS and Valkey images of apps/backend/docker-compose.yml. Dependabot
// changes only the Dockerfile or the compose file, so the workflows need the
// same change in the same pull request.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const read = (file) => readFileSync(join(root, file), 'utf8');
const problems = [];

const bunVersions = ['apps/backend/Dockerfile', 'apps/site/Dockerfile'].map((file) => {
  const version = read(file).match(/^FROM oven\/bun:(\d+\.\d+\.\d+)/m)?.[1];
  if (!version) problems.push(`${file}: no pinned oven/bun version found`);
  return version;
});
if (bunVersions[0] !== bunVersions[1]) problems.push(`Dockerfiles use different Bun versions: ${bunVersions.join(', ')}`);

const compose = read('apps/backend/docker-compose.yml');
const imagePattern = /^\s*image:\s*((postgis\/postgis|valkey\/valkey)\S*)/gm;
const shipped = new Map([...compose.matchAll(imagePattern)].map((m) => [m[2], m[1]]));
if (shipped.size !== 2) problems.push('docker-compose.yml: expected one PostGIS and one Valkey image');

for (const name of readdirSync(join(root, '.github/workflows')).filter((n) => /\.ya?ml$/.test(n))) {
  const file = `.github/workflows/${name}`;
  const text = read(file);
  // One block per step: from its "- " line to the next "- " line.
  for (const step of text.split(/^(?=\s*- )/m).filter((s) => s.includes('oven-sh/setup-bun@'))) {
    const version = step.match(/^\s*bun-version:\s*['"]?([^'"\s]+)/m)?.[1];
    if (version !== bunVersions[0]) problems.push(`${file}: setup-bun uses ${version ?? 'no bun-version'}, the Dockerfiles use ${bunVersions[0]}`);
  }
  for (const [, image, repo] of text.matchAll(imagePattern)) {
    if (image !== shipped.get(repo)) problems.push(`${file}: ${image} differs from docker-compose.yml (${shipped.get(repo)})`);
  }
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  console.error('A Bun, PostGIS or Valkey image bump must change .github/workflows in the same pull request.');
  process.exit(1);
}
console.log(`workflows use Bun ${bunVersions[0]} and the images of docker-compose.yml`);
