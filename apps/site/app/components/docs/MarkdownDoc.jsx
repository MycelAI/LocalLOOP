// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import fs from 'node:fs'
import path from 'node:path'
import MarkdownRenderer, { headingsOf } from './MarkdownRenderer'

const readPublic = (filePath) => fs.readFileSync(path.join(process.cwd(), 'public', filePath), 'utf-8')

/**
 * A document of the protocol, rendered at build time.
 *
 * @param {string} filePath - Path below public/
 * @param {boolean} [keepTitle] - Show the document's own title as h2 and move every heading one level down
 * @param {string[]} [only] - Ids of the sections to show; an unknown id fails the build
 * @param {string[]} [skip] - Ids of the sections to leave out; an unknown id fails the build
 * @param {boolean} [terms] - Show lists of "**Term**: text" as rows of term and explanation
 */
export default function MarkdownDoc({ filePath, keepTitle = false, only, skip, terms = false }) {
  let content = ''
  try {
    content = readPublic(filePath)
  } catch {
    content = `> File not found: \`${filePath}\``
  }
  if (filePath.endsWith('.json')) {
    try {
      content = `\`\`\`json\n${JSON.stringify(JSON.parse(content), null, 2)}\n\`\`\``
    } catch {}
  }
  return <MarkdownRenderer content={content} filePath={filePath} keepTitle={keepTitle} only={only} skip={skip} terms={terms} />
}

/** The h2 of a document, and its h3 with depth 3, as [{ id, text, level }] for DocBody. */
export function documentHeadings(filePath, depth = 2) {
  return headingsOf(readPublic(filePath)).filter(({ level }) => level > 1 && level <= depth)
}
