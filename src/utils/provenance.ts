import type {
  FieldProvenance,
  FieldSource,
  ProvenanceMap,
} from "../domain/types";

const FIELD_SOURCES: FieldSource[] = ["auto", "manual", "default"];

export function defaultProvenance(keys: readonly string[]): ProvenanceMap {
  return Object.fromEntries(
    keys.map((key) => [key, { source: "default", updatedAt: null }]),
  );
}

export function markProvenance(
  map: ProvenanceMap,
  keys: readonly string[],
  source: FieldSource,
  now: number = Date.now(),
): ProvenanceMap {
  const next: ProvenanceMap = { ...map };
  for (const key of keys) {
    next[key] = {
      source,
      updatedAt: source === "auto" ? now : null,
    };
  }
  return next;
}

function parseProvenanceEntry(value: unknown): FieldProvenance | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const entry = value as Record<string, unknown>;
  if (
    typeof entry.source !== "string" ||
    !FIELD_SOURCES.includes(entry.source as FieldSource)
  ) {
    return null;
  }
  const updatedAt =
    entry.updatedAt === null ||
    (typeof entry.updatedAt === "number" && Number.isFinite(entry.updatedAt))
      ? (entry.updatedAt as number | null)
      : null;
  return { source: entry.source as FieldSource, updatedAt };
}

export function readProvenanceMap(
  storageKey: string,
  keys: readonly string[],
  manualKeys: readonly string[] = [],
): ProvenanceMap {
  const defaults = defaultProvenance(keys);
  if (manualKeys.length > 0) {
    return markProvenance(defaults, manualKeys, "manual");
  }
  if (typeof window === "undefined") {
    return defaults;
  }
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw === null) {
      return defaults;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return defaults;
    }
    const result: ProvenanceMap = { ...defaults };
    for (const key of keys) {
      const entry = parseProvenanceEntry(
        (parsed as Record<string, unknown>)[key],
      );
      if (entry !== null) {
        result[key] = entry;
      }
    }
    return result;
  } catch {
    return defaults;
  }
}

export function writeProvenanceMap(
  storageKey: string,
  map: ProvenanceMap,
): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(map));
  } catch {
  }
}
