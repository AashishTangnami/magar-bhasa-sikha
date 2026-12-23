import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { ALL_AKKHA_GLYPHS } from '../data/scriptData';
import { AkkhaGlyph } from '../types';
import { SandTracingCanvasProps, SandTracingTab } from '../types/sandTracing';
import { createStrokeBuffer, pushStrokePoint, resetStrokeBuffer, StrokeBuffer } from '../utils/stroke-buffer';
import { createInkState, inkWidth, resetInk, InkState } from '../utils/ink-brush';
import { glyphById } from '../utils/script-index';
import { buildGuideSamples, scoreTrace, TRACE_PASS_SCORE } from '../utils/trace-score';
import { DEFAULT_SAND_GLYPH_ID, SAND_TRACING_TABS } from '../constants/sandTracing';
import { useTheme } from '../context/ThemeContext';
import { RotateCcw, CheckCircle, Eye, EyeOff, PenLine, Sparkles } from 'lucide-react';
import { PronounceButton } from './PronounceButton';

/** Glyph space (0–100) sits inside a 40px CSS-pixel margin; scoring uses the same mapping. */
const GLYPH_MARGIN = 40;
/** Brush base width (CSS px) at the 380px reference canvas size. */
const INK_BASE_WIDTH = 12;
const INK_REFERENCE_SIZE = 380;
const INK_BLEED_SCALE = 1.9;
const INK_BLEED_ALPHA = 0.15;
const MAX_DPR = 3;
const MIN_POINTS_TO_CHECK = 15;

/** Which picker tab holds a glyph (ligatures are not traced; they fall back to vowels). */
const tabFor = (category: AkkhaGlyph['category']): SandTracingTab =>
  category === 'consonant' ? 'consonants' : category === 'number' ? 'numbers' : 'vowels';

/** Canvas colours read from the live theme tokens (`--ink`, `--surface-1`, …). */
interface InkPalette {
  ink: string;
  paper: string;
  line: string;
  lineStrong: string;
  accent: string;
  onAccent: string;
}

const readPalette = (out: InkPalette) => {
  const css = getComputedStyle(document.documentElement);
  out.ink = css.getPropertyValue('--ink').trim() || '#1F1A15';
  out.paper = css.getPropertyValue('--surface-1').trim() || '#FFFDF8';
  out.line = css.getPropertyValue('--line').trim() || '#E8DCC8';
  out.lineStrong = css.getPropertyValue('--line-strong').trim() || '#D6C4A8';
  out.accent = css.getPropertyValue('--accent').trim() || '#A0442A';
  out.onAccent = css.getPropertyValue('--on-accent').trim() || '#FFFDF8';
};

export const SandTracingCanvas: React.FC<SandTracingCanvasProps> = ({
  selectedGlyphId = DEFAULT_SAND_GLYPH_ID,
  onTraceComplete,
  className = '',
}) => {
  const { isBright } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [currentGlyph, setCurrentGlyph] = useState<AkkhaGlyph>(() => glyphById(selectedGlyphId) || ALL_AKKHA_GLYPHS[0]);
  const [hasStrokes, setHasStrokes] = useState(false);
  const [showGuide, setShowGuide] = useState(true);
  const [accuracyScore, setAccuracyScore] = useState<number | null>(null);
  const [needsMoreInk, setNeedsMoreInk] = useState(false);
  const [activeTab, setActiveTab] = useState<SandTracingTab>(() => tabFor(currentGlyph.category));
  // Densified guide samples, rebuilt only when the glyph changes
  const guideSamples = useMemo(() => buildGuideSamples(currentGlyph.strokes), [currentGlyph]);

  // ---- Hot-path state: refs only, written in place, never React state ----
  // SoA stroke storage (CSS-pixel coordinates)
  const strokeBufferRef = useRef<StrokeBuffer | null>(null);
  if (strokeBufferRef.current === null) strokeBufferRef.current = createStrokeBuffer();
  // Parallel SoA: per-point brush width, and the start index of each stroke (grow by doubling)
  const widthsRef = useRef<Float32Array>(new Float32Array(strokeBufferRef.current.xs.length));
  const strokeStartsRef = useRef<Uint32Array>(new Uint32Array(32));
  const strokeCountRef = useRef(0);
  const inkStateRef = useRef<InkState | null>(null);
  if (inkStateRef.current === null) inkStateRef.current = createInkState();
  // Reused scratch records: segment cursor, canvas size, cached rect, palette
  const segRef = useRef({ px: 0, py: 0, mx: 0, my: 0, w: 0 });
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 });
  const rectRef = useRef({ left: 0, top: 0 });
  const paletteRef = useRef<InkPalette>({ ink: '', paper: '', line: '', lineStrong: '', accent: '', onAccent: '' });
  const drawingRef = useRef(false);
  const pointerIdRef = useRef(-1);
  const hasStrokesRef = useRef(false);
  // Latest render values for the imperative painter
  const glyphRef = useRef(currentGlyph);
  glyphRef.current = currentGlyph;
  const showGuideRef = useRef(showGuide);
  showGuideRef.current = showGuide;

  const getCtx = () => canvasRef.current?.getContext('2d') ?? null;

  /** Paper, faint inlay and the dashed guide, in CSS-pixel space. */
  const paintBackground = (ctx: CanvasRenderingContext2D) => {
    const { w, h, dpr } = sizeRef.current;
    const pal = paletteRef.current;
    const glyph = glyphRef.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);
    ctx.fillStyle = pal.paper;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 1;
    ctx.strokeRect(12.5, 12.5, w - 25, h - 25);

    if (!showGuideRef.current) return;
    const scaleX = (w - GLYPH_MARGIN * 2) / 100;
    const scaleY = (h - GLYPH_MARGIN * 2) / 100;

    ctx.save();
    ctx.strokeStyle = pal.lineStrong;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.translate(GLYPH_MARGIN, GLYPH_MARGIN);
    ctx.scale(scaleX, scaleY);
    // Width and dashes are in glyph units (0–100), so the guide track scales with the canvas
    ctx.lineWidth = 12;
    ctx.setLineDash([8, 10]);
    ctx.stroke(new Path2D(glyph.svgPath));
    ctx.restore();

    // Numbered stroke starts
    ctx.font = '600 11px Lexend, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const st of glyph.strokes) {
      if (st.points.length === 0) continue;
      const cx = GLYPH_MARGIN + st.points[0].x * scaleX;
      const cy = GLYPH_MARGIN + st.points[0].y * scaleY;
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.onAccent;
      ctx.fillText(String(st.id), cx, cy);
    }
  };

  /** Feeds one point of the current stroke to the canvas: bleed pass, then core pass. */
  const inkPoint = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, first: boolean) => {
    const seg = segRef.current;
    ctx.strokeStyle = paletteRef.current.ink;
    ctx.fillStyle = paletteRef.current.ink;
    if (first) {
      ctx.globalAlpha = INK_BLEED_ALPHA;
      ctx.beginPath();
      ctx.arc(x, y, (w * INK_BLEED_SCALE) / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(x, y, w / 2, 0, Math.PI * 2);
      ctx.fill();
      seg.px = x;
      seg.py = y;
      seg.mx = x;
      seg.my = y;
      seg.w = w;
      return;
    }
    // Quadratic smoothing through midpoints: previous mid → new mid, previous point as control
    const nmx = (seg.px + x) * 0.5;
    const nmy = (seg.py + y) * 0.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(seg.mx, seg.my);
    ctx.quadraticCurveTo(seg.px, seg.py, nmx, nmy);
    ctx.globalAlpha = INK_BLEED_ALPHA;
    ctx.lineWidth = w * INK_BLEED_SCALE;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = w;
    ctx.stroke();
    seg.px = x;
    seg.py = y;
    seg.mx = nmx;
    seg.my = nmy;
    seg.w = w;
  };

  /** Closes a stroke: last midpoint → last point. */
  const inkTail = (ctx: CanvasRenderingContext2D) => {
    const seg = segRef.current;
    if (seg.mx === seg.px && seg.my === seg.py) return;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(seg.mx, seg.my);
    ctx.lineTo(seg.px, seg.py);
    ctx.globalAlpha = INK_BLEED_ALPHA;
    ctx.lineWidth = seg.w * INK_BLEED_SCALE;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = seg.w;
    ctx.stroke();
    seg.mx = seg.px;
    seg.my = seg.py;
  };

  /** Repaints paper + guide and replays every stored stroke (theme, guide toggle, resize). */
  const repaint = () => {
    const ctx = getCtx();
    const buf = strokeBufferRef.current;
    if (!ctx || !buf || sizeRef.current.w === 0) return;
    readPalette(paletteRef.current);
    paintBackground(ctx);
    const starts = strokeStartsRef.current;
    const n = strokeCountRef.current;
    const widths = widthsRef.current;
    for (let s = 0; s < n; s++) {
      const from = starts[s];
      const to = s + 1 < n ? starts[s + 1] : buf.count;
      for (let i = from; i < to; i++) inkPoint(ctx, buf.xs[i], buf.ys[i], widths[i], i === from);
      if (to > from) inkTail(ctx);
    }
    ctx.globalAlpha = 1;
  };
  const repaintRef = useRef(repaint);
  repaintRef.current = repaint;

  const clearCanvas = useCallback(() => {
    if (strokeBufferRef.current) resetStrokeBuffer(strokeBufferRef.current);
    strokeCountRef.current = 0;
    drawingRef.current = false;
    hasStrokesRef.current = false;
    setHasStrokes(false);
    setAccuracyScore(null);
    setNeedsMoreInk(false);
    repaintRef.current();
  }, []);

  // Update when prop changes
  useEffect(() => {
    const found = glyphById(selectedGlyphId);
    if (found) {
      setCurrentGlyph(found);
      setActiveTab(tabFor(found.category));
      clearCanvas();
    }
  }, [selectedGlyphId, clearCanvas]);

  // Repaint after the glyph, guide or theme changes. Deferred one frame so ThemeProvider's
  // effect (which runs after ours) has flipped the root class before the tokens are read.
  useEffect(() => {
    const id = requestAnimationFrame(() => repaintRef.current());
    return () => cancelAnimationFrame(id);
  }, [currentGlyph, showGuide, isBright]);

  // Device-pixel-ratio backing store, kept in sync with the element size
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;

    const resize = () => {
      const rect = wrapper.getBoundingClientRect();
      const w = rect.width || INK_REFERENCE_SIZE;
      const h = rect.height || INK_REFERENCE_SIZE;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const size = sizeRef.current;
      if (w === size.w && h === size.h && dpr === size.dpr) return;

      // Keep stored ink aligned with the guide: remap points through the 40px-margin glyph box
      const buf = strokeBufferRef.current;
      if (buf && buf.count > 0 && size.w > GLYPH_MARGIN * 2 && size.h > GLYPH_MARGIN * 2) {
        const kx = (w - GLYPH_MARGIN * 2) / (size.w - GLYPH_MARGIN * 2);
        const ky = (h - GLYPH_MARGIN * 2) / (size.h - GLYPH_MARGIN * 2);
        const widths = widthsRef.current;
        for (let i = 0; i < buf.count; i++) {
          buf.xs[i] = GLYPH_MARGIN + (buf.xs[i] - GLYPH_MARGIN) * kx;
          buf.ys[i] = GLYPH_MARGIN + (buf.ys[i] - GLYPH_MARGIN) * ky;
          widths[i] *= kx;
        }
      }

      size.w = w;
      size.h = h;
      size.dpr = dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      repaintRef.current();
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrapper);
    // devicePixelRatio changes (browser zoom, moving between screens) do not resize the element
    window.addEventListener('resize', resize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);

  // ---- Pointer Events: one code path for mouse, touch and stylus ----
  const addInkPoint = (clientX: number, clientY: number, tMs: number, pressure: number, first: boolean) => {
    const buf = strokeBufferRef.current;
    const ink = inkStateRef.current;
    const ctx = getCtx();
    if (!buf || !ink || !ctx) return;
    const x = clientX - rectRef.current.left;
    const y = clientY - rectRef.current.top;
    const base = INK_BASE_WIDTH * (sizeRef.current.w / INK_REFERENCE_SIZE);
    const w = inkWidth(ink, x, y, tMs, pressure, base);

    pushStrokePoint(buf, x, y);
    // Grow the parallel width buffer only when the stroke buffer itself has grown (amortised)
    if (widthsRef.current.length < buf.xs.length) {
      const next = new Float32Array(buf.xs.length);
      next.set(widthsRef.current);
      widthsRef.current = next;
    }
    widthsRef.current[buf.count - 1] = w;
    inkPoint(ctx, x, y, w, first);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (drawingRef.current) return; // ignore a second finger mid-stroke
    e.preventDefault();
    const canvas = e.currentTarget;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // pointer already released (or synthetic); drawing still works without capture
    }
    pointerIdRef.current = e.pointerId;
    drawingRef.current = true;

    // One rect read per stroke; moves reuse it (no per-move DOMRect)
    const rect = canvas.getBoundingClientRect();
    rectRef.current.left = rect.left;
    rectRef.current.top = rect.top;
    if (inkStateRef.current) resetInk(inkStateRef.current);

    // Record the stroke start (SoA, doubles when full)
    const buf = strokeBufferRef.current;
    if (strokeCountRef.current === strokeStartsRef.current.length) {
      const next = new Uint32Array(strokeStartsRef.current.length * 2);
      next.set(strokeStartsRef.current);
      strokeStartsRef.current = next;
    }
    strokeStartsRef.current[strokeCountRef.current++] = buf ? buf.count : 0;

    addInkPoint(e.clientX, e.clientY, e.timeStamp, e.pressure, true);
    if (!hasStrokesRef.current) {
      hasStrokesRef.current = true;
      setHasStrokes(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || e.pointerId !== pointerIdRef.current) return;
    e.preventDefault();
    const native = e.nativeEvent;
    // Coalesced events give full-rate stylus input; Safari < 18 lacks the method
    if (typeof native.getCoalescedEvents === 'function') {
      const events = native.getCoalescedEvents();
      if (events.length > 0) {
        for (let i = 0; i < events.length; i++) {
          const ev = events[i];
          addInkPoint(ev.clientX, ev.clientY, ev.timeStamp, ev.pressure, false);
        }
        return;
      }
    }
    addInkPoint(e.clientX, e.clientY, e.timeStamp, e.pressure, false);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || e.pointerId !== pointerIdRef.current) return;
    drawingRef.current = false;
    pointerIdRef.current = -1;
    const canvas = e.currentTarget;
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    const ctx = getCtx();
    if (ctx) inkTail(ctx);
  };

  // Evaluate user tracing accuracy
  const handleCheckAccuracy = () => {
    const buf = strokeBufferRef.current;
    if (!buf || buf.count < MIN_POINTS_TO_CHECK) {
      setNeedsMoreInk(true);
      return;
    }
    setNeedsMoreInk(false);
    const { w, h } = sizeRef.current;
    // Same 0–100 glyph-space placement the guide is drawn with (40px margin, CSS pixels — DPR-independent)
    const { score } = scoreTrace(guideSamples, buf, {
      originX: GLYPH_MARGIN,
      originY: GLYPH_MARGIN,
      scaleX: (w - GLYPH_MARGIN * 2) / 100,
      scaleY: (h - GLYPH_MARGIN * 2) / 100,
    });
    setAccuracyScore(score);
    // Rewards and lesson progress only for a passing trace
    if (score >= TRACE_PASS_SCORE) onTraceComplete?.(currentGlyph.id, score);
  };

  const selectGlyph = (glyph: AkkhaGlyph) => {
    if (glyph.id === currentGlyph.id) return;
    setCurrentGlyph(glyph);
    clearCanvas();
  };

  const filteredGlyphs = ALL_AKKHA_GLYPHS.filter((g) => {
    if (activeTab === 'vowels') return g.category === 'vowel';
    if (activeTab === 'consonants') return g.category === 'consonant';
    return g.category === 'number';
  });

  const passed = accuracyScore !== null && accuracyScore >= TRACE_PASS_SCORE;

  return (
    <section
      id="sand-tracing-lab"
      aria-labelledby="sand-tracing-title"
      className={`text-ink space-y-4 ${className}`}
    >
      {/* Page heading */}
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-wider font-semibold text-accent">
          Calligraphy Studio · <span className="font-devanagari normal-case">अक्खा रिका</span>
        </p>
        <h2 id="sand-tracing-title" className="text-2xl font-heading font-semibold text-ink">
          Trace Akkha in ink
        </h2>
        <p className="sr-only">Follow the numbered dashed guide with a finger, stylus or mouse.</p>
      </header>

      {/* 1 · Current glyph */}
      <div className="flex items-center gap-4 rounded-2xl border border-line bg-surface-1 px-4 py-3">
        <span
          lang="mgp"
          className="word-akkha font-akkha text-5xl leading-none min-w-14 text-center"
          aria-hidden="true"
        >
          {currentGlyph.glyph}
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="word-primary font-heading text-2xl font-semibold">{currentGlyph.romanized}</span>
            <span lang="ne" className="word-deva text-xl">
              {currentGlyph.devalipi}
            </span>
            <span className="text-xs px-2 py-0.5 rounded-md border border-line text-ink-muted">{currentGlyph.ipa}</span>
          </div>
          <p className="text-sm text-ink-muted">
            <span className="text-ink-subtle">Sample: </span>
            <span className="word-akkha font-akkha">{currentGlyph.sampleWord.akkha}</span>{' '}
            <span className="word-primary font-semibold">{currentGlyph.sampleWord.roman}</span>{' '}
            <span lang="ne" className="word-deva">
              {currentGlyph.sampleWord.deva}
            </span>
          </p>
          <p className="hidden @md:block text-sm italic text-ink-subtle">“{currentGlyph.sampleWord.meaning}”</p>
        </div>
      </div>

      {/* 2 · Ink canvas: full column width, square, up to 28rem */}
      <div
        ref={wrapperRef}
        className="relative w-full max-w-md mx-auto aspect-square rounded-2xl overflow-hidden border border-line-strong bg-surface-1 touch-none"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onLostPointerCapture={handlePointerEnd}
          aria-label={`Tracing canvas for the Akkha letter ${currentGlyph.romanized}`}
          className="block w-full h-full cursor-crosshair select-none touch-none"
        />
        {!hasStrokes && (
          <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-1.5 pointer-events-none text-xs font-medium text-ink-subtle">
            <PenLine className="w-4 h-4" aria-hidden="true" />
            <span>Trace along the dashed guide</span>
          </div>
        )}
      </div>

      {/* Result */}
      <div aria-live="polite" className="max-w-md mx-auto w-full">
        {accuracyScore !== null && (
          <div
            className={`border rounded-2xl px-4 py-3 flex items-center justify-between gap-3 ${
              passed ? 'bg-accent-soft border-accent-line' : 'bg-surface-0 border-line'
            }`}
          >
            <div className="flex items-center gap-2">
              {passed ? (
                <CheckCircle className="w-5 h-5 text-accent" aria-hidden="true" />
              ) : (
                <RotateCcw className="w-5 h-5 text-ink-subtle" aria-hidden="true" />
              )}
              <div>
                <div className="text-xs font-medium text-ink-muted">
                  {passed ? 'Stroke matched' : `Keep practising · ${TRACE_PASS_SCORE}% to pass`}
                </div>
                <div className="text-sm font-bold tabular-nums text-ink">{accuracyScore}% accuracy</div>
              </div>
            </div>
            {!passed && (
              <button
                type="button"
                onClick={clearCanvas}
                className="min-h-11 px-3 rounded-xl text-sm font-semibold cursor-pointer text-accent hover:bg-accent-soft"
              >
                Try again
              </button>
            )}
          </div>
        )}
        {needsMoreInk && accuracyScore === null && (
          <p className="text-sm text-ink-muted text-center">Trace a little more along the guide, then check again.</p>
        )}
      </div>

      {/* 3 · Bottom action zone: actions stay pinned above the dock while the canvas is in view */}
      <div className="space-y-3">
        <div className="sticky z-20 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] -mx-2 px-2 py-2 rounded-2xl bg-surface-0/95 backdrop-blur flex items-center gap-2">
          <PronounceButton
            text={currentGlyph.devalipi}
            label={`Hear the letter ${currentGlyph.romanized}`}
            className="shrink-0"
          />
          <div className="flex-1 grid grid-cols-3 gap-2" role="group" aria-label="Trace actions">
            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              aria-pressed={showGuide}
              className={`min-h-11 px-3 rounded-xl border text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                showGuide
                  ? 'bg-accent-soft border-accent-line text-accent'
                  : 'bg-surface-0 border-line text-ink-muted hover:border-line-strong'
              }`}
            >
              {showGuide ? (
                <Eye className="w-4 h-4" aria-hidden="true" />
              ) : (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              )}
              <span>Guide</span>
            </button>
            <button
              type="button"
              onClick={clearCanvas}
              className="min-h-11 px-3 rounded-xl border border-line bg-surface-0 text-sm font-semibold text-ink-muted hover:border-line-strong flex items-center justify-center gap-1.5 transition-colors cursor-pointer active:scale-95"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Clear</span>
            </button>
            <button
              id="evaluate-trace-btn"
              type="button"
              onClick={handleCheckAccuracy}
              className="min-h-11 px-3 rounded-xl bg-accent text-on-accent text-sm font-semibold flex items-center justify-center gap-1.5 transition-opacity hover:opacity-90 cursor-pointer active:scale-95"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Check</span>
            </button>
          </div>
        </div>

        {/* Category tabs */}
        <div
          role="tablist"
          aria-label="Glyph category"
          className="grid grid-cols-3 gap-1 p-1 rounded-xl border border-line bg-surface-0 text-xs font-medium"
        >
          {SAND_TRACING_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const labelParts = tab.label.split(' ');
            const primaryLabel = labelParts[0];
            const secondaryScript = labelParts.slice(1).join(' ');

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`min-w-0 min-h-11 py-1.5 rounded-lg transition-colors flex flex-col sm:flex-row items-center justify-center gap-x-1 leading-tight cursor-pointer ${
                  isActive
                    ? 'bg-surface-1 text-ink font-bold border border-line-strong'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <span>{primaryLabel}</span>
                {secondaryScript && <span className="word-deva text-xs">{secondaryScript}</span>}
              </button>
            );
          })}
        </div>

        {/* Glyph picker: horizontal snap strip */}
        <div
          className="flex overflow-x-auto snap-x snap-mandatory gap-2 pb-1 -mx-1 px-1 scrollbar-none"
          aria-label="Choose a glyph to trace"
        >
          {filteredGlyphs.map((glyph) => {
            const isSelected = glyph.id === currentGlyph.id;
            return (
              <button
                key={glyph.id}
                id={`select-glyph-${glyph.id}`}
                type="button"
                onClick={() => selectGlyph(glyph)}
                aria-pressed={isSelected}
                aria-label={`${glyph.romanized} (${glyph.devalipi})`}
                className={`snap-start shrink-0 min-w-14 min-h-14 px-2 py-1.5 rounded-xl border flex flex-col items-center justify-center cursor-pointer transition-colors ${
                  isSelected ? 'bg-accent-soft border-accent' : 'bg-surface-0 border-line hover:border-line-strong'
                }`}
              >
                <span className="word-akkha font-akkha text-2xl leading-none">{glyph.glyph}</span>
                <span className="mt-1 text-xs word-primary">{glyph.romanized}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
