// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { ScenePicture } from './ScenePicture';

/** Where a part of LOOP stands today: a tag and one sentence. */
export function StatusLine({ tag, tone = 'draft', children }) {
  return (
    <p className="mk-status">
      <span className={`wil-tag wil-tag--${tone}`}>{tag}</span>
      <span>{children}</span>
    </p>
  );
}

/** Next steps as buttons, [label, href, attributes?] each; the first one is filled. */
export function OpeningActions({ actions = [] }) {
  if (actions.length === 0) return null;
  return (
    <div className="cta-row">
      {actions.map(([label, href, props], index) => (
        <a className={`button ${index ? 'secondary' : 'primary'}`} href={href} key={label} {...props}>{label}</a>
      ))}
    </div>
  );
}

/**
 * The opening of every introducing page: name, one plain line, next step and one of
 * `picture` (a view of the island), `card` (the scene of a card) or `aside` (own content).
 */
export function PageOpening({ title, tagline, picture, card, aside, alt, actions, status, children }) {
  return (
    <header className="mk-opening">
      <div className="mk-opening-text">
        <h1 className="hub-heading">{title}</h1>
        {tagline && <p className="mk-tagline">{tagline}</p>}
        <div className="lead">{children}</div>
        <OpeningActions actions={actions} />
        {status}
      </div>
      {aside ? <div className="mk-opening-aside">{aside}</div> : (
        <div className="mk-opening-picture">
          {card
            ? <ScenePicture alt={alt} aspect={16 / 10} eager name={`card-${card}`} />
            : <ScenePicture alt={alt} eager name={`view-${picture}`} />}
        </div>
      )}
    </header>
  );
}

/** Heading on the left, content on the right; stacked where there is no room. */
export function Section({ id, title, intro, children }) {
  return (
    <section className="mk-section">
      <div className="mk-section-head">
        <h2 id={id}>{title}</h2>
        {intro && <p>{intro}</p>}
      </div>
      <div className="mk-section-body">{children}</div>
    </section>
  );
}

/** Term and explanation, one per row. */
export function Facts({ rows }) {
  return (
    <dl className="mk-facts">
      {rows.map(([term, text]) => <div key={term}><dt>{term}</dt><dd>{text}</dd></div>)}
    </dl>
  );
}

/** The limits of a concept, each said once. */
export function Limits({ items }) {
  return (
    <ul className="wil-marks wil-marks--no mk-limits">
      {items.map((item) => (
        <li key={item}><i aria-hidden="true" className="ph-bold ph-x" /><span>{item}</span></li>
      ))}
    </ul>
  );
}

/** Links with a line about what is behind each of them, [title, text, href, icon?, attributes?] each. */
export function LinkRows({ links }) {
  return (
    <ul className="mk-links">
      {links.map(([title, text, href, icon, props]) => (
        <li key={href}>
          <a href={href} {...props}>
            <i aria-hidden="true" className={`ph-bold ${icon ?? 'ph-file-text'}`} />
            <span><strong>{title}</strong><span>{text}</span></span>
            <i aria-hidden="true" className="ph-bold ph-arrow-right" />
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Detail for those who want it, one click away. The id sits inside the fold: browsers open it for a link to that id. */
export function More({ id, title, children }) {
  return (
    <details className="mk-more">
      <summary>{title}</summary>
      <div id={id}>{children}</div>
    </details>
  );
}
