// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { SiteHeader } from '../SiteHeader';
import { SiteFooter } from '../SiteFooter';
import { SectionTabs, Sidebar } from './Sidebar';

/**
 * Unified ContentLayout component - replaces 6 duplicate layout patterns
 *
 * @param {string} section - Section key for sidebar (docs, protocol, governance, library, platform, engage)
 * @param {string} subtitle - Header subtitle text (the section name). Each page renders its
 *   own title as the document's single <h1 className="hub-heading">.
 * @param {'sidebar'|'tabs'|'none'} nav - How the section's pages are listed: beside the page
 *   (reference documents; a row on narrow screens), as a row above it (introducing pages), or not at all
 * @param {React.ReactNode} children - Page content
 */
export function ContentLayout({
  section,
  subtitle,
  nav = 'sidebar',
  children
}) {
  return (
    <>
      <SiteHeader subtitle={subtitle} />
      <main id="main-content" className="content-main" tabIndex={-1}>
        {nav !== 'none' && <SectionTabs narrowOnly={nav === 'sidebar'} section={section} />}
        {nav === 'sidebar' ? (
          <div className="content-layout">
            <Sidebar section={section} />
            <div className="content-body">
              {children}
            </div>
          </div>
        ) : (
          <div className="content-body content-body--full">
            {children}
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}

/**
 * Pre-configured layouts for each section
 */
export function DocsLayout({ children }) {
  return (
    <ContentLayout section="docs" subtitle="Docs">
      {children}
    </ContentLayout>
  );
}

export function ProtocolLayout({ children }) {
  return (
    <ContentLayout section="protocol" subtitle="Protocol">
      {children}
    </ContentLayout>
  );
}

export function GovernanceLayout({ children }) {
  return (
    <ContentLayout section="governance" subtitle="Governance">
      {children}
    </ContentLayout>
  );
}

export function PlatformLayout({ children }) {
  return (
    <ContentLayout nav="tabs" section="platform" subtitle="Platform">
      {children}
    </ContentLayout>
  );
}
