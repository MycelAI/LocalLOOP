// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import MarkdownDoc from '@/app/components/docs/MarkdownDoc'
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Glossary',
  description: 'Short definitions of the terms used across the LOOP specification and documentation.',
  path: '/docs/glossary',
});

export default function GlossaryPage() {
  return (
    <div className="content-stack">
      <div className="content-panel">
        <h1 className="hub-heading">Glossary</h1>
        <p>
          Reference terminology that appears across the specification and docs.
          Canonical definitions live in{' '}
          <a href="/protocol/spec/">SPECIFICATION.md §2 and §2.1</a>{';'}
          this page is a quick-reference derived from the spec.
        </p>
        <div className="cta-row">
          <a className="button secondary" href="/docs/">Back to docs</a>
        </div>
      </div>
      <div className="content-panel">
        <MarkdownDoc filePath="projects/loop-protocol/docs/glossary.md" />
      </div>
    </div>
  );
}
