// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { SiteHeader } from '../SiteHeader';
import { SiteFooter } from '../SiteFooter';
import { SectionTabs } from './SectionTabs';

/**
 * The frame of every page except the home page.
 *
 * @param {string} [section] - Key in config/sections.js; its pages are listed in a row above the page
 * @param {React.ReactNode} children - Page content, with the page's single <h1 className="hub-heading">
 */
export function ContentLayout({ section, children }) {
  return (
    <>
      <SiteHeader />
      {/* Outside <main>, so that the skip link leads past the tabs. */}
      {section && <div className="section-tabs-frame"><SectionTabs section={section} /></div>}
      <main id="main-content" className="content-main" tabIndex={-1}>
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
    <ContentLayout section="docs">
      {children}
    </ContentLayout>
  );
}

export function ProtocolLayout({ children }) {
  return (
    <ContentLayout section="protocol">
      {children}
    </ContentLayout>
  );
}

export function GovernanceLayout({ children }) {
  return (
    <ContentLayout section="governance">
      {children}
    </ContentLayout>
  );
}

export function PlatformLayout({ children }) {
  return (
    <ContentLayout section="platform">
      {children}
    </ContentLayout>
  );
}
