import { useState } from "react";
import type {
  FundingModel,
  FundingSourceView,
} from "../../hooks/useFunding";
import { formatPercent } from "../../utils/currency";
import {
  BINANCE_P2P_PAYMENT_METHODS,
  type MarketRefreshState,
} from "../../utils/marketRates";

interface FundingInputsProps {
  model: FundingModel;
  onRefreshMarketRates?: () => void;
  marketRefresh?: MarketRefreshState;
  binanceP2pMethods?: readonly string[];
  onBinanceP2pMethodsChange?: (methods: string[]) => void;
}

function toNumber(value: string): number | null {
  if (value.trim() === "") {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function SourceRow({
  source,
  onRateChange,
  onFeeChange,
  onToggle,
}: {
  source: FundingSourceView;
  onRateChange: (value: number | null) => void;
  onFeeChange: (value: number | null) => void;
  onToggle: () => void;
}) {
  return (
    <div
      className={`funding-row${
        source.enabled ? "" : " funding-row--inactive"
      }`}
    >
      <div className="funding-row-main">
        <span className="funding-name">{source.label}</span>
        <span className="cell-sub">
          {source.platformLabel}
          {source.updatedAt ? ` · actualizada ${source.updatedAt}` : ""}
        </span>
      </div>
      <label className="funding-field">
        <span>{source.rateLabel ?? "Cambio (S/ por USDT)"}</span>
        <input
          className={`field-input${
            source.penPerUsdt === null ? " field-input-empty" : ""
          }`}
          type="number"
          inputMode="decimal"
          step="0.0001"
          value={source.penPerUsdt ?? ""}
          aria-label={`Cambio de ${source.label}`}
          onChange={(event) => onRateChange(toNumber(event.target.value))}
        />
      </label>
      <label className="funding-field">
        <span>Comisión ({source.feeUnit})</span>
        <input
          className={`field-input${
            source.feeValue === null ? " field-input-empty" : ""
          }`}
          type="number"
          inputMode="decimal"
          step="0.01"
          value={source.feeValue ?? ""}
          aria-label={`Comisión de ${source.label}`}
          onChange={(event) => onFeeChange(toNumber(event.target.value))}
        />
      </label>
      <div className="funding-field funding-toggle-field">
        <span>Usar en rutas</span>
        <label className="funding-toggle">
          <input
            type="checkbox"
            className="funding-toggle-input visually-hidden"
            checked={source.enabled}
            onChange={onToggle}
            aria-label={`Usar ${source.label} en las rutas`}
          />
          <span className="funding-switch" aria-hidden="true">
            <span className="funding-switch-knob" />
          </span>
          <span
            className={`funding-switch-text${
              source.enabled ? " is-on" : ""
            }`}
          >
            {source.enabled ? "Activa" : "Inactiva"}
          </span>
        </label>
      </div>
    </div>
  );
}

export function FundingInputs({
  model,
  onRefreshMarketRates,
  marketRefresh,
  binanceP2pMethods = [],
  onBinanceP2pMethodsChange,
}: FundingInputsProps) {
  const [conversionManual, setConversionManual] = useState(false);
  return (
    <section className="card funding-card" aria-labelledby="funding-inputs-title">
      <div className="card-head">
        <h2 id="funding-inputs-title" className="card-title">
          Fondeo
        </h2>
        <p className="card-subtitle">
          Tasas y comisiones de las fuentes que consiguen el saldo de cada
          tarjeta, y conversiones de activo. Se revisan una vez al mes.
        </p>
        {onRefreshMarketRates ? (
          <>
            <button
              type="button"
              className="column-picker-button"
              onClick={onRefreshMarketRates}
              disabled={marketRefresh?.loading ?? false}
            >
              {marketRefresh?.loading
                ? "Actualizando…"
                : "Actualizar tasas de mercado"}
            </button>
            <p className="field-hint">
              {marketRefresh?.updatedAt
                ? `Precios de Binance/OKX actualizados ${new Date(
                    marketRefresh.updatedAt,
                  ).toLocaleString("es-PE")}`
                : "Actualiza también la liquidación al pagar y Binance P2P"}
            </p>
            {marketRefresh?.message ? (
              <p className="field-hint" role="alert">
                {marketRefresh.message}
              </p>
            ) : null}
          </>
        ) : null}
      </div>

      <h3 className="funding-subtitle">Fuentes de adquisición</h3>
          {onBinanceP2pMethodsChange ? (
            <div className="p2p-method-picker">
              <p className="field-hint">
                Binance P2P · métodos de pago (sin selección = mejor precio
                entre todos):
              </p>
              <div
                className="p2p-method-chips"
                role="group"
                aria-label="Métodos de pago de Binance P2P para la cotización"
              >
                {BINANCE_P2P_PAYMENT_METHODS.map((method) => {
                  const checked = binanceP2pMethods.includes(
                    method.identifier,
                  );
                  return (
                    <label key={method.identifier} className="p2p-method-chip">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(event) =>
                          onBinanceP2pMethodsChange(
                            event.target.checked
                              ? [...binanceP2pMethods, method.identifier]
                              : binanceP2pMethods.filter(
                                  (selected) => selected !== method.identifier,
                                ),
                          )
                        }
                      />
                      <span>{method.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          ) : null}
          <div className="funding-list">
            {model.sourceViews.map((source) => (
              <SourceRow
                key={source.id}
                source={source}
                onRateChange={(value) => model.setSourceRate(source.id, value)}
                onFeeChange={(value) => model.setSourceFee(source.id, value)}
                onToggle={() => model.toggleSource(source.id)}
              />
            ))}
          </div>

          <h3 className="funding-subtitle">Conversiones de activo</h3>
          <p className="field-hint">
            Tasa efectiva: unidades del activo destino que recibes por 1 USDT. Si
            es menor que 1, la diferencia es el costo de convertir.
          </p>
          <button
            type="button"
            className="column-picker-button"
            aria-pressed={conversionManual}
            onClick={() => setConversionManual((v) => !v)}
          >
            {conversionManual
              ? "Ocultar edición manual"
              : "Editar manualmente"}
          </button>
          <div className="funding-list">
            {model.conversionViews.map((view) => (
              <div className="funding-row funding-row--conversion" key={view.key}>
                <div className="funding-row-main">
                  <span className="funding-name">
                    {view.fromAsset} → {view.toAsset}
                  </span>
                  <span className="cell-sub">{view.platformLabel}</span>
                  {view.rate !== null && view.rate > 0 && view.rate < 1 ? (
                    <span className="cell-sub">
                      Costo implícito {formatPercent(1 - view.rate, 2)}
                    </span>
                  ) : null}
                </div>
                <label className="funding-field">
                  <span>{`${view.toAsset} por USDT`}</span>
                  <input
                    className={`field-input${
                      view.rate === null ? " field-input-empty" : ""
                    }`}
                    type="number"
                    inputMode="decimal"
                    step="0.000001"
                    value={view.rate ?? ""}
                    readOnly={!conversionManual}
                    aria-label={`Tasa de conversión de ${view.fromAsset} a ${view.toAsset} en ${view.platformLabel}`}
                    onChange={(event) =>
                      model.setConversionRate(view.key, toNumber(event.target.value))
                    }
                  />
                </label>
              </div>
            ))}
          </div>
    </section>
  );
}

export default FundingInputs;
