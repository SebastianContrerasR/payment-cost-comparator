import type {
  ExchangeRateInput,
  SettlementRateInput,
} from "../domain/types";

export interface MarketRefreshState {
  loading: boolean;
  updatedAt: number | null;
  message: string | null;
}

export interface MarketRateUpdate {
  settlementRates: SettlementRateInput;
  conversionRates: Record<string, number>;
  sourceRates: Record<string, number>;
  exchangeRates: ExchangeRateInput;
  errors: string[];
}

const BINANCE_TICKERS_URL =
  "https://data-api.binance.vision/api/v3/ticker/price?symbols=%5B%22UUSDT%22,%22USDCUSDT%22,%22USDTUSD%22%5D";
const NETWORK_RATES_SNAPSHOT_URL =
  "https://raw.githubusercontent.com/SebastianContrerasR/payment-cost-comparator/network-rates-data/network-rates.json";
export const BINANCE_P2P_PAYMENT_METHODS: Array<{
  identifier: string;
  label: string;
}> = [
  { identifier: "Yape", label: "Yape" },
  { identifier: "Plin", label: "Plin" },
  { identifier: "CreditBankofPeru", label: "BCP" },
  { identifier: "BancoDeCredito", label: "Banco de Crédito" },
  { identifier: "Interbank", label: "Interbank" },
  { identifier: "BBVAPeru", label: "BBVA Perú" },
  { identifier: "BBVABank", label: "BBVA" },
  { identifier: "ScotiabankPeru", label: "Scotiabank" },
  { identifier: "BanBif", label: "BanBif" },
  { identifier: "LemonCashPeru", label: "Lemon Cash" },
  { identifier: "Ligo", label: "Ligo" },
  { identifier: "Global66", label: "Global66" },
  { identifier: "BANK", label: "Transferencia bancaria" },
  { identifier: "SpecificBank", label: "Banco específico" },
  { identifier: "Banktransferperu", label: "Transferencia Perú" },
];

const BINANCE_P2P_TRADE_METHODS_URL =
  "https://www.binance.com/bapi/c2c/v1/public/c2c/agent/trade-methods?fiat=PEN";

function binanceP2pAdListUrl(methods: readonly string[]): string {
  const base =
    "https://www.binance.com/bapi/c2c/v1/public/c2c/agent/ad-list?fiat=PEN&asset=USDT&tradeType=BUY&limit=20";
  return methods.reduce(
    (url, method) => `${url}&tradeMethodIdentifiers=${encodeURIComponent(method)}`,
    base,
  );
}

function okxTickerUrl(instId: string): string {
  return `https://www.okx.com/api/v5/market/ticker?instId=${instId}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function positiveNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value > 0 ? value : null;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }
  return null;
}

export function parseBinancePrices(payload: unknown): Record<string, number> {
  const entries = Array.isArray(payload) ? payload : [payload];
  const prices: Record<string, number> = {};
  for (const entry of entries) {
    if (!isRecord(entry) || typeof entry.symbol !== "string") {
      continue;
    }
    const price = positiveNumber(entry.price);
    if (price !== null) {
      prices[entry.symbol] = price;
    }
  }
  return prices;
}

export function parseOkxLastPrice(payload: unknown): number | null {
  if (!isRecord(payload) || !Array.isArray(payload.data)) {
    return null;
  }
  const first: unknown = payload.data[0];
  if (!isRecord(first)) {
    return null;
  }
  return positiveNumber(first.last);
}

export function parseBinanceP2pTradeMethods(payload: unknown): string[] {
  if (!isRecord(payload) || !Array.isArray(payload.data)) {
    return [];
  }
  const identifiers: string[] = [];
  for (const entry of payload.data) {
    if (isRecord(entry) && typeof entry.identifier === "string") {
      identifiers.push(entry.identifier);
    }
  }
  return identifiers;
}

export function parseBinanceP2pBestMerchantPrice(
  payload: unknown,
  neededUsdt: number | null = null,
): number | null {
  if (!isRecord(payload) || !isRecord(payload.data) || !Array.isArray(payload.data.items)) {
    return null;
  }
  const needsAmount =
    neededUsdt !== null && Number.isFinite(neededUsdt) && neededUsdt > 0;
  for (const item of payload.data.items) {
    if (!isRecord(item) || !isRecord(item.advertiser)) {
      continue;
    }
    if (item.advertiser.userType !== "merchant") {
      continue;
    }
    const price = positiveNumber(item.price);
    const tradable = positiveNumber(item.tradableAmount);
    if (price === null || tradable === null) {
      continue;
    }
    if (needsAmount) {
      const minAmount = positiveNumber(item.minTransAmount);
      const maxAmount = positiveNumber(item.maxTransAmount);
      if (
        minAmount === null ||
        maxAmount === null ||
        neededUsdt < minAmount ||
        neededUsdt > maxAmount ||
        tradable < neededUsdt
      ) {
        continue;
      }
    }
    return price;
  }
  return null;
}

export function parseNetworkRatesSnapshot(
  payload: unknown,
  now: Date = new Date(),
): ExchangeRateInput {
  if (!isRecord(payload) || !isRecord(payload.rates)) {
    return {};
  }
  if (
    payload.spendCurrency !== undefined &&
    payload.spendCurrency !== "JPY"
  ) {
    return {};
  }
  if (
    payload.billingCurrency !== undefined &&
    payload.billingCurrency !== "USD"
  ) {
    return {};
  }
  const result: ExchangeRateInput = {};
  for (const key of ["visa", "mastercard"] as const) {
    const entry: unknown = payload.rates[key];
    if (!isRecord(entry)) {
      continue;
    }
    const rate = positiveNumber(entry.jpyPerUsd);
    const dateValue = typeof entry.date === "string" ? entry.date : null;
    const parsedDate = dateValue === null ? null : Date.parse(dateValue);
    if (rate === null || parsedDate === null || !Number.isFinite(parsedDate)) {
      continue;
    }
    const ageDays = (now.getTime() - parsedDate) / 86_400_000;
    if (ageDays < -1 || ageDays > 7) {
      continue;
    }
    result[key] = rate;
  }
  return result;
}

async function fetchJson(
  fetchFn: typeof fetch,
  url: string,
): Promise<unknown> {
  const response = await fetchFn(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

export async function fetchMarketRateUpdate(
  fetchFn: typeof fetch = (input, init) => fetch(input, init),
  options: {
    binanceP2pMethods?: readonly string[];
    binanceP2pAmountUsdt?: number | null;
  } = {},
): Promise<MarketRateUpdate> {
  const update: MarketRateUpdate = {
    settlementRates: {},
    conversionRates: {},
    sourceRates: {},
    exchangeRates: {},
    errors: [],
  };

  try {
    const prices = parseBinancePrices(
      await fetchJson(fetchFn, BINANCE_TICKERS_URL),
    );
    const uUsdt = prices.UUSDT;
    const usdcUsdt = prices.USDCUSDT;
    const usdtUsd = prices.USDTUSD;
    if (
      uUsdt === undefined ||
      usdcUsdt === undefined ||
      usdtUsd === undefined
    ) {
      throw new Error("Binance spot incompleto");
    }
    update.settlementRates["binance-card"] = usdcUsdt * usdtUsd;
    update.settlementRates["binance-card-usdt"] = usdtUsd;
    update.settlementRates["binance-card-u"] = uUsdt * usdtUsd;
    update.conversionRates["binance:USDC"] = 1 / usdcUsdt;
    update.conversionRates["binance:U"] = 1 / uUsdt;
  } catch {
    update.errors.push("Binance (spot)");
  }

  try {
    const [usdgUsdtPayload, usdtUsdPayload] = await Promise.all([
      fetchJson(fetchFn, okxTickerUrl("USDG-USDT")),
      fetchJson(fetchFn, okxTickerUrl("USDT-USD")),
    ]);
    const usdgUsdt = parseOkxLastPrice(usdgUsdtPayload);
    const usdtUsd = parseOkxLastPrice(usdtUsdPayload);
    if (usdgUsdt === null || usdtUsd === null) {
      throw new Error("OKX spot incompleto");
    }
    update.settlementRates["okx-card"] = usdgUsdt * usdtUsd;
    update.conversionRates["okx:USDG"] = 1 / usdgUsdt;
  } catch {
    update.errors.push("OKX (spot)");
  }

  try {
    const available = parseBinanceP2pTradeMethods(
      await fetchJson(fetchFn, BINANCE_P2P_TRADE_METHODS_URL),
    );
    const selected = options.binanceP2pMethods ?? [];
    const effective = selected.filter((method) => available.includes(method));
    if (selected.length > 0 && effective.length === 0) {
      throw new Error("Binance P2P sin métodos válidos");
    }
    const price = parseBinanceP2pBestMerchantPrice(
      await fetchJson(fetchFn, binanceP2pAdListUrl(effective)),
      options.binanceP2pAmountUsdt ?? null,
    );
    if (price === null) {
      throw new Error("Binance P2P sin anuncios");
    }
    update.sourceRates["binance-p2p"] = price;
  } catch {
    update.errors.push("Binance P2P");
  }

  try {
    const exchangeRates = parseNetworkRatesSnapshot(
      await fetchJson(
        fetchFn,
        `${NETWORK_RATES_SNAPSHOT_URL}?t=${Date.now()}`,
      ),
    );
    if (Object.keys(exchangeRates).length === 0) {
      throw new Error("Snapshot de tasas de red vacío o vencido");
    }
    update.exchangeRates = exchangeRates;
  } catch {
    update.errors.push("Tasas de red (snapshot)");
  }

  return update;
}
