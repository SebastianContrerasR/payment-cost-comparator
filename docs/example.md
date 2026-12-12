## **INPUT**

| Concepto | Detalle | Valor |
| :--- | :--- | :--- |
| **MONTO JPY** | | £50,000.00 |
| **TIPO CAMBIO JPY --> USD** | **VISA** | £157.71015700 |
| | **MASTERCARD** | £157.51008064 |
| | **PAYPAY** | £157.71524839 |


## TABLA PRINCIPAL

| FORMA DE PAGO | MARCA | TC | APLICANDO TC | FX FEE | APLICANDO FX FEE | CRYPTO FEE | APLICANDO CYPTO FEE | CASHBACK | LIMITE CASHBACK | POSIBLE CASHBACK | CASHBACK EFEC | TOTAL |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **BINANCE PAY X PAYPAY** | PAYPAY | £157.71524839 | £317.0270504 | 0.00% | £317.0270504 | 0.00% | £317.0270504 | 0.00% | £0.00 | £0.0000 | £0.0000 | £317.0271 |
| **OKX CARD** | VISA PLATINUM | £157.71015700 | £317.0372850 | 0.00% | £317.0372850 | 0.10% | £317.3543223 | 2.00% | £5.00 | £6.3407 | £5.0000 | £312.3543 |
| **BINANCE CARD** | MASTERCARD | £157.51008064 | £317.4400000 | 2.00% | £323.7888000 | 0.10% | £324.1125888 | 2.00% | £100.00 | £6.3488 | £6.3488 | £317.7638 |
| **BYBIT CARD** | MASTERCARD | £157.51008064 | £317.4400000 | 2.00% | £323.7888000 | 1.90% | £329.9407872 | 2.00% | £5.00 | £6.5988 | £5.0000 | £324.9408 |
| **IO** | VISA | £157.71015700 | £317.0372850 | 3.00% | £326.5484036 | 0.00% | £326.5484036 | 1.00% | ∞ | £3.1704 | £3.1704 | £323.3780 |
| **BITGET** | VISA | £157.71015700 | £317.0372850 | 1.00% | £320.2076579 | 0.90% | £323.0895268 | 3.00% | £6.00 | £9.6927 | £6.0000 | £317.0895 |
| **MEXC CARD** | VISA PLATINUM | £157.71015700 | £317.0372850 | 0.00% | £317.0372850 | 1.00% | £320.2076579 | 4.00% | £100.00 | £12.6815 | £12.6815 | £307.5262 |


## CORRECCIÓN DEL CASHBACK (2026-11-16)

El Excel original calculaba el POSIBLE CASHBACK sobre la columna
"APLICANDO CYPTO FEE" (el total con todas las comisiones). La
documentación oficial de cada proveedor confirma que el cashback se
calcula sobre el monto de la compra, no sobre el total con comisiones,
así que la base correcta es la columna "APLICANDO TC". Filas
corregidas:

- OKX CARD: £6.3471 → £6.3407. El límite de £5.00 absorbe la
  diferencia y el total no cambia.
- BINANCE CARD: £6.4823 → £6.3488; total £317.6303 → £317.7638.
- IO: £3.2655 → £3.1704; total £323.2829 → £323.3780.
- MEXC CARD: £12.8083 → £12.6815; total £307.3994 → £307.5262.

Las filas de BYBIT CARD y BITGET conservan la base original: no están
auditadas contra sus términos vigentes.

Fuentes: FAQ del cashback de Binance Card (Global Program), OKX Card
Cashback Program FAQ, documentación de MEXC Card y la página oficial
del cashback de IO (ver `docs/payment-methods-info.md`).
