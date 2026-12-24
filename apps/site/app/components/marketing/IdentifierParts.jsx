// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

/** An identifier, taken apart. */
export function IdentifierParts({ parts }) {
  return (
    <div className="wil-id">
      {parts.map(([value, label]) => (
        <div className="wil-id-part" key={label}>
          <span className="wil-id-value">{value}</span>
          <span className="wil-id-label">{label}</span>
        </div>
      ))}
    </div>
  );
}
