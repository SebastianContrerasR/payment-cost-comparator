# Comparativa de tarjetas y métodos de pago

## 1. Binance PayPay

**Disponibilidad y requisitos**
- Solo disponible en Japón.
- Solo para tiendas que acepten PayPay (que muestren el icono de PayPay).
- Disponible únicamente para extranjeros, según la información recopilada.

**Observaciones**
- Existe Binance Japan, pero queda pendiente investigar qué relación tiene con este servicio y si ofrece alguna alternativa.

**Documentación**
- [Binance PayPay - FAQ](https://www.binance.com/en/support/faq/detail/7e1aa76f8d0e497e9ab46a3976718377)

---

## 2. OKX Card

**Comisiones**
- Red de pago: Visa.
- Tipo de tarjeta: Visa Platinum (así aparece al utilizar Google Pay).
- Comisión por transacción: 0%.
- Comisión por cambio de divisa (FX Fee): 0%.
- Comisión por conversión de criptomonedas a moneda fiat: 0.1% (spread de conversión a tasa de mercado).
- Liquidación al pagar: el débito en USDG usa la cotización USD/USD G vigente al procesar (flota en el día), además del spread anterior. Es editable y actualizable desde el mercado (OKX spot USDG/USDT × USDT/USD); en compras en soles el detalle solo muestra el USDG debitado, así que la tasa ahí derivada es aproximada (requiere la tasa de red PEN→USD del día de procesamiento).

**Cashback actual**
- Nivel: No VIP.
- Cashback: 2%.
- Límite mensual: 5 USDG.
- Gasto mensual necesario para aprovechar todo el cashback: 250 USD.
- Base del cashback: se calcula sobre el monto de la compra en moneda
  local y luego se convierte a USDG; las comisiones no forman parte de
  la base (OKX Card Cashback Program FAQ).

**Requisitos**
- Utilizar USDG para realizar las compras.
- Es necesario convertir los fondos a USDG.
- USDG debe estar disponible en OKX Pay.
- Se debe transferir USDG desde OKX Exchange hacia OKX Pay. Esta transferencia podría tener una comisión (pendiente de confirmar).

**Documentación**
- [Comisiones de OKX Card](https://www.okx.com/help/what-fees-apply-when-i-am-using-my-okx-card-sg)
- [OKX Pay](https://www.okx.com/pay)
- [OKX Card Cashback Program FAQ](https://www.okx.com/help/okx-card-cashback-program-faq)
- [OKX Card 2026 Campaign](https://www.okx.com/campaigns/okx-card-2026)

---

## 3. Binance Card

La tarjeta tiene tres variantes según el activo con el que se paga. Comparten red y cashback; cambian las comisiones.

Al pagar, Binance convierte el USD al activo elegido (orden de prioridad) a la cotización vigente al procesar, que incluye aparte un spread no publicado y se mueve durante el día; el fee cripto del tarifario se suma sobre esa cotización. Verificado en compras reales en USD: con USDC la cotización fue 1.0000 USD/USDC (débito = monto × 1.001, exacto) y con U fue 0.9964 USD/U (débito de 64.750403 U por una compra de 64.52 USD, con fees 0%). La app modela esa cotización como tasa editable USD/activo y la puede actualizar desde Binance spot (pares contra USDT × USDT/USD).

El cashback se calcula sobre el monto de la compra convertido a USD, no sobre el total con comisiones: las comisiones no son gasto elegible (FAQ del cashback del Global Program).

### 3.1 Binance Card (USDC)

**Comisiones**
- Red de pago: Mastercard.
- FX Fee: 2% en compras con conversión de divisa.
- Comisión por conversión de criptomonedas: 0.1% al pagar con USDC en los países donde la tarjeta está disponible y Nueva Zelanda.
- Comisión general de conversión: 0.9% para otros activos.

**Cashback por niveles**

| Nivel | Gasto mensual del proveedor (USD) | Cashback | Límite mensual |
|---|---:|---:|---:|
| Nivel 1 | Menos de 100 USD | 1.5% | Sin límite |
| Nivel 2 | 100 a menos de 1,000 USD | 2.0% | Sin límite |
| Nivel 3 | 1,000 USD o más | 3.0% | 100 USD |

- La app estima el nivel con el monto de la compra convertido a USD.
- El Nivel 3 tiene un límite mensual equivalente a 100 USD.

**Documentación**
- [Comisiones de Binance Card](https://www.binance.com/es-LA/support/faq/detail/f34b3138d61a4f79b594bb7290ac09b3)
- [Binance Card Cashback](https://www.binance.com/es-LA/support/faq/detail/48e903b7cc8841e293bfd2486be4d025)

### 3.2 Binance Card (USDT)

**Comisiones**
- Red de pago: Mastercard.
- FX Fee: 2% en compras con conversión de divisa.
- Comisión por conversión de criptomonedas: 0.9% al pagar con USDT (comisión general).
- Con USDC la misma compra paga 0.1% de conversión.

**Cashback por niveles**

Aplica la misma tabla de niveles que la variante USDC: 1.5%, 2.0% y 3.0%, con el límite de 100 USD en el Nivel 3.

**Documentación**
- [Comisiones de Binance Card](https://www.binance.com/es-LA/support/faq/detail/f34b3138d61a4f79b594bb7290ac09b3)
- [Binance Card Cashback](https://www.binance.com/es-LA/support/faq/detail/48e903b7cc8841e293bfd2486be4d025)

### 3.3 Binance Card (U)

**Disponibilidad**
- El token U es compatible con determinados países: hay que revisar la orden de prioridad de pago de Binance para verificar si puede agregarse como opción de pago.
- El escenario asume un pago 100% con U.

**Comisiones**
- Red de pago: Mastercard.
- FX Fee: 0% al pagar con U.
- Comisión por conversión de criptomonedas: 0% al pagar con U.
- Si la operación cobra comisión por cambio de divisa, Binance la reembolsa inmediatamente según la cantidad de U utilizada (por ejemplo, con 50% de U y 50% de USDT se devuelve la mitad de la comisión). El reembolso se abona en USDC a la cuenta de fondeo.

**Cashback por niveles**

Aplica la misma tabla de niveles que las variantes USDC y USDT: 1.5%, 2.0% y 3.0%, con el límite de 100 USD en el Nivel 3.

**Fondeo**
- Ruta: Binance P2P → Binance Card (U), con conversión USDT → U a la cotización spot vigente (editable/actualizable; el precio de U oscila a ambos lados de la par durante el día, p. ej. 1 USDT = 0.9991795 U en una lectura reciente) y sin costo de conversión. La tasa de fondeo y la de liquidación al pagar deben tomarse del mismo momento para no contar la desviación dos veces.

**Documentación**
- [Comisiones de Binance Card](https://www.binance.com/es-LA/support/faq/detail/f34b3138d61a4f79b594bb7290ac09b3)
- [Binance Card Cashback](https://www.binance.com/es-LA/support/faq/detail/48e903b7cc8841e293bfd2486be4d025)

---

## 4. Bybit Card

**Comisiones**
- Red de pago: Mastercard / Visa.
- Comisión por cambio de divisa (FX Fee): 2% (adicional al tipo de cambio de la red).
- Comisión por conversión de criptomonedas: 0.9% (adicional al tipo de cambio de Bybit One-Click Sell).
- FX Padding: 1%.
- Conversión mínima: 1 USD.

**Cashback actual**
- Nivel: Tier 1 - Base.
- Cashback: 2%.
- Límite mensual: 5 USDT.

**Documentación**
- [Comisiones y límites de Bybit Card (EN)](https://www.bybit.com/en/help-center/article/Fees-and-Spending-Limits-Bybit-Card)
- [Comisiones y límites de Bybit Card (ES)](https://www.bybit.com/es-ES/help-center/article/Fees-and-Spending-Limits-Bybit-Card)
- [Bybit Card Rewards](https://www.bybit.com/en/pay-rewards/promo/rewards-details/)

---

## 5. IO

**Comisiones**
- Comisión por conversión de moneda: 3%.
  - Se aplica cuando la transacción se realiza en una moneda diferente al sol peruano o al dólar americano.
- Seguro de desgravamen: 0.3%.
  - Aplicado sobre el saldo deudor promedio.
  - Límite máximo: S/ 20 mensuales.

**Cashback actual**
- Cashback: 1%.
- Límite: Ilimitado.
- Condición: Cashback disponible para nuestro perfil.
- Base del cashback: el monto de cada compra ("1% de devolución de
  todas tus compras"); la comisión por conversión de moneda del
  tarifario no forma parte de la base (página oficial del cashback).

**Documentación**
- [Tarifario de gastos y comisiones](https://assets.ctfassets.net/rct0309xw2p8/3ygDPRQI3L0JD7iaM14FxF/270ced0683c91d4c3a7168d625fefefa/tarjeta_de_credito_io_tarifario_de_gastos_y_comisiones.pdf)
- [Hoja resumen](https://assets.ctfassets.net/rct0309xw2p8/2s212gxxGuvq7yNl8yeJEn/0eeb68df8e7759020b417b25c5b13bcb/HR_-_WEB_Julio_2025.pdf)
- [Información sobre cashback](https://www.io.pe/blog/que-es-el-cashback/)

---

## 6. Bitget Card

**Página oficial**
- [Bitget Card](https://web3.bitget.com/card)

**Comisiones**
- Red de pago: Mastercard / Visa.
- Comisión por cambio de divisa (FX Fee): 1% (adicional al tipo de cambio de la red).
- Comisión por conversión de criptomonedas: 0.9%.

**Cashback actual**
- Cashback base: 2%.
- Posibilidad de alcanzar 3% si se gasta más de 100 USD mensuales.
- Límite estimado: entre 200 y 600 USD de gasto mensual.
- Cashback máximo estimado: entre 6 y 18 USD.
- En Bitget se denomina Assetback.

**Observaciones**
- La reputación de esta plataforma es mala. Se recomienda investigar más antes de utilizarla.

**Documentación**
- [Comisiones de Bitget Card](https://www.bitget.com/support/articles/12560603803519)
- [Assetback / Rewards](https://web3.bitget.com/helpCenter/867)

---

## 7. MEXC Card

**Página oficial**
- [MEXC Card](https://www.mexc.com/buy-crypto/mexc-card)

**Comisiones**
- Comisión por transacción (Transaction Fee): 1%.
- Comisión por cambio de divisa (FX Fee): 0%.
- Comisión por conversión de criptomonedas: 0%.
- Comisión por transacciones pequeñas (menores a 1 USD): 0.10 USD.

**Cashback actual**

El cashback depende del nivel M-Score alcanzado.

| Nivel | M-Score | Cashback | Límite mensual |
|---|---:|---:|---:|
| Standard | 350 - 599 | 4% | 100 USDT |
| Premier | 600 - 799 | 6% | 300 USDT |
| Elite | 800 o más | 10% | 800 USDT |

- Base del cashback: el gasto del mes, de modo que las comisiones no
  reducen lo ganado. El ejemplo oficial de la documentación (compra de
  100 USD con 101 USDT descontados) confirma que la base es el monto
  de compra.

**Requisitos**
- Mantener el nivel Standard (M-Score entre 350 y 599) para acceder al cashback del 4%.

**Observaciones**
- La reputación de esta plataforma es mala. Se recomienda investigar más antes de utilizarla.

**Documentación**
- [Comisiones de MEXC Card](https://www.mexc.com/support/article/understanding-the-mexc-card-446453561133852672)
- [Cashback de MEXC Card](https://www.mexc.com/learn/article/what-is-the-mexc-global-card-cashback-7-apr-fees-limits-and-how-to-apply/1#cashback-of-4-to-10-paid-in-usdt)

---

## 8. Takenos — TakeCard

**Página oficial**
- [Takenos](https://takenos.com/)

**Comisiones**
- Red de pago: Visa. La tarjeta está emitida en Estados Unidos.
- Comisión por compra: 1%.
- FX Fee: 0%. Pagos en USD 1:1 sin ajuste de divisa; en otras
  monedas Visa convierte al tipo de cambio oficial vigente al día de
  la transacción.
- Comisión por conversión de criptomonedas: 0% — el saldo ya es USD
  digital.
- Activación de la tarjeta virtual: 5 USD por única vez (no se
  incluye en el costo por compra).

**Cashback actual**
- Sin cashback documentado.

**Fondeo**
- USDT/USDC desde exchanges: sin comisión de recepción. Redes
  compatibles: BNB Smart Chain (BEP20), Polygon, Tron y Ethereum.
  La documentación advierte que la red Tron cuesta 5 USD.
- Soles (Perú): conversión automática a USD digitales sin comisión
  de depósito, por transferencia CCI o vinculando el número de
  teléfono (desde Yape o Plin se elige LIGO como banco destino).
  Monto entre S/ 2 y S/ 30,000. La tasa la muestra la app antes de
  confirmar; la referencia observada en diciembre de 2026 es
  3.52 S/ por USD (configurable en la app comparadora).
- El saldo es USD digital unificado: Takenos no especifica si el
  respaldo es USDT o USDC.

**Documentación**
- [Comisiones de Takenos](https://takenos.com/blog/takenos-y-sus-comisiones-cu%C3%A1les-son-los-costos-y-comisiones-de-takenos)
- [Costos y comisiones de la TakeCard](https://help.takenos.com/en/articles/9718086-cuales-son-los-costos-y-comisiones-de-la-takecard)
- [Tipo de cambio con la TakeCard](https://help.takenos.com/en/articles/9718013-como-se-aplica-el-tipo-de-cambio-con-la-takecard)
- [Recibir criptomonedas (USDT/USDC) en Takenos](https://help.takenos.com/en/articles/10706486-como-puedo-recibir-criptomonedas-usdt-o-usdc-en-takenos)
- [Recibir soles en Perú](https://help.takenos.com/en/articles/12768542-como-puedo-recibir-soles-en-peru)
- [Cargar Takenos desde Yape (Perú)](https://takenos.com/blog/cargar-takenos-desde-yape-peru)
