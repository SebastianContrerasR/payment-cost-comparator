import type { OkCalculationResult } from "../../domain/types";
import { formatJpy, formatPercent, formatRate, formatUsd } from "../../utils/currency";

function formatAssetAmount(value: number): string {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(value);
}

interface CalculationBreakdownProps {
  result: OkCalculationResult;
}

type BreakdownGroup = "conversion" | "fees" | "cashback" | "funding" | "result";

interface BreakdownRowProps {
  label: string;
  value: string;
  group?: BreakdownGroup;
  variant?: "default" | "divider" | "total";
}

export function BreakdownRow({
  label,
  value,
  group,
  variant = "default",
}: BreakdownRowProps) {
  const groupClass = group ? ` breakdown-row--${group}` : "";
  return (
    <div
      className={`breakdown-row breakdown-row--${variant}${groupClass}`}
    >
      <span className="breakdown-label">{label}</span>
      <span className="breakdown-leader" aria-hidden="true" />
      <span className="breakdown-value">{value}</span>
    </div>
  );
}

export function CalculationBreakdown({
  result,
}: CalculationBreakdownProps) {
  const { breakdown, method } = result;

  return (
    <div className="breakdown">
      <BreakdownRow
        label="Monto original"
        value={
          breakdown.purchaseCurrency === "USD"
            ? formatUsd(breakdown.amountOriginal, 2)
            : formatJpy(breakdown.amountOriginal)
        }
      />
      {breakdown.exchangeRate !== null ? (
        <>
          <BreakdownRow
            label={`Tipo de cambio (${method.exchangeRateKey})`}
            value={`${formatRate(breakdown.exchangeRate)} JPY/USD`}
            group="conversion"
          />
          <BreakdownRow
            label="Conversión a USD"
            value={formatUsd(breakdown.baseAmountUSD)}
            group="conversion"
            variant="divider"
          />
        </>
      ) : null}
      {breakdown.purchaseCurrency === "USD" ? null : (
        <BreakdownRow
          label={`FX Fee (${formatPercent(method.fees.fxFee)})`}
          value={`+${formatUsd(breakdown.fxFeeCostUSD)}`}
          group="fees"
        />
      )}
      <BreakdownRow
        label={`Crypto Fee (${formatPercent(method.fees.cryptoFee)})`}
        value={`+${formatUsd(breakdown.cryptoFeeCostUSD)}`}
        group="fees"
      />
      {breakdown.otherFeeLines.map((line) => (
        <BreakdownRow
          key={line.rule.id}
          label={`${line.rule.name} (${
            line.rule.type === "percentage"
              ? formatPercent(line.rule.value)
              : `${formatUsd(line.rule.value, 2)} fija`
          })`}
          value={`+${formatUsd(line.costUSD)}`}
          group="fees"
        />
      ))}
      <BreakdownRow
        label="Costo antes de cashback"
        value={formatUsd(breakdown.totalBeforeCashbackUSD)}
        group="fees"
        variant="divider"
      />
      {breakdown.settlementAsset !== null && breakdown.settlementRate !== null ? (
        <>
          <BreakdownRow
            label={`Liquidación USD → ${breakdown.settlementAsset} (1 ${breakdown.settlementAsset} = ${formatRate(breakdown.settlementRate)} USD)`}
            value={`${formatAssetAmount(breakdown.totalBeforeCashbackAsset)} ${breakdown.settlementAsset}`}
            group="conversion"
          />
          {breakdown.settlementCostAsset !== 0 ? (
            <BreakdownRow
              label="Costo de liquidación"
              value={`${breakdown.settlementCostAsset > 0 ? "+" : ""}${formatAssetAmount(breakdown.settlementCostAsset)} ${breakdown.settlementAsset}`}
              group="conversion"
            />
          ) : null}
        </>
      ) : null}
      {breakdown.cashbackRate > 0 ? (
        <>
          {breakdown.cashbackBaseUSD !== breakdown.totalBeforeCashbackUSD ? (
            <BreakdownRow
              label="Base del cashback"
              value={formatUsd(breakdown.cashbackBaseUSD)}
              group="cashback"
            />
          ) : null}
          {breakdown.cashbackTierLabel ? (
            <BreakdownRow
              label="Nivel de cashback"
              value={breakdown.cashbackTierLabel}
              group="cashback"
            />
          ) : null}
          <BreakdownRow
            label={`Cashback potencial (${formatPercent(breakdown.cashbackRate)})`}
            value={formatUsd(breakdown.potentialCashbackUSD)}
            group="cashback"
          />
          <BreakdownRow
            label="Límite disponible"
            value={
              breakdown.cashbackCapUSD === null
                ? "Ilimitado"
                : formatUsd(breakdown.cashbackCapUSD)
            }
            group="cashback"
          />
          <BreakdownRow
            label="Cashback efectivo"
            value={`−${formatUsd(breakdown.effectiveCashbackUSD)}`}
            group="cashback"
          />
        </>
      ) : null}
      <BreakdownRow
        label="Total"
        value={formatUsd(breakdown.totalUSD)}
        group="result"
        variant="total"
      />
    </div>
  );
}

export default CalculationBreakdown;
