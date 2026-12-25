// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// The parts of LOOP, for the cards on "Platform" and "What is LOOP?".
export const concepts = [
  {
    name: 'MaterialDNA',
    role: 'Material identity',
    picture: 'materialdna',
    href: '/platform/materialdna/',
    body: 'The digital identity of a physical material or batch: what it is made of, its category, quantity, quality, where it came from, and optional custody references.',
    tag: 'Implemented',
    tone: 'live',
  },
  {
    name: 'ProductDNA',
    role: 'Product identity',
    picture: 'productdna',
    href: '/platform/productdna/',
    body: 'The same idea one layer up: category, condition, manufacturer, lifecycle stage, and a link to the material records a product is composed of.',
    tag: 'Implemented',
    tone: 'live',
  },
  {
    name: 'Node and federation',
    role: 'The network shape',
    picture: 'federation',
    href: '/docs/federation/',
    body: 'One node per city, holding its own records and choosing its own peers. Announcements travel a limited number of hops in the draft design.',
    tag: 'Two-node demo',
    tone: 'soon',
  },
  {
    name: 'LoopSignal',
    role: 'Community preference',
    picture: 'loopsignal',
    href: '/platform/loopsignal/',
    body: 'A number between zero and one per material category, expressing how strongly a community wants that material to circulate locally.',
    tag: 'Read-only demo data',
    tone: 'soon',
  },
  {
    name: 'LoopCost',
    role: 'Routing metric',
    picture: 'loopcost',
    href: '/platform/loopcost/',
    body: 'The figure derived from those signals: a base price plus export and import penalties and a distance component.',
    tag: 'Design only',
    tone: 'draft',
  },
  {
    name: 'LoopCoin',
    role: 'Local unit of account',
    picture: 'loopcoin',
    href: '/platform/loopcoin/',
    body: 'A design for a node-issued local unit with expiry and decay built in, so value circulates rather than accumulates.',
    tag: 'Design only',
    tone: 'draft',
  },
];
