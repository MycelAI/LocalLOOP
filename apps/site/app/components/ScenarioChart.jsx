// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// Charts of the scenarios page: inline SVG rendered at build time, no client
// script. One accent colour plus grey; the same numbers follow in a table.

const WIDE = 460;
const ACCENT = 'var(--accent)';
const GREY = 'var(--chart-2)';
const PALE = 'var(--chart-3)';
const INK = 'var(--ink)';
const SOFT = 'var(--ink-soft)';
const GRID = 'var(--chart-grid)';
const number = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
export const formatNumber = (n) => number.format(n);
// Names inside a sentence; abbreviations keep their capitals.
const inSentence = (name) => name.replace(/^[A-Z](?=[a-z])/, (letter) => letter.toLowerCase());
const xValue = (x, unit) => `${x} ${x === 1 ? unit.replace(/^(\w+)s\b.*/, '$1') : unit}`;

/** Clean axis ticks from 0 to at least max. */
function ticks(max) {
  const raw = max / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw);
  const out = [];
  for (let v = 0; v < max + step; v += step) out.push(Math.round(v * 1000) / 1000);
  return out;
}

function Text({ children, x, y, anchor = 'start', size = 13, fill = SOFT, weight = 400 }) {
  return <text x={x} y={y} textAnchor={anchor} fontSize={size} fontWeight={weight} fill={fill}>{children}</text>;
}

function Frame({ width: W, height, label, children }) {
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: on phones the chart scrolls sideways and must be reachable by keyboard
    <section className="scenario-chart-wrap" tabIndex={0} aria-label={`Chart: ${label}`}>
      <svg className="scenario-chart" viewBox={`0 0 ${W} ${height}`} role="img" aria-label={label}>
        {children}
      </svg>
    </section>
  );
}

/** Bar with a rounded data end and a square baseline. */
function barPath(x, y, w, h) {
  const r = Math.min(4, w);
  return `M${x} ${y}h${w - r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - r)}z`;
}

function Bars({ chart, label, width: W }) {
  const { rows, reference } = chart;
  const top = 26;
  const slot = 42;
  const right = W - 52;
  const scale = (v) => (v / Math.max(reference.value, ...rows.map((r) => r.value))) * right;
  const height = top + rows.length * slot + 6;
  const at = scale(reference.value);
  return (
    <Frame width={W} height={height} label={label}>
      <Text x={at} y={14} anchor="middle" fill={INK} weight={600}>{`${reference.label}: ${formatNumber(reference.value)}`}</Text>
      {rows.map((row, i) => {
        const y = top + i * slot;
        return (
          <g key={row.label}>
            <title>{`${row.label}: ${formatNumber(row.value)} ${chart.unit}`}</title>
            <path d={barPath(0, y + 19, scale(row.value), 14)} fill={ACCENT} />
            <Text x={scale(row.value) + 8} y={y + 31} fill={INK} weight={600}>{formatNumber(row.value)}</Text>
          </g>
        );
      })}
      {/* The reference line pauses at every row label, so that it never runs through text. */}
      {rows.map((row, i) => (
        <g key={row.label}>
          <line x1={at} x2={at} y1={top + i * slot + 17} y2={top + i * slot + 37} stroke={SOFT} strokeWidth="1.5" strokeDasharray="6 3" />
          <Text x={0} y={top + i * slot + 13} fill={INK}>{row.label}</Text>
        </g>
      ))}
    </Frame>
  );
}

function Legend({ items }) {
  return (
    <ul className="scenario-legend">
      {items.map(({ label, color }) => (
        <li key={label}>
          <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><rect width="12" height="12" rx="3" fill={color} /></svg>
          {label}
        </li>
      ))}
    </ul>
  );
}

function StackedYears({ chart, label, width: W }) {
  const { rows, series } = chart;
  const box = { left: 56, right: W - 14, top: 12, bottom: 222 };
  const axis = ticks(Math.max(...rows.map((r) => r.values[0] + r.values[1])));
  const y = (v) => box.bottom - (v / axis.at(-1)) * (box.bottom - box.top);
  const slot = (box.right - box.left) / rows.length;
  const width = Math.min(24, slot - 6);
  return (
    <>
      <Legend items={[{ label: series[0], color: ACCENT }, { label: series[1], color: PALE }]} />
      <Frame width={W} height={248} label={label}>
        {axis.map((v) => (
          <g key={v}>
            <line x1={box.left} x2={box.right} y1={y(v)} y2={y(v)} stroke={GRID} />
            <Text x={box.left - 8} y={y(v) + 4} anchor="end" size={12}>{v.toLocaleString('en-GB')}</Text>
          </g>
        ))}
        {rows.map((row, i) => {
          const x = box.left + i * slot + (slot - width) / 2;
          const [before, after] = row.values;
          const gap = after > 0 ? 2 : 0;
          return (
            <g key={row.year}>
              <title>{`${row.year}: ${before.toLocaleString('en-GB')} ${inSentence(series[0])}; ${after.toLocaleString('en-GB')} ${inSentence(series[1])}`}</title>
              <rect x={x} width={width} y={y(before)} height={box.bottom - y(before)} fill={ACCENT} />
              {after > 0 && <rect x={x} width={width} y={y(before + after)} height={Math.max(1, y(before) - y(before + after) - gap)} fill={PALE} />}
              {i % 3 === 0 && <Text x={x + width / 2} y={box.bottom + 18} anchor="middle" size={12}>{row.year}</Text>}
            </g>
          );
        })}
      </Frame>
    </>
  );
}

/** Right of the last point, otherwise below the line, or above it where the axis is too close. */
function PointLabel({ x, y, floor, isLast, children }) {
  const place = isLast ? [9, 4, 'start'] : floor - y < 24 ? [-2, -12, 'middle'] : [9, 15, 'start'];
  return <Text x={x + place[0]} y={y + place[1]} anchor={place[2]} fill={INK} weight={600}>{children}</Text>;
}

function Line({ chart, label, labelled, width: W }) {
  const { rows, reference } = chart;
  const box = { left: 36, right: W - 46, top: 14, bottom: 206 };
  const axis = ticks(Math.max(...rows.map((r) => r.high ?? r.value), reference?.value ?? 0));
  const last = rows.at(-1).x;
  const x = (v) => box.left + (v / last) * (box.right - box.left);
  const y = (v) => box.bottom - (v / axis.at(-1)) * (box.bottom - box.top);
  const path = (points) => points.map(([a, b], i) => `${i ? 'L' : 'M'}${x(a).toFixed(1)} ${y(b).toFixed(1)}`).join('');
  const band = rows[0].low !== undefined
    && `${path(rows.map((r) => [r.x, r.high]))}${path([...rows].reverse().map((r) => [r.x, r.low])).replace('M', 'L')}Z`;
  return (
    <Frame width={W} height={250} label={label}>
      {axis.map((v) => (
        <g key={v}>
          <line x1={box.left} x2={box.right} y1={y(v)} y2={y(v)} stroke={GRID} />
          <Text x={box.left - 8} y={y(v) + 4} anchor="end" size={12}>{formatNumber(v)}</Text>
        </g>
      ))}
      {band && <path d={band} fill={ACCENT} opacity="0.14" />}
      {reference && (
        <>
          <line x1={box.left} x2={box.right} y1={y(reference.value)} y2={y(reference.value)} stroke={SOFT} strokeWidth="1.5" strokeDasharray="6 4" />
          <Text x={box.right} y={y(reference.value) + 18} anchor="end" fill={INK} weight={600}>{`${reference.label}: ${formatNumber(reference.value)}`}</Text>
        </>
      )}
      <path d={path(rows.map((r) => [r.x, r.value]))} fill="none" stroke={ACCENT} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {rows.map((row) => (
        <g key={row.x}>
          <title>{`${xValue(row.x, chart.xUnit)}: ${formatNumber(row.value)} ${chart.unit}${row.low === undefined ? '' : ` (${formatNumber(row.low)} to ${formatNumber(row.high)})`}`}</title>
          <circle cx={x(row.x)} cy={y(row.value)} r="12" fill="transparent" />
          <circle cx={x(row.x)} cy={y(row.value)} r="5" fill={ACCENT} stroke="#fff" strokeWidth="2" />
          {labelled.includes(row.x) && <PointLabel x={x(row.x)} y={y(row.value)} floor={box.bottom} isLast={row.x === last}>{formatNumber(row.value)}</PointLabel>}
        </g>
      ))}
      {rows.filter((r) => !(chart.kind === 'line' && r.x === 14) && !(chart.kind === 'line-band' && r.x === 2)).map((row) => (
        <Text key={row.x} x={x(row.x)} y={box.bottom + 18} anchor="middle" size={12}>{row.x}</Text>
      ))}
      <Text x={(box.left + box.right) / 2} y={box.bottom + 38} anchor="middle" size={12}>{chart.xUnit}</Text>
    </Frame>
  );
}

function StackedBars({ chart, label, width: W }) {
  const fills = [[ACCENT, '#fff'], [GREY, '#fff'], [PALE, INK]];
  const gap = 2;
  const slot = 58;
  return (
    <>
      <Legend items={chart.series.map((name, i) => ({ label: name, color: fills[i][0] }))} />
      <Frame width={W} height={chart.rows.length * slot} label={label}>
        {chart.rows.map((row, n) => {
          const parts = row.values.map((value, i) => ({ value, i })).filter((p) => p.value > 0);
          const total = row.values.reduce((a, b) => a + b, 0);
          let x = 0;
          return (
            <g key={row.label}>
              <Text x={0} y={n * slot + 14} fill={INK}>{row.label}</Text>
              {parts.map(({ value, i }) => {
                const w = (value / total) * (W - gap * (parts.length - 1));
                const at = x;
                x += w + gap;
                return (
                  <g key={chart.series[i]}>
                    <title>{`${row.label}, ${chart.series[i]}: ${value} of ${total}`}</title>
                    <rect x={at} y={n * slot + 22} width={w} height={28} rx="4" fill={fills[i][0]} />
                    <Text x={at + 10} y={n * slot + 41} fill={fills[i][1]} weight={600}>{value}</Text>
                  </g>
                );
              })}
            </g>
          );
        })}
      </Frame>
    </>
  );
}

/** Head and rows of the table that repeats the numbers of a chart. */
export function chartTable({ kind, rows, unit, xUnit, series, reference }) {
  if (kind === 'stacked-years') return { head: ['Year', ...series], rows: rows.map((r) => [r.year, ...r.values.map(formatNumber)]) };
  if (kind === 'stacked-bars') return { head: ['', ...series], rows: rows.map((r) => [r.label, ...r.values.map(formatNumber)]) };
  if (kind === 'line-band') return { head: [xUnit, unit, '5 to 95 % of runs'], rows: rows.map((r) => [r.x, formatNumber(r.value), `${formatNumber(r.low)} to ${formatNumber(r.high)}`]), note: reference };
  if (kind === 'line') return { head: [xUnit, unit], rows: rows.map((r) => [r.x, formatNumber(r.value)]) };
  return { head: ['', unit], rows: rows.map((r) => [r.label, formatNumber(r.value)]), note: reference };
}

/** `width` is the drawing width in units of the text size: smaller for narrow cards. */
export function ScenarioChart({ chart, width = WIDE, numbersAt = 'The table below the chart has the same numbers.' }) {
  const props = { chart, width, label: `${chart.title}, in ${chart.unit}. ${numbersAt}` };
  if (chart.kind === 'bars') return <Bars {...props} />;
  if (chart.kind === 'stacked-years') return <StackedYears {...props} />;
  if (chart.kind === 'line') return <Line {...props} labelled={[21, 91, 365]} />;
  if (chart.kind === 'line-band') return <Line {...props} labelled={[25]} />;
  if (chart.kind === 'stacked-bars') return <StackedBars {...props} />;
  throw new Error(`unknown chart kind ${chart.kind}`);
}
