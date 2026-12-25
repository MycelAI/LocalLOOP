// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { LinkRows, OpeningActions, Section } from '../marketing/PageKit';

/** The opening of every reading page: name, what it is for, next step. No picture. */
export function DocOpening({ title, status, actions, children }) {
  return (
    <header className="doc-opening">
      <h1 className="hub-heading">{title}</h1>
      <div className="lead">{children}</div>
      <OpeningActions actions={actions} />
      {status}
    </header>
  );
}

function ContentsList({ items }) {
  const top = Math.min(...items.map(({ level = 2 }) => level));
  const groups = [];
  for (const item of items) {
    if (groups.length === 0 || (item.level ?? 2) === top) groups.push({ ...item, below: [] });
    else groups.at(-1).below.push(item);
  }
  const link = ({ id, text }) => <a href={`#${id}`}>{text}</a>;
  return (
    <ul className="doc-contents-list">
      {groups.map((group) => (
        <li key={group.id}>
          {link(group)}
          {group.below.length > 0 && <ul>{group.below.map((item) => <li key={item.id}>{link(item)}</li>)}</ul>}
        </li>
      ))}
    </ul>
  );
}

/** The sections of a page, [{ id, text, level }]: beside the text, or folded above it where there is no room. */
export function DocContents({ items, title = 'On this page' }) {
  return (
    <>
      <nav aria-label={title} className="doc-contents">
        <p className="doc-contents-title">{title}</p>
        <ContentsList items={items} />
      </nav>
      <details className="mk-more doc-contents-small">
        <summary>{title}</summary>
        <div><ContentsList items={items} /></div>
      </details>
    </>
  );
}

/** The text of a reading page, with its contents when there are more than two sections. */
export function DocBody({ contents = [], title, children }) {
  const listed = contents.length > 2;
  return (
    <div className={`doc-body${listed ? ' doc-body--listed' : ''}`}>
      {listed && <DocContents items={contents} title={title} />}
      <div className="doc-text">{children}</div>
    </div>
  );
}

/** The end of a page: where to go from here. */
export function ReadOn({ links, title = 'Read on' }) {
  return <Section title={title}><LinkRows links={links} /></Section>;
}
