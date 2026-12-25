// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

(() => {
  const NAME = 'interest';
  window.LOCALLOOP_FEATURES = window.LOCALLOOP_FEATURES || {};
  const features = window.LOCALLOOP_FEATURES;
  const featureToken = document.currentScript?.dataset.localLoopFeatureToken || null;
  window.__LOCALLOOP_FEATURE_TOKENS = window.__LOCALLOOP_FEATURE_TOKENS || {};
  const featureTokens = window.__LOCALLOOP_FEATURE_TOKENS;
  if (featureTokens[NAME] !== featureToken) return;
  let activeCleanup = () => {};

  const FIELD_ERRORS = {
    name: 'Please enter your name (at least 2 characters).',
    email: 'Please check the email address.',
    website: 'Please check the website address.',
  };
  // Only where the label on the page differs from the name of the field.
  const FIELD_LABELS = { message: 'your message' };
  const FORM_UNAVAILABLE = 'The form cannot be sent at the moment. You can write to dev@mycel-ai.de instead.';
  const ONLINE = 'Lab node online. This list updates by itself.';
  const COUNT_FROM = 400;

  features[NAME] = {
    __localLoopToken: featureToken,
    init() {
      activeCleanup();
      const form = document.querySelector('[data-interest-form]');
      const listEl = document.querySelector('[data-interest-list]');
      const statusEl = document.querySelector('[data-interest-status]');
      const apiStatusEl = document.querySelector('[data-api-status]');
      const doneEl = document.querySelector('[data-interest-done]');
      const countEl = document.querySelector('[data-message-count]');
      if (!form && !listEl && !apiStatusEl) return;
      const config = window.LOCALLOOP_CONFIG || {};
      const apiBase = config.apiBase || 'https://loop.urbnia.com';
      const controller = new AbortController();
      const REQUEST_TIMEOUT_MS = 10000;
      const STATUS_RETRY_MS = 30000;
      const withTimeout = () => AbortSignal.any([controller.signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]);
      const listeners = [];
      let stream = null; let retryTimer = null; let statusTimer = null; let disposed = false; let openedBefore = false; let offline = false;
      const on = (node, event, listener) => { node?.addEventListener(event, listener); if (node) listeners.push(() => node.removeEventListener(event, listener)); };
      const esc = (value) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      const formatDate = (value) => {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return '';
        return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
      };
      const setStatus = (message, error) => {
        if (!statusEl || disposed) return;
        statusEl.textContent = message;
        statusEl.classList.remove('notice-success', 'notice-error');
        if (error === true) statusEl.classList.add('notice-error');
        else if (error === false) statusEl.classList.add('notice-success');
      };
      const field = (name) => form?.elements.namedItem(name);
      const describe = (input, ids) => {
        const present = ids.filter((id) => document.getElementById(id));
        if (present.length) input.setAttribute('aria-describedby', present.join(' '));
        else input.removeAttribute('aria-describedby');
      };
      const clearFieldError = (input) => {
        if (!input.hasAttribute('aria-invalid')) return;
        document.getElementById(`${input.id}-error`)?.remove();
        input.removeAttribute('aria-invalid');
        describe(input, [`${input.id}-help`]);
      };
      const showFieldErrors = (names) => {
        const inputs = [...form.elements].filter((input) => input.id && names.includes(input.name));
        for (const input of inputs) {
          clearFieldError(input);
          const message = document.createElement('p');
          message.className = 'field-error';
          message.id = `${input.id}-error`;
          message.textContent = FIELD_ERRORS[input.name] || 'Please check this field.';
          input.closest('.field').append(message);
          input.setAttribute('aria-invalid', 'true');
          describe(input, [`${input.id}-help`, message.id]);
        }
        setStatus(`Please check these fields: ${names.map((name) => FIELD_LABELS[name] || name).join(', ')}.`, true);
        inputs[0]?.focus();
      };
      const completeWebsite = () => {
        const input = field('website');
        const value = input?.value.trim();
        if (/^[\p{L}\d-]+(\.[\p{L}\d-]+)+(:\d+)?([/?#]|$)/u.test(value ?? '')) input.value = `https://${value}`;
      };
      // An address with an @ before the host is an email in the wrong field: it could end up in the public list.
      const isWebsite = (value) => !value || (/^https?:\/\/[^/]/i.test(value) && URL.canParse(value) && !new URL(value).username);
      const invalidFields = () => [...form.elements]
        .filter((input) => input.name && (!input.validity.valid || (input.name === 'name' && input.value.trim().length < 2) || (input.name === 'website' && !isWebsite(input.value.trim()))))
        .map((input) => input.name);
      // What depends on other fields: the counter of the message and the box for the email.
      const refreshForm = () => {
        const length = field('message')?.value.length ?? 0;
        if (countEl) {
          countEl.hidden = length < COUNT_FROM;
          countEl.textContent = `${length} of 500`;
        }
        const shareEmail = field('shareEmail');
        if (!shareEmail) return;
        shareEmail.disabled = !field('consentPublic').checked || !field('email').value.trim();
        if (shareEmail.disabled) shareEmail.checked = false;
      };
      const showDone = (message, hasEmail) => {
        form.reset();
        refreshForm();
        // A page from the cache may be older than this script.
        if (!doneEl) {
          setStatus(message, false);
          return;
        }
        setStatus('', null);
        doneEl.querySelector('[data-interest-result]').textContent = message;
        doneEl.querySelector('[data-interest-no-email]').hidden = hasEmail;
        form.hidden = true;
        doneEl.hidden = false;
        doneEl.focus();
      };
      const renderEntries = (entries, notice = '') => {
        if (!listEl || disposed) return;
        listEl.innerHTML = `${notice ? `<div class="notice">${notice}</div>` : ''}${entries.map((entry) => {
          const facts = [
            [entry.role, entry.organization].filter(Boolean).join(', '),
            [entry.city, entry.country].filter(Boolean).join(', '),
            entry.created_at ? formatDate(entry.created_at) : '',
            entry.website ? `Website: ${entry.website}` : '',
            entry.email ? `Email: ${entry.email}` : '',
          ].filter(Boolean).map((fact) => `<li>${esc(fact)}</li>`).join('');
          return `<div class="interest-card"><h3>${esc(entry.name || 'Anonymous')}</h3>${facts ? `<ul>${facts}</ul>` : ''}${entry.message ? `<p>${esc(entry.message)}</p>` : ''}</div>`;
        }).join('')}`;
      };
      // The invented entries of the demo data are not shown: the list is for real senders.
      const loadList = () => fetch(`${apiBase}/api/interest`, { signal: withTimeout() })
        .then((response) => response.ok ? response.json() : Promise.reject(new Error('interest')))
        .then((data) => {
          const entries = (data.results ?? []).filter((entry) => !entry.is_demo);
          renderEntries(entries, entries.length ? '' : 'No public expressions of interest yet.');
        })
        .catch((error) => { if (error.name !== 'AbortError') renderEntries([], 'Public list unavailable right now — please try again later.'); });
      const setApiStatus = (message, online) => {
        if (disposed) return;
        offline = online === false;
        if (apiStatusEl) {
          apiStatusEl.textContent = message;
          apiStatusEl.classList.toggle('notice-success', online === true);
        }
        clearTimeout(statusTimer);
        if (offline) {
          setStatus(FORM_UNAVAILABLE, true);
          statusTimer = setTimeout(updateStatus, STATUS_RETRY_MS);
        }
        else if (online && statusEl?.textContent === FORM_UNAVAILABLE) setStatus('', null);
      };
      const updateStatus = () => {
        if (!offline) setApiStatus('Checking the lab node…');
        fetch(`${apiBase}/api/metrics`, { signal: withTimeout() })
          // 429 is an answer: the node is there, only this connection asked too often.
          .then((response) => response.status === 429 ? {} : response.ok ? response.json() : Promise.reject(new Error('status')))
          .then(() => setApiStatus(ONLINE, true))
          .catch((error) => { if (error.name !== 'AbortError') setApiStatus('Lab node unavailable. The public list and form will not work until it is back.', false); });
      };
      const disconnect = () => { stream?.close(); stream = null; if (retryTimer) clearTimeout(retryTimer); retryTimer = null; clearTimeout(statusTimer); };
      const connect = () => { if (disposed || !listEl || !('EventSource' in window) || stream) return; stream = new EventSource(`${apiBase}/api/interest/stream`); stream.onmessage = loadList; stream.onopen = () => { if (openedBefore || offline) loadList(); if (offline) updateStatus(); openedBefore = true; }; stream.onerror = () => { stream?.close(); stream = null; if (!disposed && !retryTimer) retryTimer = setTimeout(() => { retryTimer = null; connect(); }, 5000); }; };
      on(form, 'input', (event) => {
        const corrected = event.target.hasAttribute('aria-invalid');
        clearFieldError(event.target);
        if (corrected && !form.querySelector('[aria-invalid]')) setStatus('', null);
        refreshForm();
      });
      on(field('website'), 'change', completeWebsite);
      on(doneEl?.querySelector('[data-interest-again]'), 'click', () => {
        doneEl.hidden = true;
        form.hidden = false;
        field('name').focus();
      });
      on(form, 'submit', async (event) => {
        event.preventDefault();
        completeWebsite();
        for (const input of form.elements) clearFieldError(input);
        const invalid = invalidFields();
        if (invalid.length) {
          showFieldErrors(invalid);
          return;
        }
        const button = form.querySelector('button[type="submit"]');
        const idleLabel = button?.textContent?.trim() || 'Submit interest';
        if (button) {
          button.disabled = true;
          button.classList.add('is-busy');
          button.setAttribute('aria-busy', 'true');
          button.textContent = 'Submitting…';
        }
        setStatus('Submitting…', null);
        const data = new FormData(form);
        const payload = {};
        for (const key of ['name', 'organization', 'role', 'country', 'city', 'website', 'email', 'message', 'honey']) {
          const value = data.get(key)?.toString().trim();
          if (value) payload[key] = value;
        }
        payload.shareEmail = data.get('shareEmail') === 'on';
        payload.consentPublic = data.get('consentPublic') === 'on';
        try {
          const response = await fetch(`${apiBase}/api/interest`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: withTimeout(),
          });
          if (!response.ok) {
            // Retrying cannot fix a rejected field, and a rate-limited client
            // has to wait, so say which case this is instead of "try again".
            if (response.status === 400) {
              const body = await response.json().catch(() => null);
              const fields = Object.keys(body?.error?.details?.validation?.fieldErrors ?? {});
              if (fields.length) showFieldErrors(fields);
              else setStatus('Please check the form fields and submit again.', true);
              return;
            }
            if (response.status === 429) {
              const seconds = Number(response.headers.get('Retry-After'));
              const minutes = Math.ceil(seconds / 60);
              const wait = Number.isFinite(seconds) && seconds > 0 ? `about ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}` : 'a few minutes';
              setStatus(`Too many submissions from your connection. Please wait ${wait} before trying again.`, true);
              return;
            }
            throw new Error('submit');
          }
          showDone(payload.consentPublic
            ? 'Submission received and listed publicly. To have it removed, email dev@mycel-ai.de.'
            : 'Submission received. It is not listed publicly.', Boolean(payload.email));
          if (offline) setApiStatus(ONLINE, true);
          loadList();
        } catch (error) {
          // A timeout does not mean the POST failed: it may still have been
          // stored, so don't invite a duplicate resubmission.
          if (error.name === 'TimeoutError') setStatus('The server did not answer in time. Your submission may still have been received. A private entry never appears in the list, so please email dev@mycel-ai.de before you submit it again.', true);
          else if (error.name !== 'AbortError') setStatus('We could not submit your interest. Please try again later.', true);
        } finally {
          if (!disposed && button) {
            button.disabled = false;
            button.classList.remove('is-busy');
            button.removeAttribute('aria-busy');
            button.textContent = idleLabel;
            // A disabled button loses the focus; give it back after an error.
            if (!form.hidden && document.activeElement === document.body) button.focus();
          }
        }
      });
      const submitButton = form?.querySelector('button[type="submit"]');
      if (submitButton) submitButton.disabled = false;
      if (form) {
        // The errors stand at their fields instead of in the bubbles of the browser.
        form.noValidate = true;
        refreshForm();
      }
      updateStatus(); if (listEl) { loadList(); connect(); }
      activeCleanup = () => { disposed = true; controller.abort(); disconnect(); for (const remove of listeners.splice(0)) remove(); activeCleanup = () => {}; };
    },
    cleanup() { activeCleanup(); },
  };
})();
