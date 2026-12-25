// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { notFound } from 'next/navigation'
import { createMetadata } from '@/app/config/metadata'
import { schemas } from '@/app/config/schemas'
import { JsonFilePage } from '../../JsonFilePage'

export function generateStaticParams() {
  return schemas.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const schema = schemas.find(s => s.slug === slug)
  if (!schema) return {}
  return createMetadata({
    title: schema.title,
    description: `${schema.title}: JSON Schema for LOOP protocol v0.3.0 payloads, rendered from the canonical file. Lab demo only.`,
    path: `/library/schemas/${schema.slug}`,
  })
}

export default async function SchemaPage({ params }) {
  const { slug } = await params
  const index = schemas.findIndex(s => s.slug === slug)
  if (index < 0) notFound()
  return <JsonFilePage entry={schemas[index]} kind="schema" next={schemas[index + 1]} previous={schemas[index - 1]} />
}
