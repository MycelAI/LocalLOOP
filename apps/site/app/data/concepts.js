// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// The parts of LOOP, for the cards on "Platform".
export const concepts = [
  {
    name: 'MaterialDNA',
    role: 'Material identity',
    picture: 'materialdna',
    href: '/platform/materialdna/',
    body: 'An ID card for a batch of material: what it is, how much there is, how good it is and where it comes from.',
    tag: 'In the lab demo',
    tone: 'live',
  },
  {
    name: 'ProductDNA',
    role: 'Product identity',
    picture: 'productdna',
    href: '/platform/productdna/',
    body: 'The same for a product, new or used: category, condition, maker, and the materials it is made of.',
    tag: 'In the lab demo',
    tone: 'live',
  },
  {
    name: 'LoopSignal',
    role: 'Community preference',
    picture: 'loopsignal',
    href: '/platform/loopsignal/',
    body: 'A number from zero to one for each kind of material: how much a city wants to keep it close.',
    tag: 'Read-only demo data',
    tone: 'soon',
  },
  {
    name: 'LoopCost',
    role: 'Routing metric',
    picture: 'loopcost',
    href: '/platform/loopcost/',
    body: 'A draft formula that adds a surcharge for each city’s signal and for the distance to the price, so that bids can be compared.',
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
  {
    name: 'Node and federation',
    role: 'The network shape',
    picture: 'federation',
    href: '/docs/federation/',
    body: 'One node per city, with its own records and its own choice of partners. A lab demo connects two of them.',
    tag: 'Two-node demo',
    tone: 'soon',
  },
];
