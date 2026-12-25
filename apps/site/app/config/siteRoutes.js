// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

/**
 * Navigation and canonical routes.
 *
 * The names, order and descriptions of the pages live in
 * public/assets/navigation.json, the only list of pages. It is a JSON file
 * because it has readers with and without a bundler: this file (header menu in
 * SiteHeader.jsx, sitemap), sections.js (the tabs above each page) and
 * public/assets/js/site-header.js (the header of the static protocol-mirror
 * page, which fetches it at runtime).
 */

const BASE = 'https://loop.urbnia.com';
import { schemas } from './schemas.js';
import { examples } from './examples.js';
import { rfcs } from './rfcs.js';
import navigationSectionsData from '../../public/assets/navigation.json' with { type: 'json' };

export const nonCanonicalAliases = ['/engage', '/contribute/CODE_OF_CONDUCT.md'];

// Pages that are not in the menu.
const legalRoutes = ['/impressum', '/privacy'];

export const navigationSections = navigationSectionsData;

/** Collect all canonical paths from navigation (section hrefs + all item hrefs). */
export function getCanonicalPaths() {
  const paths = new Set(['/']);
  for (const section of navigationSections) {
    if (section.href) paths.add(section.href);
    if (section.items) {
      for (const item of section.items) paths.add(item.href);
    }
    if (section.groups) {
      for (const group of section.groups) {
        for (const item of group.items) paths.add(item.href);
      }
    }
  }
  for (const path of legalRoutes) paths.add(path);
  for (const { slug } of schemas) paths.add(`/library/schemas/${slug}`);
  for (const { slug } of examples) paths.add(`/library/examples/${slug}`);
  for (const { slug } of rfcs) if (slug) paths.add(`/governance/rfcs/${slug}`);
  for (const path of nonCanonicalAliases) paths.delete(path);
  return [...paths].sort((a, b) => a.localeCompare(b));
}

/** Full canonical URLs with trailing slash for sitemap (matches Next.js export). */
export function getCanonicalUrls() {
  return getCanonicalPaths().map((path) => ({
    path: path === '/' ? '/' : `${path}/`,
    url: path === '/' ? `${BASE}/` : `${BASE}${path}/`,
  }));
}
