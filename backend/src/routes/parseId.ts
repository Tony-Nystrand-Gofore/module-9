// Returns null unless the whole string is a positive integer, so "1abc" is not read as 1.
export function parseId(value: string): number | null {
  return /^\d+$/.test(value) && Number(value) > 0 ? Number(value) : null;
}
