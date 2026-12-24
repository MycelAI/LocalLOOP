// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { sectionConfigs } from '../../config/sections';

const normalizePath = (path) => (path || '/').replace(/\/$/, '') || '/';

/**
 * Unified Sidebar component - replaces 6 separate sidebar components
 * @param {string} section - The section key from sectionConfigs (docs, protocol, governance, library, platform, engage)
 */
export function Sidebar({ section }) {
  const pathname = usePathname();
  const config = sectionConfigs[section];

  if (!config) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(`Sidebar: Unknown section "${section}"`);
    }
    return null;
  }

  const current = normalizePath(pathname);
  const isActive = (href) => !href.startsWith('http') && normalizePath(href) === current;
  const isTitleActive = config.href && normalizePath(config.href) === current;

  return (
    <aside className="side-nav">
      {config.href ? (
        <a
          href={config.href}
          className={`side-title${isTitleActive ? ' active' : ''}`}
          aria-current={isTitleActive ? 'page' : undefined}
        >
          {config.title}
        </a>
      ) : (
        <div className="side-title">{config.title}</div>
      )}

      {config.groups.map((group) => (
        <div className="side-group" key={group.links.map((link) => link.href).join('|')}>
          {group.links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              aria-current={!link.external && isActive(link.href) ? 'page' : undefined}
              className={!link.external && isActive(link.href) ? 'active' : ''}
              {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              {link.label}
              {link.crossSection && <span className="side-link-ext">↗</span>}
            </a>
          ))}
        </div>
      ))}

      {config.note && (
        <div className="side-note">
          <span>{config.note.text}</span>
          <a href={config.note.link.href}>{config.note.link.label}</a>
        </div>
      )}
    </aside>
  );
}

/**
 * The pages of a section in one row; it scrolls sideways where there is no room.
 * `narrowOnly`: only where the sidebar would push the page's own title down.
 */
export function SectionTabs({ section, narrowOnly = false }) {
  const current = normalizePath(usePathname());
  const row = useRef(null);
  useEffect(() => {
    const here = row.current?.querySelector('[aria-current]');
    if (here) row.current.scrollLeft = here.offsetLeft - (row.current.clientWidth - here.offsetWidth) / 2;
  }, []);
  const { title, href, groups } = sectionConfigs[section];
  const links = [...(groups.some((group) => group.links.some((link) => link.href === href)) ? [] : [{ href, label: 'Overview' }]), ...groups.flatMap((group) => group.links)];
  return (
    <nav aria-label={title} className={`section-tabs${narrowOnly ? ' section-tabs--narrow' : ''}`} ref={row}>
      <ul>
        {links.map((link) => (
          <li key={link.href}>
            <a aria-current={normalizePath(link.href) === current ? 'page' : undefined} href={link.href}>{link.label}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
