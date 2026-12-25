// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { SiteHeader } from './components/SiteHeader';
import { SiteFooter } from './components/SiteFooter';
import { PageOpening } from './components/marketing/PageKit';
import { PictureCards } from './components/marketing/PictureCards';
import { createMetadata } from './config/metadata';
import { paths } from './data/paths';

export const metadata = {
  ...createMetadata({
    title: 'Page not found',
    description: 'The requested path does not exist in the localLOOP documentation hub.',
    path: '/404',
  }),
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="content-main" tabIndex={-1}>
        <div className="content-body content-body--full">
          <div className="mk">
            <PageOpening
              actions={[['Go to the home page', '/'], ['What is LOOP?', '/protocol/what-is-loop/']]}
              alt="Model landscape of central Europe with rings spreading from Munich and Vienna."
              picture="platform"
              tagline="This address leads nowhere"
              title="Page not found"
            >
              <p>The page may have moved, or the address has a typing error.</p>
            </PageOpening>
            <section className="mk-section mk-section--stacked">
              <div className="mk-section-head"><h2>Where to go from here</h2></div>
              <PictureCards cards={paths} />
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
