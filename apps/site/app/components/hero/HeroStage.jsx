// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StageLabels } from './StageLabels';
import { percent } from './labels.js';
import { clockTime, now } from './clock.js';
import { ASPECT, CHAPTERS, POSTER_TIME, anchorsAt, cameraAt, chapterAt, chapterEnd, chapterStill, project } from './timeline.js';


function positions(time, tilt) {
  const { matrix } = cameraAt(time, tilt);
  return Object.entries(anchorsAt(time)).map(([id, point]) => [id, ...project(matrix, point)]);
}
const START = Object.fromEntries(positions(POSTER_TIME).map(([id, ...at]) => [id, at]));
const START_STYLE = Object.fromEntries(Object.entries(START).map(([id, [x, y]]) => [id, { left: percent(x), top: percent(y) }]));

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

/**
 * The live scene. On its own it plays the story in a loop. On wide screens it
 * stays in view while the reader scrolls past the [data-story-step] blocks:
 * each block then plays its own step once and holds the end of it. Everywhere
 * else those blocks carry still images and the scene stays at the top.
 */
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
    const engine = { clock: { playing: false, time: POSTER_TIME, at: 0 }, wanted: false, visible: true, player: null, state: 'idle', useWorker: true, step: null };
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

    const story = stage.closest('[data-story]');
    const wide = window.matchMedia('(min-width: 1100px)');
    const follows = () => Boolean(story) && wide.matches && !query.matches && story.dataset.story !== 'stills';

    const time = () => clockTime(engine.clock);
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
      if (engine.clock.playing && engine.clock.time < engine.clock.until && time() >= engine.clock.until) engine.sync();
      if (engine.clock.playing || leaning) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    // The clock runs only while the picture is there, wanted and on screen.
    // A step of the story stops at its end; a paused one shows that end.
    engine.sync = (from = time()) => {
      const until = engine.step === null ? undefined : chapterStill(engine.step);
      const at = engine.step !== null && !engine.wanted ? until : from;
      const playing = engine.state === 'ready' && engine.wanted && engine.visible && !document.hidden && !(at >= until);
      engine.clock = { playing, time: at, at: now(), until };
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
          } else {
            setFailed(true);
            if (story) story.dataset.story = 'stills';
          }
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
    engine.show = (step) => {
      if (step === engine.step) return;
      engine.step = step;
      engine.sync(step === null ? time() : CHAPTERS[step].start);
    };
    // The last step whose number is above the reading line at 66 % of the
    // screen, or none. The line beside the steps (home.css) ends there too.
    const steps = [...(story?.querySelectorAll('[data-story-step]') ?? [])];
    const reached = new Set();
    let current = -1;
    const reader = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) reached[isIntersecting ? 'add' : 'delete'](target.closest('[data-story-step]'));
      current = steps.findLastIndex((step) => reached.has(step));
      for (const [index, step] of steps.entries()) {
        step.classList.toggle('is-read', index < current);
        step.classList.toggle('is-current', index === current);
      }
      if (current >= 0 && follows()) engine.show(current);
      else if (current < 0) engine.show(null);
    }, { rootMargin: '100000px 0px -34% 0px' });
    for (const step of steps) reader.observe(step.querySelector('.story-step-number'));
    const onWide = () => engine.show(follows() && current >= 0 ? current : null);
    wide.addEventListener('change', onWide);
    query.addEventListener('change', onWide);

    const onHidden = () => engine.sync();
    document.addEventListener('visibilitychange', onHidden);

    const hero = story ?? stage;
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
    if (!canStart && story) story.dataset.story = 'stills';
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
      reader.disconnect();
      wide.removeEventListener('change', onWide);
      query.removeEventListener('change', onWide);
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
    engine.sync(engine.wanted && engine.step !== null ? CHAPTERS[engine.step].start : undefined);
    setPlaying(engine.wanted && ['loading', 'ready'].includes(engine.state));
  }, []);

  const jump = useCallback((index) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.step !== null) {
      // Beside the text of the steps, a button leads to the text of its step.
      document.querySelectorAll('[data-story-step]')[index]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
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
        <StageLabels at={START_STYLE} chapter={chapter} />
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
          Lab demo with the example values of the <a href="/protocol/spec/#121-complete-flow-example">specification, §12.1</a>. LC is a draft unit of account.
        </p>
      </figcaption>
    </figure>
  );
}
