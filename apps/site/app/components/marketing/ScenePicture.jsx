// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

/** A picture of the model island, drawn by scripts/render-hero-still.mjs. */
export function ScenePicture({ name, alt = '', widths = [560, 1120], aspect = 4 / 3, sizes = '(min-width: 1000px) 44vw, 100vw', eager = false }) {
  const file = (type) => widths.map((width) => `/assets/hero/${name}-${width}.${type} ${width}w`).join(', ');
  return (
    <picture>
      <source sizes={sizes} srcSet={file('avif')} type="image/avif" />
      <source sizes={sizes} srcSet={file('webp')} type="image/webp" />
      <img
        alt={alt}
        decoding="async"
        height={Math.round(widths.at(-1) / aspect)}
        loading={eager ? 'eager' : 'lazy'}
        src={`/assets/hero/${name}-${widths[0]}.webp`}
        width={widths.at(-1)}
      />
    </picture>
  );
}

/** The small scene of a card (scripts/card-scenes.mjs). */
export function CardPicture({ name }) {
  return <ScenePicture aspect={16 / 10} name={`card-${name}`} sizes="(min-width: 760px) 31vw, 100vw" />;
}
