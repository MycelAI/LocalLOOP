// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { ScenePicture } from './ScenePicture';

/** Cards with a picture of the island; each card is one link. */
export function PictureCards({ cards }) {
  return (
    <div className="path-cards">
      {cards.map(({ name, body, href, view, tag, tone }) => (
        <a className="path-card" href={href} key={href}>
          <ScenePicture name={`view-${view}`} sizes="(min-width: 900px) 31vw, 100vw" />
          <span className="path-card-text">
            <h3>{name}</h3>
            {tag && <span><span className={`wil-tag wil-tag--${tone}`}>{tag}</span></span>}
            <span>{body}</span>
          </span>
        </a>
      ))}
    </div>
  );
}
