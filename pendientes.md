# Pendientes

Ideas anotadas, todavía sin implementar. Retomar cuando se priorice alguna.

## Modo presupuesto: "tengo S/ X"

Modo inverso del cálculo actual: ingresar un presupuesto en soles y ver qué compra cubre cada ruta/método (¿alcanza para los JPY/USD que quiero?), en vez de partir siempre del monto de compra.

- Reutiliza el motor de fondeo en modo directo (`simulateFunding` + búsqueda del objetivo que agota el presupuesto, o cálculo inverso por tramos).
- Útil para decidir con saldo real en mano: "con S/ 1,200, ¿qué método me deja comprar más?".

## Alerta de tasas viejas

Marcar visualmente las fuentes y redes cuyas tasas llevan mucho tiempo sin revisarse, para no decidir con cotizaciones vencidas.

- Las fuentes ya guardan `updatedAt` y las plataformas de red `checkedAt` (revisar en `src/data/fundingSources.ts` y `src/data/fundingNetworks.ts`).
- Idea: badge "Tasa de hace N días" cuando supere ~30 días, junto al campo editable de la tasa en la sección Fondeo.
