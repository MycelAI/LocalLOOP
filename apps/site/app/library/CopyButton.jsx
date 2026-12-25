// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

'use client';

import { useEffect, useRef, useState } from 'react';

/** Copies the text of the element with the id `target`. Only there when the browser can do it. */
export default function CopyButton({ target }) {
  const [available, setAvailable] = useState(false);
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);

  useEffect(() => {
    setAvailable(Boolean(navigator.clipboard));
    return () => clearTimeout(timer.current);
  }, []);

  if (!available) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(document.getElementById(target).textContent.trim());
    } catch {
      return;
    }
    clearTimeout(timer.current);
    setCopied(true);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <button className="button secondary" onClick={copy} type="button">{copied ? 'Copied' : 'Copy'}</button>
      <span className="visually-hidden" role="status">{copied ? 'Copied' : ''}</span>
    </>
  );
}
