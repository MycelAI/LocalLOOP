// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

/** The end of every page and a small map of the site; the menu link leads here where scripts are off. */
export function SiteFooter() {
  return (
    <footer className="site-footer" id="site-map">
      <div className="footer-container">
        <div className="footer-brand">
          <p className="footer-name">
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
          </p>
          <p>A draft protocol for sharing surplus material. Lab demo only.</p>
        </div>
        <nav className="footer-map" aria-label="Footer">
          <div>
            <p className="footer-group">Start</p>
            <ul>
              <li><a href="/protocol/what-is-loop/">What is LOOP?</a></li>
              <li><a href="/platform/">Platform</a></li>
              <li><a href="/platform/demo-city/">DEMO City</a></li>
              <li><a href="/platform/scenarios/">Scenarios</a></li>
              <li><a href="/docs/faq/">FAQ</a></li>
              <li><a href="/interest/">Express interest</a></li>
            </ul>
          </div>
          <div>
            <p className="footer-group">Build</p>
            <ul>
              <li><a href="/protocol/">Protocol</a></li>
              <li><a href="/protocol/spec/">Specification</a></li>
              <li><a href="/library/">Library</a></li>
              <li><a href="/docs/">Docs</a></li>
              <li><a href="/docs/lab-demo/">Lab demo</a></li>
              <li><a href="/docs/api/">API docs</a></li>
            </ul>
          </div>
          <div>
            <p className="footer-group">Project</p>
            <ul>
              <li><a href="/governance/">Governance</a></li>
              <li><a href="/governance/claims-policy/">Claims policy</a></li>
              <li><a href="/protocol/changelog/">Changelog</a></li>
              <li><a href="/contribute/">Contribute</a></li>
              <li>
                <a
                  href="https://github.com/MycelAI/LocalLOOP"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub
                </a>
              </li>
            </ul>
          </div>
        </nav>
        <div className="footer-legal">
          <p>
            © 2025–2026 Alphin Tom / Mycel UG (haftungsbeschränkt). Code MIT ·
            Specification CC BY-SA 4.0 · Brand assets reserved ·{' '}
            <a href="/docs/licenses/">Licences</a>
          </p>
          <ul>
            <li><a href="/privacy/">Privacy</a></li>
            <li><a href="/impressum/">Impressum</a></li>
            <li><a href="mailto:dev@mycel-ai.de">Contact</a></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
