// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import rehypeHighlight from 'rehype-highlight'
import rehypeStringify from 'rehype-stringify'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { SKIP, visit } from 'unist-util-visit'
import { MIRROR, documentPages } from '../../config/documentPages'
import MermaidBlocks from './MermaidBlocks'

// A server component that renders the Markdown to one HTML string at build
// time. The page then carries that string once in its payload instead of a
// React element per node, so long documents (the specification) hydrate
// without re-parsing, re-highlighting or reconciling thousands of elements,
// and no Markdown toolchain reaches the browser. Mermaid diagrams are the only
// client-side work (MermaidBlocks).

// Raw HTML is not rendered, so drop nodes that are only an HTML comment (the
// agent-cycle anchors in the mirrored protocol files) instead of printing them.
const COMMENT_ONLY = /^\s*<!--[\s\S]*?-->\s*$/
function remarkStripHtmlComments() {
  return (tree) => {
    visit(tree, 'html', (node, index, parent) => {
      if (parent && typeof index === 'number' && COMMENT_ONLY.test(node.value)) {
        parent.children.splice(index, 1)
        return [SKIP, index]
      }
      return undefined
    })
  }
}

// ```mermaid fences become placeholders that MermaidBlocks renders in the
// browser; the source stays readable if scripts never run. On phones a diagram
// scrolls in its own box, which the keyboard can reach.
function rehypeMermaidPlaceholders() {
  return (tree) => {
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'pre' || !parent || typeof index !== 'number') return undefined
      const code = node.children.find((child) => child.type === 'element' && child.tagName === 'code')
      const classes = code?.properties?.className ?? []
      if (!classes.includes('language-mermaid')) return undefined
      const chart = code.children.map((child) => child.value ?? '').join('').trim()
      parent.children[index] = {
        type: 'element',
        tagName: 'div',
        properties: { className: ['mermaid-block'], role: 'group', tabIndex: 0, ariaLabel: 'Diagram', dataChart: chart },
        children: [{ type: 'element', tagName: 'pre', properties: {}, children: [{ type: 'text', value: chart }] }],
      }
      return SKIP
    })
  }
}

// The CSP allows images from this origin only, so badges and other remote
// images in mirrored READMEs would be blocked (and logged as errors); show
// their alt text instead.
function rehypeLocalImagesOnly() {
  return (tree) => {
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'img' || !parent || typeof index !== 'number') return undefined
      const src = String(node.properties?.src ?? '')
      if (!/^https?:\/\//i.test(src) || src.startsWith('https://loop.urbnia.com/')) return undefined
      const alt = String(node.properties?.alt ?? '')
      parent.children[index] = alt
        ? { type: 'element', tagName: 'span', properties: { className: ['md-image-alt'] }, children: [{ type: 'text', value: alt }] }
        : { type: 'text', value: '' }
      return SKIP
    })
  }
}

// Headings get GitHub-style ids (lowercase, punctuation dropped, spaces to
// hyphens, -1/-2 suffixes for repeats) so the documents' own tables of
// contents and cross-document #anchors resolve, as they do on GitHub.
function textOf(node) {
  if (node.type === 'text') return node.value
  return (node.children ?? []).map(textOf).join('')
}
const slugOf = (text) => text.toLowerCase().trim().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-')
function uniqueIds() {
  const seen = new Map()
  return (base) => {
    const count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    return count ? `${base}-${count}` : base
  }
}
function rehypeHeadingIds() {
  return (tree) => {
    const unique = uniqueIds()
    visit(tree, 'element', (node) => {
      if (!/^h[1-6]$/.test(node.tagName) || node.properties?.id) return
      const base = slugOf(textOf(node))
      if (base) node.properties.id = unique(base)
    })
  }
}

// Some headings start with an emoji. It stays part of the id and is not shown.
const LEADING_EMOJI = /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\u200d|\ufe0f|\s)+/u
function rehypeHeadingsWithoutEmoji() {
  return (tree) => {
    visit(tree, 'element', (node) => {
      const [first] = node.children
      if (/^h[1-6]$/.test(node.tagName) && first?.type === 'text') first.value = first.value.replace(LEADING_EMOJI, '')
    })
  }
}

const levelOf = (node) => Number(/^h([1-6])$/.exec(node?.tagName)?.[1] ?? 0)

// A section is a heading and what follows, up to the next heading of the same or a higher level.
function sectionEnd(nodes, start) {
  const end = nodes.findIndex((node, index) => index > start && levelOf(node) > 0 && levelOf(node) <= levelOf(nodes[start]))
  return end < 0 ? nodes.length : end
}

// The page has its own list of contents (DocContents).
function rehypeDropContents() {
  return (tree) => {
    const start = tree.children.findIndex((node) => levelOf(node) && textOf(node).trim().toLowerCase() === 'table of contents')
    if (start >= 0) tree.children.splice(start, sectionEnd(tree.children, start) - start)
  }
}

// Every page has its own h1. A document either leaves its title to the page, or
// keeps it one level further down together with all its other headings.
function rehypeTitle() {
  return (tree, file) => {
    if (file.data.keepTitle) {
      visit(tree, 'element', (node) => {
        const level = levelOf(node)
        if (level && level < 6) node.tagName = `h${level + 1}`
      })
      return
    }
    const first = tree.children.findIndex((node) => node.type === 'element')
    if (levelOf(tree.children[first]) !== 1) return
    file.data.titleId = tree.children[first].properties.id
    tree.children.splice(first, 1)
  }
}

function rehypePickSections() {
  return (tree, file) => {
    const { only, skip = [], filePath } = file.data
    const nodes = tree.children
    const isIn = (ids) => {
      const ranges = ids.map((id) => {
        const start = nodes.findIndex((node) => levelOf(node) && node.properties.id === id)
        if (start < 0) throw new Error(`${filePath} has no section "${id}"`)
        return [start, sectionEnd(nodes, start)]
      })
      return (index) => ranges.some(([start, end]) => index >= start && index < end)
    }
    const listed = only ? isIn(only) : () => true
    const skipped = isIn(skip)
    tree.children = nodes.filter((_, index) => listed(index) && !skipped(index))
    // The line that parted the last section from the next one.
    if (only) while (tree.children.at(-1)?.type === 'text' || tree.children.at(-1)?.tagName === 'hr') tree.children.pop()
  }
}

// "**Term**: text" and "**Term** (which one): text"
function termRow(item) {
  const [term, text, ...rest] = item.children
  const lead = term?.tagName === 'strong' && text?.type === 'text' && /^( \([^)]*\))?:\s+/.exec(text.value)
  if (!lead) return null
  return {
    name: textOf(term),
    term: [...term.children, { type: 'text', value: lead[1] ?? '' }],
    text: [{ type: 'text', value: text.value.slice(lead[0].length) }, ...rest],
  }
}
function rehypeTerms() {
  return (tree, file) => {
    if (!file.data.terms) return
    const unique = uniqueIds()
    const element = (tagName, properties, children) => ({ type: 'element', tagName, properties, children })
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'ul') return undefined
      const rows = node.children.filter((child) => child.type === 'element').map(termRow)
      if (!rows.every(Boolean)) return undefined
      parent.children[index] = element('dl', { className: ['mk-facts'] }, rows.map(({ name, term, text }) => (
        element('div', {}, [element('dt', { id: unique(`term-${slugOf(name)}`) }, term), element('dd', {}, text)])
      )))
      return SKIP
    })
  }
}

// Relative links in mirrored documents are written against the document's own
// folder. They go to the page that shows the target, or else to the mirrored file.
function rehypeResolveRelativeLinks() {
  return (tree, file) => {
    visit(tree, 'element', (node) => {
      if (node.tagName !== 'a') return
      const href = String(node.properties?.href ?? '')
      if (!href || /^(#|\/|[a-z][a-z0-9+.-]*:)/i.test(href)) return
      const url = new URL(href, `https://loop.urbnia.com/${file.data.filePath}`)
      const page = url.pathname.startsWith(`/${MIRROR}`) && documentPages.get(url.pathname.slice(MIRROR.length + 1))
      if (page) node.properties.href = page.includes('#') ? page : `${page}${url.hash}`
      else node.properties.href = `${url.pathname}${url.search}${url.hash}`
    })
  }
}

// `docs/faq.md` in the text becomes a link when the site has a page for that file.
function rehypeLinkFileNames() {
  return (tree, file) => {
    visit(tree, 'element', (node, index, parent) => {
      if (/^(a|pre|h[1-6])$/.test(node.tagName)) return SKIP
      if (node.tagName !== 'code') return undefined
      const name = textOf(node).replace(/^protocol\//, '')
      const page = documentPages.get(name)
      if (!page || file.data.filePath === `${MIRROR}${name}`) return undefined
      parent.children[index] = { type: 'element', tagName: 'a', properties: { href: page }, children: [node] }
      return SKIP
    })
  }
}

// An address that stands in the text as it is loses "https://" and, when it is
// long, its middle: the end is what tells two addresses of one host apart.
const ADDRESS_LENGTH = 60
function shortAddress(address) {
  const text = address.replace(/^https:\/\//, '').replace(/\/$/, '')
  if (text.length <= ADDRESS_LENGTH) return text
  const start = `${text.split('/')[0]}/…`
  return start + text.slice(start.length - ADDRESS_LENGTH)
}
function rehypeShortAddresses() {
  return (tree) => {
    visit(tree, 'element', (node) => {
      const [text, more] = node.children
      if (node.tagName === 'a' && !more && text?.type === 'text' && /^https:\/\/\S+$/.test(text.value)) text.value = shortAddress(text.value)
    })
  }
}

// GFM task lists render disabled checkboxes with no accessible name; label
// each with its state so screen readers (and the axe "label" rule) get one.
function rehypeLabelTaskCheckboxes() {
  return (tree) => {
    visit(tree, 'element', (node) => {
      if (node.tagName !== 'input' || node.properties?.type !== 'checkbox') return
      node.properties.ariaLabel = node.properties.checked ? 'Done' : 'Not done'
    })
  }
}

// Long lines scroll inside the code element, so it must be reachable by keyboard.
function rehypeFocusableCode() {
  return (tree) => {
    visit(tree, 'element', (node) => {
      if (node.tagName !== 'pre') return
      for (const child of node.children) if (child.tagName === 'code') child.properties.tabIndex = 0
    })
  }
}

// A table wider than the page scrolls in its own box, which the keyboard can reach.
function rehypeScrollableTables() {
  return (tree) => {
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'table' || !parent || typeof index !== 'number') return undefined
      const heads = []
      visit(node, 'element', (cell) => {
        if (cell.tagName === 'th') heads.push(textOf(cell).trim())
      })
      parent.children[index] = {
        type: 'element',
        tagName: 'div',
        properties: { className: ['demo-table-wrap'], role: 'group', tabIndex: 0, ariaLabel: `Table: ${heads.filter(Boolean).join(', ')}` },
        children: [node],
      }
      return SKIP
    })
  }
}

// The whole document with the ids of its headings. Sections are cut out of this
// tree and never out of the Markdown, where links and ids need the rest of the text.
const outline = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkStripHtmlComments)
  .use(remarkRehype)
  .use(rehypeHeadingIds)
  .use(rehypeHeadingsWithoutEmoji)
  .use(rehypeDropContents)
  .freeze()

const processor = outline()
  .use(rehypeMermaidPlaceholders)
  .use(rehypeLocalImagesOnly)
  .use(rehypeTerms)
  .use(rehypeTitle)
  .use(rehypePickSections)
  .use(rehypeResolveRelativeLinks)
  .use(rehypeLinkFileNames)
  .use(rehypeShortAddresses)
  .use(rehypeLabelTaskCheckboxes)
  .use(rehypeFocusableCode)
  .use(rehypeScrollableTables)
  .use(rehypeHighlight)
  .use(rehypeStringify)
  .freeze()

/** Every heading of a document except those inside lists and quotes, as [{ id, text, level }]. */
export function headingsOf(content) {
  return outline.runSync(outline.parse(content)).children
    .filter(levelOf)
    .map((node) => ({ id: node.properties.id, text: textOf(node).trim(), level: levelOf(node) }))
}

/** The HTML of a document, and the id of the title that was left out. */
export function renderMarkdown(content, options) {
  const file = processor.processSync({ value: content, data: options })
  return { html: String(file), titleId: file.data.titleId }
}

export default function MarkdownRenderer({ content, filePath, keepTitle, only, skip, terms }) {
  const { html, titleId } = renderMarkdown(content, { filePath, keepTitle, only, skip, terms })
  return (
    <div className="markdown-doc" id={only ? undefined : titleId}>
      <div
        // biome-ignore lint/security/noDangerouslySetInnerHtml: trusted input -- the repository's own mirrored Markdown, rendered at build time with raw HTML disabled (remark-rehype's default)
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {html.includes('class="mermaid-block"') ? <MermaidBlocks /> : null}
    </div>
  )
}
