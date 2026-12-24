/** Mean of the first seven known values; null until three days have data. */
export function averageOf(values: Array<number | null>): number | null {
  const known = values.filter((value): value is number => value !== null).slice(0, 7);
  if (known.length < 3) return null;
  return known.reduce((sum, value) => sum + value, 0) / known.length;
}

/** Local calendar day as YYYY-MM-DD, matching the Day Sheet's day keys. */
export function localDayString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
