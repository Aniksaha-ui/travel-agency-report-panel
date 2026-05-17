const isDecimalLike = (value: unknown): value is { toNumber: () => number } =>
  typeof value === "object" &&
  value !== null &&
  "toNumber" in value &&
  typeof (value as { toNumber?: unknown }).toNumber === "function";

const serializeData = <T>(value: T): T => {
  if (typeof value === "bigint") {
    return Number(value) as T;
  }

  if (isDecimalLike(value)) {
    return value.toNumber() as T;
  }

  if (Array.isArray(value)) {
    return value.map((item) => serializeData(item)) as T;
  }

  if (value instanceof Date) {
    return value;
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, entryValue]) => [
        key,
        serializeData(entryValue),
      ]),
    ) as T;
  }

  return value;
};

export default serializeData;
