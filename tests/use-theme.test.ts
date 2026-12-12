import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_THEME_MODE,
  isThemeMode,
  readStoredThemeMode,
  resolveEffectiveTheme,
} from "../src/hooks/useTheme";

function stubStorage(value: string | null) {
  vi.stubGlobal("window", {
    localStorage: {
      getItem: vi.fn(() => value),
    },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("readStoredThemeMode", () => {
  it("usa oscuro por defecto cuando no hay nada guardado", () => {
    stubStorage(null);

    expect(DEFAULT_THEME_MODE).toBe("dark");
    expect(readStoredThemeMode()).toBe("dark");
  });

  it("restaura el modo guardado", () => {
    stubStorage("light");

    expect(readStoredThemeMode()).toBe("light");
  });

  it("restaura el modo sistema guardado", () => {
    stubStorage("system");

    expect(readStoredThemeMode()).toBe("system");
  });

  it("ignora valores inválidos y usa oscuro", () => {
    stubStorage("sepia");

    expect(readStoredThemeMode()).toBe("dark");
  });

  it("usa oscuro cuando localStorage no está disponible", () => {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: vi.fn(() => {
          throw new Error("bloqueado");
        }),
      },
    });

    expect(readStoredThemeMode()).toBe("dark");
  });
});

describe("isThemeMode", () => {
  it("acepta solo los tres modos válidos", () => {
    expect(isThemeMode("light")).toBe(true);
    expect(isThemeMode("dark")).toBe(true);
    expect(isThemeMode("system")).toBe(true);
    expect(isThemeMode("auto")).toBe(false);
    expect(isThemeMode(null)).toBe(false);
    expect(isThemeMode(3)).toBe(false);
  });
});

describe("resolveEffectiveTheme", () => {
  it("respeta claro y oscuro sin importar el sistema", () => {
    expect(resolveEffectiveTheme("light", true)).toBe("light");
    expect(resolveEffectiveTheme("light", false)).toBe("light");
    expect(resolveEffectiveTheme("dark", true)).toBe("dark");
    expect(resolveEffectiveTheme("dark", false)).toBe("dark");
  });

  it("resuelve sistema según la preferencia del sistema", () => {
    expect(resolveEffectiveTheme("system", true)).toBe("dark");
    expect(resolveEffectiveTheme("system", false)).toBe("light");
  });
});
