// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ASPECT, CHAPTERS, POSTER_TIME, TOTAL, anchorsAt, cameraAt, chapterAt, chapterEnd, chapterStill, project } from './timeline.js';

// What each label shows per chapter. All figures: SPECIFICATION.md, section 12.1.
const PLACES = [
  { id: 'munich', name: 'Munich', notes: { 1: 'signal 40%' } },
  { id: 'berlin', name: 'Berlin', notes: { 2: 'bid 103 LC', 3: 'bid 103 LC' } },
  { id: 'vienna', name: 'Vienna', notes: { 1: 'signal 20%', 2: 'bid 104 LC', 3: 'bid 104 LC' } },
  { id: 'farm', name: 'Farm', notes: { 2: 'bid 50 LC', 3: 'wins with 50 LC', 4: 'pays 50 LC' }, from: 2 },
];
const COST = [['Base price', '60'], ['Munich signal 40%', '+24'], ['Vienna signal 20%', '+12'], ['Distance 400 km', '+8']];

const now = () => performance.timeOrigin + performance.now();
const percent = (value) => `${(value * 100).toFixed(2)}%`;

function positions(time, tilt) {
  const { matrix } = cameraAt(time, tilt);
  return Object.entries(anchorsAt(time)).map(([id, point]) => [id, ...project(matrix, point)]);
}
const START = Object.fromEntries(positions(POSTER_TIME).map(([id, ...at]) => [id, at]));
const startStyle = ([x, y]) => ({ left: percent(x), top: percent(y) });

/** Runs the scene in a worker. Returns null where a worker cannot draw. */
function startWorker(canvas, size, report) {
  if (!canvas.transferControlToOffscreen || typeof Worker === 'undefined') return null;
  const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => report(data);
  worker.onerror = () => report('failed');
  const offscreen = canvas.transferControlToOffscreen();
  worker.postMessage({ canvas: offscreen, size }, [offscreen]);
  return {
    setClock: (clock) => worker.postMessage({ clock }),
    setTilt: (tilt) => worker.postMessage({ tilt }),
    setSize: (next) => worker.postMessage({ size: next }),
    dispose: () => worker.terminate(),
  };
}

export function HeroStage() {
  const stageRef = useRef(null);
  const barRef = useRef(null);
  const engineRef = useRef(null);
  const [chapter, setChapter] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const labels = Object.fromEntries([...stage.querySelectorAll('[data-anchor]')].map((node) => [node.dataset.anchor, node]));
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const engine = { clock: { playing: false, time: POSTER_TIME, at: 0 }, wanted: false, visible: true, player: null, state: 'idle', useWorker: true };
    engineRef.current = engine;
    let raf = 0;
    let shown = 0;
    const tilt = [0, 0];
    const goal = [0, 0];
    let disposed = false;

    const measure = () => ({
      width: stage.clientWidth,
      height: stage.clientHeight,
      ratio: Math.min(window.devicePixelRatio || 1, 2),
    });
    let box = measure();

    const time = () => {
      const { clock } = engine;
      return clock.playing ? (clock.time + Math.max(0, now() - clock.at) / 1000) % TOTAL : clock.time;
    };
    const place = () => {
      const t = time();
      const current = chapterAt(t);
      if (current !== shown) {
        shown = current;
        setChapter(current);
      }
      // Over the still image the labels stay where the still image has the cities.
      for (const [id, x, y] of engine.state === 'ready' ? positions(t, tilt) : positions(POSTER_TIME)) {
        // Offsets from the place in the HTML: unlike left and top, they never
        // cause a layout or count as a layout shift.
        const [x0, y0] = START[id];
        labels[id].style.translate = `${((x - x0) * box.width).toFixed(1)}px ${((y - y0) * box.height).toFixed(1)}px`;
      }
      const { start } = CHAPTERS[current];
      barRef.current?.style.setProperty('--progress', ((t - start) / (chapterEnd(current) - start)).toFixed(4));
    };
    const tick = () => {
      raf = 0;
      const leaning = Math.abs(goal[0] - tilt[0]) + Math.abs(goal[1] - tilt[1]) > 0.002;
      if (leaning) {
        tilt[0] += (goal[0] - tilt[0]) * 0.07;
        tilt[1] += (goal[1] - tilt[1]) * 0.07;
        engine.player?.setTilt([...tilt]);
      }
      place();
      if (engine.clock.playing || leaning) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    // The clock runs only while the picture is there, wanted and on screen.
    engine.sync = (at = time()) => {
      engine.clock = { playing: engine.state === 'ready' && engine.wanted && engine.visible && !document.hidden, time: at, at: now() };
      engine.player?.setClock(engine.clock);
      wake();
    };

    const report = (type) => {
      if (disposed) return;
      if (type === 'ready') {
        engine.state = 'ready';
        setDrawn(true);
        setPlaying(engine.wanted);
      } else {
        // The still image stays; the steps keep working as text.
        setDrawn(false);
        setPlaying(false);
        engine.state = type;
        if (type === 'failed') {
          engine.wanted = false;
          engine.attempt = null;
          engine.player?.dispose();
          engine.player = null;
          stage.querySelector('.hero-stage-canvas')?.remove();
          // Some browsers have workers but no WebGL in them. The Play button
          // then draws on the page instead; if that fails too, it goes away.
          if (engine.useWorker) {
            engine.useWorker = false;
            engine.state = 'idle';
          } else setFailed(true);
        }
      }
      engine.sync();
    };
    engine.load = async () => {
      if (engine.state !== 'idle') return;
      engine.state = 'loading';
      // Only the current attempt may report; a replaced worker can still send.
      const attempt = {};
      engine.attempt = attempt;
      const listen = (type) => {
        if (engine.attempt === attempt) report(type);
      };
      const canvas = document.createElement('canvas');
      canvas.className = 'hero-stage-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      stage.querySelector('.hero-stage-still').after(canvas);
      try {
        const player = engine.useWorker ? startWorker(canvas, box, listen) : null;
        if (!player) engine.useWorker = false;
        engine.player = player ?? (await import('./player.js')).createPlayer(canvas, box, listen);
      } catch (error) {
        console.warn('hero scene:', error.message);
        listen('failed');
        return;
      }
      if (disposed) engine.player.dispose();
      else engine.sync();
    };

    const resize = new ResizeObserver(() => {
      box = measure();
      engine.player?.setSize(box);
      wake();
    });
    resize.observe(stage);
    const seen = new IntersectionObserver(([entry]) => {
      engine.visible = entry.isIntersecting;
      engine.sync();
    }, { threshold: 0.1 });
    seen.observe(stage);
    const onHidden = () => engine.sync();
    document.addEventListener('visibilitychange', onHidden);

    const hero = stage.closest('.hero-section') ?? stage;
    const onPointer = (event) => {
      if (event.pointerType !== 'mouse' || query.matches || engine.state !== 'ready') return;
      const area = hero.getBoundingClientRect();
      goal[0] = ((event.clientX - area.left) / area.width) * 2 - 1;
      goal[1] = ((event.clientY - area.top) / area.height) * 2 - 1;
      wake();
    };
    hero.addEventListener('pointermove', onPointer, { passive: true });

    // Start on its own once the page is idle, unless the visitor asked for
    // less motion or less data. Without a worker, wait for the Play button, so
    // that preparing the scene never blocks the page unasked.
    const canStart = !query.matches && !navigator.connection?.saveData
      && Boolean(HTMLCanvasElement.prototype.transferControlToOffscreen);
    let timer = 0;
    let idle = 0;
    const autoStart = () => {
      const run = () => {
        engine.wanted = true;
        engine.load();
      };
      if ('requestIdleCallback' in window) idle = requestIdleCallback(run, { timeout: 2500 });
      else timer = setTimeout(run, 600);
    };
    if (canStart) {
      if (document.readyState === 'complete') autoStart();
      else window.addEventListener('load', autoStart, { once: true });
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      if (idle) cancelIdleCallback(idle);
      window.removeEventListener('load', autoStart);
      document.removeEventListener('visibilitychange', onHidden);
      hero.removeEventListener('pointermove', onPointer);
      resize.disconnect();
      seen.disconnect();
      engine.player?.dispose();
      stage.querySelector('.hero-stage-canvas')?.remove();
      engineRef.current = null;
    };
  }, []);

  const toggle = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.wanted = !engine.wanted;
    engine.load();
    engine.sync();
    setPlaying(engine.wanted && ['loading', 'ready'].includes(engine.state));
  }, []);

  const jump = useCallback((index) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.load();
    // While playing, start the step from its beginning; otherwise show it complete.
    engine.sync(engine.wanted && engine.state === 'ready' ? CHAPTERS[index].start : chapterStill(index));
    setChapter(index);
  }, []);

  const active = CHAPTERS[chapter];

  return (
    <figure className="hero-stage-figure">
      <div className={`hero-stage${drawn ? ' is-drawn' : ''}`} data-chapter={chapter} ref={stageRef} style={{ aspectRatio: ASPECT }}>
        <picture className="hero-stage-still">
          {['avif', 'webp'].map((type) => (
            <source
              key={type}
              sizes="(min-width: 1100px) 54vw, 100vw"
              srcSet={[480, 800, 1400].map((width) => `/assets/hero/still-1-${width}.${type} ${width}w`).join(', ')}
              type={`image/${type}`}
            />
          ))}
          <img
            alt="Model landscape of central Europe with Munich, Berlin and Vienna. A crate of spent grain floats above a Munich brewery; a farm is close by."
            decoding="async"
            height="1120"
            src="/assets/hero/still-1-800.webp"
            width="1400"
          />
        </picture>
        <div className="hero-stage-labels">
          {PLACES.map(({ id, name, notes, from = 0 }) => (
            <span
              className={`hero-label${notes[chapter] ? ' has-note' : ''}${chapter < from ? ' is-off' : ''}`}
              data-anchor={id}
              key={id}
              style={startStyle(START[id])}
            >
              <b>{name}</b>
              {notes[chapter] && <span className="hero-label-note">{notes[chapter]}</span>}
            </span>
          ))}
          <span className={`hero-label hero-label-batch${chapter === 0 ? '' : ' is-off'}`} data-anchor="batch" style={startStyle(START.batch)}>
            <code>MAT-DE-MUC-2025-FOOD-B847F3</code>
            <span className="hero-label-note">500 kg spent grain</span>
          </span>
        </div>
        {chapter === 2 && (
          <dl className="hero-cost">
            <div className="hero-cost-head"><dt>Vienna’s bid</dt><dd>LC</dd></div>
            {COST.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
            <div className="hero-cost-total"><dt>LoopCost</dt><dd>104</dd></div>
          </dl>
        )}
      </div>
      <figcaption className="hero-story">
        <p aria-live={playing ? 'off' : 'polite'} className="hero-story-line">
          <strong>{active.name}</strong> {active.line}
        </p>
        <div className="hero-steps" ref={barRef}>
          {!failed && (
            <button aria-label={playing ? 'Pause the animation' : 'Play the animation'} className="hero-play" onClick={toggle} type="button">
              <i aria-hidden="true" className={`ph-bold ${playing ? 'ph-pause' : 'ph-play'}`} />
            </button>
          )}
          {CHAPTERS.map(({ name }, index) => (
            <button
              aria-current={index === chapter ? 'step' : undefined}
              aria-label={`Step ${index + 1}: ${name}`}
              className={`hero-step${index < chapter ? ' is-done' : ''}${index === chapter ? ' is-active' : ''}`}
              key={name}
              onClick={() => jump(index)}
              type="button"
            >
              <span className="hero-step-name">{name}</span>
            </button>
          ))}
        </div>
        <p className="hero-story-note">
          Lab demo with the example values of the <a href="/protocol/spec/">specification, §12.1</a>. LC is a draft unit of account.
        </p>
      </figcaption>
    </figure>
  );
}
