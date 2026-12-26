import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { Eraser, PenLine } from 'lucide-react';

interface SignaturePadProps {
  id: string;
  label: string;
  value: string;
  onChange: (dataUrl: string) => void;
  disabled?: boolean;
  error?: string;
}

export function SignaturePad({
  id,
  label,
  value,
  onChange,
  disabled = false,
  error,
}: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const hasStrokeRef = useRef(Boolean(value));
  const [hasContent, setHasContent] = useState(Boolean(value));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(dpr, dpr);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#1D2228';
        ctx.lineWidth = 2.4;
      }
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, rect.width, rect.height);
    if (value) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, rect.width, rect.height);
        ctx.drawImage(img, 0, 0, rect.width, rect.height);
      };
      img.src = value;
      hasStrokeRef.current = true;
      setHasContent(true);
    } else {
      hasStrokeRef.current = false;
      setHasContent(false);
    }
  }, [value]);

  function getPoint(event: PointerEvent<HTMLCanvasElement>): { x: number; y: number } {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  }

  function handlePointerDown(event: PointerEvent<HTMLCanvasElement>) {
    if (disabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);

    const point = getPoint(event);
    drawingRef.current = true;
    lastPointRef.current = point;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#1D2228';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(point.x, point.y);
      ctx.lineTo(point.x + 0.1, point.y + 0.1);
      ctx.stroke();
    }
    hasStrokeRef.current = true;
    setHasContent(true);
  }

  function handlePointerMove(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current || disabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    event.preventDefault();

    const ctx = canvas.getContext('2d');
    const last = lastPointRef.current;
    if (!ctx || !last) return;

    const next = getPoint(event);
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(next.x, next.y);
    ctx.stroke();
    lastPointRef.current = next;
  }

  function handlePointerUp(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPointRef.current = null;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
    if (hasStrokeRef.current) {
      onChange(canvas.toDataURL('image/png'));
    }
  }

  function handleClear() {
    if (disabled) return;
    const canvas = canvasRef.current;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, rect.width, rect.height);
      }
    }
    hasStrokeRef.current = false;
    setHasContent(false);
    onChange('');
  }

  return (
    <div className="w-full">
      <div className="flex items-center justify-between gap-3 mb-2">
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
        </label>
        <button
          type="button"
          onClick={handleClear}
          disabled={disabled || !hasContent}
          className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-medium text-ink-secondary bg-white border border-line rounded-lg hover:bg-canvas hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          aria-label={`${label} 지우기`}
        >
          <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
          지우기
        </button>
      </div>

      <div
        className={`relative rounded-xl border bg-white overflow-hidden transition-colors ${
          error ? 'border-brand ring-1 ring-brand/30' : 'border-line-strong'
        } ${disabled ? 'bg-canvas opacity-75' : ''}`}
      >
        <canvas
          id={id}
          data-testid={`signature-canvas-${id}`}
          data-signed={hasContent ? 'true' : 'false'}
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          aria-label={label}
          className="block w-full h-32 sm:h-36 touch-none cursor-crosshair select-none"
        />
        {!hasContent && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-sm text-ink-muted">
            <PenLine className="w-4 h-4" aria-hidden="true" />
            <span>이곳에 마우스 또는 손가락으로 서명해 주세요 (인)</span>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-brand">
          {error}
        </p>
      )}
    </div>
  );
}
