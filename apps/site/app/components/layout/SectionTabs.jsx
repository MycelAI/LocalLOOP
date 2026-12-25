// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { sectionConfigs } from '../../config/sections';

const normalizePath = (path) => (path || '/').replace(/\/$/, '') || '/';

/** The pages of a section above the page: on narrow screens one row that scrolls sideways. */
export function SectionTabs({ section }) {
  const current = normalizePath(usePathname());
  const row = useRef(null);
  useEffect(() => {
    const here = row.current?.querySelector('[aria-current]');
    if (here) row.current.scrollLeft = here.offsetLeft - (row.current.clientWidth - here.offsetWidth) / 2;
  }, []);
  const { title, href, groups } = sectionConfigs[section];
  const links = [...(groups.some((group) => group.links.some((link) => link.href === href)) ? [] : [{ href, label: 'Overview' }]), ...groups.flatMap((group) => group.links)];
  // A page below a listed one, such as a single schema, marks the listed page.
  const currentOf = (to) => {
    const path = normalizePath(to);
    if (path === current) return 'page';
    return to !== href && current.startsWith(`${path}/`) ? 'true' : undefined;
  };
  return (
    <nav aria-label={title} className="section-tabs" ref={row}>
      <ul>
        {links.map((link) => (
          <li key={link.href}>
            <a aria-current={currentOf(link.href)} href={link.href}>{link.label}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
