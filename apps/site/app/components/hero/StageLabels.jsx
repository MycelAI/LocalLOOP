// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { BATCH, COST, PLACE_LABELS } from './labels.js';

/** The labels of one chapter; `at` maps each label to its place in the picture. */
export function StageLabels({ chapter, at }) {
  return (
    <>
      <div className="hero-stage-labels">
        {PLACE_LABELS.map(({ id, name, notes, from = 0 }) => (
          <span
            className={`hero-label${notes[chapter] ? ' has-note' : ''}${chapter < from ? ' is-off' : ''}`}
            data-anchor={id}
            key={id}
            style={at[id]}
          >
            <b>{name}</b>
            {notes[chapter] && <span className="hero-label-note">{notes[chapter]}</span>}
          </span>
        ))}
        <span className={`hero-label hero-label-batch${chapter === 0 ? '' : ' is-off'}`} data-anchor="batch" style={at.batch}>
          <code>{BATCH.id}</code>
          <span className="hero-label-note">{BATCH.note}</span>
        </span>
      </div>
      {chapter === 2 && (
        <dl className="hero-cost">
          <div className="hero-cost-head"><dt>Vienna’s bid</dt><dd>LC</dd></div>
          {COST.map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
          <div className="hero-cost-total"><dt>LoopCost</dt><dd>104</dd></div>
        </dl>
      )}
    </>
  );
}
