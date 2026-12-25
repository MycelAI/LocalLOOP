// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { examples } from './examples.js';
import { rfcs } from './rfcs.js';
import { schemas } from './schemas.js';

/** Where the protocol tree is mirrored, below public/. */
export const MIRROR = 'projects/loop-protocol/';

const inMirror = (file) => file.slice(MIRROR.length);

/** The page that shows a file of the protocol, by its path in the protocol tree. */
export const documentPages = new Map([
  ['SPECIFICATION.md', '/protocol/spec/'],
  ['CHANGELOG.md', '/protocol/changelog/'],
  ['SECURITY.md', '/protocol/security/'],
  ['CONTRIBUTING.md', '/contribute/'],
  ['CODE_OF_CONDUCT.md', '/contribute/#code-of-conduct'],
  ['docs/faq.md', '/docs/faq/'],
  ['docs/glossary.md', '/docs/glossary/'],
  ['docs/implementation-guide.md', '/docs/implementation/'],
  ['docs/regulatory-alignment-roadmap.md', '/docs/regulatory-alignment/'],
  ['docs/federation-handshake.md', '/docs/federation/'],
  ['docs/security-guide.md', '/docs/security/'],
  ['docs/secure-coding.md', '/docs/secure-coding/'],
  ['docs/incident-response.md', '/docs/incident-response/'],
  ['docs/compliance/threat-model.md', '/docs/threat-model/'],
  ['docs/compliance/dpia-lite.md', '/docs/dpia-lite/'],
  ['docs/governance/GOVERNANCE.md', '/governance/charter/'],
  ['docs/governance/CLAIMS-AND-MATURITY.md', '/governance/claims-policy/'],
  ['schemas/', '/library/schemas/'],
  ['schemas/README.md', '/library/schemas/'],
  ['examples/', '/library/examples/'],
  ['examples/README.md', '/library/examples/'],
  ['rfcs/', '/governance/rfcs/'],
  ['rfcs/README.md', '/governance/rfcs/'],
  ['rfcs/0000-template.md', '/governance/template/'],
  ...schemas.map(({ file, slug }) => [inMirror(file), `/library/schemas/${slug}/`]),
  ...examples.map(({ file, slug }) => [inMirror(file), `/library/examples/${slug}/`]),
  ...rfcs.map(({ file, href }) => [inMirror(file), href]),
]);
