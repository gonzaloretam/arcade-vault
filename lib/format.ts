/** "hoy" / "ayer" / "hace N días" entre dos fechas YYYY-MM-DD. */
export function relativeDay(date: string, today: string): string {
  const days = Math.round((Date.parse(today) - Date.parse(date)) / 86_400_000);
  if (days <= 0) return "hoy";
  if (days === 1) return "ayer";
  return `hace ${days} días`;
}
