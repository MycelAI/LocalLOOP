// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { examples } from './examples.js';

// Every schema in protocol/schemas, group by group. `concept` is the page about the idea behind it.
const entries = [
  {
    slug: 'material-dna',
    file: 'projects/loop-protocol/schemas/material-dna.schema.json',
    title: 'MaterialDNA schema',
    group: 'Describe something',
    text: 'Material identity, provenance, and draft extension fields for research discussion.',
    concept: '/platform/materialdna/',
  },
  {
    slug: 'product-dna',
    file: 'projects/loop-protocol/schemas/product-dna.schema.json',
    title: 'ProductDNA schema',
    group: 'Describe something',
    text: 'Product identity, condition, lifecycle, and draft passport-style fields for research discussion; no ESPR alignment is claimed.',
    concept: '/platform/productdna/',
  },
  {
    slug: 'material-status',
    file: 'projects/loop-protocol/schemas/material-status.schema.json',
    title: 'Material status schema',
    group: 'Describe something',
    text: 'Status changes that keep a material record current.',
  },
  {
    slug: 'offer',
    file: 'projects/loop-protocol/schemas/offer.schema.json',
    title: 'Offer schema',
    group: 'Pass it on',
    text: 'Availability and routing offers for materials or products.',
  },
  {
    slug: 'match',
    file: 'projects/loop-protocol/schemas/match.schema.json',
    title: 'Match schema',
    group: 'Pass it on',
    text: 'Agreement state between a material or product and an offer.',
  },
  {
    slug: 'transfer',
    file: 'projects/loop-protocol/schemas/transfer.schema.json',
    title: 'Transfer schema',
    group: 'Pass it on',
    text: 'Handoff and receipt events for the physical move.',
  },
  {
    slug: 'node-info',
    file: 'projects/loop-protocol/schemas/node-info.schema.json',
    title: 'Node info schema',
    group: 'Connect nodes',
    text: 'What a node says about itself.',
  },
  {
    slug: 'handshake',
    file: 'projects/loop-protocol/schemas/handshake.schema.json',
    title: 'Handshake schema',
    group: 'Connect nodes',
    text: 'Lab-only node discovery and handshake payloads.',
  },
  {
    slug: 'federate-accepted',
    file: 'projects/loop-protocol/schemas/federate-accepted.schema.json',
    title: 'Federate accepted response schema',
    group: 'Connect nodes',
    text: 'The answer a node gives when it has accepted a message.',
  },
  {
    slug: 'transaction',
    file: 'projects/loop-protocol/schemas/transaction.schema.json',
    title: 'Transaction schema',
    group: 'Drafts',
    text: 'Draft reference material.',
  },
  {
    slug: 'loopsignal',
    file: 'projects/loop-protocol/schemas/loopsignal.schema.json',
    title: 'LoopSignal schema',
    group: 'Drafts',
    text: 'Draft reference material.',
    concept: '/platform/loopsignal/',
  },
  {
    slug: 'loopcoin',
    file: 'projects/loop-protocol/schemas/loopcoin.schema.json',
    title: 'LoopCoin schema (reserved)',
    group: 'Drafts',
    text: 'Draft reference material.',
    concept: '/platform/loopcoin/',
  },
];

/** With the slugs of the examples that show one record of this schema. */
export const schemas = entries.map((entry) => ({
  ...entry,
  examples: examples.filter(({ schema }) => schema === entry.slug).map(({ slug }) => slug),
}));
