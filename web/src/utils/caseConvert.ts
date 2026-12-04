// A visual's params are named by the content; a slider points at one by that exact name.
const OPAQUE_KEYS = new Set(["params"]);

const toCamel = (key: string): string =>
  key.replace(/_([a-z0-9])/g, (_match, char: string) => char.toUpperCase());

export function keysToCamel<T>(value: unknown): T {
  if (Array.isArray(value)) {
    return value.map((item) => keysToCamel(item)) as T;
  }
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [
        toCamel(key),
        OPAQUE_KEYS.has(key) ? inner : keysToCamel(inner),
      ]),
    ) as T;
  }
  return value as T;
}
