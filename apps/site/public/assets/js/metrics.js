// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

(() => {
  const NAME = 'metrics';
  window.LOCALLOOP_FEATURES = window.LOCALLOOP_FEATURES || {};
  const features = window.LOCALLOOP_FEATURES;
  const featureToken = document.currentScript?.dataset.localLoopFeatureToken || null;
  window.__LOCALLOOP_FEATURE_TOKENS = window.__LOCALLOOP_FEATURE_TOKENS || {};
  const featureTokens = window.__LOCALLOOP_FEATURE_TOKENS;
  if (featureTokens[NAME] !== featureToken) return;
  let activeCleanup = () => {};

  features[NAME] = {
    __localLoopToken: featureToken,
    init() {
      activeCleanup();
      const config = window.LOCALLOOP_CONFIG || {};
      const apiBase = config.apiBase || 'https://loop.urbnia.com';
      const panel = document.querySelector('[data-metrics-panel]');
      if (!panel) return;
      const controller = new AbortController();
      const REQUEST_TIMEOUT_MS = 10000;
      let disposed = false;

      const escapeHtml = (value) => String(value ?? '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      const groups = [
        ['Records', {
          loop_material_created: 'Materials registered',
          loop_product_created: 'Products registered',
          loop_material_status_updated: 'Status changes',
          loop_offer_created: 'Offers',
          loop_match_created: 'Matches',
          loop_transfer_created: 'Transfers',
          loop_transaction_created: 'Transactions created',
          loop_transaction_updated: 'Transactions updated',
        }],
        ['Events', { loop_event_emitted: 'Lab events sent', loop_event_relayed: 'Lab events relayed' }],
        ['Other nodes', {
          federation_handshake: 'Handshakes',
          federation_announcement_received: 'Announcements received',
          federation_offer_received: 'Offers received from other nodes',
        }],
        ['Queue', { queue_job_failed: 'Failed queue jobs' }],
      ];
      const known = new Set(groups.flatMap(([, labels]) => Object.keys(labels)));
      const duration = (seconds) => {
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        if (hours >= 48) return `${Math.floor(hours / 24)} days ${hours % 24} h`;
        if (hours) return `${hours} h ${minutes % 60} min`;
        return minutes ? `${minutes} min` : 'less than a minute';
      };
      const group = (title, counters) => {
        if (counters.length === 0) return '';
        const cards = counters.map(([label, value]) => `<div class="metric-card"><div class="metric-label">${escapeHtml(label)}</div><div class="metric-value">${escapeHtml(value)}</div></div>`).join('');
        return `<div class="metrics-group"><h3>${title}</h3><div class="metrics-grid">${cards}</div></div>`;
      };
      const render = (payload, notice) => {
        if (disposed) return;
        if (!payload) { panel.innerHTML = `<div class="notice">${escapeHtml(notice || 'Metrics unavailable.')}</div>`; return; }
        const metrics = payload.metrics || {};
        const values = Object.values(metrics);
        const counters = groups.map(([title, labels]) => group(title, Object.entries(labels).filter(([key]) => key in metrics).map(([key, label]) => [label, metrics[key]])));
        counters.push(group('Other', Object.entries(metrics).filter(([key]) => !known.has(key)).map(([key, value]) => [key.replace(/_/g, ' '), value])));
        const started = escapeHtml(new Date(payload.startedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }));
        const uptime = duration(Number(payload.uptimeSeconds) || 0);
        const remark = notice
          || (values.length === 0 && 'No metrics yet.')
          || (values.every((value) => Number(value) === 0) && 'No activity since the lab node started. Counters begin at zero after every restart.');
        panel.innerHTML = `${remark ? `<div class="notice">${escapeHtml(remark)}</div>` : ''}<div class="metrics-meta"><span>Started: ${started}</span><span>Uptime: ${uptime}</span></div>${counters.join('')}`;
      };
      fetch(`${apiBase}/api/metrics`, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]) })
        .then((response) => response.ok ? response.json() : Promise.reject(new Error('metrics')))
        .then((data) => render(data))
        .catch((error) => { if (error.name !== 'AbortError') render(null, 'Metrics unavailable — connect the lab API to view live counts.'); });
      activeCleanup = () => { disposed = true; controller.abort(); activeCleanup = () => {}; };
    },
    cleanup() { activeCleanup(); },
  };
})();
