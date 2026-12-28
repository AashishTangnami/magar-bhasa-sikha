import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { DayPart } from '../world/daylight';
import type { SetId } from '../world/sets';
import type { Stage } from '../world/stage';
import { getBrowserStorage, loadJSON, saveJSON } from '../utils/safe-storage';
import { SceneArt } from './SceneArt';

export interface StagePin {
  readonly id: string;
  /** Accessible name */
  readonly label: string;
  /** Word written under the pin once it has been met */
  readonly caption?: string;
  readonly state: 'new' | 'met' | 'open' | 'answer';
  /** Position on the flat drawing, in %, used when 3D is not available */
  readonly x: number;
  readonly y: number;
  readonly onSelect: () => void;
}

interface WorldStageProps {
  set: SetId;
  part: DayPart;
  /** What the picture shows, for screen readers */
  label: string;
  /** SceneArt drawing shown on devices without WebGL */
  fallbackScene: string;
  pins: readonly StagePin[];
  /** Anchor the camera walks up to */
  focus?: string | null;
  insetTop?: number;
  insetBottom?: number;
  insetLeft?: number;
  /** Garments that are taken off */
  hidden?: readonly string[];
  /** How far the person in focus is turned, in radians */
  spin?: number;
  /** Told whether the place is shown in 3D or as a drawing */
  onMode?: (mode: 'loading' | 'world' | 'drawing') => void;
  className?: string;
}

/** 3D needs WebGL 2, and is skipped for people saving data and on very small devices. */
const canShowWorld = (): boolean => {
  const device = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (device.connection?.saveData || (device.deviceMemory ?? 8) < 2) return false;
  return typeof WebGL2RenderingContext !== 'undefined';
};

const NONE: readonly string[] = [];
const REDUCED = '(prefers-reduced-motion: reduce)';
const EDGE = 30;

const SKY: Record<DayPart, string> = {
  dawn: 'from-orange-200 to-amber-100',
  day: 'from-sky-300 to-stone-100',
  dusk: 'from-slate-700 to-orange-300',
  night: 'from-slate-950 to-slate-700',
};

/**
 * A place in 3D with real buttons pinned to it. Three.js is a separate download that starts only when a
 * stage is on screen; the drawing stands in whenever 3D cannot run.
 */
export const WorldStage: React.FC<WorldStageProps> = ({
  set, part, label, fallbackScene, pins, focus = null, insetTop = 0, insetBottom = 0, insetLeft = 0,
  hidden = NONE, spin = 0, onMode, className = '',
}) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<Stage | null>(null);
  const pinRefs = useRef(new Map<string, HTMLButtonElement>());
  /** Last known spot of every anchor, for pins that appear while the picture is still */
  const places = useRef(new Map<string, Float32Array>());
  const size = useRef({ width: 1, height: 1 });
  const latest = useRef({ set, part, focus, insetTop, insetBottom, insetLeft, hidden, spin });
  latest.current = { set, part, focus, insetTop, insetBottom, insetLeft, hidden, spin };

  const [mode, setMode] = useState<'loading' | 'world' | 'drawing'>(() => (canShowWorld() ? 'loading' : 'drawing'));
  const [paused, setPaused] = useState(() => loadJSON(getBrowserStorage(), 'akkha_world', { paused: false }).paused);
  const [reduced, setReduced] = useState(() => window.matchMedia(REDUCED).matches);
  const still = paused || reduced;
  const stillRef = useRef(still);
  stillRef.current = still;

  useEffect(() => {
    const query = window.matchMedia(REDUCED);
    const sync = () => setReduced(query.matches);
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  // Pins follow the camera without a React render: positions are written straight to the elements
  const movePin = useCallback((id: string, x: number, y: number) => {
    let place = places.current.get(id);
    if (!place) places.current.set(id, (place = new Float32Array(2)));
    place[0] = x;
    place[1] = y;
    const el = pinRefs.current.get(id);
    if (!el) return;
    const { width, height } = size.current;
    const { insetTop: t, insetBottom: b, insetLeft: l } = latest.current;
    const px = Math.min(width - EDGE, Math.max(l + EDGE, (x / 100) * width));
    const py = Math.min(height - b - EDGE, Math.max(t + EDGE, (y / 100) * height));
    el.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -50%)`;
  }, []);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (mode === 'drawing' || !box || !canvas) return;
    let gone = false;
    let onScreen = true;

    const run = () => stageRef.current?.setRunning(onScreen && !document.hidden);
    const lost = (e: Event) => {
      e.preventDefault();
      setMode('drawing');
    };
    const resizes = new ResizeObserver(([entry]) => {
      size.current = { width: entry.contentRect.width, height: entry.contentRect.height };
      stageRef.current?.resize(size.current.width, size.current.height);
    });
    const views = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      run();
    });
    resizes.observe(box);
    views.observe(box);
    document.addEventListener('visibilitychange', run);
    canvas.addEventListener('webglcontextlost', lost);

    import('../world/stage')
      .then(({ createStage }) => {
        if (gone) return;
        const now = latest.current;
        const { width, height } = box.getBoundingClientRect();
        size.current = { width, height };
        const stage = createStage(canvas, {
          set: now.set, part: now.part, still: stillRef.current, small: Math.min(width, height) < 700, onAnchor: movePin,
        });
        stageRef.current = stage;
        stage.resize(width, height);
        stage.setInsets(now.insetTop, now.insetBottom, now.insetLeft);
        stage.setFocus(now.focus);
        stage.setHidden(now.hidden);
        stage.setSpin(now.spin);
        run();
        return stage.ready;
      })
      .then(() => {
        if (!gone && stageRef.current) setMode('world');
      })
      .catch(() => {
        if (!gone) setMode('drawing');
      });

    return () => {
      gone = true;
      resizes.disconnect();
      views.disconnect();
      document.removeEventListener('visibilitychange', run);
      canvas.removeEventListener('webglcontextlost', lost);
      stageRef.current?.dispose();
      stageRef.current = null;
    };
    // The stage is built once; every later change goes through its setters below
  }, [mode === 'drawing', movePin]);

  useEffect(() => stageRef.current?.setSet(set), [set]);
  useEffect(() => stageRef.current?.setPart(part), [part]);
  useEffect(() => stageRef.current?.setFocus(focus), [focus, set]);
  useEffect(() => stageRef.current?.setStill(still), [still]);
  useEffect(() => stageRef.current?.setHidden(hidden), [hidden]);
  // A new place to look also undoes any turning by hand
  useEffect(() => stageRef.current?.setSpin(spin), [spin, focus]);
  useEffect(() => onMode?.(mode), [mode, onMode]);
  useLayoutEffect(() => stageRef.current?.setInsets(insetTop, insetBottom, insetLeft), [insetTop, insetBottom, insetLeft]);

  const pinIds = pins.map((pin) => pin.id).join();
  useLayoutEffect(() => {
    places.current.forEach((place, id) => movePin(id, place[0], place[1]));
  }, [pinIds, mode, movePin]);

  // Drag sideways to look around; vertical drags still scroll the page
  const drag = useRef<number | null>(null);
  const onPointerMove = (e: React.PointerEvent) => {
    if (drag.current !== null) {
      stageRef.current?.turn((drag.current - e.clientX) * 0.004);
      drag.current = e.clientX;
    } else if (e.pointerType === 'mouse') {
      const { width, height } = size.current;
      const box = boxRef.current!.getBoundingClientRect();
      stageRef.current?.lean(((e.clientX - box.left) / width) * 2 - 1, ((e.clientY - box.top) / height) * 2 - 1);
    }
  };
  const endDrag = () => {
    drag.current = null;
  };

  const togglePause = () => {
    setPaused(!paused);
    saveJSON(getBrowserStorage(), 'akkha_world', { paused: !paused });
  };

  const drawing = mode === 'drawing';
  const buttons = pins.map((pin) => (
    <button
      key={pin.id}
      ref={(el) => {
        if (el) pinRefs.current.set(pin.id, el);
        else pinRefs.current.delete(pin.id);
      }}
      type="button"
      onClick={pin.onSelect}
      aria-label={pin.label}
      style={drawing ? { left: `${pin.x}%`, top: `${pin.y}%`, transform: 'translate(-50%, -50%)' } : undefined}
      className={`absolute ${drawing ? '' : 'left-0 top-0'} w-11 h-11 rounded-full ${mode === 'loading' ? 'invisible' : ''}`}
    >
      <span
        className={`absolute inset-2 rounded-full border-2 flex items-center justify-center transition-colors ${
          pin.state === 'answer'
            ? 'border-jade bg-surface-1/90'
            : pin.state === 'open'
            ? 'border-white bg-accent-strong'
            : pin.state === 'met'
            ? 'border-white bg-stone-950/25'
            : 'border-white bg-stone-950/40 scene-beckon'
        }`}
      >
        <span className={`w-2 h-2 rounded-full ${pin.state === 'answer' ? 'bg-jade' : 'bg-white'}`} />
      </span>
      {pin.caption && (
        <span className="absolute left-1/2 top-full -translate-x-1/2 -mt-1.5 whitespace-nowrap rounded-full bg-surface-1/95 px-2 py-0.5 text-xs font-semibold text-ink shadow-card">
          {pin.caption}
        </span>
      )}
    </button>
  ));

  return (
    <div ref={boxRef} className={`overflow-hidden bg-gradient-to-b ${SKY[part]} ${className}`}>
      {drawing ? (
        <div className="absolute inset-0 bg-parchment" style={{ paddingTop: insetTop, paddingBottom: insetBottom, paddingLeft: insetLeft }}>
          <div className="relative w-full h-full flex items-center justify-center">
            <div className="relative aspect-[4/3] w-full max-h-full max-w-[60rem]">
              <SceneArt sceneId={fallbackScene} titleId={`art-${set}`} />
              {buttons}
            </div>
          </div>
        </div>
      ) : (
        <>
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={label}
            onPointerDown={(e) => {
              drag.current = e.clientX;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className={`absolute inset-0 w-full h-full touch-pan-y cursor-grab active:cursor-grabbing transition-opacity duration-500 ${
              mode === 'world' ? 'opacity-100' : 'opacity-0'
            }`}
          />
          {buttons}
          {!reduced && (
            <button
              type="button"
              onClick={togglePause}
              aria-label={paused ? 'Play motion' : 'Pause motion'}
              title={paused ? 'Play motion' : 'Pause motion'}
              className="absolute right-3 top-3 w-11 h-11 rounded-full bg-stone-950/40 text-white flex items-center justify-center hover:bg-stone-950/60 transition-colors"
            >
              {paused ? <Play className="w-5 h-5" aria-hidden="true" /> : <Pause className="w-5 h-5" aria-hidden="true" />}
            </button>
          )}
        </>
      )}
    </div>
  );
};
