import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { Ref } from 'react';

export interface SignaturePadHandle {
  clear: () => void;
  getDataUrl: () => string | null;
  hasStrokes: () => boolean;
}

interface SignaturePadProps {
  ref?: Ref<SignaturePadHandle>;
  initialSignature?: string;
  onChange?: (hasSignature: boolean) => void;
}

export function SignaturePad({ ref, initialSignature, onChange }: SignaturePadProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const hasStrokesRef = useRef(false);
  const [hasDrawn, setHasDrawn] = useState(Boolean(initialSignature));

  // Size canvas cleanly to match container & devicePixelRatio
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const setupCanvas = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dpr = window.devicePixelRatio || 1;
      const existingData = hasStrokesRef.current ? canvas.toDataURL('image/png') : initialSignature;

      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (existingData) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, rect.width, rect.height);
          hasStrokesRef.current = true;
          setHasDrawn(true);
        };
        img.src = existingData;
      }
    };

    setupCanvas();
    const observer = new ResizeObserver(() => setupCanvas());
    observer.observe(container);
    return () => observer.disconnect();
  }, [initialSignature]);

  useImperativeHandle(ref, () => ({
    clear: () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
      hasStrokesRef.current = false;
      setHasDrawn(false);
      onChange?.(false);
    },
    getDataUrl: () => {
      const canvas = canvasRef.current;
      if (!canvas || !hasStrokesRef.current) return null;
      return canvas.toDataURL('image/png');
    },
    hasStrokes: () => hasStrokesRef.current,
  }));

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.1, y + 0.1);
    ctx.stroke();

    isDrawingRef.current = true;
    if (!hasStrokesRef.current) {
      hasStrokesRef.current = true;
      setHasDrawn(true);
      onChange?.(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative rounded-lg bg-dark-surface-container-high border-2 border-dashed border-dark-outline p-gutter-md h-52 flex flex-col justify-end items-center overflow-hidden select-none"
    >
      <canvas
        ref={canvasRef}
        aria-label="Área táctil para firma digital del cliente"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="absolute inset-0 w-full h-full cursor-crosshair touch-none"
      />
      <div className="pointer-events-none relative z-10 w-full max-w-md flex flex-col items-center gap-gutter-sm pb-gutter-xs">
        <div className="w-full border-b border-dashed border-dark-outline-variant" />
        <span className="font-body text-body-md text-dark-on-surface-variant text-center">
          {hasDrawn
            ? 'Firma registrada · Puedes limpiar y volver a firmar si es necesario'
            : 'Firme aquí con su dedo o mouse para autorizar el trabajo'}
        </span>
      </div>
    </div>
  );
}
