// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocBody, DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import MarkdownDoc, { documentHeadings } from '@/app/components/docs/MarkdownDoc';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Secure coding',
  description: 'Guardrails for writing services and integrations that handle LOOP payloads safely.',
  path: '/docs/secure-coding',
});

const FILE = 'projects/loop-protocol/docs/secure-coding.md';

export default function SecureCodingPage() {
  return (
    <div className="mk">
      <DocOpening title="Secure coding">
        <p>Guardrails for building secure integrations and services in the localLOOP ecosystem.</p>
      </DocOpening>

      <DocBody contents={documentHeadings(FILE)}>
        <MarkdownDoc filePath={FILE} />
      </DocBody>

      <ReadOn
        links={[
          ['Security guide', 'Keep a lab node safe.', '/docs/security/', 'ph-lock-key'],
          ['API docs', 'The endpoints of the protocol and of the lab API.', '/docs/api/', 'ph-plugs-connected'],
        ]}
      />
    </div>
  );
}
