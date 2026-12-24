// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { ScenarioChart } from './components/ScenarioChart';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { HeroStage } from './components/hero/HeroStage';
import { StepStill } from './components/hero/StepStill';
import { ExistsLists } from './components/marketing/ExistsLists';
import { RecordExample } from './components/marketing/RecordExample';
import { ScenePicture } from './components/marketing/ScenePicture';
import { createMetadata } from './config/metadata';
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
    title: 'Give the batch an ID',
    text: 'A brewery in Munich has 500 kg of spent grain left over. A MaterialDNA record says what it is, how much there is, how good it is and where it is. Finished products get the same kind of record, called ProductDNA.',
    tag: 'In the lab demo', tone: 'live', href: '/platform/materialdna/', link: 'About MaterialDNA',
  },
  {
    title: 'Say what should stay close',
    text: 'Each city sets a number from 0 to 1 for every kind of material. A high number means: we would like to keep this here. In this example Munich says 40 % and Vienna 20 %. This is the LoopSignal.',
    tag: 'Read-only demo data', tone: 'soon', href: '/platform/loopsignal/', link: 'About LoopSignal',
  },
  {
    title: 'Compare what a bid really costs',
    text: 'Vienna bids 60. Both signals and 400 km of road are added on top, so its LoopCost is 104. Transfers inside one city pay no extra.',
    tag: 'Design only', tone: 'draft', href: '/platform/loopcost/', link: 'Try the LoopCost calculator',
  },
  {
    title: 'Match offer and buyer',
    text: 'The lowest LoopCost wins. Here it is a farm next door, with 50. The grain goes there, and both sides keep a record of the transfer.',
    tag: 'Match and transfer run in the lab demo', tone: 'live', href: '/platform/demo-city/', link: 'See matches in the lab demo',
  },
  {
    title: 'Settle locally',
    text: 'The farm pays 50 LC. LoopCoin is a draft unit of account that a city could issue for such exchanges. It is an idea on paper: no money moves.',
    tag: 'Design only', tone: 'draft', href: '/platform/loopcoin/', link: 'About LoopCoin',
  },
];

const PATHS = [
  {
    title: 'I work for a city',
    text: 'What LOOP is, what it would ask of you, and which EU rules on material data are coming.',
    href: '/protocol/what-is-loop/', link: 'Read the plain-language guide', view: 'city-portals',
  },
  {
    title: 'I handle material',
    text: 'You collect, sort, repair or recycle. See what an offer, a match and a transfer look like.',
    href: '/platform/demo-city/', link: 'Open the sample city', view: 'scenarios',
  },
  {
    title: 'I write software',
    text: 'Schemas, examples and an open lab API. Run the whole flow on your own machine.',
    href: '/docs/lab-demo/', link: 'Start with the lab demo', view: 'library',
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
                <a className="button secondary" href="/interest/">Express interest</a>
              </div>
            </div>

            <div className="hero-figure"><HeroStage /></div>

            <div className="story-rest">
              <div className="fact">
                <p className="fact-number">{REUSED} %</p>
                <h2 className="fact-line">of the small IT equipment collected in Germany was prepared for reuse in 2024.</h2>
                <HundredTiles share={REUSED} />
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

              <div className="story-steps" id="how">
                <h2 className="big">How it works</h2>
                <p className="lead">Follow one batch of spent grain. The figures are the worked example of the specification.</p>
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

        <section aria-labelledby="models" className="band band--plain">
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
                <ScenarioChart chart={chart} numbersAt="The scenarios page has the same numbers as a table." width={350} />
              </article>
            ))}
          </section>
          <p className="band-more"><a className="button secondary" href="/platform/scenarios/">Assumptions, limits and sources</a></p>
        </section>

        <section aria-labelledby="record" className="band">
          <div className="band-split">
            <div>
              <h2 className="big" id="record">This is what gets shared</h2>
              <p className="lead">
                A record is a short text file. People can read it, and so can the software a city
                already runs. Names, emails and phone numbers have no place in it.
              </p>
              <p>
                This one is a published example. The lab demo holds more of them, with the offers,
                matches and transfers that belong to them.
              </p>
              <div className="cta-row">
                <a className="button primary" href="/platform/demo-city/">Browse the lab records</a>
                <a className="button secondary" href="/library/examples/material-registration/">Full example</a>
              </div>
            </div>
            <RecordExample />
          </div>
        </section>

        <section aria-labelledby="paths" className="band band--plain">
          <h2 className="big" id="paths">Where to go from here</h2>
          <div className="path-cards">
            {PATHS.map(({ title, text, href, link, view }) => (
              <a className="path-card" href={href} key={title}>
                <ScenePicture name={`view-${view}`} sizes="(min-width: 900px) 31vw, 100vw" />
                <span className="path-card-text">
                  <h3>{title}</h3>
                  <span>{text}</span>
                  <span className="path-card-link">{link} <i aria-hidden="true" className="ph-bold ph-arrow-right" /></span>
                </span>
              </a>
            ))}
          </div>
        </section>

        <section aria-labelledby="today" className="band band--end">
          <h2 className="big" id="today">What exists today, and what does not</h2>
          <ExistsLists />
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
