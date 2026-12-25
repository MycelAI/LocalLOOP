// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// Three readers and where they start. Used by the home page and by the 404 page.
export const paths = [
  {
    name: 'I work for a city',
    body: 'What LOOP is, what it would ask of you, and which EU rules on material data are coming.',
    href: '/protocol/what-is-loop/', link: 'Read the plain-language guide', picture: 'for-cities',
  },
  {
    name: 'I handle material',
    body: 'You collect, sort, repair or recycle. See which materials and products a city could offer, and how it would look.',
    href: '/platform/demo-city/', link: 'Open DEMO City', picture: 'for-material',
  },
  {
    name: 'I write software',
    body: 'Schemas, examples and an open lab API. Run the whole flow on your own machine.',
    href: '/docs/lab-demo/', link: 'Start with the lab demo', picture: 'for-software',
  },
];
