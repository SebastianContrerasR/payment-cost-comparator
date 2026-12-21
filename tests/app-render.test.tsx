import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import BreakdownModal from "../src/components/BreakdownModal/BreakdownModal";
import InputPanel from "../src/components/InputPanel/InputPanel";
import FundingRouteBreakdown from "../src/components/FundingRouteBreakdown/FundingRouteBreakdown";
import { calculateMethod } from "../src/domain/calculator";
import { calculateFunding } from "../src/domain/funding";
import paymentMethods from "../src/data/paymentMethods";
import fundingRoutes from "../src/data/fundingRoutes";
import fundingSources from "../src/data/fundingSources";
import { encodeConfigParam } from "../src/utils/configUrl";
import { readFundingSettings } from "../src/hooks/useFunding";

const html = renderToString(<App />);

describe("App (renderizado inicial)", () => {
  it("muestra el encabezado con las monedas de la comparación", () => {
    expect(html).toContain("Comparador de métodos de pago");
    expect(html).toContain("Moneda origen: JPY");
    expect(html).toContain("Métodos de pago");
    expect(html).toContain("Binance Card (USDC)");
    expect(html).toContain("Binance Card (USDT)");
    expect(html).toContain("Binance Card (U)");
    expect(html).toContain("TakeCard (Takenos)");
    expect(html).toContain("Moneda de referencia: USD");
  });

  it("muestra el panel de entrada con monto y tipos de cambio por defecto", () => {
    expect(html).toContain("Monto JPY");
    expect(html).not.toContain("Gasto mensual USD");
    expect(html).toContain("50000");
    expect(html).toContain("157.710157");
    expect(html).toContain("157.51008064");
    expect(html).toContain("157.71524839");
  });

  it("muestra solo los métodos habilitados en la tabla", () => {
    expect(html).toContain("Binance PayPay");
    expect(html).toContain("OKX Card");
    expect(html).toContain("Binance Card");
    expect(html).toContain(">IO<");
    expect(html).toContain("MEXC Card");
    expect(html).toContain("Métodos habilitados");

    expect(html).not.toContain('data-method-id="bybit-card"');
    expect(html).not.toContain('data-method-id="bitget-card"');
  });

  it("muestra el selector de métodos de pago cerrado por defecto", () => {
    expect(html).toContain("Métodos de pago");
    expect(html).toContain("8 activos");
    expect(html).toContain(
      'aria-label="Métodos de pago: 8 activos. Editar selección"',
    );
    expect(html).toContain('aria-expanded="false"');
  });

  it("ofrece alternar toda la configuración entre inputs individuales y JSON", () => {
    expect(html).toContain('aria-label="Modo de edición de configuración"');
    expect(html).toContain("Compartir");
    expect(html).toContain(
      'aria-label="Compartir escenario: copia el enlace con la configuración actual"',
    );
    expect(html).toContain("Configuración");
    expect(html).toContain("Individual");
    expect(html).toContain("JSON");
  });

  it("muestra el selector de tema con oscuro activo por defecto", () => {
    expect(html).toContain('aria-label="Tema de la aplicación"');
    expect(html).toContain(">Claro<");
    expect(html).toContain(">Oscuro<");
    expect(html).toContain(">Sistema<");
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('theme-option is-active');
  });

  it("elige al ganador por costo neto en soles con el escenario por defecto", () => {
    expect(html).toContain("summary-banner-title");
    expect(html).toContain(">Resumen<");
    expect(html).toContain("summary-name-net");
    expect(html).toContain("Ganador:");
    expect(html).toContain("Menor desembolso y menor costo neto");
    expect(html).toContain("TakeCard (Takenos)");
    expect(html).toContain("S/ 1,127.14");
    expect(html).toContain("$307.5262");

    expect(html).toContain("Menor costo neto");
    expect(html).toContain("row-cheapest");
  });

  it("muestra por defecto solo las columnas seleccionadas y el selector", () => {
    expect(html).toContain("Columnas");
    expect(html).toContain("Con comisiones");
    expect(html).toContain("Efectivo");
    expect(html).toContain(">Total<");

    expect(html).not.toContain("Marca");
    expect(html).not.toContain("Ilimitado");
    expect(html).not.toContain("Potencial");
  });

  it("colorea las cabeceras por grupo de columna", () => {
    expect(html).toContain("th-group-identity");
    expect(html).toContain("th-group-fees");
    expect(html).toContain("th-group-cashback");
    expect(html).toContain("th-group-result");

    expect(html).not.toContain("th-group-conversion");
  });

  it("muestra la leyenda de grupos de color", () => {
    expect(html).toContain("table-legend");

    expect(html).toContain("Comisiones");
    expect(html).toContain("Resultado");
  });

  it("no filtra valores inválidos en el render inicial", () => {
    expect(html).not.toContain("NaN");
    expect(html).not.toContain("Infinity");
  });

  it("muestra el fondeo con fuentes, mejor ruta y saldos", () => {
    expect(html).toContain("Fondeo");
    expect(html).toContain("Fuentes de adquisición");
    expect(html).toContain("Mejor ruta de fondeo");
    expect(html).toContain("Desembolso");
    expect(html).toContain("funding-table-row--best");
    expect(html).toContain("Comparación de métodos de pago");
    expect(html).toContain("Menor desembolso y menor costo neto:</strong>");
    expect(html).toContain("funding-table-row--disbursement");
    expect(html).toContain('aria-label="Ordenar la tabla de fondeo"');
    expect(html).toContain("Ordenar por");
    expect((html.match(/~ \$326\.55 USD/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(html).toContain("Rutas alternativas y redes · OKX Card");
    expect(html).toContain("planes B de esa misma fila");
    expect(html).toContain("Ver desglose");
    expect(html).toContain("Conversiones de activo");
    expect(html).toContain("Tipo de cambio efectivo");
    expect(html).toContain('aria-sort="ascending"');
    const fundingSegment = html.slice(
      html.indexOf('aria-label="Mejor ruta de fondeo por método de pago"'),
    );
    expect(fundingSegment.indexOf("TakeCard (Takenos)")).toBeLessThan(
      fundingSegment.indexOf("MEXC Card"),
    );
    expect(fundingSegment.indexOf("MEXC Card")).toBeLessThan(
      fundingSegment.indexOf(">IO<"),
    );
    expect(html).toContain("menor es mejor");
    expect(html).toContain(
      'title="PEN pagado por cada unidad del activo destino; incluye la comisión de la orden, la red y la conversión de la ruta elegida. Menor es mejor."',
    );
    expect(html).toContain("USDG por USDT");
    expect(html).toContain("USDC por USDT");
    expect(html).not.toContain(
      "La ruta entrega USDT pero el método requiere USDC",
    );
    expect(html).toContain("Redes descartadas");
    expect(html).not.toContain("Compras que cubre el depósito");
    expect(html).not.toContain("PEN netos");
    expect(html).not.toContain("Costo neto S/");
    expect(html).not.toContain(
      "La ruta entrega USDC pero el método requiere USDT",
    );
    expect(html).toContain("Pago de tarjeta IO");
    expect(html).toContain("~ $307.53 USD");
    expect(html).toContain(
      'aria-label="Ver cuándo llega el cashback de OKX Card"',
    );
    expect(html).not.toContain(
      "Cuando el pago se procesa, aproximadamente 1 día después de la autorización",
    );
    expect(html).toContain("funding-table-row--credit");
    expect((html.match(/funding-table-row--credit/g) ?? []).length).toBe(1);
    expect(html).toContain("Leyenda de colores de la tabla");
    expect(html).toContain("Menor costo neto");
    expect(html).toContain("Tarjeta de crédito");
    expect(html).toContain("Costo neto");
    expect(html).toContain("funding-net-winner");
    expect(html).toContain("funding-disbursement-lowest");
    expect(html.indexOf("Ver desglose de la ruta de IO")).toBeGreaterThan(
      html.indexOf("Ver desglose de la ruta de MEXC Card"),
    );
    expect(html).toContain("326.55");
    expect(html).toContain("326.70");
    expect(html).not.toContain("Sin ruta de fondeo disponible");
    expect(html).not.toContain("Tasa de mercado");
    expect(html).not.toContain("Sobrecosto vs mercado");
    expect(html).not.toContain("cuánto debería costar 1 USDT sin");
    expect(html).toContain("no lista BEP20");
    expect(html.indexOf("Fuentes de adquisición")).toBeLessThan(
      html.indexOf("Menor desembolso y menor costo neto:"),
    );
    expect(
      html.indexOf('aria-label="Mejor ruta de fondeo por método de pago"'),
    ).toBeGreaterThan(
      html.indexOf("Menor desembolso y menor costo neto:"),
    );
    expect(
      html.indexOf('aria-label="Mejor ruta de fondeo por método de pago"'),
    ).toBeLessThan(html.indexOf('aria-label="Tabla comparativa"'));
  });

  it("no muestra el detalle por defecto: se abre al seleccionar", () => {
    expect(html).toContain("$317.0271");
    expect(html).toContain("Selecciona un método de la tabla para ver");
    expect(html).not.toContain("breakdown-modal");
    expect(html).not.toContain("Requisitos");
  });
});

describe("InputPanel (compra en USD)", () => {
  const usdHtml = renderToString(
    <InputPanel
      currency="USD"
      onCurrencyChange={() => {}}
      amount={500}
      onAmountChange={() => {}}
      methods={paymentMethods}
      activeMethodIds={paymentMethods
        .filter((method) => method.enabled)
        .map((method) => method.id)}
      onToggleMethod={() => {}}
      onSelectAllMethods={() => {}}
      onResetMethods={() => {}}
      exchangeRates={{
        visa: 157.710157,
        mastercard: 157.51008064,
        paypay: 157.71524839,
      }}
      onExchangeRateChange={() => {}}
      settlementRates={{
        "okx-card": 1,
        "binance-card": 1,
        "binance-card-usdt": 1,
        "binance-card-u": 1,
      }}
      onSettlementRateChange={() => {}}
      exchangeProvenance={{ visa: { source: "auto", updatedAt: 1 } }}
      settlementProvenance={{
        "binance-card-u": { source: "auto", updatedAt: 1 },
      }}
    />,
  );

  it("muestra los inputs individuales sin editor JSON propio", () => {
    expect(usdHtml).not.toContain("Modo de edición de entrada");
    expect(usdHtml).not.toContain("Configuración JSON");
  });

  it("muestra el monto en dólares y oculta los tipos de cambio", () => {
    expect(usdHtml).toContain("Moneda de compra");
    expect(usdHtml).toContain("Monto USD");
    expect(usdHtml).not.toContain("Gasto mensual USD");
    expect(usdHtml).toContain("Importe de la compra en dólares");
    expect(usdHtml).not.toContain("Tipo de cambio Visa");
    expect(usdHtml).not.toContain("Tipo de cambio Mastercard");
    expect(usdHtml).not.toContain("Tipo de cambio PayPay");
  });

  it("muestra el selector de métodos cerrado en compras en dólares", () => {
    expect(usdHtml).toContain("Métodos de pago");
    expect(usdHtml).toContain("7 activos");
    expect(usdHtml).toContain('aria-expanded="false"');
  });

  it("explica que el pago en dólares no tiene conversión ni cross-border", () => {
    expect(usdHtml).toContain("sin conversión de divisa");
    expect(usdHtml).toContain("ni comisiones cross-border");
  });

  it("muestra la liquidación al pagar también en compras en dólares", () => {
    expect(usdHtml).toContain("Liquidación al pagar (USD → activo)");
    expect(usdHtml).toContain("USD por activo");
    expect(usdHtml).toContain("Activo por USD");
  });

  it("resalta los inputs obtenidos automáticamente", () => {
    expect(usdHtml).toContain("field-input--auto");
    expect(usdHtml).toContain("automático");
  });
});

describe("FundingRouteBreakdown (render SSR)", () => {
  const route = fundingRoutes.find(
    (candidate) => candidate.id === "binance-p2p-mexc",
  );
  const source = fundingSources.find(
    (candidate) => candidate.id === route?.sourceId,
  );
  if (!route || !source) {
    throw new Error("La ruta binance-p2p-mexc y su fuente deben existir.");
  }
  const fundingCalculation = calculateFunding({
    route,
    source,
    targetAmount: 100,
    targetAsset: "USDT",
    penPerUsdt: 3.78,
  });
  const routeHtml = renderToString(
    <FundingRouteBreakdown
      methodName="MEXC Card"
      routeLabel={route.label}
      calculation={fundingCalculation}
      onClose={() => {}}
    />,
  );

  it("muestra la cadena desde el depósito en soles hasta el saldo requerido", () => {
    expect(routeHtml).toContain("Desglose del fondeo");
    expect(routeHtml).toContain("Depósito en soles");
    expect(routeHtml).toContain("Comisión de la orden P2P");
    expect(routeHtml).toContain("BEP20");
    expect(routeHtml).toContain("Llega al destino");
    expect(routeHtml).toContain("Saldo requerido por compra");
    expect(routeHtml).toContain("100.000000 USDT");
  });

  it("muestra la tasa y el porcentaje perdido en una conversión con descuento", () => {
    const okxRoute = fundingRoutes.find(
      (candidate) => candidate.id === "okx-p2p-okx-pay",
    );
    const okxSource = fundingSources.find(
      (candidate) => candidate.id === okxRoute?.sourceId,
    );
    if (!okxRoute || !okxSource) {
      throw new Error("La ruta okx-p2p-okx-pay y su fuente deben existir.");
    }
    const okxCalculation = calculateFunding({
      route: okxRoute,
      source: okxSource,
      targetAmount: 100,
      targetAsset: "USDG",
      penPerUsdt: 3.79,
    });
    const okxHtml = renderToString(
      <FundingRouteBreakdown
        methodName="OKX Card"
        routeLabel={okxRoute.label}
        calculation={okxCalculation}
        onClose={() => {}}
      />,
    );
    expect(okxHtml).toContain("Conversión USDT → USDG");
    expect(okxHtml).toContain("× 0.98964798 (−1.04%)");
  });
});

describe("BreakdownModal (render SSR)", () => {

  const exchangeRates = {
    visa: 157.710157,
    mastercard: 157.51008064,
    paypay: 157.71524839,
  };
  const method = paymentMethods.find(
    (candidate) => candidate.id === "binance-card",
  );
  if (!method) {
    throw new Error("El método binance-card debe existir en la data.");
  }
  const okResult = calculateMethod(
    method,
    { currency: "JPY", amount: 50000 },
    exchangeRates,
  );
  if (okResult.status !== "ok") {
    throw new Error("El caso base debe calcular correctamente.");
  }
  const modalHtml = renderToString(
    <BreakdownModal result={okResult} onClose={() => {}} />,
  );

  it("renderiza un diálogo solo con el desglose del método", () => {
    expect(modalHtml).toContain('role="dialog"');
    expect(modalHtml).toContain("Desglose del cálculo");
    expect(modalHtml).toContain("Binance Card");
    expect(modalHtml).toContain('aria-label="Cerrar desglose"');

    expect(modalHtml).not.toContain("Requisitos");
  });

  it("colorea el desglose con los grupos de la tabla", () => {
    expect(modalHtml).toContain("breakdown-row--conversion");
    expect(modalHtml).toContain("breakdown-row--fees");
    expect(modalHtml).toContain("breakdown-row--cashback");
    expect(modalHtml).toContain("breakdown-row--result");
    expect(modalHtml).toContain("Costo antes de cashback");
    expect(modalHtml).toContain("Base del cashback");
  });

  it("renderiza el estado de error del método en el modal", () => {
    const errorResult = calculateMethod(
      method,
      { currency: "JPY", amount: null },
      exchangeRates,
    );
    const errorHtml = renderToString(
      <BreakdownModal result={errorResult} onClose={() => {}} />,
    );
    expect(errorHtml).toContain("No se puede calcular con los valores actuales");
    expect(errorHtml).not.toContain("Costo antes de cashback");
  });
});

describe("App (precedencia URL sobre storage)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubWindow(search: string, storedPurchase: string | null) {
    vi.stubGlobal("window", {
      location: { search, href: `http://localhost/${search}` },
      localStorage: {
        getItem: (key: string) =>
          key === "payment-cost-comparator.purchase-inputs"
            ? storedPurchase
            : null,
        setItem: () => {},
      },
    });
  }

  function storedPurchaseJson(amountJPY: number): string {
    return JSON.stringify({
      currency: "JPY",
      amounts: { JPY: amountJPY, USD: 500 },
      exchangeRates: {
        visa: 157.710157,
        mastercard: 157.51008064,
        paypay: 157.71524839,
      },
    });
  }

  function validConfigParam(): string {
    return encodeConfigParam({
      currency: "JPY",
      amounts: { JPY: 100000, USD: 500 },
      exchangeRates: {
        visa: 157.710157,
        mastercard: 157.51008064,
        paypay: 157.71524839,
      },
      settlementRates: {
        "okx-card": 1,
        "binance-card": 1,
        "binance-card-usdt": 1,
        "binance-card-u": 1,
      },
      methods: ["binance-paypay", "io"],
      fundingSettings: readFundingSettings(),
    });
  }

  it("la URL válida manda cuando no hay storage", () => {
    stubWindow(`?config=${validConfigParam()}`, null);

    const rendered = renderToString(<App />);

    expect(rendered).toContain('value="100000"');
    expect(rendered).toContain("2 activos");
  });

  it("la URL válida manda sobre un storage distinto", () => {
    stubWindow(`?config=${validConfigParam()}`, storedPurchaseJson(77777));

    const rendered = renderToString(<App />);

    expect(rendered).toContain('value="100000"');
    expect(rendered).not.toContain("77777");
  });

  it("una URL inválida cae al storage guardado", () => {
    stubWindow("?config=%25%25%25basura", storedPurchaseJson(77777));

    const rendered = renderToString(<App />);

    expect(rendered).toContain('value="77777"');
  });

  it("sin URL manda el storage guardado", () => {
    stubWindow("", storedPurchaseJson(77777));

    const rendered = renderToString(<App />);

    expect(rendered).toContain('value="77777"');
    expect(rendered).toContain("8 activos");
  });
});
