# Pendientes

Ideas anotadas, todavía sin implementar. Retomar cuando se priorice alguna.

## Link compartible del escenario

Compartir el estado completo (moneda, montos, tipos de cambio y métodos activos) vía parámetros de la URL, para poder enviar un escenario por mensaje y que la otra persona vea exactamente lo mismo.

- Hoy todo el estado vive en `localStorage` (`payment-cost-comparator.purchase-inputs`, `…active-methods`), así que no hay forma de enlazar un escenario.
- Idea: serializar en la URL solo lo que difiere del default (o todo, comprimido) y leerla al montar, con prioridad sobre `localStorage` para esa visita.
- Cuidar compatibilidad: URLs viejas o manipuladas deben caer a los defaults por campo, como ya hace la lectura de `localStorage`.

## Modo presupuesto: "tengo S/ X"

Modo inverso del cálculo actual: ingresar un presupuesto en soles y ver qué compra cubre cada ruta/método (¿alcanza para los JPY/USD que quiero?), en vez de partir siempre del monto de compra.

- Reutiliza el motor de fondeo en modo directo (`simulateFunding` + búsqueda del objetivo que agota el presupuesto, o cálculo inverso por tramos).
- Útil para decidir con saldo real en mano: "con S/ 1,200, ¿qué método me deja comprar más?".

## Alerta de tasas viejas

Marcar visualmente las fuentes y redes cuyas tasas llevan mucho tiempo sin revisarse, para no decidir con cotizaciones vencidas.

- Las fuentes ya guardan `updatedAt` y las plataformas de red `checkedAt` (revisar en `src/data/fundingSources.ts` y `src/data/fundingNetworks.ts`).
- Idea: badge "Tasa de hace N días" cuando supere ~30 días, junto al campo editable de la tasa en la sección Fondeo.
