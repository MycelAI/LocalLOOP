// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { SiteHeader } from '../SiteHeader';
import { SiteFooter } from '../SiteFooter';
import { SectionTabs } from './SectionTabs';

/**
 * The frame of every page except the home page.
 *
 * @param {string} [section] - Key in config/sections.js; its pages are listed in a row above the page
 * @param {string} subtitle - Header subtitle text (the section name). Each page renders its
 *   own title as the document's single <h1 className="hub-heading">.
 * @param {React.ReactNode} children - Page content
 */
export function ContentLayout({ section, subtitle, children }) {
  return (
    <>
      <SiteHeader subtitle={subtitle} />
      <main id="main-content" className="content-main" tabIndex={-1}>
        {section && <SectionTabs section={section} />}
        <div className="content-body content-body--full">
          {children}
        </div>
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
    <ContentLayout section="platform" subtitle="Platform">
      {children}
    </ContentLayout>
  );
}
