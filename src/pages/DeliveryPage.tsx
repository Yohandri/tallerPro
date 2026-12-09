import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DualPrice } from '../components/DualPrice';
import { OrderWorkflowBar } from '../components/OrderWorkflowBar';
import { SignaturePad } from '../components/SignaturePad';
import type { SignaturePadHandle } from '../components/SignaturePad';
import {
  formatDualText,
  formatUSD,
  formatVES,
  hasActiveVesRate,
  useCurrencySettings,
} from '../services/currency';
import { IS_MOCK_ENABLED, completeAndCloseOrder, getWorkOrderById } from '../services/storage';
import type { CompletedOrderRecord, PaymentMethod } from '../types/workshop';

const QA_ITEMS = [
  { id: 'qa-road', label: 'Prueba de ruta realizada' },
  { id: 'qa-fluids', label: 'Nivel de fluidos verificado' },
  { id: 'qa-clean', label: 'Interior limpio / sin residuos' },
  { id: 'qa-old-parts', label: 'Repuestos viejos guardados' },
];

const PAYMENT_METHODS: Array<{ method: PaymentMethod; icon: string }> = [
  { method: 'Efectivo', icon: 'payments' },
  { method: 'Tarjeta', icon: 'credit_card' },
  { method: 'Transferencia / Pago Móvil', icon: 'account_balance' },
  { method: 'Mixto', icon: 'splitscreen' },
];

export function DeliveryPage() {
  const { ordenId = '' } = useParams();
  const signatureRef = useRef<SignaturePadHandle | null>(null);
  const currency = useCurrencySettings();

  const [order] = useState(() => getWorkOrderById(ordenId));
  const [qaChecked, setQaChecked] = useState<Record<string, boolean>>({
    'qa-road': true,
    'qa-fluids': true,
    'qa-clean': true,
    'qa-old-parts': true,
  });

  const [depositStr, setDepositStr] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tarjeta');
  const [paymentRef, setPaymentRef] = useState(IS_MOCK_ENABLED ? 'POS-849201' : '');
  const [errorMsg, setErrorMsg] = useState('');
  const [receiptToast, setReceiptToast] = useState(false);
  const [closedRecord, setClosedRecord] = useState<CompletedOrderRecord | null>(null);

  if (!order && !closedRecord) {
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

  if (closedRecord) {
    return (
      <main className="flex-1 w-full max-w-3xl mx-auto px-page-margin py-gutter-xl flex flex-col justify-center">
        <section className="rounded-lg bg-dark-surface-container border border-success p-gutter-xl flex flex-col items-center text-center gap-gutter-lg">
          <div className="w-16 h-16 rounded-full bg-success/15 border border-success flex items-center justify-center">
            <span className="material-symbols-outlined text-[36px] text-success" aria-hidden="true">
              verified
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-dark-on-surface">
              Entrega confirmada y orden cerrada
            </h1>
            <p className="font-body text-body-lg text-dark-on-surface-variant">
              Orden <span className="font-mono text-accent">#{closedRecord.orderNumber}</span> ·{' '}
              {closedRecord.vehicleTitle} ({closedRecord.plate})
            </p>
          </div>

          <div className="w-full max-w-md rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-xs text-left">
            <div className="flex justify-between font-body text-body-md">
              <span className="text-dark-on-surface-variant">Total cobrado</span>
              <DualPrice
                amountUsd={closedRecord.grandTotal}
                align="right"
                showUsdSuffix
                usdClassName="font-mono text-dark-on-surface tabular-nums"
              />
            </div>
            <div className="flex justify-between font-body text-body-md">
              <span className="text-dark-on-surface-variant">Método de pago</span>
              <span className="font-label text-dark-on-surface">{closedRecord.paymentMethod}</span>
            </div>
            <div className="flex justify-between font-body text-body-md">
              <span className="text-dark-on-surface-variant">Historial del vehículo</span>
              <span className="font-label text-success">Guardado permanentemente</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-gutter-sm w-full">
            <Link
              to={`/recepcion?placa=${encodeURIComponent(closedRecord.plate)}`}
              className="inline-flex items-center justify-center gap-gutter-xs min-h-12 px-gutter-md rounded bg-dark-surface-container-high border border-dark-outline-variant hover:border-dark-primary font-label text-label-md text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                history
              </span>
              <span>Ver en Historial del Vehículo</span>
            </Link>

            <Link
              to="/reportes"
              className="inline-flex items-center justify-center gap-gutter-xs min-h-12 px-gutter-md rounded bg-dark-surface-container-high border border-dark-outline-variant hover:border-dark-primary font-label text-label-md text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-accent" aria-hidden="true">
                bar_chart
              </span>
              <span>Ver en Reportes</span>
            </Link>

            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center gap-gutter-xs min-h-12 px-gutter-lg rounded bg-dark-primary text-dark-on-primary font-label text-label-md"
            >
              <span>Volver al Dashboard</span>
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const activeOrder = order!;
  const laborTotal = activeOrder.tasks.reduce((sum, t) => sum + t.laborCost, 0);
  const partsTotal = activeOrder.parts.reduce((sum, p) => sum + p.unitPrice * p.quantity, 0);
  const subtotal = laborTotal + partsTotal;
  const ivaAmount = subtotal * currency.ivaRate;
  const grandTotal = subtotal + ivaAmount;
  const deposit = Math.max(0, Number(depositStr) || 0);
  const pendingBalance = Math.max(0, grandTotal - deposit);
  const showVes = hasActiveVesRate(currency) && currency.exchangeRate !== null;

  const qaCount = Object.values(qaChecked).filter(Boolean).length;
  const progressPct = Math.round(
    (activeOrder.completedTasks / Math.max(1, activeOrder.totalTasks)) * 100
  );

  const toggleQa = (id: string) => {
    setQaChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSendReceipt = async () => {
    const receiptText = [
      `TallerPro — Recibo y Garantía #${activeOrder.orderNumber}`,
      `Vehículo: ${activeOrder.vehicleTitle} (${activeOrder.plate})`,
      `Cliente: ${activeOrder.ownerName}`,
      `Total: ${formatDualText(grandTotal, currency)}`,
      `Anticipo: -${formatDualText(deposit, currency)}`,
      `Saldo a pagar: ${formatDualText(pendingBalance, currency)}`,
      `Método: ${paymentMethod}${paymentRef ? ` (${paymentRef})` : ''}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(receiptText);
    } catch {
      // Ignore clipboard failures
    }
    setReceiptToast(true);
    window.setTimeout(() => setReceiptToast(false), 3000);
  };

  const handleCloseOrder = () => {
    const signatureUrl = signatureRef.current?.getDataUrl();
    if (!signatureUrl) {
      setErrorMsg('Solicita la firma de conformidad del cliente antes de cerrar la orden.');
      return;
    }

    const completed = completeAndCloseOrder({
      orderId: activeOrder.id,
      paymentMethod,
      paymentReference: paymentRef,
      deliverySignatureDataUrl: signatureUrl,
    });

    if (completed) {
      setErrorMsg('');
      setClosedRecord(completed);
    }
  };

  return (
    <div className="min-h-full flex flex-col bg-dark-surface">
      {/* Contextual Header */}
      <header className="sticky top-0 z-10 bg-dark-surface-container-low border-b border-dark-outline-variant">
        <div className="max-w-3xl mx-auto px-page-margin py-gutter-md flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <Link
              to={`/presupuesto/${activeOrder.id}`}
              aria-label="Volver al presupuesto"
              className="inline-flex items-center justify-center w-12 h-12 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-dark-primary transition-colors shrink-0"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                arrow_back
              </span>
            </Link>
            <div className="flex flex-col min-w-0">
              <h1 className="font-title text-title-lg text-dark-on-surface leading-none truncate">
                Entrega final y cobro
              </h1>
              <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums mt-1 truncate">
                Orden #{activeOrder.orderNumber} · {activeOrder.plate}
              </span>
            </div>
          </div>

          <span className="font-mono text-mono-md px-gutter-sm py-gutter-xs rounded-sm bg-dark-surface-container-highest text-accent border border-dark-primary tabular-nums shrink-0">
            {formatUSD(pendingBalance)} USD
          </span>
        </div>
      </header>

      <OrderWorkflowBar
        orderId={activeOrder.id}
        damagesCount={activeOrder.damages.length}
        progressPct={progressPct}
        authorized={Boolean(activeOrder.authorizedAt)}
      />

      {/* Main Delivery & Payment Workspace */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-xl">
        {/* BLOQUE 1: Checklist de control de calidad (QA) */}
        <section aria-labelledby="qa-heading" className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 id="qa-heading" className="font-headline text-headline-md text-dark-on-surface">
              Control de calidad (QA)
            </h2>
            <span
              className={`font-label text-label-sm tabular-nums shrink-0 ${
                qaCount === QA_ITEMS.length ? 'text-success' : 'text-warning'
              }`}
            >
              {qaCount}/{QA_ITEMS.length} verificados
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            {QA_ITEMS.map((item) => {
              const checked = Boolean(qaChecked[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={checked}
                  onClick={() => toggleQa(item.id)}
                  className={`flex items-center gap-gutter-md min-h-14 px-gutter-md py-gutter-sm rounded-md bg-dark-surface-container border text-dark-on-surface text-left transition-colors duration-state-change ${
                    checked
                      ? 'border-success'
                      : 'border-dark-outline-variant hover:border-dark-primary'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined shrink-0 ${
                      checked ? 'text-success' : 'text-dark-outline'
                    }`}
                    aria-hidden="true"
                  >
                    {checked ? 'check_box' : 'check_box_outline_blank'}
                  </span>
                  <span className="font-label text-label-md">{item.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* BLOQUE 2: Resumen final de facturación y saldo */}
        <section aria-labelledby="billing-heading" className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 id="billing-heading" className="font-headline text-headline-md text-dark-on-surface">
              Resumen de facturación
            </h2>
            <span className="font-body text-body-md text-dark-on-surface-variant shrink-0">
              {activeOrder.vehicleTitle} · {activeOrder.ownerName}
            </span>
          </div>

          <article className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-md">
              <span className="font-body text-body-lg text-dark-on-surface-variant">
                Total autorizado (#{activeOrder.orderNumber}, IVA incl.)
              </span>
              <DualPrice
                amountUsd={grandTotal}
                align="right"
                showUsdSuffix
                usdClassName="font-mono text-mono-md text-dark-on-surface tabular-nums"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-md border-b border-dark-outline-variant">
              <label
                htmlFor="deposit-input"
                className="font-body text-body-lg text-dark-on-surface-variant"
              >
                Anticipo / abono previo (USD)
              </label>
              <div className="flex items-center gap-gutter-xs w-40 min-h-11 px-gutter-sm rounded bg-dark-surface-container-low border border-dark-outline-variant focus-within:border-dark-primary">
                <span className="font-mono text-mono-md text-success">-$</span>
                <input
                  id="deposit-input"
                  type="number"
                  min={0}
                  max={grandTotal}
                  step="0.5"
                  value={depositStr}
                  onChange={(e) => setDepositStr(e.target.value)}
                  className="w-full bg-transparent border-none font-mono text-mono-md text-success tabular-nums focus:outline-none p-0 text-right"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-gutter-md pt-gutter-sm">
              <span className="font-headline text-headline-md text-dark-on-surface">
                Saldo Pendiente a Pagar
              </span>
              <DualPrice
                amountUsd={pendingBalance}
                align="right"
                showUsdSuffix
                usdClassName="font-display text-display-md-mobile md:text-display-md text-accent tabular-nums"
                vesClassName="font-mono text-mono-md text-dark-on-surface-variant tabular-nums"
              />
            </div>
          </article>
        </section>

        {/* BLOQUE 3: Registro de pago rápido */}
        <section aria-labelledby="payment-heading" className="flex flex-col gap-gutter-md">
          <h2 id="payment-heading" className="font-headline text-headline-md text-dark-on-surface">
            Registro de pago rápido
          </h2>

          <div className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-lg">
            <div
              className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm"
              role="radiogroup"
              aria-label="Método de pago"
            >
              {PAYMENT_METHODS.map((item) => {
                const active = paymentMethod === item.method;
                return (
                  <button
                    key={item.method}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPaymentMethod(item.method)}
                    className={`flex flex-col items-center justify-center gap-gutter-xs min-h-16 p-gutter-sm rounded-md transition-colors duration-state-change ${
                      active
                        ? 'bg-dark-surface-container-high border-2 border-dark-primary text-dark-on-surface'
                        : 'bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface-variant hover:border-dark-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-accent" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="font-label text-label-sm text-center leading-tight">
                      {item.method}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-dark-on-surface">Monto a cobrar</span>
                <div className="flex flex-col justify-center min-h-14 px-gutter-md py-2 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
                  <div className="flex items-center gap-gutter-sm">
                    <span className="font-mono text-mono-md text-accent">$</span>
                    <span className="flex-1 font-mono text-mono-lg text-dark-on-surface tabular-nums">
                      {pendingBalance.toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                    <span className="font-label text-label-sm text-dark-on-surface-variant">
                      USD
                    </span>
                  </div>
                  {showVes && currency.exchangeRate && (
                    <span className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
                      Equivalente: {formatVES(pendingBalance, currency.exchangeRate)}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="payment-ref"
                  className="font-label text-label-md text-dark-on-surface"
                >
                  Referencia / Autorización
                </label>
                <div className="flex items-center gap-gutter-sm min-h-14 px-gutter-md rounded-md bg-dark-surface-container-low border border-dark-outline-variant focus-within:border-dark-primary focus-within:ring-2 focus-within:ring-dark-primary/30">
                  <span
                    className="material-symbols-outlined text-dark-on-surface-variant shrink-0"
                    aria-hidden="true"
                  >
                    receipt_long
                  </span>
                  <input
                    id="payment-ref"
                    type="text"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="Ej. Aut. 849201 o folio..."
                    className="w-full bg-transparent border-none font-mono text-mono-md text-dark-on-surface focus:outline-none p-0"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* BLOQUE 4: Conformidad del cliente */}
        <section aria-labelledby="conformity-heading" className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2
              id="conformity-heading"
              className="font-headline text-headline-md text-dark-on-surface"
            >
              Firma de conformidad al retirar
            </h2>
            <button
              type="button"
              onClick={() => {
                signatureRef.current?.clear();
                setErrorMsg('');
              }}
              className="inline-flex items-center gap-gutter-xs min-h-10 px-gutter-md py-gutter-xs rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-dark-primary transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                ink_eraser
              </span>
              <span className="font-label text-label-md">Limpiar</span>
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-md bg-dark-error/15 border border-dark-error px-gutter-md py-gutter-sm font-label text-label-md text-dark-error"
            >
              {errorMsg}
            </div>
          )}

          <SignaturePad
            ref={signatureRef}
            onChange={(signed) => {
              if (signed) setErrorMsg('');
            }}
          />
        </section>
      </main>

      {/* Bottom Actions */}
      <footer className="mt-auto bg-dark-surface-container-low border-t border-dark-outline-variant">
        <div className="max-w-3xl mx-auto px-page-margin py-gutter-md flex flex-col gap-gutter-sm">
          {receiptToast && (
            <span className="font-label text-label-sm text-success text-center">
              Recibo y garantía copiados al portapapeles para enviar por WhatsApp.
            </span>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <button
              type="button"
              onClick={handleSendReceipt}
              className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-14 px-gutter-lg py-gutter-md rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-label hover:border-dark-primary hover:bg-dark-surface-container-highest active:scale-[0.99] transition-colors"
            >
              <span className="material-symbols-outlined text-success" aria-hidden="true">
                chat
              </span>
              <span className="font-label text-label-lg">Enviar recibo y garantía</span>
            </button>

            <button
              type="button"
              onClick={handleCloseOrder}
              className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-14 px-gutter-lg py-gutter-md rounded bg-dark-primary text-dark-on-primary font-label hover:bg-accent/90 active:scale-[0.99] transition-colors"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                verified
              </span>
              <span className="font-label text-label-lg">Confirmar Pago y Cerrar Orden</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
