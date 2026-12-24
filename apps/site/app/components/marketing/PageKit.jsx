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

/** The opening of every introducing page: name, one plain line, picture, next step. */
export function PageOpening({ title, tagline, picture, alt, actions = [], status, children }) {
  return (
    <header className="mk-opening">
      <div className="mk-opening-text">
        <h1 className="hub-heading">{title}</h1>
        {tagline && <p className="mk-tagline">{tagline}</p>}
        <div className="lead">{children}</div>
        {actions.length > 0 && (
          <div className="cta-row">
            {actions.map(([label, href], index) => (
              <a className={`button ${index ? 'secondary' : 'primary'}`} href={href} key={href}>{label}</a>
            ))}
          </div>
        )}
        {status}
      </div>
      <div className="mk-opening-picture">
        <ScenePicture alt={alt} eager name={`view-${picture}`} />
      </div>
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

/** Links with a line about what is behind each of them. */
export function LinkRows({ links }) {
  return (
    <ul className="mk-links">
      {links.map(([title, text, href, icon]) => (
        <li key={href}>
          <a href={href}>
            <i aria-hidden="true" className={`ph-bold ${icon ?? 'ph-file-text'}`} />
            <span><strong>{title}</strong><span>{text}</span></span>
            <i aria-hidden="true" className="ph-bold ph-arrow-right" />
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Detail for those who want it, one click away. */
export function More({ title, children }) {
  return (
    <details className="mk-more">
      <summary>{title}</summary>
      <div>{children}</div>
    </details>
  );
}
