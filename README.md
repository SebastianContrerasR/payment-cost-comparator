# Comparador de métodos de pago

Aplicación web que compara el **costo efectivo** de tarjetas y métodos de pago al
comprar en Japón o en dólares. Eliges la moneda de compra: en JPY actualizas los
tipos de cambio de cada red (Visa, Mastercard, PayPay); en USD el monto ya es la
base y no hay conversión de divisa. La aplicación muestra, por cada método, cómo
influyen las comisiones (FX, cripto y otras) y el cashback en el costo final,
destacando el método más económico. El monto de la compra define el nivel de
cashback de Binance Card.

- **Moneda origen:** JPY o USD · **Moneda de referencia:** USD
- **Monto de compra:** en USD también determina el nivel de cashback de Binance Card.
- **Métodos de pago:** selector con casillas para activar o desactivar cada método; la preferencia se guarda en el navegador. Los métodos no disponibles para la moneda elegida aparecen bloqueados.
- **Edición JSON:** la configuración completa (compra + fondeo) se alterna entre **Individual** (cards por sección) y **JSON** (un único documento con las secciones `purchase` y `funding`). El JSON cubre solo los inputs visibles — la red de cada ruta se elige en la tabla y no entra —; cada JSON válido se aplica al instante y los errores muestran la ruta exacta (`purchase.amount`, `funding.sources.…`) sin modificar el estado.
- **Persistencia:** la moneda, los montos JPY/USD, los tipos de cambio, el tema elegido (claro, oscuro o sistema; oscuro por defecto) conservan el último valor ingresado en `localStorage`. La URL siempre refleja el escenario actual en `?config=` (compra y fondeo) y tiene prioridad sobre el storage al abrir; el botón Compartir copia ese enlace.
- SPA sin backend: todo corre en el navegador, los datos son configuración por código.
- Tabla configurable: columnas ocultables desde el botón **Columnas** (con *Seleccionar todo*/*Restablecer*, preferencia persistida) y cabeceras agrupadas por color con **leyenda** al pie: identidad, conversión, comisiones, cashback y resultado.
- Optimizada para móvil: tabla compacta con la columna del método fija, el selector de columnas como hoja inferior y el desglose del cálculo en un modal/hoja inferior; la información del método se muestra debajo de la tabla.
- Desplegada en **GitHub Pages**.

---

## Qué calcula

Para cada método habilitado se aplica el flujo del plan (fase 1 - MVP):

| Paso | Descripción | Fórmula |
| --- | --- | --- |
| 1 | Conversión de moneda | JPY: `montoBaseUSD = montoJPY / tipoCambio` · USD: `montoBaseUSD = montoUSD` |
| 2 | FX fee | `montoConFX = montoBaseUSD × (1 + fxFee)` · en USD el FX fee es 0 |
| 3 | Crypto fee | `montoConCrypto = montoConFX × (1 + cryptoFee)` |
| 3b | Liquidación USD → activo (solo Binance Card y OKX Card) | `montoActivo = montoConComisiones / tasa USD-por-activo` (default 1 = paridad; editable y actualizable desde el mercado) |
| 4 | Otras comisiones | `%` → `× (1 + valor)` · fija → `+ valor USD` |
| 5 | Cashback potencial | `baseDelCashback × cashbackRate` |
| 6 | Cashback efectivo | `min(cashbackPotencial, límiteDisponible)` |
| 7 | Total | `montoConComisiones − cashbackEfectivo` |

La base del cashback depende del método (`cashback.base`): Binance Card,
OKX Card, MEXC Card e IO la definen como el monto de compra convertido a
USD (`purchaseAmount`); Bybit y Bitget usan el total con comisiones
(`amountAfterFees`).

El tipo de cambio se interpreta como **JPY por USD**. Los cálculos internos no
redondean nada intermedio; el redondeo ocurre solo al mostrar resultados.

En compras en **USD** no se usa ningún tipo de cambio ni se aplica el FX fee (no
hay cross-border): la base es el monto ingresado. El crypto fee y las demás
comisiones de la tarjeta siguen aplicando, igual que el cashback. PayPay solo
está disponible para compras en JPY y se oculta al comparar en dólares.

### Escenario por defecto (hoja Excel de referencia)

Con el monto y tipos de cambio del Excel (`docs/example.md`), la tabla comprueba
estos totales como **pruebas de regresión** (véase `tests/calculator.test.ts`):

| Método | Total esperado USD |
| --- | ---: |
| Binance PayPay | 317.0271 |
| OKX Card | 312.3543 |
| Binance Card (USDC) | 317.7638 |
| Bybit Card | 324.9408 |
| IO | 323.3780 |
| Bitget Card | 317.0895 |
| MEXC Card | 307.5262 |

MEXC Card es el método más barato en este escenario, y por eso la última suite
también verifica el banner "más económico" de la interfaz. La variante **Binance
Card (USDT)** no forma parte del Excel; con los mismos valores de referencia su
total es **320.3541 USD** en JPY 50 000 y **494.50 USD** en una compra de 500 USD.
La variante **Binance Card (U)** tampoco forma parte del Excel: con las tarifas
especiales del token U (FX 0% y conversión 0%) su total es **311.0912 USD** en
JPY 50 000 y **490 USD** en una compra de 500 USD. La **TakeCard (Takenos)**
tampoco forma parte del Excel: Visa sin FX fee, comisión por compra del 1% y
sin cashback, su total es **320.2077 USD** en JPY 50 000 y **505 USD** en una
compra de 500 USD.

### Cashback por niveles de Binance Card

El monto de compra convertido a USD selecciona el nivel:

| Nivel | Monto de compra (USD) | Cashback | Límite mensual |
| --- | --- | ---: | --- |
| Nivel 1 | Menos de 100 USD | 1.5% | Sin límite |
| Nivel 2 | 100 a menos de 1,000 USD | 2.0% | Sin límite |
| Nivel 3 | 1,000 USD o más | 3.0% | 100 USD |

Aplica igual a las variantes USDC, USDT y U. El nivel se recalcula al cambiar el
monto de compra.

### Supuestos del escenario documentados en la configuración

- **Binance Card (USDC):** se usa la conversión de **0.1%**, la tarifa
  preferencial por pagar con USDC. La variante **USDT** usa la comisión general
  de **0.9%**. Ambas comparten FX Fee del 2% en compras con conversión de divisa.
- **Binance Card (U):** FX Fee y comisión de conversión en **0%** por las
  tarifas especiales del token U; si la operación cobra comisión de cambio,
  Binance la reembolsa en USDC según la cantidad de U utilizada. U solo está
  disponible en determinados países (se verifica en la orden de prioridad de
  pago) y el fondeo asume paridad 1 U = 1 USDT.
- **Bybit Card:** la conversión de criptomonedas (**0.9%**) y el FX Padding
  (**1%**) se combinan de forma aditiva (1.9%) y se aplican como un único
  multiplicador tras el FX Fee, igual que en el Excel.
- **MEXC Card:** el **1%** del Excel es la **Transaction Fee**, modelada como
  regla de "otras comisiones" (no crypto fee).
- **Bitget:** cashback de **3%** (gasto mensual > 100 USD); la base es 2%.
- **Base del cashback:** Binance Card, OKX Card, MEXC Card e IO la definen
  como el monto de compra convertido a USD; las comisiones no son gasto
  elegible según la documentación oficial de cada proveedor. Bybit y
  Bitget conservan la base original (total con comisiones), sin auditar.
- El límite mensual de cashback se considera **completamente disponible**.
- **Liquidación al pagar:** Binance Card y OKX Card debitan el activo de la billetera a la cotización vigente al procesar, que flota día a día (no es 1 exacto siempre: verificada en U a 0.9964 USD en una compra real y en USDC a 1.0000). La tasa es editable, tiene switch USD-por-activo / activo-por-USD (default el primero) y un botón **Actualizar tasas** que la rellena desde Binance/OKX spot junto con las conversiones de fondeo, Binance P2P y las tasas de red Visa/Mastercard desde un snapshot diario publicado por GitHub Actions en la rama de datos `network-rates-data` (los endpoints de las calculadoras están protegidos contra bots y sin CORS, por eso se consultan server-side y el JSON no vive en `main`); los inputs manuales quedan como respaldo. La actualización es solo manual con ese botón (sin auto-run al abrir, para no pisar escenarios ni enlaces compartidos), y los inputs que vinieron del botón se resaltan como automáticos hasta que los editas a mano. El resto de métodos liquida a la par.
- **Por qué el filtro de vendedores de Binance P2P va en el frontend:** el endpoint público Agent (`ad-list`) no acepta filtro por tipo de vendedor — probados `publisherType`, `userType`, `merchantCheck`, `proMerchantAds` y `order`, todos ignorados; solo filtra por método de pago—. El endpoint clásico de la web (`adv/search` POST) sí acepta `publisherType: "merchant"`, pero no envía cabecera CORS y el navegador lo bloquea desde GitHub Pages; la alternativa SAPI requiere firma con API key, que no se puede embeber en un frontend público. Por eso la app filtra en el cliente (`advertiser.userType === "merchant"` sobre la respuesta del Agent, que sí tiene CORS) y elige el primer merchant cuyo mínimo/máximo y disponible cubran el monto estimado, replicando el default de la sección P2P web (solo merchants). En OKX P2P pasa algo similar: su endpoint web tampoco tiene CORS (y su `userType` es ignorado), la cotización fiat es privada con API key y su API P2P oficial es solo para merchants Super/Diamond autenticados; por eso OKX P2P y LigoPay quedan manuales.
- **Tipo de cambio PayPay (manual por ahora):** Binance Pay × PayPay convierte el cripto a JPY a la tasa de tiempo real que se muestra solo en la confirmación de pago de la app (requiere login, KYC, IP de Japón y cuenta de turista, vía HIVEX); no hay un endpoint público de esa tasa aplicada. La cotización Binance Pay para merchants es solo para comercios whitelisteados con certificado y firma, y Binance Convert requiere API key. Una aproximación futura sería el cruce spot de Binance (`BTCJPY/BTCUSDT × USDTUSD`, sin par directo `USDTJPY`), pero omitiría el spread de HIVEX, no publicado; no se implementó y el input manual sigue siendo la referencia, a verificar en la app al pagar.

---

## Empezar

```bash
npm install
npm run dev
```

Vite sirve la app en <http://localhost:5173>.

## Scripts

| Script | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con hot reload |
| `npm run build` | Verificación de tipos (`tsc`) + build de producción en `dist/` |
| `npm run typecheck` | Solo verificación de tipos |
| `npm run preview` | Sirve el build de producción localmente |
| `npm test` | Ejecuta las pruebas unitarias una vez |
| `npm run test:watch` | Pruebas en modo watch |

## Pruebas

La suite cubre:

- **Regresión del Excel:** los 7 totales del escenario de referencia, paso a paso
  (conversión, FX, crypto, cashback limitado/ilimitado/cero).
- **Validaciones de entrada:** monto cero, negativo, indefinido; tipo de cambio
  cero o faltante; el error solo afecta a los métodos de la red involucrada.
- **Comportamiento del motor:** comisión porcentual y fija, cashback con y sin
  límite, variaciones de tipo de cambio y monto, exclusión de métodos
  deshabilitados y selección del método más barato.
- **Compras en USD:** cálculo sin tipos de cambio, FX fee en cero, exclusión de
  PayPay y totales de referencia en dólares.
- **Cashback por niveles:** selección del nivel 1, 2 y 3 según el monto de compra,
  incluido el recorte del nivel 3 al límite de 100 USD.
- **Base del cashback:** `purchaseAmount` calcula sobre el monto de compra y
  `amountAfterFees` sobre el total con comisiones.
- **Variante USDT:** totales de referencia en JPY y USD, con crypto fee de 0.9%.
- **Selección de métodos:** visibilidad de todos los métodos en el selector y bloqueo de los no disponibles para la moneda.
- **Editores JSON:** round-trip y validación estricta (JSON malformado, tipos, IDs y claves desconocidas, claves faltantes) del JSON global de configuración y de sus secciones `purchase` y `funding`.
- **Persistencia de entradas:** carga, validación y respaldo de la configuración de compra guardada.
- **Liquidación al pagar:** reproduce débitos reales en USDC (paridad + fee 0.1%) y U (cotización 0.9964 sin fee), no altera la base de cashback y una tasa inválida solo afecta a su método; la actualización desde Binance/OKX se prueba con `fetch` mockeado.
- **Humo de UI:** renderizado inicial con `react-dom/server` (sin navegador).

```bash
npm test
```

---

## Cómo agregar un método de pago

La configuración vive en `src/data/paymentMethods.ts`; el motor y los
componentes **no** se modifican al agregar métodos. Seis pasos:

1. Crea un objeto `PaymentMethod` con un `id` único.
2. Configura su red (`network`), su clave de tipo de cambio (`exchangeRateKey`:
   `visa`, `mastercard`, `paypay`...) y las monedas de compra soportadas
   (`supportedCurrencies`: `["JPY"]`, `["USD"]` o `["JPY", "USD"]`).
3. Configura las comisiones: `fees.fxFee`, `fees.cryptoFee` y, si aplica,
   reglas en `fees.otherFees` (`percentage` o `fixed`).
4. Configura el cashback: `rate`, `cap` (`null` = ilimitado), `currency`, la base
   (`amountAfterFees`) y, si aplica, `tiers` con los rangos de monto de compra.
5. Agrega requisitos, observaciones y fuentes (documentación oficial).
6. Registra el objeto en el arreglo `paymentMethods`.

Con `enabled: false` el método desaparece de la tabla, y con
`supportedCurrencies` limitado a `["JPY"]` desaparece al comparar en USD. Si el
método usa una red nueva, agrega su tipo de cambio en `App.tsx`
(`DEFAULT_EXCHANGE_RATES`) y en `InputPanel.tsx` (`RATE_FIELDS`).

---

## Estructura

```text
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts                  Base path para Pages + config de tests
├── src/
│   ├── components/
│   │   ├── InputPanel/             Moneda, monto y tipos de cambio
│   │   ├── ComparisonTable/        Tabla: columnas configurables, orden y cabeceras por grupo
│   │   ├── MethodDetailModal/      Modal con la info y el desglose del método
│   │   ├── PaymentMethodDetails/   Info del método: fees, cashback, requisitos...
│   │   └── CalculationBreakdown/   Desglose paso a paso del total
│   ├── data/
│   │   └── paymentMethods.ts       Registro de métodos (configuración por código)
│   ├── domain/
│   │   ├── types.ts                Modelo de dominio
│   │   └── calculator.ts           Motor de cálculo genérico (sin React)
│   ├── hooks/
│   │   └── useComparison.ts        Recalcula la comparación al cambiar entradas
│   ├── utils/
│   │   └── currency.ts             Formateo JPY/USD/% y redondeo estable
│   ├── App.tsx
│   ├── main.tsx
│   └── styles.css
├── tests/
│   ├── calculator.test.ts          Regresión Excel + validaciones + motor
│   └── app-render.test.tsx         Smoke test de render inicial
├── docs/                           Hoja de referencia y fichas de cada método
└── .github/workflows/              ci.yml (PRs) y deploy.yml (main → Pages)
```

La separación clave: `domain/` conoce fórmulas pero no React; `data/` declara
métodos sin lógica de cálculo; `components/` solo muestra resultados.

---

## Desplegar en GitHub Pages

El repositorio ya contiene todo, salvo un ajuste manual.

### Ajuste único del repositorio

1. Abre **Settings → Pages**.
2. En **Build and deployment → Source**, elige **GitHub Actions** (no "Deploy
   from a branch": el sitio se publica con el workflow).

Tras el primer deploy la página queda en:

```text
https://<usuario>.github.io/payment-cost-comparator/
```

### Deploys automáticos

- `.github/workflows/deploy.yml`: en cada push a `main` (o manualmente con
  *Run workflow*): pruebas → build de producción → deploy.
- `.github/workflows/ci.yml`: pruebas + build en cada pull request.

### Cómo se resuelve el base path

`vite.config.ts` lee la variable `GITHUB_REPOSITORY` que GitHub Actions define
automáticamente y de ahí deriva la ruta base:

- en CI → `base: "/payment-cost-comparator/"` (correcto para
  `https://<usuario>.github.io/<repo>/`)
- localmente → `base: "./"` (rutas relativas; el build funciona en cualquier
  subcarpeta o servidor local)

---

## Roadmap

- **Fase 1 (lista):** comparador con los 7 métodos del Excel más la variante
  USDT, orden por costo final, detalle y desglose por método, pruebas y deploy en
  GitHub Pages.
- **Fase 2:** costos de depósito por plataforma (etapa independiente del pago).
- **Fase 3:** administración avanzada (editar métodos desde la app,
  import/export JSON, consumo de cashback del mes).
- **Fase 4:** tipos de cambio automáticos, historial, más monedas y redes.

## Referencias

- `AGENTS.md`: estándares y convenciones del proyecto (devs y agentes AI).
- `docs/example.md`: tabla Excel de referencia (inputs y totales esperados).
- `docs/payment-methods-info.md`: fichas documentales por método (comisiones,
  cashback, requisitos y enlaces oficiales).
- `plan.md`: plan de desarrollo del proyecto.
