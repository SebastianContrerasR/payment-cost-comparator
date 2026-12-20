import { describe, expect, it } from "vitest";
import {
  decodeConfigParam,
  encodeConfigParam,
  type ConfigParamState,
} from "../src/utils/configUrl";
import {
  DEFAULT_SETTLEMENT_RATES,
  mergePurchaseOverride,
} from "../src/hooks/usePurchaseInputs";
import { readFundingSettings } from "../src/hooks/useFunding";
import { parseConfigJson } from "../src/components/ConfigJsonEditor/configJson";
import paymentMethods from "../src/data/paymentMethods";

function exampleState(): ConfigParamState {
  const settings = readFundingSettings();
  return {
    currency: "JPY",
    amounts: { JPY: 100000, USD: 500 },
    exchangeRates: {
      visa: 157.710157,
      mastercard: 157.51008064,
      paypay: 157.71524839,
    },
    settlementRates: {
      ...DEFAULT_SETTLEMENT_RATES,
      "okx-card": 0.9991,
      "binance-card-u": 0.996442,
    },
    methods: [
      "binance-paypay",
      "okx-card",
      "binance-card",
      "binance-card-usdt",
      "binance-card-u",
      "io",
      "takenos-card",
    ],
    fundingSettings: {
      ...settings,
      rates: {
        ...settings.rates,
        "binance-p2p": 3.473,
        "io-card": 3.467,
        "okx-p2p": 3.473,
        "okx-ligopay": 3.495,
        "takenos-pen": 3.52,
      },
      fees: { ...settings.fees, "io-card": null },
      conversionRates: {
        ...settings.conversionRates,
        "binance:USDC": 0.99879,
        "binance:U": 0.999486,
        "okx:USDG": 0.988955,
      },
    },
  };
}

function rawParam(value: unknown): string {
  return btoa(JSON.stringify(value))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function withAt(index: number, value: unknown): unknown[] {
  return BASE_PAYLOAD.map((current, position) =>
    position === index ? value : current,
  );
}

const BASE_PAYLOAD = [
  1,
  0,
  null,
  null,
  null,
  null,
  null,
  0,
  [],
  ["d", "d", "d"],
];

type DecodedDocument = {
  purchase: {
    currency: string;
    amount: number | null;
    exchangeRates: Record<string, number | null>;
    settlementRates: Record<string, number | null>;
    methods: string[];
  };
  funding: {
    sources: Record<
      string,
      { penPerUsdt: number | null; fee: number | null; enabled: boolean }
    >;
    conversionRates: Record<string, number | null>;
  };
};

describe("schema compacto de URL", () => {
  it("codifica el escenario completo en menos de 300 caracteres y lo recupera", () => {
    const encoded = encodeConfigParam(exampleState());

    expect(encoded.length).toBeLessThan(300);
    expect(encoded).not.toContain("+");
    expect(encoded).not.toContain("/");
    expect(encoded).not.toContain("=");

    const document = decodeConfigParam(encoded) as DecodedDocument;

    expect(document.purchase.currency).toBe("JPY");
    expect(document.purchase.amount).toBe(100000);
    expect(document.purchase.exchangeRates.visa).toBe(157.710157);
    expect(document.purchase.settlementRates["okx-card"]).toBe(0.9991);
    expect(document.purchase.settlementRates["binance-card-u"]).toBe(0.996442);
    expect(document.purchase.settlementRates["binance-card"]).toBe(1);
    expect(document.purchase.methods).toEqual([
      "binance-paypay",
      "okx-card",
      "binance-card",
      "binance-card-usdt",
      "binance-card-u",
      "io",
      "takenos-card",
    ]);
    expect(document.funding.sources["binance-p2p"]).toEqual({
      penPerUsdt: 3.473,
      fee: 0.07,
      enabled: true,
    });
    expect(document.funding.sources["io-card"].fee).toBeNull();
    expect(document.funding.sources["takenos-pen"].penPerUsdt).toBe(3.52);
    expect(document.funding.conversionRates["binance:USDC"]).toBe(0.99879);
    expect(document.funding.conversionRates["okx:USDG"]).toBe(0.988955);
  });

  it("el documento decodificado pasa el parser estricto del editor JSON", () => {
    const document = decodeConfigParam(encodeConfigParam(exampleState()));
    const parsed = parseConfigJson(JSON.stringify(document), {
      rateKeys: ["visa", "mastercard", "paypay"],
      settlementRateKeys: Object.keys(DEFAULT_SETTLEMENT_RATES),
      knownMethodIds: paymentMethods.map((method) => method.id),
    });

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.value.purchase.amount).toBe(100000);
      expect(parsed.value.funding.rates["binance-p2p"]).toBe(3.473);
    }
  });

  it("con todo en default el payload es mínimo y decodifica los defaults", () => {
    const settings = readFundingSettings();
    const state: ConfigParamState = {
      currency: "JPY",
      amounts: { JPY: 50000, USD: 500 },
      exchangeRates: {
        visa: 157.710157,
        mastercard: 157.51008064,
        paypay: 157.71524839,
      },
      settlementRates: { ...DEFAULT_SETTLEMENT_RATES },
      methods: paymentMethods
        .filter((method) => method.enabled)
        .map((method) => method.id),
      fundingSettings: settings,
    };

    const encoded = encodeConfigParam(state);
    expect(encoded.length).toBeLessThan(100);

    const document = decodeConfigParam(encoded) as DecodedDocument;
    expect(document.purchase.amount).toBe(50000);
    expect(document.purchase.methods).toEqual(state.methods);
    expect(document.funding.sources["binance-p2p"]).toEqual({
      penPerUsdt: 3.78,
      fee: 0.07,
      enabled: true,
    });
  });

  it("conserva los null como vacíos y no como defaults", () => {
    const state = exampleState();
    state.amounts = { JPY: null, USD: 750 };
    state.exchangeRates = { ...state.exchangeRates, visa: null };
    state.fundingSettings = {
      ...state.fundingSettings,
      rates: { ...state.fundingSettings.rates, "okx-p2p": null },
      conversionRates: {
        ...state.fundingSettings.conversionRates,
        "binance:USDC": null,
      },
    };

    const document = decodeConfigParam(
      encodeConfigParam(state),
    ) as DecodedDocument;

    expect(document.purchase.amount).toBeNull();
    expect(document.purchase.exchangeRates.visa).toBeNull();
    expect(document.funding.sources["okx-p2p"].penPerUsdt).toBeNull();
    expect(document.funding.conversionRates["binance:USDC"]).toBeNull();
  });

  it("una máscara vacía significa cero métodos activos", () => {
    const document = decodeConfigParam(rawParam(BASE_PAYLOAD)) as DecodedDocument;

    expect(document.purchase.methods).toEqual([]);
    expect(document.purchase.amount).toBeNull();
  });

  it("un payload v1 decodifica con liquidaciones por defecto", () => {
    const document = decodeConfigParam(rawParam(BASE_PAYLOAD)) as DecodedDocument;

    expect(document.purchase.settlementRates).toEqual({
      ...DEFAULT_SETTLEMENT_RATES,
    });
  });

  it("un payload v2 con liquidaciones malformadas se descarta entero", () => {
    const payload = [...BASE_PAYLOAD, ["d", "d"]];
    payload[0] = 2;

    expect(decodeConfigParam(rawParam(payload))).toBeNull();
  });

  it("los bits por encima de los métodos conocidos se ignoran", () => {
    const payload = [...BASE_PAYLOAD];
    payload[7] = 2 ** 15 + 1;

    const document = decodeConfigParam(rawParam(payload)) as DecodedDocument;

    expect(document.purchase.methods).toEqual(["binance-paypay"]);
  });

  it("un link truncado se descarta entero", () => {
    const encoded = encodeConfigParam(exampleState());

    expect(decodeConfigParam(encoded.slice(0, -6))).toBeNull();
    expect(decodeConfigParam(encoded.slice(0, Math.floor(encoded.length / 2)))).toBeNull();
  });

  it("descarta payloads malformados en cualquier posición", () => {
    const malformed: Array<[string, string]> = [
      ["basura no base64", "%%%no-es-base64%%%"],
      ["texto que no es JSON", btoa("hola")],
      ["objeto en vez de array", rawParam({})],
      ["versión desconocida", rawParam([2, ...BASE_PAYLOAD.slice(1)])],
      ["largo incorrecto", rawParam(BASE_PAYLOAD.slice(0, 9))],
      [
        "índice de moneda inválido",
        rawParam(withAt(1, 2)),
      ],
      [
        "monto como texto",
        rawParam(withAt(2, "100000")),
      ],
      ["máscara negativa", rawParam(withAt(7, -1))],
      ["máscara flotante", rawParam(withAt(7, 1.5))],
      [
        "delta de fondeo no es array",
        rawParam(withAt(8, {})),
      ],
      [
        "entrada de fondeo corta",
        rawParam(withAt(8, [[0, 3.5, null]])),
      ],
      [
        "índice de fuente fuera de rango",
        rawParam(withAt(8, [[99, 3.5, null, "d"]])),
      ],
      [
        "índice de fuente duplicado",
        rawParam(
          withAt(8, [
            [0, 3.5, null, "d"],
            [0, 3.6, null, "d"],
          ]),
        ),
      ],
      [
        "habilitado inválido",
        rawParam(withAt(8, [[0, null, null, 2]])),
      ],
      [
        "conversiones de largo incorrecto",
        rawParam(withAt(9, ["d", "d"])),
      ],
      [
        "conversión como texto",
        rawParam(withAt(9, ["x", "d", "d"])),
      ],
    ];

    for (const [name, param] of malformed) {
      expect(decodeConfigParam(param), name).toBeNull();
    }
  });
});

describe("mergePurchaseOverride", () => {
  it("aplica moneda y monto de la URL conservando el monto de la otra moneda", () => {
    const base = {
      currency: "JPY" as const,
      amounts: { JPY: 50000, USD: 500 },
      exchangeRates: { visa: 157.710157, mastercard: 157.51008064 },
      settlementRates: { ...DEFAULT_SETTLEMENT_RATES },
    };

    expect(
      mergePurchaseOverride(base, {
        currency: "USD",
        amount: 750,
        exchangeRates: { visa: 160 },
        settlementRates: { "binance-card-u": 0.996442 },
      }),
    ).toEqual({
      currency: "USD",
      amounts: { JPY: 50000, USD: 750 },
      exchangeRates: { visa: 160, mastercard: 157.51008064 },
      settlementRates: {
        ...DEFAULT_SETTLEMENT_RATES,
        "binance-card-u": 0.996442,
      },
    });
  });
});
