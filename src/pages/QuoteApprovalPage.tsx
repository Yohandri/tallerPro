import { useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DualPrice } from '../components/DualPrice';
import { OrderWorkflowBar } from '../components/OrderWorkflowBar';
import { SignaturePad } from '../components/SignaturePad';
import type { SignaturePadHandle } from '../components/SignaturePad';
import { formatDualText, formatUSD, useCurrencySettings } from '../services/currency';
import {
  authorizeWorkOrder,
  getVehicleById,
  getWorkOrderById,
} from '../services/storage';
import type { WorkOrder } from '../types/workshop';

export function QuoteApprovalPage() {
  const { ordenId = '' } = useParams();
  const signatureRef = useRef<SignaturePadHandle | null>(null);
  const currency = useCurrencySettings();

  const [order, setOrder] = useState<WorkOrder | undefined>(() => getWorkOrderById(ordenId));
  const [hasSignature, setHasSignature] = useState<boolean>(() =>
    Boolean(getWorkOrderById(ordenId)?.signatureDataUrl)
  );
  const [signatureError, setSignatureError] = useState('');
  const [shareToast, setShareToast] = useState(false);
  const [authorizedBanner, setAuthorizedBanner] = useState(false);

  const vehicle = useMemo(
    () => (order ? getVehicleById(order.vehicleId) : undefined),
    [order]
  );

  if (!order) {
    return (
      <main className="flex-1 w-full max-w-3xl mx-auto px-page-margin py-gutter-xl">
        <div className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
          <span className="material-symbols-outlined text-[40px] text-dark-error" aria-hidden="true">
            error
          </span>
          <h1 className="font-headline text-headline-md text-dark-on-surface">
            Orden no encontrada
          </h1>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-gutter-sm min-h-12 px-gutter-lg rounded bg-dark-primary text-dark-on-primary font-label text-label-md"
          >
            Volver al Dashboard
          </Link>
        </div>
      </main>
    );
  }

  const laborSubtotal = order.tasks.reduce((sum, task) => sum + task.laborCost, 0);
  const partsSubtotal = order.parts.reduce(
    (sum, part) => sum + part.unitPrice * part.quantity,
    0
  );
  const subtotal = laborSubtotal + partsSubtotal;
  const ivaAmount = subtotal * currency.ivaRate;
  const grandTotal = subtotal + ivaAmount;
  const ivaPercentLabel = Math.round(currency.ivaRate * 100);

  const progressPct = Math.round(
    (order.completedTasks / Math.max(1, order.totalTasks)) * 100
  );

  const issueDate = new Date(order.createdAt);
  const validUntil = new Date(issueDate.getTime() + 15 * 24 * 60 * 60 * 1000);
  const dateFormatter = new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const handleClearSignature = () => {
    signatureRef.current?.clear();
    setHasSignature(false);
    setSignatureError('');
  };

  const handleAuthorize = () => {
    const dataUrl = signatureRef.current?.getDataUrl();
    if (!dataUrl && !order.signatureDataUrl) {
      setSignatureError(
        'Por favor solicita la firma del cliente en el recuadro antes de autorizar la orden.'
      );
      return;
    }

    const updated = authorizeWorkOrder(order.id, dataUrl ?? order.signatureDataUrl ?? '');
    if (updated) {
      setOrder(updated);
      setSignatureError('');
      setAuthorizedBanner(true);
    }
  };

  const handleShareQuote = async () => {
    const text = [
      `TallerPro — Cotización #${order.orderNumber}`,
      `Vehículo: ${order.vehicleTitle} (${order.plate})`,
      `Cliente: ${order.ownerName}`,
      `Mano de obra: ${formatDualText(laborSubtotal, currency)}`,
      `Repuestos: ${formatDualText(partsSubtotal, currency)}`,
      `Subtotal: ${formatDualText(subtotal, currency)}`,
      `IVA (${ivaPercentLabel}%): ${formatDualText(ivaAmount, currency)}`,
      `Total General: ${formatDualText(grandTotal, currency)}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored in non-secure contexts
    }
    setShareToast(true);
    window.setTimeout(() => setShareToast(false), 3000);
  };

  return (
    <div className="min-h-full flex flex-col bg-dark-surface">
      {/* Contextual Header */}
      <header className="sticky top-0 z-10 bg-dark-surface-container-low border-b border-dark-outline-variant">
        <div className="max-w-3xl mx-auto px-page-margin py-gutter-md flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <Link
              to={`/orden/${order.id}`}
              aria-label="Volver a orden de trabajo"
              className="inline-flex items-center justify-center w-12 h-12 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-dark-primary hover:bg-dark-surface-container-highest transition-colors duration-state-change shrink-0"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                arrow_back
              </span>
            </Link>
            <div className="flex flex-col min-w-0">
              <h1 className="font-title text-title-lg text-dark-on-surface leading-none truncate">
                Presupuesto y aprobación
              </h1>
              <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums mt-1 truncate">
                Orden #{order.orderNumber} · Cotización
              </span>
            </div>
          </div>

          {order.authorizedAt ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-success/15 text-success font-label text-label-sm shrink-0">
              <span className="w-2 h-2 rounded-full bg-success" aria-hidden="true" />
              Autorizada
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-warning/15 text-warning font-label text-label-sm shrink-0">
              <span className="w-2 h-2 rounded-full bg-warning" aria-hidden="true" />
              Pendiente de firma
            </span>
          )}
        </div>
      </header>

      <OrderWorkflowBar
        orderId={order.id}
        damagesCount={order.damages.length}
        progressPct={progressPct}
        authorized={Boolean(order.authorizedAt)}
      />

      {/* Main Quote & Approval Workspace */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-xl">
        {authorizedBanner && (
          <div
            role="status"
            className="rounded-md bg-success/15 border border-success p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md"
          >
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-success shrink-0" aria-hidden="true">
                verified
              </span>
              <span className="font-label text-label-md text-dark-on-surface">
                Orden #{order.orderNumber} autorizada. Su estado cambió a{' '}
                <strong className="text-success">En Reparación</strong>.
              </span>
            </div>
            <div className="flex items-center gap-gutter-xs">
              <Link
                to={`/orden/${order.id}`}
                className="px-gutter-md py-2 rounded bg-dark-surface-container-high border border-dark-outline-variant hover:border-dark-primary font-label text-label-sm text-dark-on-surface"
              >
                Ir a Orden
              </Link>
              <Link
                to="/dashboard"
                className="px-gutter-md py-2 rounded bg-dark-primary text-dark-on-primary font-label text-label-sm"
              >
                Ver Dashboard
              </Link>
            </div>
          </div>
        )}

        {/* BLOQUE 1: Resumen del vehículo y cliente */}
        <section aria-labelledby="quote-summary-heading" className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2
              id="quote-summary-heading"
              className="font-headline text-headline-md text-dark-on-surface"
            >
              Resumen de cotización
            </h2>
            <span className="font-mono text-mono-md text-accent tabular-nums shrink-0">
              #{order.orderNumber}
            </span>
          </div>

          <article className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md pb-gutter-md border-b border-dark-outline-variant">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-headline text-headline-md text-dark-on-surface">
                  {order.vehicleTitle}
                </span>
                <span className="font-body text-body-md text-dark-on-surface-variant">
                  Cliente: {order.ownerName}
                  {vehicle?.ownerPhone ? ` (${vehicle.ownerPhone})` : ''}
                </span>
              </div>
              <span className="self-start sm:self-center font-mono text-mono-lg tabular-nums px-gutter-md py-gutter-xs rounded-sm bg-dark-surface-container-highest text-dark-on-surface border border-dark-primary shrink-0">
                {order.plate}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  Fecha de emisión
                </span>
                <span className="font-label text-label-md text-dark-on-surface tabular-nums">
                  {dateFormatter.format(issueDate)}
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  Validez de cotización
                </span>
                <span className="font-label text-label-md text-dark-on-surface tabular-nums">
                  15 días (hasta {dateFormatter.format(validUntil)})
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  Técnico responsable
                </span>
                <span className="font-label text-label-md text-dark-on-surface">
                  {order.technicianName}
                </span>
              </div>
            </div>
          </article>
        </section>

        {/* BLOQUE 2: Desglose transparente de costos */}
        <section aria-labelledby="cost-breakdown-heading" className="flex flex-col gap-gutter-md">
          <h2
            id="cost-breakdown-heading"
            className="font-headline text-headline-md text-dark-on-surface"
          >
            Desglose de costos
          </h2>

          {/* Mano de obra */}
          <div className="rounded-lg bg-dark-surface-container border border-dark-outline-variant overflow-hidden">
            <div className="px-gutter-lg py-gutter-md bg-dark-surface-container-high border-b border-dark-outline-variant flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-accent" aria-hidden="true">
                  engineering
                </span>
                <h3 className="font-title text-title-lg text-dark-on-surface">Mano de obra</h3>
              </div>
              <DualPrice
                amountUsd={laborSubtotal}
                align="right"
                usdClassName="font-mono text-mono-md text-dark-on-surface tabular-nums shrink-0"
              />
            </div>

            {order.tasks.length === 0 ? (
              <div className="px-gutter-lg py-gutter-md font-body text-body-md text-dark-on-surface-variant">
                Sin conceptos de mano de obra registrados.
              </div>
            ) : (
              <div className="divide-y divide-dark-outline-variant">
                {order.tasks.map((task) => (
                  <div
                    key={task.id}
                    className="px-gutter-lg py-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-xs"
                  >
                    <div className="flex flex-col">
                      <span className="font-body text-body-lg text-dark-on-surface">
                        {task.title}
                      </span>
                      <span className="font-body text-body-md text-dark-on-surface-variant tabular-nums">
                        Cant: 1 serv. · Est: {task.durationMinutes} min · Unitario:{' '}
                        {formatUSD(task.laborCost)}
                      </span>
                    </div>
                    <DualPrice
                      amountUsd={task.laborCost}
                      align="right"
                      usdClassName="font-mono text-mono-md text-dark-on-surface tabular-nums shrink-0"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Repuestos / Materiales */}
          <div className="rounded-lg bg-dark-surface-container border border-dark-outline-variant overflow-hidden">
            <div className="px-gutter-lg py-gutter-md bg-dark-surface-container-high border-b border-dark-outline-variant flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-accent" aria-hidden="true">
                  inventory_2
                </span>
                <h3 className="font-title text-title-lg text-dark-on-surface">
                  Repuestos / Materiales
                </h3>
              </div>
              <DualPrice
                amountUsd={partsSubtotal}
                align="right"
                usdClassName="font-mono text-mono-md text-dark-on-surface tabular-nums shrink-0"
              />
            </div>

            {order.parts.length === 0 ? (
              <div className="px-gutter-lg py-gutter-md font-body text-body-md text-dark-on-surface-variant">
                Sin repuestos asignados en esta orden.
              </div>
            ) : (
              <div className="divide-y divide-dark-outline-variant">
                {order.parts.map((part) => (
                  <div
                    key={part.partId}
                    className="px-gutter-lg py-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-xs"
                  >
                    <div className="flex flex-col">
                      <span className="font-body text-body-lg text-dark-on-surface">
                        {part.name} ({part.sku})
                      </span>
                      <span className="font-body text-body-md text-dark-on-surface-variant tabular-nums">
                        Cant: {part.quantity} {part.unitLabel} · Unitario:{' '}
                        {formatUSD(part.unitPrice)}
                      </span>
                    </div>
                    <DualPrice
                      amountUsd={part.unitPrice * part.quantity}
                      align="right"
                      usdClassName="font-mono text-mono-md text-dark-on-surface tabular-nums shrink-0"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Totals Summary Block */}
          <div className="rounded-lg bg-dark-surface-container-high border border-dark-primary p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-md">
              <span className="font-body text-body-lg text-dark-on-surface-variant">Subtotal</span>
              <DualPrice
                amountUsd={subtotal}
                align="right"
                showUsdSuffix
                usdClassName="font-mono text-mono-md text-dark-on-surface tabular-nums"
              />
            </div>
            <div className="flex items-center justify-between gap-gutter-md pb-gutter-sm border-b border-dark-outline-variant">
              <span className="font-body text-body-lg text-dark-on-surface-variant">
                Impuestos (IVA {ivaPercentLabel}%)
              </span>
              <DualPrice
                amountUsd={ivaAmount}
                align="right"
                showUsdSuffix
                usdClassName="font-mono text-mono-md text-dark-on-surface tabular-nums"
              />
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-gutter-md pt-gutter-xs">
              <span className="font-headline text-headline-md text-dark-on-surface">
                Total General
              </span>
              <DualPrice
                amountUsd={grandTotal}
                align="right"
                showUsdSuffix
                usdClassName="font-display text-display-md-mobile md:text-display-md text-accent tabular-nums"
                vesClassName="font-mono text-mono-md text-dark-on-surface-variant tabular-nums"
              />
            </div>
          </div>
        </section>

        {/* BLOQUE 3: Recuadro de Firma Digital */}
        <section aria-labelledby="signature-heading" className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2
              id="signature-heading"
              className="font-headline text-headline-md text-dark-on-surface"
            >
              Firma digital de autorización
            </h2>
            <button
              type="button"
              onClick={handleClearSignature}
              className="inline-flex items-center gap-gutter-xs min-h-10 px-gutter-md py-gutter-xs rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-dark-primary transition-colors duration-state-change shrink-0"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                ink_eraser
              </span>
              <span className="font-label text-label-md">Limpiar firma</span>
            </button>
          </div>

          {signatureError && (
            <div
              role="alert"
              className="rounded-md bg-dark-error/15 border border-dark-error px-gutter-md py-gutter-sm font-label text-label-md text-dark-error"
            >
              {signatureError}
            </div>
          )}

          <SignaturePad
            ref={signatureRef}
            initialSignature={order.signatureDataUrl}
            onChange={(signed) => {
              setHasSignature(signed);
              if (signed) setSignatureError('');
            }}
          />
        </section>
      </main>

      {/* Bottom Actions */}
      <footer className="mt-auto bg-dark-surface-container-low border-t border-dark-outline-variant">
        <div className="max-w-3xl mx-auto px-page-margin py-gutter-md flex flex-col gap-gutter-sm">
          {shareToast && (
            <span className="font-label text-label-sm text-success text-center">
              Resumen de cotización copiado al portapapeles para compartir por WhatsApp.
            </span>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <button
              type="button"
              onClick={handleShareQuote}
              className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-14 px-gutter-lg py-gutter-md rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-label hover:border-dark-primary hover:bg-dark-surface-container-highest active:scale-[0.99] transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-success" aria-hidden="true">
                share
              </span>
              <span className="font-label text-label-lg">Compartir PDF / WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={handleAuthorize}
              className={`w-full inline-flex items-center justify-center gap-gutter-sm min-h-14 px-gutter-lg py-gutter-md rounded font-label active:scale-[0.99] transition-colors duration-state-change ${
                hasSignature
                  ? 'bg-dark-primary text-dark-on-primary hover:bg-accent/90'
                  : 'bg-dark-primary/80 text-dark-on-primary hover:bg-dark-primary'
              }`}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                draw
              </span>
              <span className="font-label text-label-lg">
                {order.authorizedAt ? 'Actualizar autorización' : 'Autorizar orden de trabajo'}
              </span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
