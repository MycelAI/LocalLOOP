// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { doesNotExist, exists } from '@/app/data/status';

const LISTS = [
  { title: 'Exists today', items: exists, icon: 'ph-check', head: 'ph-check-circle', marks: 'yes', panel: 'wil-panel--cool' },
  { title: 'Does not exist', items: doesNotExist, icon: 'ph-x', head: 'ph-prohibit', marks: 'no', panel: '' },
];

export function ExistsLists() {
  return (
    <div className="wil-split">
      {LISTS.map(({ title, items, icon, head, marks, panel }) => (
        <div className={`wil-panel ${panel}`} key={title}>
          <p className="wil-panel-head">
            <i className={`ph-bold ${head}`} aria-hidden="true" /> {title}
          </p>
          <ul className={`wil-marks wil-marks--${marks}`}>
            {items.map((item) => (
              <li key={item}>
                <i className={`ph-bold ${icon}`} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
