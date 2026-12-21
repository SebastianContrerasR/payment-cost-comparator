import { afterEach, describe, expect, it, vi } from "vitest";
import {
  defaultProvenance,
  markProvenance,
  readProvenanceMap,
} from "../src/utils/provenance";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("procedencia de campos", () => {
  it("parte de default y marca auto con timestamp", () => {
    const defaults = defaultProvenance(["visa", "mastercard"]);

    expect(defaults.visa).toEqual({ source: "default", updatedAt: null });
    expect(markProvenance(defaults, ["visa"], "auto", 123).visa).toEqual({
      source: "auto",
      updatedAt: 123,
    });
    expect(
      markProvenance(
        markProvenance(defaults, ["visa"], "auto", 123),
        ["visa"],
        "manual",
        456,
      ).visa,
    ).toEqual({ source: "manual", updatedAt: null });
  });

  it("lee el mapa persistido descartando entradas inválidas", () => {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => JSON.stringify({
          visa: { source: "auto", updatedAt: 42 },
          mastercard: { source: "bogus", updatedAt: "ayer" },
          otra: { source: "auto", updatedAt: 1 },
        }),
      },
    });

    expect(readProvenanceMap("clave", ["visa", "mastercard"])).toEqual({
      visa: { source: "auto", updatedAt: 42 },
      mastercard: { source: "default", updatedAt: null },
    });
  });

  it("las claves de un escenario compartido parten como manuales", () => {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => JSON.stringify({ visa: { source: "auto", updatedAt: 42 } }),
      },
    });

    expect(readProvenanceMap("clave", ["visa"], ["visa"]).visa).toEqual({
      source: "manual",
      updatedAt: null,
    });
  });
});
