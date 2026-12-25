// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

(() => {
  const host = document.querySelector('[data-site-header]');

  if (!host) return;

  const forcedSection = host.dataset.activeSection;
  // Active-section matching uses each section's `matchPrefixes` from
  // navigation.json (the same data app/config/siteRoutes.js gives the React
  // header) instead of a second hand-maintained prefix list, which had
  // already drifted (it mapped "/" to Platform and omitted the Engage section).
  const sectionOrderFrom = (sections) => sections.map((section) => ({
    key: section.key,
    prefixes: section.matchPrefixes || [section.href],
  }));

  const normalizePath = (value) => {
    if (!value) return '/';

    const normalized = value.toLowerCase();

    if (normalized !== '/' && normalized.endsWith('/')) {
      return normalized.slice(0, -1);
    }

    return normalized;
  };

  const currentPath = normalizePath(window.location.pathname);

  const matchesPath = (prefixes) =>
    prefixes.some((prefix) => {
      const normalizedPrefix = normalizePath(prefix);

      if (normalizedPrefix === '/') {
        return currentPath === '/';
      }

      return currentPath === normalizedPrefix || currentPath.startsWith(`${normalizedPrefix}/`);
    });

  const esc = (value) => String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  // Renders the same flat-link .nav-group markup this file has always used;
  // only the data backing it is shared now (public/assets/navigation.json,
  // also imported by app/config/siteRoutes.js for SiteHeader.jsx) instead of
  // being a second, hand-copied version of the nav that could silently drift
  // from the React header — as it already had (stale hrefs, missing items).
  const renderNavGroups = (sections) => sections.map((section) => {
    const items = section.items || (section.groups || []).flatMap((group) => group.items);
    const groupClass = section.align === 'end' ? 'nav-group nav-group--align-end' : 'nav-group';
    const linkClass = section.isCta ? 'nav-section-link nav-cta' : 'nav-section-link';

    return `
      <div class="${groupClass}">
        <div class="nav-item">
          <a class="${linkClass}" data-nav-section="${esc(section.key)}" href="${esc(section.href)}">
            <span>${esc(section.label)}</span>
            <span class="nav-link-caret" aria-hidden="true"></span>
          </a>
          <button
            class="nav-group-toggle"
            type="button"
            aria-label="Expand ${esc(section.label)} menu"
            aria-controls="nav-menu-${esc(section.key)}"
            aria-expanded="false"
          >
            <span class="nav-group-caret" aria-hidden="true"></span>
          </button>
        </div>
        <div class="nav-menu" id="nav-menu-${esc(section.key)}">
          ${items.map((item) => `<a href="${esc(item.href)}">${esc(item.label)}</a>`).join('')}
        </div>
      </div>
    `;
  }).join('');

  Promise.all([
    fetch('/assets/partials/site-header.html').then((response) => {
      if (!response.ok) {
        throw new Error(`Failed to load site header (${response.status})`);
      }

      return response.text();
    }),
    fetch('/assets/navigation.json').then((response) => {
      if (!response.ok) {
        throw new Error(`Failed to load site navigation (${response.status})`);
      }

      return response.json();
    }),
  ])
    .then(([markup, navigationSections]) => {
      host.classList.add('site-header');
      host.innerHTML = markup;

      const navLinksMount = host.querySelector('#site-nav-links');
      if (navLinksMount) {
        navLinksMount.innerHTML = renderNavGroups(navigationSections);
      }

      host.querySelectorAll('.nav-menu a[href]').forEach((link) => {
        const href = link.getAttribute('href');
        if (!href?.startsWith('/')) return;

        const target = normalizePath(href);
        if (target === currentPath) {
          link.classList.add('active');
          link.setAttribute('aria-current', 'page');
        }
      });

      const activeSection = forcedSection || sectionOrderFrom(navigationSections).find((section) => matchesPath(section.prefixes))?.key;
      if (activeSection) {
        host.querySelectorAll('[data-nav-section]').forEach((link) => {
          if (link.getAttribute('data-nav-section') !== activeSection) return;

          link.classList.add('active');

          if (normalizePath(link.getAttribute('href')) === currentPath) {
            link.setAttribute('aria-current', 'page');
          }
        });
      }

      const navToggle = host.querySelector('.nav-toggle');
      const navToggleIcon = navToggle?.querySelector('i');
      const navToggleLabel = navToggle?.querySelector('.visually-hidden');
      const navBar = host.querySelector('.nav-bar');
      const navLinks = host.querySelector('.nav-links');
      const navGroups = [...host.querySelectorAll('.nav-group')];
      const groupToggles = [...host.querySelectorAll('.nav-group-toggle')];

      const syncToggleButton = (button, expanded) => {
        const label = button.getAttribute('aria-label') || '';
        const openLabel = label.replace(/^Collapse/, 'Expand');
        const closeLabel = label.replace(/^Expand/, 'Collapse');

        button.setAttribute('aria-expanded', String(expanded));
        button.setAttribute('aria-label', expanded ? closeLabel : openLabel);
      };

      const closeMobileSections = () => {
        navGroups.forEach((group) => {
          group.dataset.mobileOpen = 'false';
        });

        groupToggles.forEach((button) => {
          syncToggleButton(button, false);
        });
      };

      const setMobileOpen = (expanded) => {
        if (!navToggle || !navBar || !navLinks) return;

        navBar.dataset.open = String(expanded);
        navLinks.dataset.open = String(expanded);
        navToggle.setAttribute('aria-expanded', String(expanded));

        if (navToggleIcon) {
          navToggleIcon.className = expanded ? 'ph-bold ph-x' : 'ph-bold ph-list';
        }

        if (navToggleLabel) {
          navToggleLabel.textContent = expanded ? 'Close menu' : 'Open menu';
        }

        if (!expanded) {
          closeMobileSections();
        }
      };

      navToggle?.addEventListener('click', () => {
        setMobileOpen(navLinks?.dataset.open !== 'true');
      });

      groupToggles.forEach((button) => {
        button.addEventListener('click', (event) => {
          event.preventDefault();
          event.stopPropagation();

          const group = button.closest('.nav-group');
          if (!group) return;

          const isOpen = group.dataset.mobileOpen === 'true';

          closeMobileSections();

          if (!isOpen) {
            group.dataset.mobileOpen = 'true';
            syncToggleButton(button, true);
          }
        });
      });

      document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') return;
        // CSS keeps a menu open while the pointer or focus is in its group, so
        // mark the group as dismissed and move focus out of the hidden menu.
        const group = navLinks?.dataset.open === 'true'
          ? null
          : host.querySelector('.nav-group:focus-within') ?? host.querySelector('.nav-group:hover');
        if (group) {
          group.dataset.dropdownDismissed = 'true';
          if (group.querySelector('.nav-menu')?.contains(document.activeElement)) {
            group.querySelector('.nav-section-link')?.focus();
          }
        }
        setMobileOpen(false);
      });

      navGroups.forEach((group) => {
        group.addEventListener('mouseenter', () => { delete group.dataset.dropdownDismissed; });
        group.addEventListener('focusin', (event) => {
          if (!group.contains(event.relatedTarget)) delete group.dataset.dropdownDismissed;
        });
      });

      document.addEventListener('click', (event) => {
        if (host.contains(event.target)) return;
        setMobileOpen(false);
      });

      const syncScrolled = () => { host.dataset.scrolled = String(window.scrollY > 40); };
      window.addEventListener('scroll', syncScrolled, { passive: true });
      syncScrolled();

      const mediaQuery = window.matchMedia('(min-width: 1120px)');
      const handleViewportChange = (event) => {
        if (event.matches) {
          setMobileOpen(false);
        }
      };

      handleViewportChange(mediaQuery);
      mediaQuery.addEventListener('change', handleViewportChange);
    })
    .catch((error) => {
      console.error(error);
    });
})();
