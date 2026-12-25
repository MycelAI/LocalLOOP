// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { notFound } from 'next/navigation'
import { examples } from '@/app/config/examples'
import { createMetadata } from '@/app/config/metadata'
import { JsonFilePage } from '../../JsonFilePage'

export function generateStaticParams() {
  return examples.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const example = examples.find(e => e.slug === slug)
  if (!example) return {}
  return createMetadata({
    title: example.title,
    description: `${example.title}: validated example payload for the LOOP protocol, rendered from the canonical file. Lab demo only.`,
    path: `/library/examples/${example.slug}`,
  })
}

export default async function ExamplePage({ params }) {
  const { slug } = await params
  const index = examples.findIndex(e => e.slug === slug)
  if (index < 0) notFound()
  return <JsonFilePage entry={examples[index]} kind="example" next={examples[index + 1]} previous={examples[index - 1]} />
}
