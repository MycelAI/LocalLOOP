// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import './home.css';
import { ScenarioChart } from './components/ScenarioChart';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { HeroStage } from './components/hero/HeroStage';
import { StepStill } from './components/hero/StepStill';
import { ExistsLists } from './components/marketing/ExistsLists';
import { PictureCards } from './components/marketing/PictureCards';
import { RecordExample } from './components/marketing/RecordExample';
import { createMetadata } from './config/metadata';
import { paths } from './data/paths';
import scenarioData from './data/scenarios.json';

export const metadata = createMetadata({
  title: 'One city’s leftovers, another city’s raw material',
  description: 'LOOP is a draft protocol: a shared format in which cities can describe surplus material, offer it to each other and record where it goes. Lab demo only.',
  path: '/',
  brandFirst: true,
});

// Eurostat ENV_WASELEEOS, Germany 2024, small IT and telecommunication
// equipment: 1,492 of 90,304 tonnes. Input of the scenario "it-equipment-reuse".
const REUSED = 1.7;

// One entry per chapter of the scene (hero/timeline.js).
const STEPS = [
  {
    title: 'Describe the batch and offer it',
    text: 'A brewery in Munich has 500 kg of spent grain left over. A MaterialDNA record says what it is, how much there is, how good it is and where it is. An offer then says how much of it is available and until when.',
    tag: 'In the lab demo', tone: 'live', href: '/platform/materialdna/', link: 'About MaterialDNA',
  },
  {
    title: 'Say what should stay close',
    text: 'For every kind of material, each city says how much it wants to keep it close, from 0 to 100 %. Here Munich says 40 % and Vienna 20 %. This is the LoopSignal.',
    tag: 'Read-only demo data', tone: 'soon', href: '/platform/loopsignal/', link: 'About LoopSignal',
  },
  {
    title: 'Compare what a bid really costs',
    text: 'Vienna bids 60 LC (LC is a draft unit of account). Both signals and 400 km of road are added on top, so its LoopCost is 104. Transfers inside one city pay no extra.',
    tag: 'Design only', tone: 'draft', href: '/platform/loopcost/', link: 'Try the LoopCost calculator',
  },
  {
    title: 'Match offer and buyer',
    text: 'The lowest LoopCost wins. Here it is a farm next door, with 50, so the grain stays close. Without the farm, Berlin would be next with 103. Both sides keep a record of the transfer. The lab demo runs the match and the transfer, not the cost comparison.',
    tag: 'Partly in the lab demo', tone: 'soon', href: '/docs/lab-demo/', link: 'Run it on your machine',
  },
  {
    title: 'Settle locally',
    text: 'The farm pays 50 LC. LoopCoin is a draft unit of account that a city could issue for such exchanges. It is an idea on paper: no money moves.',
    tag: 'Design only', tone: 'draft', href: '/platform/loopcoin/', link: 'About LoopCoin',
  },
];

/** A hundred tiles, one per tonne of a hundred; the coloured ones were prepared for reuse. */
function HundredTiles({ share }) {
  const [cols, w, h] = [20, 18, 15.6];
  const hex = (x, y) => `M${x + 9} ${y}l8 4.6v9.2l-8 4.6l-8 -4.6v-9.2z`;
  const tiles = Array.from({ length: 100 }, (_, i) => {
    const row = Math.floor(i / cols);
    return { i, x: (i % cols) * w + (row % 2) * (w / 2), y: row * h };
  });
  return (
    <svg aria-hidden="true" className="fact-tiles" viewBox={`0 0 ${cols * w + w / 2} ${5 * h + 4}`}>
      <defs>
        <linearGradient id="part-tile">
          <stop offset={share % 1} stopColor="var(--accent)" />
          <stop offset={share % 1} stopColor="var(--tile)" />
        </linearGradient>
      </defs>
      {tiles.map(({ i, x, y }) => (
        <path d={hex(x, y)} fill={i + 1 <= share ? 'var(--accent)' : i < share ? 'url(#part-tile)' : 'var(--tile)'} key={i} />
      ))}
    </svg>
  );
}

export default function HomePage() {
  return (
    <>
      <SiteHeader />

      <main className="home" id="main-content" tabIndex={-1}>
        <section className="story" data-story="live">
          <div className="hero-bg" aria-hidden="true"><div className="hero-gradient" /></div>
          <div className="hero-content">
            <div className="story-open">
              <p className="kicker">Draft protocol · Lab demo only</p>
              <h1 className="hero-title">One city’s leftovers, another city’s <span className="hero-title-accent">raw material</span></h1>
              <p className="hero-description">
                LOOP is a shared format for cities to describe surplus material, offer it to each
                other and record where it goes. Each city keeps its own data.
              </p>
              <div className="hero-actions">
                <a className="button primary" href="#how">See how it works</a>
                <a className="button secondary" href="#paths">Find your starting point</a>
              </div>
            </div>

            <div className="hero-figure"><HeroStage /></div>

            <div className="story-rest">
              <div className="story-steps" id="how">
                <h2 className="big">How it works</h2>
                <p className="lead">
                  Follow one batch of spent grain. Registering, offering, matching and recording the
                  transfer run in the lab demo. Steps 2, 3 and 5 are ideas around that core. The
                  figures are the worked example of the specification.
                </p>
                <ol>
                  {STEPS.map(({ title, text, tag, tone, href, link }, index) => (
                    <li className="story-step" data-story-step={index} key={title}>
                      <StepStill index={index} />
                      <div className="story-step-text">
                        <p className="story-step-number">Step {index + 1}</p>
                        <h3>{title}</h3>
                        <p>{text}</p>
                        <p className="story-step-more">
                          <span className={`wil-tag wil-tag--${tone}`}>{tag}</span>
                          <a href={href}>{link}</a>
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="record" className="band band--plain">
          <div className="band-split">
            <div>
              <h2 className="big" id="record">This is what gets shared</h2>
              <p className="lead">
                A record is a short text file. People can read it, and so can the software a city
                already runs. Names, emails and phone numbers have no place in it.
              </p>
              <p>
                This one is another published example: a batch of sorted PET bottles, with sample
                dates. Our lab node holds more of them, together with example offers.
              </p>
              <div className="cta-row">
                <a className="button primary" href="/platform/demo-city/">Browse the lab records</a>
                <a className="button secondary" href="/library/examples/material-registration/">Full example</a>
              </div>
            </div>
            <RecordExample />
          </div>
        </section>

        <section aria-labelledby="models" className="band">
          <div className="fact">
            <div>
              <p className="fact-number">{REUSED} %</p>
              <h2 className="fact-line">of the small IT equipment collected in Germany was prepared for reuse in 2024.</h2>
              <HundredTiles share={REUSED} />
            </div>
            <div>
              <p>
                That is 1,492 of 90,304 tonnes. A depot in the next city may need exactly what
                yours has. LOOP is a proposal for a common way to tell each other. It has not
                changed this number.
              </p>
              <p className="source">
                Source: Eurostat, <a href="https://doi.org/10.2908/ENV_WASELEEOS">ENV_WASELEEOS</a>, small IT and
                telecommunication equipment, Germany 2024. <a href="/platform/scenarios/#it-equipment-reuse">What our model says about it</a>
              </p>
            </div>
          </div>

          <div className="band-head">
            <h2 className="big" id="models">Would it help? Five models on public data</h2>
            <p className="lead">
              <strong>Lab demo only. No city takes part.</strong> The published figures are real.
              Everything that depends on LOOP is a model with assumptions, and no result is a saving
              achieved by LOOP.
            </p>
          </div>
          {/* biome-ignore lint/a11y/noNoninteractiveTabindex: on phones the cards scroll sideways and must be reachable by keyboard */}
          <section aria-label="The five models" className="model-cards" tabIndex={0}>
            {scenarioData.scenarios.map(({ id, title, chart }) => (
              <article className="model-card" key={id}>
                <h3><a href={`/platform/scenarios/#${id}`}>{title}</a></h3>
                <p className="model-chart-title"><strong>{chart.title}</strong> ({chart.unit})</p>
                <div>
                  <ScenarioChart chart={chart} numbersAt="The scenarios page has the same numbers as a table." width={320} />
                </div>
              </article>
            ))}
            <article className="model-card model-card--more">
              <h3>Assumptions, limits and sources</h3>
              <div>
                <p>Every model says what we had to assume, what it does not show and where the data comes from.</p>
                <a className="button secondary" href="/platform/scenarios/">Open the scenarios</a>
              </div>
            </article>
          </section>
        </section>

        <section aria-labelledby="today" className="band band--plain band--today">
          <h2 className="big" id="today">What exists today, and what does not</h2>
          <ExistsLists />
        </section>

        <section aria-labelledby="paths" className="band">
          <h2 className="big" id="paths">Where to go from here</h2>
          <PictureCards cards={paths} />
          <div className="end-call">
            <p className="end-line">What would your city need before this is worth running?</p>
            <a className="button primary button--large" href="/interest/">Express interest</a>
            <p className="source">Entries are private unless you choose to list them. This is not an application for a pilot.</p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
