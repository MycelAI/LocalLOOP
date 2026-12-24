// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT
//
// Reusable date rules for an Annex VII document (Regulation (EU) 2024/1157,
// Art. 18 and 20) and the mapping of its boxes to LOOP v0.2.0. Pure functions,
// no clock: pass `asOf` to check a file that is still open.
// Periods are counted as in Regulation (EEC, Euratom) No 1182/71, Art. 3: the day
// of the event does not count, and a period of days or years that would end on a
// Saturday, Sunday or public holiday ends on the next working day.
// This is a lab helper. It gives no legal assessment and does not talk to DIWASS.

const DAY = 86_400_000;

const parsed = new Map(); // the same few hundred days come up again and again
function parse(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return NaN;
  if (!parsed.has(s)) {
    const t = Date.parse(`${s}T00:00:00Z`);
    parsed.set(s, !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s ? t : NaN);
  }
  return parsed.get(s);
}

/** True only for a real calendar day written YYYY-MM-DD. */
export const isDate = (s) => !Number.isNaN(parse(s));

const ms = (s) => {
  const t = parse(s);
  if (Number.isNaN(t)) throw new Error(`not a calendar date: ${s}`);
  return t;
};

export const addDays = (s, n) => new Date(ms(s) + n * DAY).toISOString().slice(0, 10);

/** Same day n years later; 29 February becomes 28 February in a common year. */
export function addYears(s, n) {
  ms(s);
  const target = `${String(Number(s.slice(0, 4)) + n).padStart(4, '0')}${s.slice(4)}`;
  return isDate(target) ? target : `${target.slice(0, 8)}28`;
}

/**
 * Public holidays that apply in every German Land. Declared table, 2026-2029.
 * Holidays of single Laender and of other Member States are NOT included.
 */
export const DE_NATIONWIDE = {
  years: [2026, 2027, 2028, 2029],
  holidays: [
    '2026-01-01', '2026-04-03', '2026-04-06', '2026-05-01', '2026-05-14', '2026-05-25', '2026-10-03', '2026-12-25', '2026-12-26',
    '2027-01-01', '2027-03-26', '2027-03-29', '2027-05-01', '2027-05-06', '2027-05-17', '2027-10-03', '2027-12-25', '2027-12-26',
    '2028-01-01', '2028-04-14', '2028-04-17', '2028-05-01', '2028-05-25', '2028-06-05', '2028-10-03', '2028-12-25', '2028-12-26',
    '2029-01-01', '2029-03-30', '2029-04-02', '2029-05-01', '2029-05-10', '2029-05-21', '2029-10-03', '2029-12-25', '2029-12-26',
  ],
};
export const WEEKENDS_ONLY = { years: null, holidays: [] };

export function isWorkingDay(s, calendar) {
  if (calendar.years && !calendar.years.includes(Number(s.slice(0, 4)))) throw new RangeError(`holiday table has no year ${s.slice(0, 4)}`);
  const dow = new Date(ms(s)).getUTCDay();
  return dow !== 0 && dow !== 6 && !calendar.holidays.includes(s);
}

/** n working days after (n > 0) or before (n < 0) a date. The start day itself is not counted. */
export function addWorkingDays(s, n, calendar) {
  let d = s;
  for (let left = Math.abs(n); left > 0; ) {
    d = addDays(d, Math.sign(n));
    if (isWorkingDay(d, calendar)) left -= 1;
  }
  return d;
}

/** Last day of a period of days or years: moved on to the next working day if it is not one. */
export const endOfPeriod = (s, calendar) => (isWorkingDay(s, calendar) ? s : addWorkingDays(s, 1, calendar));

/**
 * Annex VII boxes for the simplest case: one truck, one carrier, direct recovery.
 * Box 6 and the producer's signature are always demanded here. Art. 18(4) asks for that
 * signature only if the arranger is not the producer, and then only where practicable.
 * stage   when the entry is due: before (2 working days ahead), start, receipt, certificate
 * loop    named      a defined property of the v0.2.0 Transfer
 *         linked     a defined property of the MaterialDNA the Transfer points to
 *         extension  no defined property; only possible as free content in Transfer.metadata
 *         barred     personal data or a signature, not permitted by SPECIFICATION.md section 3.5
 * signed  entered once by the signatory, never copied on
 */
export const FIELDS = [
  { key: 'arranger_id', box: '1', label: 'Person who arranges the shipment', stage: 'before', loop: 'named', path: 'traceability.source_operator_id' },
  { key: 'arranger_contact', box: '1', label: 'Contact person, telephone, email', stage: 'before', loop: 'barred' },
  { key: 'consignee_id', box: '2', label: 'Importer/consignee', stage: 'before', loop: 'extension' },
  { key: 'consignee_contact', box: '2', label: 'Contact person, telephone, email', stage: 'before', loop: 'barred' },
  { key: 'actual_quantity_t', box: '3', label: 'Actual quantity', stage: 'start', loop: 'extension' },
  { key: 'shipped_on', box: '4', label: 'Actual date of shipment', stage: 'before', loop: 'named', path: 'handoff_at' },
  { key: 'carrier_id', box: '5(a)', label: 'First carrier', stage: 'start', loop: 'extension' },
  { key: 'carrier_contact', box: '5(a)', label: 'Contact person, telephone, email', stage: 'start', loop: 'barred' },
  { key: 'transport_mode', box: '5(a)', label: 'Means of transport', stage: 'start', loop: 'named', path: 'route.mode' },
  { key: 'carrier_signature', box: '5(a)', label: 'Signature of the carrier', stage: 'start', loop: 'barred', signed: true },
  { key: 'producer_id', box: '6', label: 'Waste producer', stage: 'before', loop: 'extension' },
  { key: 'producer_contact', box: '6', label: 'Contact person, telephone, email', stage: 'before', loop: 'barred' },
  { key: 'dispatch_site_id', box: '6a', label: 'Location from which the shipment starts', stage: 'before', loop: 'extension' },
  { key: 'dispatch_site_contact', box: '6a', label: 'Person responsible, telephone, email', stage: 'before', loop: 'barred' },
  { key: 'facility_id', box: '7', label: 'Recovery facility', stage: 'before', loop: 'named', path: 'traceability.facility_id' },
  { key: 'facility_contact', box: '7', label: 'Contact person, telephone, email', stage: 'before', loop: 'barred' },
  { key: 'recovery_code', box: '8', label: 'Recovery operation (R-code)', stage: 'before', loop: 'extension' },
  { key: 'waste_description', box: '9', label: 'Usual description of the waste', stage: 'before', loop: 'linked', path: 'MaterialDNA.category' },
  { key: 'basel_code', box: '10(i)', label: 'Basel Annex IX code', stage: 'before', loop: 'extension' },
  { key: 'ewc_code', box: '10(v)', label: 'EU list of wastes code', stage: 'before', loop: 'linked', path: 'MaterialDNA.classification.ewc_code' },
  { key: 'dispatch_country', box: '11', label: 'Country of dispatch', stage: 'before', loop: 'extension' },
  { key: 'destination_country', box: '11', label: 'Country of destination', stage: 'before', loop: 'extension' },
  { key: 'completed_on', box: '12', label: 'Date the document was completed', stage: 'before', loop: 'extension' },
  { key: 'arranger_signature', box: '12', label: 'Signature of the person who arranges the shipment', stage: 'before', loop: 'barred', signed: true },
  { key: 'producer_signature', box: '12', label: 'Signature of the waste producer', stage: 'before', loop: 'barred', signed: true },
  { key: 'received_on', box: '14', label: 'Date of receipt at the facility', stage: 'receipt', loop: 'named', path: 'received_at' },
  { key: 'receipt_confirmed_on', box: '14', label: 'Date the receipt was confirmed (the form has one date only)', stage: 'receipt', loop: 'extension' },
  { key: 'quantity_received_t', box: '14', label: 'Quantity received', stage: 'receipt', loop: 'extension' },
  { key: 'receipt_signature', box: '14', label: 'Signature of the facility', stage: 'receipt', loop: 'barred', signed: true },
  { key: 'recovery_completed_on', box: 'none', label: 'Date the recovery was completed (needed for the 30 days, not on the form)', stage: 'certificate', loop: 'extension' },
  { key: 'certificate_on', box: '15', label: 'Date of the recovery certificate', stage: 'certificate', loop: 'extension' },
  { key: 'quantity_recovered_t', box: '15', label: 'Quantity recovered', stage: 'certificate', loop: 'extension' },
  { key: 'recovery_type', box: '15', label: 'Prepared for re-use or recycled / other recovery', stage: 'certificate', loop: 'extension' },
  { key: 'certificate_signature', box: '15', label: 'Signature of the facility', stage: 'certificate', loop: 'barred', signed: true },
];

/** Boxes that apply only in some cases. Never demanded by the checker. */
export const CONDITIONAL_FIELDS = [
  { box: '4a', label: 'Container identification number', loop: 'extension' },
  { box: '5(b), 5(c)', label: 'Second, third and further carriers', loop: 'extension' },
  { box: '7, 8', label: 'Follow-up facilities and R-codes after interim recovery (R12/R13)', loop: 'extension' },
  { box: '10(ii)-(iv), (vi), (vii)', label: 'OECD, Annex IIIA, Annex IIIB, national and other codes', loop: 'extension' },
  { box: '11', label: 'Countries of transit', loop: 'extension' },
  { box: '13', label: 'Receipt by the consignee if it is not the facility', loop: 'extension' },
];

export const RULES = [
  { id: 'completed_2wd_before_shipment', article: 'Art. 18(5)', needs: ['shipped_on', 'completed_on'] },
  { id: 'receipt_confirmed_2wd', article: 'Art. 18(8)', needs: ['received_on', 'receipt_confirmed_on'] },
  { id: 'certificate_30_days', article: 'Art. 18(9)', needs: ['recovery_completed_on', 'certificate_on'] },
  { id: 'certificate_1_year', article: 'Art. 18(9)', needs: ['received_on', 'certificate_on'] },
  { id: 'retention_5_years', article: 'Art. 20(2)', needs: ['certificate_on', 'retention_until'] },
];

const ORDER = [['shipped_on', 'received_on'], ['received_on', 'receipt_confirmed_on'], ['received_on', 'recovery_completed_on'], ['recovery_completed_on', 'certificate_on']];
const DATE_FIELDS = new Set([...RULES.flatMap((r) => r.needs), ...ORDER.flat()]);

/** Earliest permitted end of retention: five calendar years from the certificate (Art. 20(2)), not moved for weekends. */
export const retentionUntil = (certificateOn) => addYears(certificateOn, 5);

/**
 * Check one Annex VII record.
 * @param record   flat object with the keys of FIELDS plus retention_until; dates as YYYY-MM-DD
 * @param options.calendar  working-day calendar, e.g. DE_NATIONWIDE
 * @param options.asOf      YYYY-MM-DD: entries not yet due are not reported. Omit it for a closed file.
 * @param options.scope     keys the caller's record can hold; others are neither demanded nor used
 * @returns {issues, unchecked}
 *   issues     {kind: missing_field | late_event | wrong_retention_date | date_order, rule, article, fields, due, actual}
 *   unchecked  {rule, reason} rules that could not be evaluated. An empty issues list with
 *              unchecked rules is NOT a clean result.
 */
export function checkAnnexVii(record, { calendar, asOf = null, scope = null }) {
  if (!calendar) throw new Error('a working-day calendar is required');
  if (asOf !== null) ms(asOf);
  const visible = (k) => !scope || scope.has(k);
  const has = (k) => visible(k) && (DATE_FIELDS.has(k) ? isDate(record[k]) : record[k] !== undefined && record[k] !== null && record[k] !== '');
  const d = (k) => (has(k) ? record[k] : null);

  const due = {
    completed_2wd_before_shipment: d('shipped_on') && addWorkingDays(d('shipped_on'), -2, calendar),
    receipt_confirmed_2wd: d('received_on') && addWorkingDays(d('received_on'), 2, calendar),
    certificate_30_days: d('recovery_completed_on') && endOfPeriod(addDays(d('recovery_completed_on'), 30), calendar),
    certificate_1_year: d('received_on') && endOfPeriod(addYears(d('received_on'), 1), calendar),
  };
  const stageDue = {
    before: due.completed_2wd_before_shipment,
    start: d('shipped_on'),
    receipt: due.receipt_confirmed_2wd,
    certificate: [due.certificate_30_days, due.certificate_1_year].filter(Boolean).sort()[0] ?? null,
  };
  const issues = [];
  const unchecked = [];

  for (const rule of RULES.slice(0, 4)) {
    const event = rule.needs[1];
    const limit = due[rule.id];
    if (!rule.needs.every(visible)) unchecked.push({ rule: rule.id, reason: 'the record has no place for a needed date' });
    else if (!limit) unchecked.push({ rule: rule.id, reason: `no usable ${rule.needs[0]}` });
    else if (has(event)) {
      if (record[event] > limit) issues.push({ kind: 'late_event', rule: rule.id, article: rule.article, fields: rule.needs, due: limit, actual: record[event] });
    } else if (asOf && asOf > limit) issues.push({ kind: 'late_event', rule: rule.id, article: rule.article, fields: rule.needs, due: limit, actual: null });
    else unchecked.push({ rule: rule.id, reason: `no usable ${event}` });
  }

  const overdue = new Set(issues.filter((i) => i.actual === null).map((i) => i.fields[1]));
  for (const f of FIELDS) {
    if (!visible(f.key) || has(f.key) || overdue.has(f.key)) continue;
    const limit = stageDue[f.stage];
    if (asOf && !(limit && asOf > limit)) continue;
    issues.push({ kind: 'missing_field', rule: `box_${f.box}`, article: 'Annex VII', fields: [f.key], due: limit, actual: null });
  }

  for (const [first, second] of ORDER)
    if (has(first) && has(second) && record[second] < record[first])
      issues.push({ kind: 'date_order', rule: `${first}_before_${second}`, article: 'plausibility', fields: [first, second], due: null, actual: record[second] });

  const retention = RULES[4];
  if (!retention.needs.every(visible)) unchecked.push({ rule: retention.id, reason: 'the record has no place for a needed date' });
  else if (!has('certificate_on')) unchecked.push({ rule: retention.id, reason: 'no usable certificate_on: the retention period has not started' });
  else {
    const earliest = retentionUntil(record.certificate_on);
    if (!has('retention_until')) issues.push({ kind: 'missing_field', rule: retention.id, article: retention.article, fields: ['retention_until'], due: earliest, actual: null });
    else if (record.retention_until < earliest)
      issues.push({ kind: 'wrong_retention_date', rule: retention.id, article: retention.article, fields: retention.needs, due: earliest, actual: record.retention_until });
  }
  return { issues, unchecked };
}

const CONTEXT = 'https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.2.0.jsonld';
const at = (date, time = '00:00:00') => (date ? `${date}T${time}Z` : undefined);
const drop = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
const EXTENSION_KEYS = FIELDS.filter((f) => f.loop === 'extension').map((f) => f.key);

/**
 * Write one shipment as LOOP v0.2.0 documents. Barred fields are never written.
 * `extension: false` keeps to defined properties, so most Annex VII entries are lost.
 * metadata.annex_vii is a proposal, not part of the specification.
 */
export function toLoop(record, trade, { extension = true } = {}) {
  const base = { '@context': CONTEXT, schema_version: '0.2.0' };
  const quantity = { value: trade.offered_t, unit: 't' };
  const material = {
    ...base, '@type': 'MaterialDNA', id: trade.material_id, category: record.waste_description, quantity,
    origin_city: trade.from_city, current_city: trade.from_city, available_from: at(trade.offered_on, '08:00:00'),
    classification: drop({ ewc_code: record.ewc_code }),
    passport: { supported_regimes: ['waste-shipment'], access_scope: 'restricted', visible_to: 'operator' },
    metadata: { notes: 'Synthetic lab-demo record. Route and operator identifiers are invented.' },
  };
  const link = { material_id: trade.material_id };
  const offer = { ...base, '@type': 'Offer', id: trade.offer_id, ...link, from_city: trade.from_city, to_city: trade.to_city, quantity, status: 'reserved', available_until: at(trade.offer_until, '18:00:00') };
  const match = { ...base, '@type': 'Match', id: trade.match_id, offer_id: trade.offer_id, ...link, from_city: trade.from_city, to_city: trade.to_city, status: 'accepted', matched_at: at(trade.matched_on, '10:00:00') };
  const transfer = drop({
    ...base, '@type': 'Transfer', id: trade.transfer_id, match_id: trade.match_id, ...link, status: 'completed',
    handoff_at: at(record.shipped_on, '06:00:00'), received_at: at(record.received_on, '14:00:00'),
    route: drop({ from_city: trade.from_city, to_city: trade.to_city, mode: record.transport_mode }),
    traceability: drop({ source_operator_id: record.arranger_id, facility_id: record.facility_id, retention_until: at(record.retention_until, '23:59:59') }),
    waste_shipment_doc_ref: trade.document_url,
    passport: { access_scope: 'restricted', visible_to: 'operator' },
    metadata: extension ? { annex_vii: drop(Object.fromEntries(EXTENSION_KEYS.map((k) => [k, record[k]]))) } : undefined,
  });
  return { material, offer, match, transfer };
}

/** Read the flat record back out of a Transfer and its MaterialDNA. */
export function fromLoop({ material, transfer }) {
  const day = (s) => s?.slice(0, 10);
  return drop({
    ...transfer.metadata?.annex_vii,
    arranger_id: transfer.traceability?.source_operator_id,
    facility_id: transfer.traceability?.facility_id,
    retention_until: day(transfer.traceability?.retention_until),
    shipped_on: day(transfer.handoff_at),
    received_on: day(transfer.received_at),
    transport_mode: transfer.route?.mode,
    waste_description: material.category,
    ewc_code: material.classification?.ewc_code,
  });
}

/** Keys a LOOP record can hold, with or without the proposed extension block. */
export const loopScope = ({ extension }) =>
  new Set([...FIELDS.filter((f) => f.loop === 'named' || f.loop === 'linked' || (extension && f.loop === 'extension')).map((f) => f.key), 'retention_until']);
