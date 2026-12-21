import { useCallback, useEffect, useMemo, useState } from "react";
import ComparisonTable, {
  type SortKey,
  type SortState,
} from "./components/ComparisonTable/ComparisonTable";
import ConfigJsonEditor from "./components/ConfigJsonEditor/ConfigJsonEditor";
import {
  parseConfigJson,
  type ConfigJsonValues,
} from "./components/ConfigJsonEditor/configJson";
import FundingInputs from "./components/FundingInputs/FundingInputs";
import FundingResults from "./components/FundingResults/FundingResults";
import InputPanel, { RATE_KEYS } from "./components/InputPanel/InputPanel";
import BreakdownModal from "./components/BreakdownModal/BreakdownModal";
import PaymentMethodPanel from "./components/PaymentMethodPanel/PaymentMethodPanel";
import ThemeToggle from "./components/ThemeToggle/ThemeToggle";
import paymentMethods from "./data/paymentMethods";
import { isOkResult } from "./domain/calculator";
import type { OkCalculationResult } from "./domain/types";
import { useActiveMethods } from "./hooks/useActiveMethods";
import { useComparison } from "./hooks/useComparison";
import { useFunding } from "./hooks/useFunding";
import {
  DEFAULT_SETTLEMENT_RATES,
  usePurchaseInputs,
} from "./hooks/usePurchaseInputs";
import {
  BINANCE_P2P_PAYMENT_METHODS,
  fetchMarketRateUpdate,
  type MarketRefreshState,
} from "./utils/marketRates";
import { useTheme } from "./hooks/useTheme";
import { useVisibleColumns } from "./hooks/useVisibleColumns";
import ShareButton from "./components/ShareButton/ShareButton";
import { decodeConfigParam, encodeConfigParam } from "./utils/configUrl";
import { formatPen, formatUsd } from "./utils/currency";

const MARKET_UPDATED_KEY = "payment-cost-comparator.market-rates-updated-at";
const BINANCE_P2P_METHODS_KEY =
  "payment-cost-comparator.binance-p2p-methods";

function readBinanceP2pMethods(): string[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(BINANCE_P2P_METHODS_KEY);
    if (raw === null) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const known = new Set(
      BINANCE_P2P_PAYMENT_METHODS.map((method) => method.identifier),
    );
    return parsed.filter(
      (value, index): value is string =>
        typeof value === "string" &&
        known.has(value) &&
        parsed.indexOf(value) === index,
    );
  } catch {
    return [];
  }
}

function readMarketUpdatedAt(): number | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(MARKET_UPDATED_KEY);
    const parsed = raw === null ? null : Number(raw);
    return parsed !== null && Number.isFinite(parsed) && parsed > 0
      ? parsed
      : null;
  } catch {
    return null;
  }
}

function readUrlConfigValue(): ConfigJsonValues | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const param = new URLSearchParams(window.location.search).get("config");
    if (!param) {
      return null;
    }
    const document = decodeConfigParam(param);
    if (document === null) {
      return null;
    }
    const parsed = parseConfigJson(JSON.stringify(document), {
      rateKeys: RATE_KEYS,
      settlementRateKeys: Object.keys(DEFAULT_SETTLEMENT_RATES),
      knownMethodIds: paymentMethods.map((method) => method.id),
    });
    return parsed.ok ? parsed.value : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [urlConfig] = useState(readUrlConfigValue);
  const {
    currency,
    amount,
    amounts,
    exchangeRates,
    settlementRates,
    provenance,
    setCurrency,
    setAmount,
    setExchangeRate,
    setSettlementRates,
    setSettlementRate,
    applyPurchaseInputs,
  } = usePurchaseInputs(
    urlConfig
      ? {
          currency: urlConfig.purchase.currency,
          amount: urlConfig.purchase.amount,
          exchangeRates: urlConfig.purchase.exchangeRates,
          settlementRates: urlConfig.purchase.settlementRates,
        }
      : null,
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { themeMode, setThemeMode } = useTheme();
  const [breakdownId, setBreakdownId] = useState<string | null>(null);
  const [configMode, setConfigMode] = useState<"form" | "json">("form");
  const [sort, setSort] = useState<SortState>({
    key: "totalUSD",
    direction: "asc",
  });
  const {
    visibleColumns,
    toggleColumn: toggleVisibleColumn,
    selectAll: showAllColumns,
    reset: resetVisibleColumns,
  } = useVisibleColumns();
  const {
    activeMethodIds,
    toggleMethod,
    selectAllMethods,
    resetMethods,
    setActiveMethods,
  } = useActiveMethods(paymentMethods, urlConfig?.purchase.methods ?? null);

  const comparisonMethods = useMemo(
    () =>
      paymentMethods
        .filter((method) => activeMethodIds.includes(method.id))
        .map((method) => ({ ...method, enabled: true })),
    [activeMethodIds],
  );
  const enabledMethodsCount = useMemo(
    () =>
      comparisonMethods.filter((method) =>
        method.supportedCurrencies.includes(currency),
      ).length,
    [comparisonMethods, currency],
  );

  useEffect(() => {
    if (sort.key !== "name" && !visibleColumns.includes(sort.key)) {
      setSort({ key: "totalUSD", direction: "asc" });
    }
  }, [sort.key, visibleColumns]);

  useEffect(() => {
    if (selectedId !== null && !activeMethodIds.includes(selectedId)) {
      setSelectedId(null);
    }
    if (breakdownId !== null && !activeMethodIds.includes(breakdownId)) {
      setBreakdownId(null);
    }
  }, [activeMethodIds, breakdownId, selectedId]);

  const purchase = useMemo(() => ({ currency, amount }), [currency, amount]);

  const { results, cheapestId } = useComparison(
    comparisonMethods,
    purchase,
    exchangeRates,
    settlementRates,
  );
  const funding = useFunding(results, urlConfig?.funding ?? null);

  const [marketRefresh, setMarketRefresh] = useState<MarketRefreshState>(
    () => ({
      loading: false,
      updatedAt: readMarketUpdatedAt(),
      message: null,
    }),
  );
  const [binanceP2pMethods, setBinanceP2pMethodsState] = useState<string[]>(
    readBinanceP2pMethods,
  );
  const setBinanceP2pMethods = useCallback((methods: string[]) => {
    setBinanceP2pMethodsState(methods);
    try {
      window.localStorage.setItem(
        BINANCE_P2P_METHODS_KEY,
        JSON.stringify(methods),
      );
    } catch {
    }
  }, []);

  const handleRefreshMarketRates = useCallback(async () => {
    setMarketRefresh((previous) => ({
      ...previous,
      loading: true,
      message: null,
    }));
    let binanceP2pAmountUsdt: number | null = null;
    for (const methodId of [
      "binance-card-usdt",
      "binance-card",
      "binance-card-u",
    ]) {
      const target = results.find(
        (result) => result.status === "ok" && result.method.id === methodId,
      );
      if (target !== undefined && target.status === "ok") {
        binanceP2pAmountUsdt = target.breakdown.totalBeforeCashbackAsset;
        break;
      }
    }
    const update = await fetchMarketRateUpdate(undefined, {
      binanceP2pMethods,
      binanceP2pAmountUsdt,
    });
    if (Object.keys(update.settlementRates).length > 0) {
      setSettlementRates(update.settlementRates, "auto");
    }
    for (const [key, value] of Object.entries(update.conversionRates)) {
      funding.setConversionRate(key, value, "auto");
    }
    for (const [key, value] of Object.entries(update.sourceRates)) {
      funding.setSourceRate(key, value, "auto");
    }
    for (const [key, value] of Object.entries(update.exchangeRates)) {
      setExchangeRate(key, value, "auto");
    }
    const hasAnyUpdate =
      Object.keys(update.settlementRates).length > 0 ||
      Object.keys(update.conversionRates).length > 0 ||
      Object.keys(update.sourceRates).length > 0 ||
      Object.keys(update.exchangeRates).length > 0;
    const updatedAt = hasAnyUpdate ? Date.now() : null;
    if (updatedAt !== null) {
      try {
        window.localStorage.setItem(MARKET_UPDATED_KEY, String(updatedAt));
      } catch {
      }
    }
    setMarketRefresh((previous) => ({
      loading: false,
      updatedAt: updatedAt ?? previous.updatedAt,
      message:
        update.errors.length > 0
          ? `No se pudo actualizar: ${update.errors.join(", ")}. Tus valores actuales se mantienen.`
          : null,
    }));
  }, [
    binanceP2pMethods,
    funding,
    results,
    setExchangeRate,
    setSettlementRates,
  ]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set(
          "config",
          encodeConfigParam({
            currency,
            amounts,
            exchangeRates,
            settlementRates,
            methods: activeMethodIds,
            fundingSettings: funding.settings,
          }),
        );
        window.history.replaceState(null, "", url);
      } catch {
        return;
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [
    currency,
    amounts,
    exchangeRates,
    settlementRates,
    activeMethodIds,
    funding.settings,
  ]);

  const buildShareUrl = () => {
    const url = new URL(window.location.href);
    url.searchParams.set(
      "config",
      encodeConfigParam({
        currency,
        amounts,
        exchangeRates,
        settlementRates,
        methods: activeMethodIds,
        fundingSettings: funding.settings,
      }),
    );
    return url.toString();
  };

  const bestResult = useMemo<OkCalculationResult | undefined>(
    () =>
      results.filter(isOkResult).reduce<OkCalculationResult | undefined>(
        (best, current) => {
          if (!best) {
            return current;
          }
          return current.breakdown.totalUSD < best.breakdown.totalUSD
            ? current
            : best;
        },
        undefined,
      ),
    [results],
  );

  const winnerView =
    funding.methodViews.find(
      (view) => view.methodId === funding.winnerMethodId && view.best !== null,
    ) ?? null;
  const disbursementLeaderView =
    funding.methodViews.find(
      (view) =>
        view.methodId === funding.lowestDisbursementMethodId &&
        view.best !== null,
    ) ?? null;
  const sameLeader =
    winnerView !== null &&
    disbursementLeaderView !== null &&
    winnerView.methodId === disbursementLeaderView.methodId;
  const upfrontDelta =
    winnerView?.best && disbursementLeaderView?.best
      ? winnerView.best.penPerPurchase -
        disbursementLeaderView.best.penPerPurchase
      : 0;
  const cashbackDiscount = winnerView?.best
    ? winnerView.best.penPerPurchase -
      (winnerView.best.netEconomicCostPen ?? winnerView.best.penPerPurchase)
    : 0;
  const netAdvantage =
    winnerView?.best && disbursementLeaderView?.best
      ? (disbursementLeaderView.best.netEconomicCostPen ??
          disbursementLeaderView.best.penPerPurchase) -
        (winnerView.best.netEconomicCostPen ?? winnerView.best.penPerPurchase)
      : 0;
  const bestId =
    funding.winnerMethodId ?? bestResult?.method.id ?? cheapestId;

  const selectedResult = useMemo(
    () =>
      selectedId === null
        ? undefined
        : results.find((result) => result.method.id === selectedId),
    [results, selectedId],
  );

  const breakdownResult = useMemo(
    () =>
      breakdownId === null
        ? undefined
        : results.find((result) => result.method.id === breakdownId),
    [results, breakdownId],
  );

  const handleSelect = useCallback((id: string) => {
    setSelectedId(id);
  }, []);

  const handleOpenBreakdown = useCallback((id: string) => {
    setBreakdownId(id);
  }, []);

  const closeBreakdown = useCallback(() => {
    setBreakdownId(null);
  }, []);

  const handleClosePanel = useCallback(() => {
    const previousId = selectedId;
    setSelectedId(null);
    if (previousId && typeof document !== "undefined") {
      window.setTimeout(() => {
        (document.querySelector(
          `[data-method-id="${previousId}"]`,
        ) as HTMLElement | null)?.focus({ preventScroll: true });
      }, 0);
    }
  }, [selectedId]);

  const handleSortChange = useCallback((key: SortKey) => {
    setSort((previous) =>
      previous.key === key
        ? {
            key,
            direction: previous.direction === "asc" ? "desc" : "asc",
          }
        : { key, direction: "asc" },
    );
  }, []);

  return (
    <div className="page">
      <header className="app-header">
        <div className="app-header-main">
          <h1>Comparador de métodos de pago</h1>
          <p className="app-description">
            {currency === "USD"
              ? "Compara el costo efectivo de tarjetas y métodos de pago al comprar en dólares: introduce el monto en USD y consulta cómo influyen las comisiones, el cashback y el tipo de cambio de fondeo en el costo final."
              : "Compara el costo efectivo de tarjetas y métodos de pago al comprar en Japón: introduce el monto en JPY y consulta cómo influyen el tipo de cambio de cada red, las comisiones (FX y cripto), otras comisiones y el cashback en el costo final."}
          </p>
          <div className="chip-row">
            <span className="chip">{`Moneda origen: ${currency}`}</span>
            <span className="chip">Moneda de referencia: USD</span>
            <span className="chip">Métodos habilitados: {enabledMethodsCount}</span>
          </div>
        </div>
        <ThemeToggle themeMode={themeMode} onChange={setThemeMode} />
      </header>

      <main className="app-main">
        <div className="config-toolbar">
          <span className="config-toolbar-label">Configuración</span>
          <div className="config-toolbar-actions">
          <div
            className="input-mode-toggle"
            role="group"
            aria-label="Modo de edición de configuración"
          >
            <button
              type="button"
              className={`input-mode-option${
                configMode === "form" ? " is-active" : ""
              }`}
              aria-pressed={configMode === "form"}
              onClick={() => setConfigMode("form")}
            >
              Individual
            </button>
            <button
              type="button"
              className={`input-mode-option${
                configMode === "json" ? " is-active" : ""
              }`}
              aria-pressed={configMode === "json"}
              onClick={() => setConfigMode("json")}
            >
              JSON
            </button>
          </div>
          <ShareButton buildUrl={buildShareUrl} />
          </div>
        </div>

        {configMode === "json" ? (
          <ConfigJsonEditor
            purchase={{
              currency,
              amount,
              exchangeRates,
              settlementRates,
              methods: [...activeMethodIds],
            }}
            fundingSettings={funding.settings}
            parseOptions={{
              rateKeys: RATE_KEYS,
              settlementRateKeys: Object.keys(DEFAULT_SETTLEMENT_RATES),
              knownMethodIds: paymentMethods.map((method) => method.id),
            }}
            onApply={(update) => {
              applyPurchaseInputs({
                currency: update.purchase.currency,
                amount: update.purchase.amount,
                exchangeRates: update.purchase.exchangeRates,
                settlementRates: update.purchase.settlementRates,
              });
              setActiveMethods(update.purchase.methods);
              funding.applySettings(update.funding);
            }}
          />
        ) : (
          <>
            <InputPanel
              currency={currency}
              onCurrencyChange={setCurrency}
              amount={amount}
              onAmountChange={setAmount}
              methods={paymentMethods}
              activeMethodIds={activeMethodIds}
              onToggleMethod={toggleMethod}
              onSelectAllMethods={selectAllMethods}
              onResetMethods={resetMethods}
              exchangeRates={exchangeRates}
              onExchangeRateChange={setExchangeRate}
              settlementRates={settlementRates}
              exchangeProvenance={provenance}
              settlementProvenance={provenance}
              onSettlementRateChange={setSettlementRate}
              onRefreshMarketRates={() => void handleRefreshMarketRates()}
              marketRefresh={marketRefresh}
            />

            <FundingInputs
              model={funding}
              binanceP2pMethods={binanceP2pMethods}
              onBinanceP2pMethodsChange={setBinanceP2pMethods}
            />
          </>
        )}

        {winnerView?.best && disbursementLeaderView?.best ? (
          <section className="summary-banner" role="status">
            <span className="summary-banner-title">Resumen</span>
            {sameLeader ? (
              <span className="summary-line">
                <strong className="summary-label">
                  Menor desembolso y menor costo neto:
                </strong>{" "}
                <span className="summary-name-net">
                  {winnerView.methodName}
                </span>{" "}
                · {formatPen(winnerView.best.penPerPurchase)} de desembolso ·{" "}
                {formatPen(
                  winnerView.best.netEconomicCostPen ??
                    winnerView.best.penPerPurchase,
                )}{" "}
                de costo neto por compra.
              </span>
            ) : (
              <>
                <span className="summary-line">
                  <strong className="summary-label">
                    Menor desembolso:
                  </strong>{" "}
                  <span className="summary-name-disbursement">
                    {disbursementLeaderView.methodName}
                  </span>{" "}
                  ({formatPen(disbursementLeaderView.best.penPerPurchase)}).
                </span>
                <span className="summary-line">
                  <strong className="summary-label">
                    Menor costo neto:
                  </strong>{" "}
                  <span className="summary-name-net">
                    {winnerView.methodName}
                  </span>{" "}
                  (
                  {formatPen(
                    winnerView.best.netEconomicCostPen ??
                      winnerView.best.penPerPurchase,
                  )}{" "}
                  neto).
                </span>
                <span className="summary-line">
                  <strong className="summary-label">Interpretación:</strong>{" "}
                  <span className="summary-name-net">
                    {winnerView.methodName}
                  </span>{" "}
                  desembolsa {formatPen(upfrontDelta)} más, pero su cashback
                  le descuenta {formatPen(cashbackDiscount)} → termina{" "}
                  {formatPen(netAdvantage)} menos en neto frente a{" "}
                  <span className="summary-name-disbursement">
                    {disbursementLeaderView.methodName}
                  </span>
                  .
                </span>
              </>
            )}
            {winnerView.best.cashbackAmount > 0 ? (
              <span className="summary-line">
                Cashback estimado:{" "}
                <strong>
                  {formatUsd(winnerView.best.cashbackAmount, 2)}{" "}
                  {winnerView.best.cashbackAsset}
                </strong>
                , para la siguiente compra.
              </span>
            ) : null}
            <span className="summary-line">
              <strong className="summary-label">Ganador:</strong>{" "}
              <span className="summary-name-net">{winnerView.methodName}</span>
            </span>
          </section>
        ) : bestResult ? (
          <section className="summary-banner" role="status">
            <span className="summary-banner-title">Resumen</span>
            <span className="summary-line">
              El método más económico es{" "}
              <strong>{bestResult.method.name}</strong> con un costo total de{" "}
              <strong>{formatUsd(bestResult.breakdown.totalUSD)}</strong>.
            </span>
          </section>
        ) : null}

        <FundingResults model={funding} />

        <ComparisonTable
          purchaseCurrency={currency}
          results={results}
          cheapestId={bestId}
          lowestDisbursementId={funding.lowestDisbursementMethodId}
          funding={funding.byMethodId}
          selectedId={selectedId}
          onSelect={handleSelect}
          onOpenBreakdown={handleOpenBreakdown}
          sort={sort}
          onSortChange={handleSortChange}
          visibleColumns={visibleColumns}
          onToggleColumn={toggleVisibleColumn}
          onSelectAllColumns={showAllColumns}
          onResetColumns={resetVisibleColumns}
        />

        {selectedResult ? (
          <PaymentMethodPanel
            result={selectedResult}
            funding={funding.byMethodId[selectedResult.method.id]}
            isCheapest={selectedResult.method.id === bestId}
            onClose={handleClosePanel}
          />
        ) : (
          <p className="details-hint">
            Selecciona un método de la tabla para ver su información debajo. Usa el
            icono junto al nombre si quieres ver el desglose del cálculo.
          </p>
        )}

        <BreakdownModal
          result={breakdownResult}
          funding={
            breakdownResult && breakdownResult.status === "ok"
              ? funding.byMethodId[breakdownResult.method.id]
              : undefined
          }
          onClose={closeBreakdown}
        />
      </main>

      <footer className="app-footer">
        <p>
          Los escenarios se basan en la configuración registrada en{" "}
          <code>src/data/paymentMethods.ts</code> (documentación de cada
          proveedor y hoja de referencia). Verifica siempre las condiciones
          oficiales antes de pagar.
        </p>
      </footer>
    </div>
  );
}
