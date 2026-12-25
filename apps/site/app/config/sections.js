// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import navigationSections from '../../public/assets/navigation.json' with { type: 'json' };

/**
 * The pages of every section, listed in a row above each page (SectionTabs),
 * with the names and the order of the header menu. The legal pages are not in the menu.
 */
export const sectionConfigs = {
  ...Object.fromEntries(navigationSections.map(({ key, label, href, items, groups = [{ label, items }] }) => [key, {
    title: label,
    href: `${href}/`,
    groups: groups.map((group) => ({
      label: group.label,
      links: group.items.map((item) => ({ href: `${item.href}/`, label: item.label })),
    })),
  }])),
  legal: {
    title: 'Legal',
    href: '/privacy/',
    groups: [
      {
        label: 'Legal',
        links: [
          { href: '/privacy/', label: 'Privacy notice' },
          { href: '/impressum/', label: 'Impressum' },
        ],
      },
    ],
  },
};
