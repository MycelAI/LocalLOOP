// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

(() => {
  const NAME = 'demo-city';
  window.LOCALLOOP_FEATURES = window.LOCALLOOP_FEATURES || {};
  const features = window.LOCALLOOP_FEATURES;
  const featureToken = document.currentScript?.dataset.localLoopFeatureToken || null;
  window.__LOCALLOOP_FEATURE_TOKENS = window.__LOCALLOOP_FEATURE_TOKENS || {};
  const featureTokens = window.__LOCALLOOP_FEATURE_TOKENS;
  if (featureTokens[NAME] !== featureToken) return;
  // A visit makes five read-only API requests (health and four lists).
  // Keep the refresh cadence comfortably below the public API's shared limit.
  const REFRESH_INTERVAL_MS = 5 * 60 * 1000;
  const LIST_LIMIT = 100;
  const CATEGORIES = {
    'plastic-pet': 'PET plastic', 'plastic-hdpe': 'HDPE plastic', 'plastic-pvc': 'PVC plastic', 'plastic-ldpe': 'LDPE plastic', 'plastic-pp': 'PP plastic', 'plastic-ps': 'PS plastic', 'plastic-mixed': 'Mixed plastic',
    'metal-steel': 'Steel', 'metal-aluminum': 'Aluminium', 'metal-copper': 'Copper', 'metal-mixed': 'Mixed metal',
    'organic-food': 'Organic food', 'organic-garden': 'Garden material', 'organic-wood': 'Wood',
    'glass-clear': 'Clear glass', 'glass-brown': 'Brown glass', 'glass-green': 'Green glass', 'glass-mixed': 'Mixed glass',
    'paper-clean': 'Clean paper', 'paper-newsprint': 'Newsprint', 'paper-mixed': 'Mixed paper',
    'textile-cotton': 'Cotton', 'textile-wool': 'Wool', 'textile-synthetic': 'Synthetic textile', 'textile-mixed': 'Mixed textile',
    'ewaste-computers': 'Old computers', 'ewaste-phones': 'Old phones', 'ewaste-batteries': 'Old batteries', 'ewaste-mixed': 'Mixed e-waste',
    'mineral-concrete': 'Concrete', 'mineral-masonry': 'Masonry', 'mineral-asphalt': 'Asphalt', 'mineral-soil': 'Soil', 'mineral-ballast': 'Ballast', 'mineral-mixed': 'Mixed minerals',
  };
  let activeCleanup = () => {};

  features[NAME] = {
    __localLoopToken: featureToken,
    init() {
      activeCleanup();
      const root = document.querySelector('[data-demo-city]');
      if (!root) return;
      root.removeAttribute('data-demo-ready');
      const config = window.LOCALLOOP_CONFIG || {};
      const apiBase = config.apiBase || 'https://loop.urbnia.com';
      const controller = new AbortController();
      const listeners = [];
      let refreshTimer = null;
      let stream = null;
      let retryTimer = null;
      let retryDelay = 5000;
      let openedBefore = false;
      let disposed = false;
      let currentFilter = 'all';
      const heartbeatEl = root.querySelector('[data-demo-heartbeat]');
      const statsNote = root.querySelector('[data-demo-stats-note]');
      const materialsEl = root.querySelector('[data-demo-materials]');
      const offersEl = root.querySelector('[data-demo-offers]');
      const matchesEl = root.querySelector('[data-demo-matches]');
      const transfersEl = root.querySelector('[data-demo-transfers]');
      const streamEl = root.querySelector('[data-demo-stream]');
      const filterBtns = [...root.querySelectorAll('[data-demo-filter]')];
      const tabBtns = [...root.querySelectorAll('[data-demo-tab]')];
      const on = (node, event, listener) => { node.addEventListener(event, listener); listeners.push(() => node.removeEventListener(event, listener)); };
      const esc = (value) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      const REQUEST_TIMEOUT_MS = 10000;
      const request = async (path) => {
        const response = await fetch(`${apiBase}${path}`, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]) });
        if (response.status === 429) {
          const error = new Error('rate limited');
          error.name = 'RateLimitError';
          throw error;
        }
        return response;
      };
      const notice = (element, message, look = 'notice') => { if (!disposed && element) element.innerHTML = `<div class="${look}">${message}</div>`; };
      const SHOWN_ROWS = 10;
      const fmtDate = (iso) => {
        try {
          if (!iso) return '—';
          const date = new Date(iso);
          if (Number.isNaN(date.getTime())) return esc(iso);
          return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
        } catch {
          return esc(iso);
        }
      };
      const statusBadge = (status, past = false) => `<span class="demo-status demo-status-${!past && ['open', 'proposed', 'accepted', 'completed', 'scheduled', 'cancelled', 'rejected'].includes(status) ? status : 'unknown'}">${esc(status || 'unknown')}</span>`;
      const isPast = (offer) => Date.parse(offer.available_until) < Date.now();
      const sentence = (text) => text.charAt(0).toUpperCase() + text.slice(1);
      const category = (key) => CATEGORIES[key] || sentence(String(key || '—').replace(/-/g, ' '));
      const amount = (item) => {
        const value = Number(item.quantity_value);
        if (item.quantity_value == null || Number.isNaN(value)) return '—';
        const unit = { piece: value === 1 ? 'piece' : 'pieces', bundle: value === 1 ? 'bundle' : 'bundles', m3: 'm³' }[item.quantity_unit] || item.quantity_unit;
        return `${value.toLocaleString('en-GB', { maximumFractionDigits: 2 })} <span class="demo-unit">${esc(unit)}</span>`;
      };
      const quality = (value) => value == null || Number.isNaN(Number(value)) ? '—' : Number(value).toFixed(2);
      const period = (item) => item.expires_at ? `${fmtDate(item.available_from)} to ${fmtDate(item.expires_at)}` : `${item.available_from ? 'from ' : ''}${fmtDate(item.available_from)}`;
      // The fifth part of an ID names the category: PRD-DE-MUC-2025-DESK-F4A7B2.
      const subject = (item) => {
        const id = item.material_id || item.product_id;
        const word = /^(?:MAT|PRD)-[A-Z]{2}-[A-Z]{3}-\d{4}-([A-Z]+)-/.exec(id)?.[1];
        return `${word ? sentence(word.toLowerCase()) : ''} <span class="demo-id">${esc(id || '—')}</span>`;
      };
      const route = (item) => `${esc(item.from_city || '—')} &rarr; ${esc(item.to_city || '—')}`;
      const id = (item) => `<span class="demo-id">${esc(item.id)}</span>`;
      const RATE_LIMITED = 'Demo refresh paused — API request limit reached. Retrying in a few minutes.';
      const loadHeartbeat = async () => {
        try {
          // /api/health answers 503 with a JSON body when the DB or Valkey is
          // down; that is a degraded node, not an unreachable one.
          const data = await request('/api/health').then((response) => response.ok || response.status === 503 ? response.json() : Promise.reject(new Error('health')));
          if (disposed || !heartbeatEl) return;
          if (data.status !== 'ok' || data.db !== 'ok') {
            heartbeatEl.innerHTML = `<span class="demo-status-dot demo-status-dot-offline"></span> Node degraded &nbsp;·&nbsp; DB: ${esc(data.db || 'unknown')}`;
            heartbeatEl.className = 'demo-heartbeat demo-heartbeat-offline';
            return;
          }
          heartbeatEl.innerHTML = `<span class="demo-status-dot demo-status-dot-live"></span>Node online &nbsp;·&nbsp; DB: ${esc(data.db)} &nbsp;·&nbsp; Uptime: ${Math.round(Number(data.uptime) / 3600)}h`;
          heartbeatEl.className = 'demo-heartbeat demo-heartbeat-live';
        } catch (error) {
          if (disposed || error.name === 'AbortError' || !heartbeatEl) return;
          if (error.name === 'RateLimitError') {
            heartbeatEl.innerHTML = `<span class="demo-status-dot demo-status-dot-offline"></span> ${RATE_LIMITED}`;
          } else {
            heartbeatEl.innerHTML = '<span class="demo-status-dot demo-status-dot-offline"></span> Backend unreachable';
          }
          heartbeatEl.className = 'demo-heartbeat demo-heartbeat-offline';
        }
      };
      // The first column names the row; every column is [heading, cell].
      const LISTS = {
        materials: { label: 'Materials', path: '/api/v1/material', element: materialsEl, columns: [['Material', (item) => esc(category(item.category))], ['Amount', amount], ['Quality (0 to 1)', (item) => quality(item.quality)], ['City', (item) => esc(item.origin_city || '—')], ['Available', period], ['ID', id]] },
        offers: { label: 'Offers', path: '/api/v1/offer', element: offersEl, columns: [['Material or product', subject], ['Amount', amount], ['Route', route], ['Status', (item) => statusBadge(item.status, isPast(item))], ['Until', (item) => `${fmtDate(item.available_until)}${isPast(item) ? ' <span class="demo-unit">(past)</span>' : ''}`], ['ID', id]] },
        matches: { label: 'Matches', path: '/api/v1/match', element: matchesEl, columns: [['Material or product', subject], ['Route', route], ['Status', (item) => statusBadge(item.status)], ['Matched', (item) => fmtDate(item.matched_at)], ['ID', id]] },
        transfers: { label: 'Transfers', path: '/api/v1/transfer', element: transfersEl, columns: [['Material or product', subject], ['Status', (item) => statusBadge(item.status)], ['Handoff', (item) => fmtDate(item.handoff_at)], ['Received', (item) => fmtDate(item.received_at)], ['ID', id]] },
      };
      const loaded = {};
      const limited = new Set();
      // List routes return 20 records by default and at most 100, so ask for
      // the maximum; the numbers read "100+" when the page is full.
      const fetchList = async (type) => {
        const response = await request(`${LISTS[type].path}?limit=${LIST_LIMIT}`);
        const data = response.ok ? await response.json() : null;
        if (!Array.isArray(data)) throw new Error(type);
        return data;
      };
      const showCount = (type) => {
        const data = loaded[type];
        const count = data ? `${data.length}${data.length >= LIST_LIMIT ? '+' : ''}` : '';
        const stat = root.querySelector(`[data-demo-count="${type}"]`);
        const tab = root.querySelector(`[data-demo-tab-count="${type}"]`);
        if (stat) stat.textContent = count || '—';
        if (tab) tab.textContent = count;
        if (statsNote) { statsNote.textContent = limited.size ? RATE_LIMITED : ''; statsNote.hidden = !limited.size; }
      };
      const countLine = (total, full, place) => {
        if (total > SHOWN_ROWS) return `The ${SHOWN_ROWS} newest of ${total}${full ? ' or more' : ''}${place}.`;
        if (full) return `${total}${place} among the ${LIST_LIMIT} newest.`;
        return total === 1 ? `The only record${place}.` : `All ${total} records${place}.`;
      };
      const emptyText = (type, full, place) => {
        if (place) return `No sample materials${place} ${full ? `among the ${LIST_LIMIT} newest` : 'at the moment'}.`;
        if (type === 'materials' || type === 'offers') return `No ${type} on this node right now.`;
        return `No ${type} yet. They appear when a lab run has made some. See a <a href="/library/examples/product-offer-flow/">published example</a> or <a href="/docs/lab-demo/">run the lab demo yourself</a>.`;
      };
      const renderList = (type) => {
        const { label, element, columns } = LISTS[type];
        const data = loaded[type];
        if (disposed || !element || !data) return;
        const city = type === 'materials' && currentFilter !== 'all' ? currentFilter : '';
        const place = city ? ` from ${sentence(city)}` : '';
        const full = data.length >= LIST_LIMIT;
        const found = city ? data.filter((item) => (item.origin_city || item.current_city || '').toLowerCase().includes(city)) : data;
        if (!found.length) { notice(element, emptyText(type, full, place)); return; }
        const shown = found.slice(0, SHOWN_ROWS);
        const open = type === 'offers' ? shown.filter((item) => item.status === 'open') : [];
        const past = open.length && open.every(isPast) ? '<p class="notice">These sample offers have passed their end date.</p>' : '';
        const caption = `${label}${place}`;
        const cells = (item) => columns.map(([heading, cell], index) => index ? `<td data-label="${heading}">${cell(item)}</td>` : `<th scope="row" class="wil-rowhead">${cell(item)}</th>`).join('');
        element.innerHTML = `${past}<section class="demo-table-wrap" tabindex="0" aria-label="${caption}"><table class="demo-table demo-table--stack"><caption class="visually-hidden">${caption}</caption><thead><tr>${columns.map(([heading]) => `<th scope="col">${heading}</th>`).join('')}</tr></thead><tbody>${shown.map((item) => `<tr>${cells(item)}</tr>`).join('')}</tbody></table></section><p class="text-soft">${countLine(found.length, full, place)}</p>`;
      };
      const renderListError = (type, error) => {
        if (disposed || error.name === 'AbortError') return;
        delete loaded[type];
        if (error.name === 'RateLimitError') { limited.add(type); notice(LISTS[type].element, RATE_LIMITED); }
        else { limited.delete(type); notice(LISTS[type].element, `${LISTS[type].label} unavailable. <button type="button" class="button secondary" data-demo-retry="${type}">Try again</button>`, 'notice notice-error'); }
        showCount(type);
      };
      // One request per list feeds its table and its numbers; a list that fails leaves the others alone.
      const loadList = (type) => fetchList(type).then((data) => { if (disposed) return; loaded[type] = data; limited.delete(type); renderList(type); showCount(type); }).catch((error) => renderListError(type, error));
      const loadAll = () => { loadHeartbeat(); for (const type of Object.keys(LISTS)) loadList(type); };
      const appendEntry = (data) => {
        if (disposed || !streamEl) return;
        const entry = document.createElement('div'); entry.className = 'demo-stream-entry';
        entry.innerHTML = `<span class="demo-stream-time">${new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span><span class="demo-stream-event">${esc(data.event || 'event')}</span>${data.entity_id ? `<span class="demo-stream-id">${esc(data.entity_id)}</span>` : ''}`;
        streamEl.insertBefore(entry, streamEl.firstChild);
        const entries = streamEl.querySelectorAll('.demo-stream-entry'); if (entries.length > 60) entries[entries.length - 1].remove();
      };
      const connectStream = () => {
        if (!streamEl) return;
        const setStreamStatus = (online, text) => {
          const dot = root.querySelector('.demo-stream-dot');
          if (!dot) return;
          dot.classList.toggle('demo-stream-dot-live', online);
          dot.classList.toggle('demo-stream-dot-offline', !online);
          dot.classList.toggle('demo-stream-dot-error', !online);
          const label = dot.querySelector('[data-demo-stream-status-text]');
          if (label && label.textContent !== text) label.textContent = text;
        };
        if (!('EventSource' in window)) { setStreamStatus(false, 'Not connected. This browser cannot open the stream.'); return; }
        stream = new EventSource(`${apiBase}/api/v1/stream`);
        // The backend sends unnamed SSE messages whose JSON carries the event
        // type ({ type: 'offer.created', entity_id, ... }), so dispatch on that.
        const panelLists = { 'material.created': 'materials', 'material.status_updated': 'materials', 'offer.created': 'offers', 'match.created': 'matches', 'transfer.created': 'transfers' };
        stream.onmessage = (event) => { try { const data = JSON.parse(event.data); const type = data.type || data.event_type; if (!type) return; appendEntry({ event: type, entity_id: data.entity_id || data.id }); if (panelLists[type]) loadList(panelLists[type]); } catch {} };
        stream.onerror = () => {
          setStreamStatus(false, 'Not connected. Trying again.');
          // After a non-200 answer EventSource gives up (readyState 2, CLOSED).
          if (stream.readyState === 2 && !disposed && !retryTimer) {
            retryTimer = setTimeout(() => { retryTimer = null; connectStream(); }, retryDelay);
            retryDelay = Math.min(retryDelay * 2, 60000);
          }
        };
        stream.onopen = () => {
          setStreamStatus(true, 'Connected. Waiting for the next lab event.');
          retryDelay = 5000;
          // Events sent while disconnected are not replayed, so load again.
          if (openedBefore) loadAll();
          openedBefore = true;
        };
      };
      const activateTab = (target, focus) => {
        const index = tabBtns.findIndex((button) => button.dataset.demoTab === target); if (index < 0) return;
        tabBtns.forEach((button, buttonIndex) => { const selected = index === buttonIndex; button.classList.toggle('active', selected); button.setAttribute('aria-selected', String(selected)); button.tabIndex = selected ? 0 : -1; });
        root.querySelectorAll('[data-panel]').forEach((panel) => { panel.hidden = panel.dataset.panel !== target; });
        if (focus) tabBtns[index].focus();
      };
      tabBtns.forEach((button) => { on(button, 'click', () => activateTab(button.dataset.demoTab)); });
      tabBtns.forEach((button, index) => { on(button, 'keydown', (event) => { const delta = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 0; if (delta) { event.preventDefault(); activateTab(tabBtns[(index + delta + tabBtns.length) % tabBtns.length].dataset.demoTab, true); } else if (event.key === 'Home') { event.preventDefault(); activateTab(tabBtns[0].dataset.demoTab, true); } else if (event.key === 'End') { event.preventDefault(); activateTab(tabBtns.at(-1).dataset.demoTab, true); } }); });
      filterBtns.forEach((button) => { on(button, 'click', () => { currentFilter = button.dataset.demoFilter; filterBtns.forEach((item) => { const selected = item === button; item.classList.toggle('active', selected); item.setAttribute('aria-pressed', String(selected)); }); renderList('materials'); }); });
      on(root, 'click', (event) => { const type = event.target.closest?.('[data-demo-retry]')?.dataset.demoRetry; if (type) { root.querySelector(`[data-panel="${type}"]`)?.focus(); notice(LISTS[type].element, `Loading ${type}…`); loadList(type); } });
      loadAll(); connectStream(); if (tabBtns[0]) activateTab(tabBtns[0].dataset.demoTab);
      refreshTimer = setInterval(loadAll, REFRESH_INTERVAL_MS);
      root.dataset.demoReady = 'true';
      activeCleanup = () => { disposed = true; root.removeAttribute('data-demo-ready'); controller.abort(); if (refreshTimer) clearInterval(refreshTimer); if (retryTimer) clearTimeout(retryTimer); stream?.close(); for (const remove of listeners.splice(0)) remove(); activeCleanup = () => {}; };
    },
    cleanup() { activeCleanup(); },
  };
})();
