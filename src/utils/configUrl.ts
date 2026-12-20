import fundingSources from "../data/fundingSources";
import paymentMethods from "../data/paymentMethods";
import { defaultConversionRates } from "../domain/funding";
import type {
  ExchangeRateInput,
  PurchaseCurrency,
  SettlementRateInput,
} from "../domain/types";
import type { FundingSettings } from "../hooks/useFunding";
import {
  DEFAULT_AMOUNTS,
  DEFAULT_EXCHANGE_RATES,
  DEFAULT_SETTLEMENT_RATES,
} from "../hooks/usePurchaseInputs";

export interface ConfigParamState {
  currency: PurchaseCurrency;
  amounts: Record<PurchaseCurrency, number | null>;
  exchangeRates: ExchangeRateInput;
  settlementRates: SettlementRateInput;
  methods: readonly string[];
  fundingSettings: FundingSettings;
}

type DeltaValue = number | null | "d";

const CONVERSION_KEYS = Object.keys(defaultConversionRates());
const RATE_KEYS = Object.keys(DEFAULT_EXCHANGE_RATES);
const SETTLEMENT_KEYS = Object.keys(DEFAULT_SETTLEMENT_RATES);

function toDelta(value: number | null, fallback: number | null): DeltaValue {
  return value === fallback ? "d" : value;
}

function isDeltaValue(value: unknown): value is DeltaValue {
  return (
    value === "d" ||
    value === null ||
    (typeof value === "number" && Number.isFinite(value))
  );
}

function fromDelta(value: DeltaValue, fallback: number | null): number | null {
  return value === "d" ? fallback : value;
}

function encodeBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function decodeBase64Url(param: string): string | null {
  try {
    const base64 = param.replaceAll("-", "+").replaceAll("_", "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "=",
    );
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

export function encodeConfigParam(state: ConfigParamState): string {
  const settings = state.fundingSettings;
  const fundingDelta: Array<[number, DeltaValue, DeltaValue, number | "d"]> =
    [];
  fundingSources.forEach((source, index) => {
    const rawRate = settings.rates[source.id];
    const rate = rawRate === undefined ? source.penPerUsdt : rawRate;
    const rawFee = settings.fees[source.id];
    const fee = rawFee === undefined ? (source.fee?.value ?? null) : rawFee;
    const rawEnabled = settings.sourcesEnabled[source.id];
    const enabled = rawEnabled === undefined ? source.enabled : rawEnabled;
    const defaultFee = source.fee?.value ?? null;
    if (rate !== source.penPerUsdt || fee !== defaultFee || enabled !== source.enabled) {
      fundingDelta.push([
        index,
        toDelta(rate, source.penPerUsdt),
        toDelta(fee, defaultFee),
        enabled === source.enabled ? "d" : enabled ? 1 : 0,
      ]);
    }
  });

  const defaults = defaultConversionRates();
  const conversionDelta = CONVERSION_KEYS.map((key) => {
    const rawValue = settings.conversionRates[key];
    const value = rawValue === undefined ? (defaults[key] ?? null) : rawValue;
    return toDelta(value, defaults[key] ?? null);
  });

  let methodsMask = 0;
  state.methods.forEach((id) => {
    const index = paymentMethods.findIndex((method) => method.id === id);
    if (index >= 0) {
      methodsMask += 2 ** index;
    }
  });

  const settlementDelta = SETTLEMENT_KEYS.map((key) => {
    const rawValue = state.settlementRates[key];
    const value =
      rawValue === undefined ? (DEFAULT_SETTLEMENT_RATES[key] ?? null) : rawValue;
    return toDelta(value, DEFAULT_SETTLEMENT_RATES[key] ?? null);
  });

  const payload = [
    2,
    state.currency === "USD" ? 1 : 0,
    toDelta(state.amounts.JPY, DEFAULT_AMOUNTS.JPY),
    toDelta(state.amounts.USD, DEFAULT_AMOUNTS.USD),
    toDelta(state.exchangeRates.visa ?? null, DEFAULT_EXCHANGE_RATES.visa ?? null),
    toDelta(
      state.exchangeRates.mastercard ?? null,
      DEFAULT_EXCHANGE_RATES.mastercard ?? null,
    ),
    toDelta(state.exchangeRates.paypay ?? null, DEFAULT_EXCHANGE_RATES.paypay ?? null),
    methodsMask,
    fundingDelta,
    conversionDelta,
    settlementDelta,
  ];
  return encodeBase64Url(JSON.stringify(payload));
}

export function decodeConfigParam(param: string): object | null {
  const text = decodeBase64Url(param);
  if (text === null) {
    return null;
  }
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    return null;
  }
  if (!Array.isArray(payload)) {
    return null;
  }
  const version = payload[0];
  if (
    (version !== 1 && version !== 2) ||
    payload.length !== (version === 1 ? 10 : 11)
  ) {
    return null;
  }
  const [, currencyIndex, jpyAmount, usdAmount, visa, mastercard, paypay, mask, fundingDelta, conversionDelta, settlementDeltaRaw] =
    payload as [
      number,
      unknown,
      unknown,
      unknown,
      unknown,
      unknown,
      unknown,
      unknown,
      unknown,
      unknown,
      unknown,
    ];
  const settlementDelta: unknown[] =
    version === 2
      ? (settlementDeltaRaw as unknown[])
      : SETTLEMENT_KEYS.map(() => "d");
  if (currencyIndex !== 0 && currencyIndex !== 1) {
    return null;
  }
  if (
    !isDeltaValue(jpyAmount) ||
    !isDeltaValue(usdAmount) ||
    !isDeltaValue(visa) ||
    !isDeltaValue(mastercard) ||
    !isDeltaValue(paypay)
  ) {
    return null;
  }
  if (typeof mask !== "number" || !Number.isInteger(mask) || mask < 0) {
    return null;
  }
  if (!Array.isArray(fundingDelta) || !Array.isArray(conversionDelta)) {
    return null;
  }
  if (conversionDelta.length !== CONVERSION_KEYS.length) {
    return null;
  }
  if (!conversionDelta.every((value) => isDeltaValue(value))) {
    return null;
  }
  if (
    !Array.isArray(settlementDelta) ||
    settlementDelta.length !== SETTLEMENT_KEYS.length ||
    !settlementDelta.every((value) => isDeltaValue(value))
  ) {
    return null;
  }

  const fundingByIndex = new Map<number, [DeltaValue, DeltaValue, number | "d" | null]>();
  for (const entry of fundingDelta) {
    if (!Array.isArray(entry) || entry.length !== 4) {
      return null;
    }
    const [index, rate, fee, enabled] = entry as [unknown, unknown, unknown, unknown];
    if (
      typeof index !== "number" ||
      !Number.isInteger(index) ||
      index < 0 ||
      index >= fundingSources.length ||
      fundingByIndex.has(index) ||
      !isDeltaValue(rate) ||
      !isDeltaValue(fee) ||
      !(enabled === "d" || enabled === null || enabled === 0 || enabled === 1)
    ) {
      return null;
    }
    fundingByIndex.set(index, [
      rate,
      fee,
      enabled === null ? "d" : (enabled as number | "d"),
    ]);
  }

  const currency: PurchaseCurrency = currencyIndex === 1 ? "USD" : "JPY";
  const amounts: Record<PurchaseCurrency, number | null> = {
    JPY: fromDelta(jpyAmount, DEFAULT_AMOUNTS.JPY),
    USD: fromDelta(usdAmount, DEFAULT_AMOUNTS.USD),
  };
  const rates = [visa, mastercard, paypay] as DeltaValue[];
  const exchangeRates: ExchangeRateInput = {};
  RATE_KEYS.forEach((key, position) => {
    exchangeRates[key] = fromDelta(
      rates[position],
      DEFAULT_EXCHANGE_RATES[key] ?? null,
    );
  });

  const sources: Record<string, unknown> = {};
  fundingSources.forEach((source, index) => {
    const entry = fundingByIndex.get(index);
    sources[source.id] = {
      penPerUsdt: entry ? fromDelta(entry[0], source.penPerUsdt) : source.penPerUsdt,
      fee: entry ? fromDelta(entry[1], source.fee?.value ?? null) : source.fee?.value ?? null,
      enabled: entry?.[2] === "d" || entry?.[2] === undefined ? source.enabled : entry[2] === 1,
    };
  });

  const conversionRates: Record<string, number | null> = {};
  const defaults = defaultConversionRates();
  CONVERSION_KEYS.forEach((key, position) => {
    conversionRates[key] = fromDelta(
      conversionDelta[position] as DeltaValue,
      defaults[key] ?? null,
    );
  });

  const settlementRates: SettlementRateInput = {};
  SETTLEMENT_KEYS.forEach((key, position) => {
    settlementRates[key] = fromDelta(
      settlementDelta[position] as DeltaValue,
      DEFAULT_SETTLEMENT_RATES[key] ?? null,
    );
  });

  return {
    purchase: {
      currency,
      amount: amounts[currency],
      exchangeRates,
      settlementRates,
      methods: paymentMethods
        .filter((_, index) => Math.floor(mask / 2 ** index) % 2 === 1)
        .map((method) => method.id),
    },
    funding: { sources, conversionRates },
  };
}
