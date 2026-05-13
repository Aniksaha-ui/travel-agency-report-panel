const isDecimalLike = (value: unknown) =>
  typeof value === "object" &&
  value !== null &&
  "toString" in value &&
  typeof (value as { toString: () => string }).toString === "function" &&
  (value as { constructor?: { name?: string } }).constructor?.name === "Decimal";

const serializeData = <T>(value: T): T => {
  if (typeof value === "bigint") {
    return Number(value) as T;
  }

  if (isDecimalLike(value)) {
    return Number((value as { toString: () => string }).toString()) as T;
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
