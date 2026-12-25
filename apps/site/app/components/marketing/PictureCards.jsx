// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { CardPicture } from './ScenePicture';

/** Cards with a picture of their subject; each card is one link. */
export function PictureCards({ cards }) {
  return (
    <div className="path-cards">
      {cards.map(({ name, body, href, link = 'Read more', picture, tag, tone }) => (
        <a className="path-card" href={href} key={href}>
          <CardPicture name={picture} />
          <span className="path-card-text">
            <h3>{name}</h3>
            {tag && <span><span className={`wil-tag wil-tag--${tone}`}>{tag}</span></span>}
            <span>{body}</span>
            <span className="path-card-link">{link} <i aria-hidden="true" className="ph-bold ph-arrow-right" /></span>
          </span>
        </a>
      ))}
    </div>
  );
}
