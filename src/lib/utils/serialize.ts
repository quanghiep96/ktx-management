/**
 * Detects Prisma Decimal objects by duck-typing (shape: { s, e, d, toNumber }).
 * Using instanceof is unreliable when Prisma Decimal is imported from different
 * module paths at runtime.
 */
function isDecimal(value: unknown): value is { toNumber(): number } {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof (value as Record<string, unknown>).toNumber === "function" &&
    "s" in (value as object) &&
    "e" in (value as object) &&
    "d" in (value as object)
  );
}

/**
 * Recursively converts Prisma Decimal → number and Date → ISO string so that
 * data is safe to pass as props from Server Components to Client Components.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serialize<T>(data: T): any {
  if (data === null || data === undefined) return data;

  if (isDecimal(data)) return data.toNumber();

  if (data instanceof Date) return data.toISOString();

  if (Array.isArray(data)) return data.map((item) => serialize(item));

  if (typeof data === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
      result[key] = serialize(value);
    }
    return result;
  }

  return data;
}
