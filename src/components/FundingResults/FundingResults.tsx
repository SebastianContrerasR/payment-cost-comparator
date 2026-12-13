import { useState } from "react";
import { isCardFunding } from "../../domain/funding";
import type { FundingCalculation, NetworkQuote } from "../../domain/types";
import type {
  FundingMethodView,
  FundingModel,
  FundingOptionView,
} from "../../hooks/useFunding";
import FundingRouteBreakdown from "../FundingRouteBreakdown/FundingRouteBreakdown";
import {
  formatPen,
  formatPercent,
  formatRate,
  formatUsd,
} from "../../utils/currency";

interface FundingResultsProps {
  model: FundingModel;
}

function MethodRow({
  view,
  isWinner,
  isDisbursementLeader,
  cashbackInfoOpen,
  onToggleCashbackInfo,
  onOpenBreakdown,
}: {
  view: FundingMethodView;
  isWinner: boolean;
  isDisbursementLeader: boolean;
  cashbackInfoOpen: boolean;
  onToggleCashbackInfo: () => void;
  onOpenBreakdown?: () => void;
}) {
  const { best } = view;
  const netPen = best?.netEconomicCostPen ?? null;
  const isCreditCard = view.isCreditCard;
  return (
    <div
      className={`funding-table-row${
        isWinner ? " funding-table-row--best" : ""
      }${isDisbursementLeader ? " funding-table-row--disbursement" : ""}${
        isCreditCard ? " funding-table-row--credit" : ""
      }`}
      role="row"
      aria-label={
        isWinner ? `${view.methodName}, menor costo neto` : undefined
      }
    >
      <span role="cell" data-label="Destino">
        <span className="funding-name">{view.methodName}</span>
        {isWinner ? (
          <span className="chip chip-cheap">Menor costo neto</span>
        ) : null}
        {isDisbursementLeader ? (
          <span className="chip chip-disbursement">Menor desembolso</span>
        ) : null}
        <span className="cell-sub">{view.platformLabel}</span>
      </span>
      <span role="cell" data-label="Ruta elegida">
        {best ? best.routeLabel : "Sin ruta de fondeo disponible"}
        {onOpenBreakdown ? (
          <button
            type="button"
            className="funding-breakdown-btn"
            aria-label={`Ver desglose de la ruta de ${view.methodName}`}
            onClick={onOpenBreakdown}
          >
            Ver desglose
          </button>
        ) : null}
      </span>
      <span role="cell" data-label="Red">
        {best?.transferNetwork ?? (best ? "Sin transferencia" : "—")}
      </span>
      <span role="cell" data-label="Desembolso">
        {best ? (
          <>
            {isDisbursementLeader ? (
              <strong className="funding-disbursement-lowest">
                {formatPen(best.penPerPurchase)}
              </strong>
            ) : (
              formatPen(best.penPerPurchase)
            )}
            <span className="cell-sub">
              {`~ ${formatUsd(best.penPerPurchase / best.effectivePenPerUnit, 2)} ${view.targetAsset}`}
            </span>
          </>
        ) : (
          "—"
        )}
      </span>
      <span role="cell" data-label="Cashback">
        {best ? (
          <>
            {view.cashbackTiming ? (
              <button
                type="button"
                className="funding-cashback-btn"
                aria-expanded={cashbackInfoOpen}
                aria-label={`Ver cuándo llega el cashback de ${view.methodName}`}
                onClick={onToggleCashbackInfo}
              >
                {formatUsd(best.cashbackAmount, 2)} {best.cashbackAsset}
              </button>
            ) : (
              <>
                {formatUsd(best.cashbackAmount, 2)} {best.cashbackAsset}
              </>
            )}
            {cashbackInfoOpen && view.cashbackTiming ? (
              <span className="cell-sub">{view.cashbackTiming}</span>
            ) : null}
          </>
        ) : (
          "—"
        )}
      </span>
      <span role="cell" data-label="Costo neto">
        {netPen === null || !best ? (
          "—"
        ) : (
          <>
            {isWinner ? (
              <strong className="funding-net-winner">{formatPen(netPen)}</strong>
            ) : (
              formatPen(netPen)
            )}
            <span className="cell-sub">
              {`~ ${formatUsd(netPen / best.effectivePenPerUnit, 2)} ${view.targetAsset}`}
            </span>
          </>
        )}
      </span>
      <span role="cell" data-label="Tipo de cambio efectivo">
        {best
          ? `${formatRate(best.effectivePenPerUnit)} S/ por ${view.targetAsset}`
          : "—"}
      </span>
    </div>
  );
}

function OptionItem({
  option,
  onNetworkOverride,
  onOpenBreakdown,
}: {
  option: FundingOptionView;
  onNetworkOverride: (routeId: string, networkId: string | null) => void;
  onOpenBreakdown: () => void;
}) {
  const calculation = option.calculation;
  const transferNetwork =
    calculation.status === "ok"
      ? calculation.result.transferNetwork
      : undefined;
  const networkLabel =
    calculation.status === "ok"
      ? calculation.result.transferNetwork ?? "Sin transferencia"
      : null;
  const networkQuote =
    transferNetwork === undefined
      ? undefined
      : option.candidates.find(
          (candidate) =>
            candidate.usable && candidate.network === transferNetwork,
        );

  return (
    <li className="funding-option">
      <div className="funding-option-head">
        <span className="funding-name">{option.label}</span>
        {calculation.status === "ok" ? (
          <span className="funding-option-actions">
            <span className="funding-value">
              {formatPen(calculation.result.initialPenRequired)}
            </span>
            <button
              type="button"
              className="funding-breakdown-btn"
              aria-label={`Ver desglose de ${option.label}`}
              onClick={onOpenBreakdown}
            >
              Ver desglose
            </button>
          </span>
        ) : (
          <span className="funding-value cell-muted">No disponible</span>
        )}
      </div>
      {calculation.status === "ok" ? (
        <p className="cell-sub">
          {option.networkOverride === null ? "Red automática: " : "Red manual: "}
          {networkLabel}
          {networkQuote ? ` · ${formatUsd(networkQuote.fee, 4)} USDT` : ""}
          {option.overcostPen !== null && option.overcostPen > 0.004
            ? ` · +${formatPen(option.overcostPen)} frente a la red automática`
            : ""}
        </p>
      ) : (
        <p className="funding-error">{calculation.reason}</p>
      )}
      {networkQuote ? (
        <p className="cell-sub">
          Retiro mínimo {networkQuote.minWithdraw} USDT · depósito mínimo{" "}
          {networkQuote.minDeposit === null
            ? "no especificado"
            : `${networkQuote.minDeposit} USDT`}
        </p>
      ) : null}
      {option.candidates.length > 0 ? (
        <label className="funding-network-select">
          <span>Red</span>
          <select
            value={option.networkOverride ?? "auto"}
            aria-label={`Red para ${option.label}`}
            onChange={(event) =>
              onNetworkOverride(
                option.routeId,
                event.target.value === "auto" ? null : event.target.value,
              )
            }
          >
            <option value="auto">Automática</option>
            {option.candidates
              .filter((candidate: NetworkQuote) => candidate.usable)
              .map((candidate) => (
                <option
                  key={`${candidate.networkId}-${candidate.asset}`}
                  value={candidate.networkId}
                >
                  {candidate.network} · {formatUsd(candidate.fee, 3)}
                </option>
              ))}
          </select>
        </label>
      ) : null}
      {option.candidates.some((candidate) => !candidate.usable) ? (
        <details className="funding-discarded">
          <summary>
            Redes descartadas (
            {option.candidates.filter((candidate) => !candidate.usable).length})
          </summary>
          <ul>
            {option.candidates
              .filter((candidate) => !candidate.usable)
              .map((candidate) => (
                <li key={`${candidate.networkId}-${candidate.asset}`}>
                  <span className="funding-name">{candidate.network}</span>
                  <span className="cell-sub">{candidate.reason}</span>
                </li>
              ))}
          </ul>
        </details>
      ) : null}
    </li>
  );
}

type FundingSortKey =
  | "name"
  | "routeLabel"
  | "network"
  | "penPerPurchase"
  | "cashbackAmount"
  | "netCostPen"
  | "effectiveRate";

interface FundingSortState {
  key: FundingSortKey;
  direction: "asc" | "desc";
}

const FUNDING_COLUMNS: Array<{ key: FundingSortKey; label: string }> = [
  { key: "name", label: "Destino" },
  { key: "routeLabel", label: "Ruta elegida" },
  { key: "network", label: "Red" },
  { key: "penPerPurchase", label: "Desembolso" },
  { key: "cashbackAmount", label: "Cashback" },
  { key: "netCostPen", label: "Costo neto" },
];

function fundingSortValue(
  view: FundingMethodView,
  key: FundingSortKey,
): string | number | null {
  const { best } = view;
  switch (key) {
    case "name":
      return view.methodName;
    case "routeLabel":
      return best?.routeLabel ?? null;
    case "network":
      return best?.transferNetwork ?? null;
    case "penPerPurchase":
      return best?.penPerPurchase ?? null;
    case "cashbackAmount":
      return best?.cashbackAmount ?? null;
    case "netCostPen":
      return best?.netEconomicCostPen ?? null;
    case "effectiveRate":
      return best?.effectivePenPerUnit ?? null;
  }
}

function compareFundingViews(
  a: FundingMethodView,
  b: FundingMethodView,
  sort: FundingSortState,
): number {
  const aValue = fundingSortValue(a, sort.key);
  const bValue = fundingSortValue(b, sort.key);
  if (aValue === null && bValue === null) {
    return 0;
  }
  if (aValue === null) {
    return 1;
  }
  if (bValue === null) {
    return -1;
  }
  const compared =
    typeof aValue === "string"
      ? aValue.localeCompare(String(bValue))
      : Number(aValue) - Number(bValue);
  return sort.direction === "asc" ? compared : -compared;
}

export function FundingResults({ model }: FundingResultsProps) {
  const [cashbackInfoMethodId, setCashbackInfoMethodId] = useState<
    string | null
  >(null);
  const [routeBreakdown, setRouteBreakdown] = useState<{
    methodName: string;
    routeLabel: string;
    calculation: FundingCalculation;
  } | null>(null);
  const [sort, setSort] = useState<FundingSortState>({
    key: "netCostPen",
    direction: "asc",
  });

  const handleSort = (key: FundingSortKey) => {
    setSort((previous) =>
      previous.key === key
        ? {
            key,
            direction: previous.direction === "asc" ? "desc" : "asc",
          }
        : { key, direction: "asc" },
    );
  };

  const renderSortIndicator = (key: FundingSortKey) => {
    const active = sort.key === key;
    return (
      <span
        className={`sort-indicator${active ? " is-active" : ""}`}
        aria-hidden="true"
      >
        {active ? (sort.direction === "asc" ? "▲" : "▼") : "⇅"}
      </span>
    );
  };

  const orderedViews = [...model.methodViews].sort((a, b) =>
    compareFundingViews(a, b, sort),
  );

  return (
    <section
      className="card funding-card"
      aria-labelledby="funding-results-title"
    >
      <div className="card-head">
        <h2 id="funding-results-title" className="card-title">
          Mejor ruta de fondeo
        </h2>
        <p className="card-subtitle">
          Cuánto cuesta conseguir el saldo que necesita cada tarjeta: ruta, red
          y desembolso en soles.
        </p>
      </div>

      <p className="field-hint">
        Cada fila muestra su ruta más barata. El desplegable de una fila lista
        los planes B de esa misma fila: otras fuentes y otras redes, con su
        costo y el motivo por el que se descartaron. El tipo de cambio
        efectivo de cada fila es el de su ruta elegida (tasa de la fuente más
        comisiones y red, por unidad del activo destino: USDT, USDC y USD se
        tratan a la par, salvo USDT→USDG con su tasa de conversión).
      </p>
      <div className="funding-legend" aria-label="Leyenda de colores de la tabla">
        <span className="funding-legend-item">
          <span
            className="funding-legend-dot funding-legend-dot--best"
            aria-hidden="true"
          />
          Menor costo neto por compra
        </span>
        <span className="funding-legend-item">
          <span
            className="funding-legend-dot funding-legend-dot--credit"
            aria-hidden="true"
          />
          Tarjeta de crédito
        </span>
        <span className="funding-legend-item">
          <span
            className="funding-legend-dot funding-legend-dot--disbursement"
            aria-hidden="true"
          />
          Menor desembolso
        </span>
      </div>
      <div className="funding-mobile-sort">
        <span className="funding-mobile-sort-label">Ordenar por</span>
        <div
          className="funding-sort-toggle"
          role="group"
          aria-label="Ordenar la tabla de fondeo"
        >
          <button
            type="button"
            className={`funding-sort-option${
              sort.key === "netCostPen" ? " is-active" : ""
            }`}
            aria-pressed={sort.key === "netCostPen"}
            onClick={() => setSort({ key: "netCostPen", direction: "asc" })}
          >
            Costo neto
          </button>
          <button
            type="button"
            className={`funding-sort-option${
              sort.key === "penPerPurchase" ? " is-active" : ""
            }`}
            aria-pressed={sort.key === "penPerPurchase"}
            onClick={() =>
              setSort({ key: "penPerPurchase", direction: "asc" })
            }
          >
            Desembolso
          </button>
        </div>
      </div>
      <div
        className="funding-table"
        role="table"
        aria-label="Mejor ruta de fondeo por método de pago"
      >
        <div className="funding-table-head" role="row">
          {FUNDING_COLUMNS.map((column) => (
            <span
              key={column.key}
              role="columnheader"
              aria-sort={
                sort.key === column.key
                  ? sort.direction === "asc"
                    ? "ascending"
                    : "descending"
                  : undefined
              }
            >
              <button
                type="button"
                className="funding-th-sort"
                onClick={() => handleSort(column.key)}
              >
                <span>{column.label}</span>
                {renderSortIndicator(column.key)}
              </button>
            </span>
          ))}
          <span
            role="columnheader"
            aria-sort={
              sort.key === "effectiveRate"
                ? sort.direction === "asc"
                  ? "ascending"
                  : "descending"
                : undefined
            }
            title="PEN pagado por cada unidad del activo destino; incluye la comisión de la orden, la red y la conversión de la ruta elegida. Menor es mejor."
            aria-label="Tipo de cambio efectivo: PEN pagado por cada unidad del activo destino; incluye la comisión de la orden, la red y la conversión de la ruta elegida. Menor es mejor."
          >
            <button
              type="button"
              className="funding-th-sort"
              onClick={() => handleSort("effectiveRate")}
            >
              <span>Tipo de cambio efectivo</span>
              {renderSortIndicator("effectiveRate")}
            </button>
            <span className="funding-head-hint">menor es mejor</span>
          </span>
        </div>

        {orderedViews.map((view) => {
          const bestOption = view.best
            ? view.options.find(
                (option) =>
                  option.routeId === view.best?.routeId &&
                  option.calculation.status === "ok",
              )
            : undefined;
          const openBreakdown = bestOption
            ? () =>
                setRouteBreakdown({
                  methodName: view.methodName,
                  routeLabel: bestOption.label,
                  calculation: bestOption.calculation,
                })
            : undefined;
          return (
          <div className="funding-method" key={view.methodId}>
            <MethodRow
              view={view}
              isWinner={view.methodId === model.winnerMethodId}
              isDisbursementLeader={
                view.methodId === model.lowestDisbursementMethodId
              }
              cashbackInfoOpen={cashbackInfoMethodId === view.methodId}
              onToggleCashbackInfo={() =>
                setCashbackInfoMethodId((current) =>
                  current === view.methodId ? null : view.methodId,
                )
              }
              onOpenBreakdown={openBreakdown}
            />
            {view.options.length > 0 ? (
            <details className="funding-alternatives">
              <summary>
                {`Rutas alternativas y redes · ${view.methodName}`}
                {view.best && !isCardFunding(view.best) ? (
                  <span className="funding-summary-extra">
                    {" "}
                    · efectividad{" "}
                    {formatPercent(
                      view.best.finalAmountReceived /
                        (view.best.initialPenRequired / view.best.penPerUsdt),
                      1,
                    )}
                  </span>
                ) : null}
              </summary>
              <ul className="funding-option-list">
                {view.options.map((option) => (
                  <OptionItem
                    key={option.routeId}
                    option={option}
                    onNetworkOverride={model.setNetworkOverride}
                    onOpenBreakdown={() =>
                      setRouteBreakdown({
                        methodName: view.methodName,
                        routeLabel: option.label,
                        calculation: option.calculation,
                      })
                    }
                  />
                ))}
              </ul>
            </details>
            ) : null}
          </div>
          );
        })}
      </div>

      {model.methodsWithoutRoute.length > 0 ? (
        <p className="funding-missing">
          Sin ruta de fondeo disponible: {model.methodsWithoutRoute.join(", ")}.
        </p>
      ) : null}

      <p className="field-hint">
        Las redes y sus comisiones se actualizan en{" "}
        <code>src/data/fundingNetworks.ts</code>.
      </p>

      {routeBreakdown ? (
        <FundingRouteBreakdown
          methodName={routeBreakdown.methodName}
          routeLabel={routeBreakdown.routeLabel}
          calculation={routeBreakdown.calculation}
          onClose={() => setRouteBreakdown(null)}
        />
      ) : null}
    </section>
  );
}

export default FundingResults;
