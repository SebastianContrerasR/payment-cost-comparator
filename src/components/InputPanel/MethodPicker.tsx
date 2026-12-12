import { useEffect, useRef, useState } from "react";
import type { PaymentMethod, PurchaseCurrency } from "../../domain/types";

interface MethodPickerProps {
  methods: readonly PaymentMethod[];
  activeMethodIds: readonly string[];
  currency: PurchaseCurrency;
  onToggle: (id: string) => void;
  onSelectAll: () => void;
  onReset: () => void;
}

export function MethodPicker({
  methods,
  activeMethodIds,
  currency,
  onToggle,
  onSelectAll,
  onReset,
}: MethodPickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (
        containerRef.current &&
        target instanceof Node &&
        !containerRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const activeIds = new Set(activeMethodIds);
  const availableMethods = methods.filter((method) =>
    method.supportedCurrencies.includes(currency),
  );
  const activeCount = availableMethods.filter((method) =>
    activeIds.has(method.id),
  ).length;
  const activeLabel = `${activeCount} ${activeCount === 1 ? "activo" : "activos"}`;

  return (
    <div className="field method-picker-field">
      <span className="field-label">Métodos de pago</span>
      <div
        className={`method-picker${open ? " is-open" : ""}`}
        ref={containerRef}
      >
        <button
          type="button"
          className="column-picker-button method-picker-button"
          aria-label={`Métodos de pago: ${activeLabel}. Editar selección`}
          aria-expanded={open}
          aria-haspopup="true"
          onClick={() => setOpen((previous) => !previous)}
        >
          <span>{activeLabel}</span>
          <span className="method-picker-toggle">
            Editar
            <span className="method-picker-arrow" aria-hidden="true">
              ▾
            </span>
          </span>
        </button>
        {open ? (
          <div className="column-picker-panel method-picker-panel">
            <ul className="column-picker-list">
              {methods.map((method) => {
                const available = method.supportedCurrencies.includes(currency);
                const availabilityLabel = `Solo ${method.supportedCurrencies.join(" o ")}`;
                return (
                  <li key={method.id}>
                    <label
                      className={`column-picker-item${
                        available ? "" : " column-picker-item--locked"
                      }`}
                      title={
                        available
                          ? `Activar o desactivar ${method.name}`
                          : `${method.name} no está disponible para compras en ${currency}`
                      }
                    >
                      <input
                        type="checkbox"
                        checked={activeIds.has(method.id)}
                        disabled={!available}
                        onChange={() => onToggle(method.id)}
                      />
                      <span className="method-picker-name">{method.name}</span>
                      {!available ? (
                        <span className="method-picker-note">
                          {availabilityLabel}
                        </span>
                      ) : null}
                    </label>
                  </li>
                );
              })}
            </ul>
            <div className="column-picker-actions">
              <button
                type="button"
                className="column-picker-action"
                onClick={onSelectAll}
              >
                Todos
              </button>
              <button
                type="button"
                className="column-picker-action"
                onClick={onReset}
              >
                Restablecer
              </button>
            </div>
          </div>
        ) : null}
      </div>
      <p className="field-hint">
        Desactiva los métodos que no quieras comparar. Los no disponibles para
        la moneda quedan bloqueados.
      </p>
    </div>
  );
}

export default MethodPicker;
