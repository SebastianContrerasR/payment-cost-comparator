import { describe, expect, it, vi } from "vitest";
import {
  fetchMarketRateUpdate,
  parseBinanceP2pBestMerchantPrice,
  parseBinanceP2pTradeMethods,
  parseNetworkRatesSnapshot,
  parseBinancePrices,
  parseOkxLastPrice,
} from "../src/utils/marketRates";

function jsonResponse(payload: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: () => Promise.resolve(payload),
  } as Response;
}

function routedFetch(
  overrides: {
    binanceSpot?: unknown;
    okxUsdg?: unknown;
    okxUsdtUsd?: unknown;
    binanceP2pMethods?: unknown;
    binanceP2pAds?: unknown;
    networkRates?: unknown;
  } = {},
) {
  const calls: string[] = [];
  const fetchFn = vi.fn((input: string) => {
    const url = String(input);
    calls.push(url);
    if (url.includes("/network-rates-data/network-rates.json")) {
      const today = new Date().toISOString().slice(0, 10);
      return Promise.resolve(
        jsonResponse(
          overrides.networkRates ?? {
            spendCurrency: "JPY",
            billingCurrency: "USD",
            rates: {
              visa: { date: today, jpyPerUsd: 160.76016149708607 },
              mastercard: { date: today, jpyPerUsd: 160.75878144843662 },
            },
          },
        ),
      );
    }
    if (url.includes("data-api.binance.vision")) {
      return Promise.resolve(
        jsonResponse(
          overrides.binanceSpot ?? [
            { symbol: "UUSDT", price: "1.00056" },
            { symbol: "USDCUSDT", price: "1.00064" },
            { symbol: "USDTUSD", price: "0.99934" },
          ],
        ),
      );
    }
    if (url.includes("instId=USDG-USDT")) {
      return Promise.resolve(
        jsonResponse(
          overrides.okxUsdg ?? { code: "0", data: [{ last: "1.001" }] },
        ),
      );
    }
    if (url.includes("instId=USDT-USD")) {
      return Promise.resolve(
        jsonResponse(
          overrides.okxUsdtUsd ?? { code: "0", data: [{ last: "0.99909" }] },
        ),
      );
    }
    if (url.includes("trade-methods")) {
      return Promise.resolve(
        jsonResponse(
          overrides.binanceP2pMethods ?? {
            code: "000000",
            data: [
              { identifier: "Yape" },
              { identifier: "Plin" },
              { identifier: "CreditBankofPeru" },
              { identifier: "BancoDeCredito" },
              { identifier: "Interbank" },
              { identifier: "BBVAPeru" },
              { identifier: "ScotiabankPeru" },
              { identifier: "BanBif" },
            ],
          },
        ),
      );
    }
    if (url.includes("ad-list")) {
      return Promise.resolve(
        jsonResponse(
          overrides.binanceP2pAds ?? {
            code: "000000",
            data: {
              items: [
                {
                  price: "3.480",
                  tradableAmount: "5891.31",
                  minTransAmount: "143.67",
                  maxTransAmount: "6263.21",
                  advertiser: { userType: "user" },
                },
                {
                  price: "3.482",
                  tradableAmount: "4268.61",
                  minTransAmount: "574.38",
                  maxTransAmount: "14359.56",
                  advertiser: { userType: "merchant" },
                },
              ],
            },
          },
        ),
      );
    }
    return Promise.reject(new Error("URL no esperada"));
  });
  return Object.assign(fetchFn, { calls }) as unknown as typeof fetch & {
    calls: string[];
  };
}

describe("actualización automática de tasas", () => {
  it("deriva liquidación y fondeo desde los pares spot de cada venue", async () => {
    const update = await fetchMarketRateUpdate(routedFetch());

    expect(update.errors).toEqual([]);
    expect(update.settlementRates["binance-card-u"]).toBeCloseTo(
      1.00056 * 0.99934,
      10,
    );
    expect(update.settlementRates["binance-card"]).toBeCloseTo(
      1.00064 * 0.99934,
      10,
    );
    expect(update.settlementRates["binance-card-usdt"]).toBeCloseTo(
      0.99934,
      10,
    );
    expect(update.settlementRates["okx-card"]).toBeCloseTo(
      1.001 * 0.99909,
      10,
    );
    expect(update.conversionRates["binance:U"]).toBeCloseTo(1 / 1.00056, 10);
    expect(update.conversionRates["binance:USDC"]).toBeCloseTo(
      1 / 1.00064,
      10,
    );
    expect(update.conversionRates["okx:USDG"]).toBeCloseTo(1 / 1.001, 10);
    expect(update.sourceRates["binance-p2p"]).toBe(3.482);
    expect(update.exchangeRates.visa).toBeCloseTo(160.76016149708607, 8);
    expect(update.exchangeRates.mastercard).toBeCloseTo(
      160.75878144843662,
      8,
    );
  });

  it("si Binance spot falla conserva el resto y reporta el venue", async () => {
    const update = await fetchMarketRateUpdate(
      routedFetch({ binanceSpot: [{ symbol: "UUSDT", price: "1.00056" }] }),
    );

    expect(update.settlementRates["binance-card-u"]).toBeUndefined();
    expect(update.settlementRates["okx-card"]).toBeCloseTo(
      1.001 * 0.99909,
      10,
    );
    expect(update.sourceRates["binance-p2p"]).toBe(3.482);
    expect(update.errors).toEqual(["Binance (spot)"]);
  });

  it("filtra Binance P2P por los métodos elegidos en la URL", async () => {
    const fetchFn = routedFetch({
      binanceP2pAds: {
        code: "000000",
        data: {
          items: [
            {
              price: "3.482",
              tradableAmount: "4268.61",
              minTransAmount: "574.38",
              maxTransAmount: "14359.56",
              advertiser: { userType: "merchant" },
            },
          ],
        },
      },
    });
    const update = await fetchMarketRateUpdate(fetchFn, {
      binanceP2pMethods: ["Plin", "CreditBankofPeru"],
    });

    const adListUrl = fetchFn.calls.find((url) => url.includes("ad-list"));
    expect(adListUrl).toContain("tradeMethodIdentifiers=Plin");
    expect(adListUrl).toContain(
      "tradeMethodIdentifiers=CreditBankofPeru",
    );
    expect(update.sourceRates["binance-p2p"]).toBe(3.482);
    expect(update.errors).toEqual([]);
  });

  it("elige el primer merchant que cubre el monto necesario", async () => {
    const ads = {
      code: "000000",
      data: {
        items: [
          {
            price: "3.480",
            tradableAmount: "5891.31",
            minTransAmount: "143.67",
            maxTransAmount: "6263.21",
            advertiser: { userType: "user" },
          },
          {
            price: "3.481",
            tradableAmount: "69.84",
            minTransAmount: "8.62",
            maxTransAmount: "10831.89",
            advertiser: { userType: "merchant" },
          },
          {
            price: "3.483",
            tradableAmount: "4268.61",
            minTransAmount: "100",
            maxTransAmount: "14359.56",
            advertiser: { userType: "merchant" },
          },
        ],
      },
    };

    const withoutAmount = await fetchMarketRateUpdate(
      routedFetch({ binanceP2pAds: ads }),
    );
    expect(withoutAmount.sourceRates["binance-p2p"]).toBe(3.481);

    const withAmount = await fetchMarketRateUpdate(
      routedFetch({ binanceP2pAds: ads }),
      { binanceP2pAmountUsdt: 500 },
    );
    expect(withAmount.sourceRates["binance-p2p"]).toBe(3.483);
    expect(withAmount.errors).toEqual([]);
  });

  it("si el snapshot de red falla conserva los tipos de cambio manuales", async () => {
    const update = await fetchMarketRateUpdate(
      routedFetch({ networkRates: { rates: {} } }),
    );

    expect(update.exchangeRates).toEqual({});
    expect(update.settlementRates["binance-card"]).toBeCloseTo(
      1.00064 * 0.99934,
      10,
    );
    expect(update.errors).toEqual(["Tasas de red (snapshot)"]);
  });

  it("descarta tasas del snapshot vencidas o de otro par", () => {
    const stale = new Date(Date.now() - 30 * 86_400_000)
      .toISOString()
      .slice(0, 10);

    expect(
      parseNetworkRatesSnapshot({
        spendCurrency: "JPY",
        billingCurrency: "USD",
        rates: { visa: { date: stale, jpyPerUsd: 160.76 } },
      }),
    ).toEqual({});
    expect(
      parseNetworkRatesSnapshot({
        spendCurrency: "EUR",
        billingCurrency: "USD",
        rates: {
          visa: {
            date: new Date().toISOString().slice(0, 10),
            jpyPerUsd: 160.76,
          },
        },
      }),
    ).toEqual({});
  });

  it("si Binance P2P falla no toca la fuente y reporta el error", async () => {
    const update = await fetchMarketRateUpdate(
      routedFetch({ binanceP2pAds: { code: "000000", data: { items: [] } } }),
    );

    expect(update.sourceRates).toEqual({});
    expect(update.settlementRates["binance-card"]).toBeCloseTo(
      1.00064 * 0.99934,
      10,
    );
    expect(update.errors).toEqual(["Binance P2P"]);
  });

  it("parsea payloads con valores inválidos sin inventar precios", () => {
    expect(
      parseBinancePrices([
        { symbol: "UUSDT", price: "0" },
        { symbol: "USDCUSDT", price: "1.00064" },
        "basura",
      ]),
    ).toEqual({ USDCUSDT: 1.00064 });
    expect(parseOkxLastPrice({ data: [{ last: "1.001" }] })).toBe(1.001);
    expect(parseOkxLastPrice({ data: [] })).toBeNull();
    expect(
      parseBinanceP2pTradeMethods({
        data: [{ identifier: "Yape" }, { identifier: 3 }, "basura"],
      }),
    ).toEqual(["Yape"]);
    expect(
      parseBinanceP2pBestMerchantPrice({
        data: {
          items: [
            {
              price: "3.480",
              tradableAmount: "5891.31",
              advertiser: { userType: "user" },
            },
            {
              price: "0",
              tradableAmount: "10",
              advertiser: { userType: "merchant" },
            },
            {
              price: "3.500",
              tradableAmount: "0",
              advertiser: { userType: "merchant" },
            },
            {
              price: "3.482",
              tradableAmount: "100",
              advertiser: { userType: "merchant" },
            },
          ],
        },
      }),
    ).toBe(3.482);
    expect(
      parseBinanceP2pBestMerchantPrice({ data: { items: [] } }),
    ).toBeNull();
  });
});
