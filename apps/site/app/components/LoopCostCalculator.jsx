// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

'use client';
import { useId, useState } from 'react';

// The two offers of the worked example (SPECIFICATION.md, section 12.1).
const VIENNA = { base: 60, origin: 0.4, destination: 0.2, distance: 400, sameCity: false };
const FARM = { ...VIENNA, base: 50, sameCity: true };
const DISTANCE_RATE = 0.02;

const format = (value) =>
  value.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function LoopCostCalculator() {
  const id = useId();
  const [state, setState] = useState(VIENNA);
  const { base, origin, destination, distance, sameCity } = state;

  const exportPenalty = sameCity ? 0 : base * origin;
  const importPenalty = sameCity ? 0 : base * destination;
  const distanceCost = sameCity ? 0 : distance * DISTANCE_RATE;
  const total = base + exportPenalty + importPenalty + distanceCost;

  const between = (text) => (sameCity ? 'does not apply inside one city' : text);
  const rows = [
    { name: 'Base price', expr: 'what the buyer offers', value: base },
    { name: 'Export penalty', expr: between(`${base} × ${origin.toFixed(2)}`), value: exportPenalty },
    { name: 'Import penalty', expr: between(`${base} × ${destination.toFixed(2)}`), value: importPenalty },
    { name: 'Distance', expr: between(`${distance} km × ${DISTANCE_RATE} LC`), value: distanceCost },
  ];

  const controls = [
    { key: 'base', label: 'Base price', min: 0, max: 500, step: 5, display: `${base} LC` },
    { key: 'distance', label: 'Distance', min: 0, max: 1000, step: 10, display: `${distance} km` },
    { key: 'origin', label: 'Signal of the city it leaves', min: 0, max: 1, step: 0.05, display: origin.toFixed(2), signal: true },
    { key: 'destination', label: 'Signal of the city it goes to', min: 0, max: 1, step: 0.05, display: destination.toFixed(2), signal: true },
  ];

  const presets = [
    { label: 'Bid from Vienna', values: VIENNA, shown: Object.keys(VIENNA).every((key) => state[key] === VIENNA[key]) },
    { label: 'Farm next door', values: FARM, shown: sameCity && base === FARM.base },
  ];

  const set = (key) => (event) => setState((prev) => ({ ...prev, [key]: Number(event.target.value) }));

  return (
    <div className="wil-calc">
      <noscript>
        <p className="notice">The sliders need JavaScript; the figures show the worked example.</p>
      </noscript>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would change the row of buttons; role="group" conveys the same semantics */}
      <div aria-label="Offers to start from" className="demo-filter-row" role="group">
        {presets.map(({ label, values, shown }) => (
          <button aria-pressed={shown} className="demo-filter-btn" key={label} onClick={() => setState(values)} type="button">
            {label}
          </button>
        ))}
      </div>

      <div className="wil-calc-controls">
        {controls.map((control) => (
          <div className="wil-calc-field" key={control.key}>
            <label htmlFor={`${id}-${control.key}`}>
              {control.label}
              <span className="wil-calc-value">{control.display}</span>
            </label>
            <input
              aria-describedby={control.signal ? `${id}-${control.key}-scale` : undefined}
              disabled={sameCity && control.key !== 'base'}
              id={`${id}-${control.key}`}
              max={control.max}
              min={control.min}
              onChange={set(control.key)}
              step={control.step}
              type="range"
              value={state[control.key]}
            />
            {control.signal && (
              <p className="signal-scale" id={`${id}-${control.key}-scale`}><span>0 no preference</span> <span>1 keep it here</span></p>
            )}
          </div>
        ))}
        <div className="wil-calc-toggle">
          <input
            checked={sameCity}
            id={`${id}-same`}
            onChange={(event) => setState((prev) => ({ ...prev, sameCity: event.target.checked }))}
            type="checkbox"
          />
          <label htmlFor={`${id}-same`}>
            Same-city transfer
            <span>Penalties and distance do not apply inside one node</span>
          </label>
        </div>
      </div>

      <div className="wil-formula calc-result">
        <p className="wil-formula-head">
          <strong>LoopCost</strong>
          <span>Total routing cost for one transfer</span>
        </p>
        <dl className="calc-rows">
          {rows.map((row) => (
            <div className="wil-formula-row" key={row.name}>
              <dt className="wil-formula-name">{row.name}</dt>
              <dd className="wil-formula-expr">{row.expr}</dd>
              <dd className="wil-formula-amount">{format(row.value)}</dd>
            </div>
          ))}
          <div className="wil-formula-total">
            <dt>Total</dt>
            <dd>
              <output aria-live="polite" htmlFor={controls.map(({ key }) => `${id}-${key}`).join(' ')}>
                {format(total)} LC
              </output>
            </dd>
          </div>
        </dl>
      </div>

      <p className="text-soft">
        The figures update in your browser from the published formula. Nothing is priced,
        settled, or sent anywhere.
      </p>
    </div>
  );
}
