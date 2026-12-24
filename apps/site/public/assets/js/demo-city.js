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
      const statsEl = root.querySelector('[data-demo-stats]');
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
      const notice = (element, message) => { if (!disposed && element) element.innerHTML = `<div class="notice">${message}</div>`; };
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
      const statusBadge = (status) => `<span class="demo-status demo-status-${['open', 'proposed', 'accepted', 'completed', 'scheduled', 'cancelled', 'rejected'].includes(status) ? status : 'unknown'}">${esc(status || 'unknown')}</span>`;
      const rows = (data, type) => {
        if (type === 'materials') return data.slice(0, SHOWN_ROWS).map((item) => `<tr><td class="demo-id">${esc(item.id)}</td><td>${esc((item.category || '—').replace(/-/g, ' '))}</td><td>${esc(item.quantity_value)} <span class="demo-unit">${esc(item.quantity_unit)}</span></td><td>${esc(item.origin_city || '—')}</td><td>${fmtDate(item.created_at)}</td></tr>`).join('');
        if (type === 'offers') return data.slice(0, SHOWN_ROWS).map((item) => `<tr><td class="demo-id">${esc(item.id)}</td><td class="demo-id">${esc(item.material_id || item.product_id || '—')}</td><td>${esc(item.from_city || '—')} &rarr; ${esc(item.to_city || '—')}</td><td>${esc(item.quantity_value || '—')} <span class="demo-unit">${esc(item.quantity_unit)}</span></td><td>${statusBadge(item.status)}</td><td>${fmtDate(item.available_until)}${Date.parse(item.available_until) < Date.now() ? ' <span class="demo-unit">(past)</span>' : ''}</td></tr>`).join('');
        if (type === 'matches') return data.slice(0, SHOWN_ROWS).map((item) => `<tr><td class="demo-id">${esc(item.id)}</td><td class="demo-id">${esc(item.material_id || item.product_id || '—')}</td><td>${esc(item.from_city || '—')} &rarr; ${esc(item.to_city || '—')}</td><td>${statusBadge(item.status)}</td><td>${fmtDate(item.matched_at)}</td></tr>`).join('');
        return data.slice(0, SHOWN_ROWS).map((item) => `<tr><td class="demo-id">${esc(item.id)}</td><td class="demo-id">${esc(item.material_id || item.product_id || '—')}</td><td>${statusBadge(item.status)}</td><td>${fmtDate(item.handoff_at)}</td><td>${fmtDate(item.received_at)}</td></tr>`).join('');
      };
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
      const LISTS = {
        materials: { label: 'Materials', path: '/api/v1/material', element: materialsEl, headings: ['Material ID', 'Category', 'Quantity', 'City', 'Registered'] },
        offers: { label: 'Offers', path: '/api/v1/offer', element: offersEl, headings: ['Offer ID', 'Material / product', 'Route', 'Quantity', 'Status', 'Until'] },
        matches: { label: 'Matches', path: '/api/v1/match', element: matchesEl, headings: ['Match ID', 'Material / product', 'Route', 'Status', 'Matched'] },
        transfers: { label: 'Transfers', path: '/api/v1/transfer', element: transfersEl, headings: ['Transfer ID', 'Material / product', 'Status', 'Handoff', 'Received'] },
      };
      // List routes return 20 records by default and at most 100, so ask for
      // the maximum; the stat cards show "100+" when the page is full.
      const fetchList = async (type) => {
        const response = await request(`${LISTS[type].path}?limit=${LIST_LIMIT}`);
        const data = response.ok ? await response.json() : null;
        if (!Array.isArray(data)) throw new Error(type);
        return data;
      };
      const renderList = (type, data) => {
        const { element, headings } = LISTS[type];
        if (disposed || !element) return;
        const filtered = type === 'materials' && currentFilter !== 'all' ? data.filter((item) => ((item.origin_city || item.current_city || '').toLowerCase()).includes(currentFilter)) : data;
        if (!filtered.length) { notice(element, `No ${type} on this node right now.`); return; }
        element.innerHTML = `<div class="demo-table-wrap"><table class="demo-table"><thead><tr>${headings.map((heading) => `<th>${heading}</th>`).join('')}</tr></thead><tbody>${rows(filtered, type)}</tbody></table></div>`;
      };
      const renderListError = (type, error) => {
        if (error.name === 'AbortError') return;
        notice(LISTS[type].element, error.name === 'RateLimitError' ? RATE_LIMITED : `${LISTS[type].label} unavailable.`);
      };
      const loadList = (type) => fetchList(type).then((data) => renderList(type, data)).catch((error) => renderListError(type, error));
      // One request per list feeds both its table and its stat card.
      const loadAll = async () => {
        loadHeartbeat();
        const types = Object.keys(LISTS);
        const results = await Promise.allSettled(types.map(fetchList));
        results.forEach((result, index) => {
          if (result.status === 'fulfilled') renderList(types[index], result.value);
          else renderListError(types[index], result.reason);
        });
        const errors = results.filter((result) => result.status === 'rejected').map((result) => result.reason.name);
        if (disposed || !statsEl || errors.includes('AbortError')) return;
        if (errors.length) { notice(statsEl, errors.includes('RateLimitError') ? RATE_LIMITED : 'Stats unavailable.'); return; }
        statsEl.innerHTML = results.map(({ value }, index) => `<div class="demo-stat-card"><span class="demo-stat-value">${value.length >= LIST_LIMIT ? `${LIST_LIMIT}+` : value.length}</span><span class="demo-stat-label">${LISTS[types[index]].label}</span></div>`).join('');
      };
      const appendEntry = (data) => {
        if (disposed || !streamEl) return;
        streamEl.querySelector('.demo-stream-idle')?.remove();
        const entry = document.createElement('div'); entry.className = 'demo-stream-entry';
        entry.innerHTML = `<span class="demo-stream-time">${new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span><span class="demo-stream-event">${esc(data.event || 'event')}</span>${data.entity_id ? `<span class="demo-stream-id">${esc(data.entity_id)}</span>` : ''}`;
        streamEl.insertBefore(entry, streamEl.firstChild);
        const entries = streamEl.querySelectorAll('.demo-stream-entry'); if (entries.length > 60) entries[entries.length - 1].remove();
      };
      const connectStream = () => {
        if (!streamEl) return;
        const setStreamStatus = (online) => {
          const dot = root.querySelector('.demo-stream-dot');
          if (!dot) return;
          dot.classList.toggle('demo-stream-dot-live', online);
          dot.classList.toggle('demo-stream-dot-offline', !online);
          const label = dot.querySelector('[data-demo-stream-status-text]');
          if (label) label.textContent = online ? 'Live' : 'Offline';
        };
        if (!('EventSource' in window)) { setStreamStatus(false); return; }
        stream = new EventSource(`${apiBase}/api/v1/stream`);
        // The backend sends unnamed SSE messages whose JSON carries the event
        // type ({ type: 'offer.created', entity_id, ... }), so dispatch on that.
        const panelLists = { 'material.created': 'materials', 'material.status_updated': 'materials', 'offer.created': 'offers', 'match.created': 'matches', 'transfer.created': 'transfers' };
        stream.onmessage = (event) => { try { const data = JSON.parse(event.data); const type = data.type || data.event_type; if (!type) return; appendEntry({ event: type, entity_id: data.entity_id || data.id }); if (panelLists[type]) loadList(panelLists[type]); } catch {} };
        stream.onerror = () => {
          setStreamStatus(false);
          // After a non-200 answer EventSource gives up (readyState 2, CLOSED).
          if (stream.readyState === 2 && !disposed && !retryTimer) {
            retryTimer = setTimeout(() => { retryTimer = null; connectStream(); }, retryDelay);
            retryDelay = Math.min(retryDelay * 2, 60000);
          }
        };
        stream.onopen = () => {
          setStreamStatus(true);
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
      filterBtns.forEach((button) => { on(button, 'click', () => { currentFilter = button.dataset.demoFilter; filterBtns.forEach((item) => { const selected = item === button; item.classList.toggle('active', selected); item.setAttribute('aria-pressed', String(selected)); }); loadList('materials'); }); });
      loadAll(); connectStream(); if (tabBtns[0]) activateTab(tabBtns[0].dataset.demoTab);
      refreshTimer = setInterval(loadAll, REFRESH_INTERVAL_MS);
      root.dataset.demoReady = 'true';
      activeCleanup = () => { disposed = true; root.removeAttribute('data-demo-ready'); controller.abort(); if (refreshTimer) clearInterval(refreshTimer); if (retryTimer) clearTimeout(retryTimer); stream?.close(); for (const remove of listeners.splice(0)) remove(); activeCleanup = () => {}; };
    },
    cleanup() { activeCleanup(); },
  };
})();
