import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useModalBackHandler } from '../hooks/useModalBackHandler';
import type { VehicleRecord } from '../types/workshop';

interface VehicleQrModalProps {
  vehicle: VehicleRecord;
  onClose: () => void;
}

export function buildVehicleQrPayload(plate: string): string {
  return `TALLERPRO:PLATE:${plate.trim().toUpperCase()}`;
}

export function VehicleQrModal({ vehicle, onClose }: VehicleQrModalProps) {
  useModalBackHandler(onClose);

  const [cardDataUrl, setCardDataUrl] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [isSharing, setIsSharing] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function renderCard() {
      const qrPayload = buildVehicleQrPayload(vehicle.plate);
      const qrDataUrl = await QRCode.toDataURL(qrPayload, {
        width: 440,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#0F141B',
          light: '#FFFFFF',
        },
      });

      const qrImg = new Image();
      qrImg.onload = () => {
        if (cancelled) return;

        const width = 640;
        const height = 820;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Background
        ctx.fillStyle = '#0F141B';
        ctx.fillRect(0, 0, width, height);

        // Inner card frame
        ctx.fillStyle = '#171C23';
        ctx.strokeStyle = '#30353D';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(24, 24, width - 48, height - 48, 24);
        ctx.fill();
        ctx.stroke();

        // Top vibrant orange bar
        ctx.fillStyle = '#FF6B1A';
        ctx.beginPath();
        ctx.roundRect(24, 24, width - 48, 14, [24, 24, 0, 0]);
        ctx.fill();

        // Header text
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 32px "Red Hat Display", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('TALLERPRO', width / 2, 92);

        ctx.fillStyle = '#C2C6D0';
        ctx.font = '600 18px "Commissioner", sans-serif';
        ctx.fillText('PASE QR DE RECEPCIÓN RÁPIDA', width / 2, 124);

        // White QR container
        const qrBoxSize = 440;
        const qrX = (width - qrBoxSize) / 2;
        const qrY = 152;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(qrX - 16, qrY - 16, qrBoxSize + 32, qrBoxSize + 32, 20);
        ctx.fill();
        ctx.drawImage(qrImg, qrX, qrY, qrBoxSize, qrBoxSize);

        // Plate pill
        const pillW = 320;
        const pillH = 60;
        const pillX = (width - pillW) / 2;
        const pillY = 636;
        ctx.fillStyle = '#252A32';
        ctx.strokeStyle = '#FF6B1A';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 32px "Reddit Mono", monospace';
        ctx.fillText(vehicle.plate, width / 2, pillY + 42);

        // Vehicle & Owner footer
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '600 22px "Red Hat Display", sans-serif';
        ctx.fillText(`${vehicle.make} ${vehicle.model} ${vehicle.year}`, width / 2, 736);

        ctx.fillStyle = '#C2C6D0';
        ctx.font = '400 18px "Commissioner", sans-serif';
        ctx.fillText(`Propietario: ${vehicle.ownerName}`, width / 2, 768);

        setCardDataUrl(canvas.toDataURL('image/png'));
      };
      qrImg.src = qrDataUrl;
    }

    void renderCard();
    return () => {
      cancelled = true;
    };
  }, [vehicle]);

  const getPngFile = async (): Promise<File | null> => {
    if (!cardDataUrl) return null;
    const response = await fetch(cardDataUrl);
    const blob = await response.blob();
    return new File([blob], `TallerPro-QR-${vehicle.plate}.png`, { type: 'image/png' });
  };

  const handleDownload = () => {
    if (!cardDataUrl) return;
    const link = document.createElement('a');
    link.href = cardDataUrl;
    link.download = `TallerPro-QR-${vehicle.plate}.png`;
    link.click();
    setStatusMessage('Imagen QR descargada en formato PNG.');
  };

  const handleShare = async () => {
    if (!cardDataUrl) return;
    setIsSharing(true);
    setStatusMessage('');

    try {
      const file = await getPngFile();
      if (
        file &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: `QR TallerPro — ${vehicle.plate}`,
          text: `Pase QR de recepción rápida para ${vehicle.make} ${vehicle.model} (${vehicle.plate}).`,
          files: [file],
        });
        setStatusMessage('Imagen QR compartida correctamente.');
      } else {
        handleDownload();
        setStatusMessage(
          'Tu navegador no soporta compartir archivos directo; descargamos el PNG para enviarlo por WhatsApp.'
        );
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        handleDownload();
      }
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vehicle-qr-title"
      className="fixed inset-0 z-50 bg-dark-surface-container-lowest/85 flex items-center justify-center p-gutter-md overflow-y-auto"
    >
      <div className="w-full max-w-md rounded-xl bg-dark-surface border border-dark-outline-variant overflow-hidden flex flex-col">
        <div className="bg-dark-surface-container-low border-b border-dark-outline-variant px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
          <div className="flex flex-col">
            <h2 id="vehicle-qr-title" className="font-title text-title-lg text-dark-on-surface">
              Código QR del vehículo
            </h2>
            <span className="font-mono text-label-sm text-accent tabular-nums">
              {vehicle.plate} · {vehicle.make} {vehicle.model}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de QR"
            className="inline-flex items-center justify-center w-10 h-10 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-dark-primary transition-colors"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="p-gutter-lg flex flex-col items-center gap-gutter-md">
          {cardDataUrl ? (
            <img
              src={cardDataUrl}
              alt={`Código QR para ${vehicle.plate}`}
              className="w-full max-w-[290px] rounded-lg border border-dark-outline-variant"
            />
          ) : (
            <div className="w-full max-w-[290px] aspect-[640/820] rounded-lg bg-dark-surface-container border border-dark-outline-variant flex items-center justify-center font-body text-body-md text-dark-on-surface-variant">
              Generando tarjeta QR...
            </div>
          )}

          {statusMessage && (
            <p className="font-label text-label-sm text-success text-center">{statusMessage}</p>
          )}

          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <button
              type="button"
              disabled={!cardDataUrl || isSharing}
              onClick={handleShare}
              className="inline-flex items-center justify-center gap-gutter-xs min-h-12 px-gutter-md rounded bg-dark-primary text-dark-on-primary font-label text-label-md hover:bg-accent/90 disabled:opacity-50 transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                share
              </span>
              <span>Compartir imagen</span>
            </button>

            <button
              type="button"
              disabled={!cardDataUrl}
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-gutter-xs min-h-12 px-gutter-md rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-label text-label-md hover:border-dark-primary disabled:opacity-50 transition-colors"
            >
              <span className="material-symbols-outlined text-[20px] text-accent" aria-hidden="true">
                download
              </span>
              <span>Descargar PNG</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
