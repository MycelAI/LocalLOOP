// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { notFound } from 'next/navigation';
import { DocBody, DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import MarkdownDoc, { documentHeadings } from '@/app/components/docs/MarkdownDoc';
import { StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';
import { rfcs } from '@/app/config/rfcs';

// What each document says about its own state.
const SHORT_REVIEW = <>Put into force by the one maintainer, before the review period had ended. <a href="/governance/solo-operator/">The rules for this phase</a> are public.</>;
const STATES = {
  '0001': <>For what applies today, read <a href="/governance/charter/">the charter</a>.</>,
  '0002': 'Built into the lab backend.',
  '0003': 'All schemas share one version. Today it is 0.3.0.',
  '0007': SHORT_REVIEW,
  '0008': SHORT_REVIEW,
  '0009': 'Written after the change, as a record. It proposes no change.',
};

export function generateStaticParams() {
  return rfcs.filter(({ slug }) => slug).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const rfc = rfcs.find((entry) => entry.slug === slug);
  if (!rfc) return {};
  return createMetadata({
    title: `RFC-${rfc.number}: ${rfc.title}`,
    description: `${rfc.text} RFC-${rfc.number} of the LOOP protocol.`,
    path: `/governance/rfcs/${rfc.slug}`,
  });
}

export default async function ProposalPage({ params }) {
  const { slug } = await params;
  const index = rfcs.findIndex((entry) => entry.slug === slug);
  if (index < 0) notFound();
  const rfc = rfcs[index];
  const next = rfcs[index + 1];
  return (
    <div className="mk">
      <DocOpening
        actions={[['Propose a change', '/governance/rfcs/#propose']]}
        status={<StatusLine tag={rfc.status} tone={rfc.tone}>{STATES[rfc.number]}</StatusLine>}
        title={`RFC-${rfc.number}: ${rfc.title}`}
      >
        <p>{rfc.text}</p>
      </DocOpening>

      <DocBody contents={documentHeadings(rfc.file)}>
        <MarkdownDoc filePath={rfc.file} />
      </DocBody>

      <ReadOn
        links={[
          ...(next ? [[`Next: RFC-${next.number}: ${next.title}`, next.text, next.href, 'ph-scroll']] : []),
          ['All proposals', 'Every proposal with its state, and how to add one.', '/governance/rfcs/', 'ph-notebook'],
        ]}
      />
    </div>
  );
}
