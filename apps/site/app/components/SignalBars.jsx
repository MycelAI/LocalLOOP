// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { SIGNALS } from '@/app/data/signals';

export function SignalBars() {
  return (
    <div className="demo-signal-list">
      {SIGNALS.map(([label, value]) => (
        <div key={label} className="demo-signal-row">
          <span className="demo-signal-label">{label}</span>
          <div className="demo-signal-bar">
            <div className="demo-signal-fill" style={{ width: `${Math.round(value * 100)}%` }} />
          </div>
          <span className="demo-signal-value">{value.toFixed(2)}</span>
        </div>
      ))}
      <div className="demo-signal-row">
        <p className="signal-scale"><span>0 no preference</span> <span>1 keep it here</span></p>
      </div>
    </div>
  );
}
