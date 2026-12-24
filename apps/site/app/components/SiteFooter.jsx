// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-container">
        <div className="footer-brand">
          <img
            src="/assets/local-loop-logo-96.webp"
            alt=""
            className="footer-logo"
            width={22}
            height={22}
          />
          <span className="footer-wordmark">
            local<span className="footer-wordmark-accent">LOOP</span>
          </span>
          <span className="footer-tagline">
            Open draft protocol for circular material exchange
          </span>
        </div>
        <nav className="footer-links" aria-label="Footer">
          <a href="/protocol/">Protocol</a>
          <a href="/docs/">Documentation</a>
          <a href="/governance/">Governance</a>
          <a href="/privacy/">Privacy</a>
          <a href="/impressum/">Impressum</a>
          <a href="mailto:dev@mycel-ai.de">Contact</a>
          <a
            href="https://github.com/MycelAI/LocalLOOP"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
        </nav>
        <div className="footer-legal">
          © 2025–2026 Alphin Tom / Mycel UG (haftungsbeschränkt). Code MIT ·
          Specification CC BY-SA 4.0 · Brand assets reserved ·{' '}
          <a href="/docs/licenses/">Licences</a>
        </div>
      </div>
    </footer>
  );
}
