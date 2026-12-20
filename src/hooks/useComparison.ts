import { useMemo } from "react";
import { compareMethods } from "../domain/calculator";
import type {
  ComparisonResult,
  ExchangeRateInput,
  PaymentMethod,
  PurchaseInput,
  SettlementRateInput,
} from "../domain/types";

export function useComparison(
  methods: readonly PaymentMethod[],
  purchase: PurchaseInput,
  exchangeRates: ExchangeRateInput,
  settlementRates: SettlementRateInput = {},
): ComparisonResult {
  return useMemo(
    () => compareMethods(methods, purchase, exchangeRates, settlementRates),
    [methods, purchase, exchangeRates, settlementRates],
  );
}
