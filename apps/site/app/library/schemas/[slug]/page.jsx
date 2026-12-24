// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { schemas } from '@/app/config/schemas'
import MarkdownDoc from '@/app/components/docs/MarkdownDoc'
import { notFound } from 'next/navigation'
import { createMetadata } from '@/app/config/metadata'

export function generateStaticParams() {
  return schemas.map(s => ({ slug: s.slug }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const schema = schemas.find(s => s.slug === slug)
  if (!schema) return {}
  return createMetadata({
    title: schema.title,
    description: `${schema.title}: JSON Schema for LOOP protocol v0.2.0 payloads, rendered from the canonical file. Lab demo only.`,
    path: `/library/schemas/${schema.slug}`,
  })
}

export default async function SchemaPage({ params }) {
  const { slug } = await params
  const schema = schemas.find(s => s.slug === slug)
  if (!schema) notFound()
  return (
    <div className="content-stack">
      <div className="content-panel">
        <h1 className="hub-heading">{schema.title}</h1>
      </div>
      <div className="content-panel">
        <MarkdownDoc filePath={schema.file} />
      </div>
    </div>
  )
}
