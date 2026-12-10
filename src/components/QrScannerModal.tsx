import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { useModalBackHandler } from '../hooks/useModalBackHandler';

interface QrScannerModalProps {
  onDetected: (plate: string) => void;
  onClose: () => void;
}

function extractPlateFromQr(rawValue: string): string {
  const trimmed = rawValue.trim();

  // Format 1: TALLERPRO:PLATE:ABC-482-M
  const prefixMatch = trimmed.match(/^TALLERPRO:PLATE:(.+)$/i);
  if (prefixMatch?.[1]) {
    return prefixMatch[1].trim().toUpperCase();
  }

  // Format 2: URL containing ?placa=ABC-482-M
  try {
    const parsedUrl = new URL(trimmed);
    const placaParam = parsedUrl.searchParams.get('placa');
    if (placaParam) {
      return placaParam.trim().toUpperCase();
    }
  } catch {
    // Not a URL, fall through to plain text
  }

  // Format 3: Plain plate text
  return trimmed.toUpperCase();
}

export function QrScannerModal({ onDetected, onClose }: QrScannerModalProps) {
  useModalBackHandler(() => {
    stopCamera();
    onClose();
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const detectedRef = useRef(false);

  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'unavailable'>('starting');
  const [errorMessage, setErrorMessage] = useState('');

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    let active = true;

    async function startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraState('unavailable');
        setErrorMessage(
          'Este navegador o dispositivo no tiene acceso a la cámara. Puedes subir una imagen QR desde tu galería.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
        }
        setCameraState('active');

        let lastScanTime = 0;
        const scanFrame = (timestamp: number) => {
          if (!active || detectedRef.current) return;

          if (timestamp - lastScanTime >= 120) {
            lastScanTime = timestamp;
            const v = videoRef.current;
            const c = canvasRef.current;
            if (v && c && v.readyState === v.HAVE_ENOUGH_DATA && v.videoWidth > 0) {
              c.width = v.videoWidth;
              c.height = v.videoHeight;
              const ctx = c.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(v, 0, 0, c.width, c.height);
                const imgData = ctx.getImageData(0, 0, c.width, c.height);
                const code = jsQR(imgData.data, imgData.width, imgData.height, {
                  inversionAttempts: 'dontInvert',
                });
                if (code?.data) {
                  detectedRef.current = true;
                  stopCamera();
                  onDetected(extractPlateFromQr(code.data));
                  return;
                }
              }
            }
          }

          rafRef.current = requestAnimationFrame(scanFrame);
        };

        rafRef.current = requestAnimationFrame(scanFrame);
      } catch (err) {
        if (!active) return;
        setCameraState('unavailable');
        const name = (err as Error)?.name;
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setErrorMessage(
            'Permiso de cámara denegado. Habilita la cámara en tu navegador o sube una imagen QR.'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setErrorMessage(
            'No se detectó ninguna cámara activa en este dispositivo. Puedes leer un QR desde imagen.'
          );
        } else {
          setErrorMessage(
            'No se pudo iniciar la cámara. Asegúrate de estar en HTTPS o sube una imagen QR.'
          );
        }
      }
    }

    void startCamera();

    return () => {
      active = false;
      stopCamera();
    };
  }, [onDetected]);

  const handleUploadQrImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (code?.data) {
          stopCamera();
          onDetected(extractPlateFromQr(code.data));
        } else {
          setErrorMessage('No se detectó ningún código QR válido en la imagen seleccionada.');
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-scanner-title"
      className="fixed inset-0 z-50 bg-dark-surface-container-lowest/90 flex items-center justify-center p-gutter-md"
    >
      <div className="w-full max-w-lg rounded-xl bg-dark-surface border border-dark-outline-variant overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-dark-surface-container-low border-b border-dark-outline-variant px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-accent" aria-hidden="true">
              qr_code_scanner
            </span>
            <div className="flex flex-col">
              <h2 id="qr-scanner-title" className="font-title text-title-lg text-dark-on-surface">
                Escaneo rápido QR
              </h2>
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                Apunta al código QR del vehículo
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Cerrar escáner"
            className="inline-flex items-center justify-center w-10 h-10 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-dark-primary transition-colors"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {/* Camera Viewport */}
        <div className="p-gutter-lg flex flex-col gap-gutter-md">
          <div className="relative w-full aspect-square max-h-80 rounded-lg bg-dark-surface-container-lowest border border-dark-outline-variant overflow-hidden flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${
                cameraState === 'active' ? 'block' : 'hidden'
              }`}
            />
            <canvas ref={canvasRef} className="hidden" />

            {cameraState === 'starting' && (
              <div className="flex flex-col items-center gap-gutter-sm text-center p-gutter-md">
                <span className="material-symbols-outlined text-[40px] text-accent animate-pulse">
                  videocam
                </span>
                <span className="font-label text-label-md text-dark-on-surface-variant">
                  Activando cámara del dispositivo...
                </span>
              </div>
            )}

            {cameraState === 'unavailable' && (
              <div className="flex flex-col items-center gap-gutter-sm text-center p-gutter-lg">
                <span className="material-symbols-outlined text-[42px] text-warning">
                  no_photography
                </span>
                <p className="font-body text-body-md text-dark-on-surface-variant">
                  {errorMessage}
                </p>
              </div>
            )}

            {/* Viewfinder Corner Reticles when active */}
            {cameraState === 'active' && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="w-52 h-52 relative">
                  <span className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-dark-primary rounded-tl" />
                  <span className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-dark-primary rounded-tr" />
                  <span className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-dark-primary rounded-bl" />
                  <span className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-dark-primary rounded-br" />
                </div>
              </div>
            )}
          </div>

          {errorMessage && cameraState === 'active' && (
            <p className="font-label text-label-sm text-dark-error text-center">{errorMessage}</p>
          )}

          {/* Fallback: Upload QR Image from gallery */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-gutter-sm">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadQrImage}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 inline-flex items-center justify-center gap-gutter-xs min-h-12 px-gutter-md rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-label text-label-md hover:border-dark-primary transition-colors"
            >
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                image_search
              </span>
              <span>Leer QR desde imagen</span>
            </button>

            <button
              type="button"
              onClick={() => {
                stopCamera();
                onClose();
              }}
              className="min-h-12 px-gutter-lg rounded bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface font-label text-label-md transition-colors"
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
