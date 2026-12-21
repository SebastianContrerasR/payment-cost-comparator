import { useState } from "react";
import {
  PURCHASE_CURRENCIES,
  type ExchangeRateInput,
  type PaymentMethod,
  type ProvenanceMap,
  type PurchaseCurrency,
  type SettlementRateInput,
} from "../../domain/types";
import { formatPercent } from "../../utils/currency";
import type { MarketRefreshState } from "../../utils/marketRates";
import { MethodPicker } from "./MethodPicker";

interface InputPanelProps {
  currency: PurchaseCurrency;
  onCurrencyChange: (currency: PurchaseCurrency) => void;
  amount: number | null;
  onAmountChange: (value: number | null) => void;
  methods: readonly PaymentMethod[];
  activeMethodIds: readonly string[];
  onToggleMethod: (id: string) => void;
  onSelectAllMethods: () => void;
  onResetMethods: () => void;
  exchangeRates: ExchangeRateInput;
  onExchangeRateChange: (key: string, value: number | null) => void;
  settlementRates: SettlementRateInput;
  exchangeProvenance?: ProvenanceMap;
  settlementProvenance?: ProvenanceMap;
  onSettlementRateChange: (key: string, value: number | null) => void;
  onRefreshMarketRates?: () => void;
  marketRefresh?: MarketRefreshState;
}

const RATE_FIELDS: Array<{
  key: string;
  label: string;
  externalUrl?: string;
  externalAriaLabel?: string;
}> = [
  {
    key: "visa",
    label: "Tipo de cambio Visa",
    externalUrl:
      "https://www.visa.com.pe/soporte/consumidores/viajes/exchange-rate-calculator.html",
    externalAriaLabel:
      "Tipo de cambio Visa — abrir calculadora de Visa en una pestaña nueva",
  },
  {
    key: "mastercard",
    label: "Tipo de cambio Mastercard",
    externalUrl:
      "https://www.mastercard.com/pe/es/personal/get-support/currency-exchange-rate-converter.html",
    externalAriaLabel:
      "Tipo de cambio Mastercard — abrir calculadora de Mastercard en una pestaña nueva",
  },
  { key: "paypay", label: "Tipo de cambio PayPay" },
];

const RATE_KEYS = RATE_FIELDS.map((field) => field.key);

export { RATE_KEYS };
const RATE_HINT = "JPY por USD · Monto USD = Monto JPY / TC";

function toNumber(value: string): number | null {
  if (value.trim() === "") {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

interface NumericInputProps {
  id: string;
  label: string;
  hint: string;
  value: number | null;
  step: string;
  onChange: (value: number | null) => void;
  readOnly?: boolean;
  auto?: boolean;
  externalUrl?: string;
  externalAriaLabel?: string;
}

function NumericInput({
  id,
  label,
  hint,
  value,
  step,
  onChange,
  readOnly = false,
  auto = false,
  externalUrl,
  externalAriaLabel,
}: NumericInputProps) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {externalUrl ? (
          <a
            className="field-label-link"
            href={externalUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={externalAriaLabel}
            title={externalAriaLabel}
          >
            {label}
          </a>
        ) : (
          label
        )}
      </label>
      <input
        className={`field-input${value === null ? " field-input-empty" : ""}${
          auto ? " field-input--auto" : ""
        }`}
        id={id}
        type="number"
        value={value ?? ""}
        step={step}
        inputMode="decimal"
        readOnly={readOnly}
        onChange={(event) => onChange(toNumber(event.target.value))}
      />
      <p className="field-hint">{hint}</p>
    </div>
  );
}

type SettlementDisplayMode = "usdPerAsset" | "assetPerUsd";

function settlementDisplayValue(
  canonical: number | null,
  mode: SettlementDisplayMode,
): number | null {
  if (canonical === null) {
    return null;
  }
  if (mode === "usdPerAsset") {
    return canonical;
  }
  return canonical > 0 ? 1 / canonical : null;
}

function settlementCanonicalValue(
  display: number | null,
  mode: SettlementDisplayMode,
): number | null {
  if (display === null) {
    return null;
  }
  if (mode === "usdPerAsset") {
    return display;
  }
  return display > 0 ? 1 / display : null;
}

export function InputPanel({
  currency,
  onCurrencyChange,
  amount,
  onAmountChange,
  methods,
  activeMethodIds,
  onToggleMethod,
  onSelectAllMethods,
  onResetMethods,
  exchangeRates,
  onExchangeRateChange,
  settlementRates,
  exchangeProvenance,
  settlementProvenance,
  onSettlementRateChange,
  onRefreshMarketRates,
  marketRefresh,
}: InputPanelProps) {
  const isUsd = currency === "USD";
  const [settlementMode, setSettlementMode] =
    useState<SettlementDisplayMode>("usdPerAsset");
  const [settlementManual, setSettlementManual] = useState(false);
  const settlementMethods = methods.filter((method) => method.settlementAsset);

  return (
    <section className="card" aria-labelledby="input-panel-title">
      <div className="card-head">
        <h2 id="input-panel-title" className="card-title">
          Configuración de entrada
        </h2>
        <p className="card-subtitle">
          Ajusta la compra y los tipos de cambio; la tabla se actualiza al
          instante.
        </p>
      </div>
      <div className="input-panel">
          <section
              className="input-section"
              aria-labelledby="purchase-section-title"
            >
              <div className="input-section-head">
                <h3 id="purchase-section-title" className="input-section-title">
                  Compra
                </h3>
                <p className="input-section-subtitle">
                  Moneda, monto y métodos a comparar
                </p>
              </div>
              <div className="input-grid input-grid--purchase">
                <div className="field">
                  <span className="field-label">Moneda de compra</span>
                  <div
                    className="currency-toggle"
                    role="group"
                    aria-label="Moneda de compra"
                  >
                    {PURCHASE_CURRENCIES.map((option) => (
                      <button
                        key={option}
                        type="button"
                        className={`currency-option${
                          option === currency ? " is-active" : ""
                        }`}
                        aria-pressed={option === currency}
                        onClick={() => onCurrencyChange(option)}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                  <p className="field-hint">
                    {isUsd
                      ? "Compra en dólares: sin conversión de divisa"
                      : "Compra en yenes: usa el tipo de cambio de cada red"}
                  </p>
                </div>
                <NumericInput
                  id={`amount-${currency.toLowerCase()}`}
                  label={`Monto ${currency}`}
                  hint={
                    isUsd
                      ? "Importe de la compra en dólares"
                      : "Importe de la compra en yenes japoneses"
                  }
                  value={amount}
                  step={isUsd ? "10" : "1000"}
                  onChange={onAmountChange}
                />
                <MethodPicker
                  methods={methods}
                  activeMethodIds={activeMethodIds}
                  currency={currency}
                  onToggle={onToggleMethod}
                  onSelectAll={onSelectAllMethods}
                  onReset={onResetMethods}
                />
              </div>
              {isUsd ? (
                <p className="input-note">
                  El pago ya está en dólares: no se aplican los tipos de cambio
                  de Visa, Mastercard ni PayPay, ni comisiones cross-border.
                </p>
              ) : null}
            </section>

            {onRefreshMarketRates ? (
              <div className="market-refresh-row">
                <button
                  type="button"
                  className="column-picker-button"
                  onClick={onRefreshMarketRates}
                  disabled={marketRefresh?.loading ?? false}
                >
                  {marketRefresh?.loading
                    ? "Actualizando…"
                    : "Actualizar tasas"}
                </button>
                <p className="field-hint">
                  {marketRefresh?.updatedAt
                    ? `Actualizado ${new Date(
                        marketRefresh.updatedAt,
                      ).toLocaleString("es-PE")}`
                    : "Sin actualización en esta sesión: valores de referencia"}
                </p>
                {marketRefresh?.message ? (
                  <p className="field-hint" role="alert">
                    {marketRefresh.message}
                  </p>
                ) : null}
              </div>
            ) : null}

            {isUsd ? null : (
              <section
                className="input-section"
                aria-labelledby="rates-section-title"
              >
                <div className="input-section-head">
                  <h3 id="rates-section-title" className="input-section-title">
                    Tipo de cambio
                  </h3>
                  <p className="input-section-subtitle">
                    Cada red aplica su propia tasa de JPY a USD
                  </p>
                </div>
                <div className="input-grid input-grid--rates">
                  {RATE_FIELDS.map((field) => (
                    <NumericInput
                      key={field.key}
                      id={`exchange-rate-${field.key}`}
                      label={field.label}
                      hint={
                        exchangeProvenance?.[field.key]?.source === "auto"
                          ? `${RATE_HINT} · automático`
                          : RATE_HINT
                      }
                      auto={
                        exchangeProvenance?.[field.key]?.source === "auto"
                      }
                      value={exchangeRates[field.key] ?? null}
                      step="0.0001"
                      onChange={(value) =>
                        onExchangeRateChange(field.key, value)
                      }
                      externalUrl={field.externalUrl}
                      externalAriaLabel={field.externalAriaLabel}
                    />
                  ))}
                </div>
                <p className="field-hint">
                  El botón Actualizar tasas de arriba también trae Visa y
                  Mastercard desde el snapshot diario.
                </p>
              </section>
            )}

            <section
              className="input-section"
              aria-labelledby="settlement-section-title"
            >
              <div className="input-section-head">
                <h3 id="settlement-section-title" className="input-section-title">
                  Liquidación al pagar (USD → activo)
                </h3>
                <p className="input-section-subtitle">
                  Cotización del activo al debitar la tarjeta, además del
                  fee cripto ya configurado
                </p>
              </div>
              <div className="input-grid input-grid--rates">
                <div className="field">
                  <span className="field-label">Formato de tasa</span>
                  <div
                    className="currency-toggle"
                    role="group"
                    aria-label="Formato de la tasa de liquidación"
                  >
                    <button
                      type="button"
                      className={`currency-option${
                        settlementMode === "usdPerAsset" ? " is-active" : ""
                      }`}
                      aria-pressed={settlementMode === "usdPerAsset"}
                      onClick={() => setSettlementMode("usdPerAsset")}
                    >
                      USD por activo
                    </button>
                    <button
                      type="button"
                      className={`currency-option${
                        settlementMode === "assetPerUsd" ? " is-active" : ""
                      }`}
                      aria-pressed={settlementMode === "assetPerUsd"}
                      onClick={() => setSettlementMode("assetPerUsd")}
                    >
                      Activo por USD
                    </button>
                  </div>
                  <p className="field-hint">
                    {settlementMode === "usdPerAsset"
                      ? "USD por 1 unidad del activo; menor que 1 encarece el débito"
                      : "Unidades del activo por 1 USD; mayor que 1 encarece el débito"}
                  </p>
                </div>
                <div className="field">
                  <span className="field-label">Edición manual</span>
                  <button
                    type="button"
                    className="column-picker-button"
                    aria-pressed={settlementManual}
                    onClick={() => setSettlementManual((v) => !v)}
                  >
                    {settlementManual
                      ? "Ocultar edición manual"
                      : "Editar manualmente"}
                  </button>
                  <p className="field-hint">
                    Respaldo si la cotización automática no coincide con la
                    aplicada por la tarjeta
                  </p>
                </div>
              </div>
              <div className="input-grid input-grid--rates">
                {settlementMethods.map((method) => {
                  const asset = method.settlementAsset ?? "";
                  const canonical = settlementRates[method.id] ?? 1;
                  const deviation =
                    canonical !== null && canonical > 0 && canonical !== 1
                      ? ` · Desviación ${formatPercent(1 / canonical - 1, 2)}`
                      : "";
                  const isAuto =
                    settlementProvenance?.[method.id]?.source === "auto";
                  const autoSuffix = isAuto ? " · automático" : "";
                  return (
                    <NumericInput
                      key={method.id}
                      id={`settlement-rate-${method.id}`}
                      label={method.name}
                      hint={
                        settlementMode === "usdPerAsset"
                          ? `USD por 1 ${asset} al liquidar${deviation}${autoSuffix}`
                          : `${asset} por 1 USD al liquidar${deviation}${autoSuffix}`
                      }
                      auto={isAuto}
                      value={settlementDisplayValue(
                        canonical,
                        settlementMode,
                      )}
                      step="0.000001"
                      readOnly={!settlementManual}
                      onChange={(value) =>
                        onSettlementRateChange(
                          method.id,
                          settlementCanonicalValue(value, settlementMode),
                        )
                      }
                    />
                  );
                })}
              </div>
            </section>
      </div>
    </section>
  );
}

export default InputPanel;
