const viFormatters = new Map<number, Intl.NumberFormat>();

export function formatVi(value: number, digits: number): string {
  if (!Number.isFinite(value)) return '—';
  const places = Number.isFinite(digits) ? Math.max(0, Math.min(12, Math.trunc(digits))) : 0;
  let formatter = viFormatters.get(places);
  if (!formatter) {
    formatter = new Intl.NumberFormat('vi-VN', {
      useGrouping: false,
      minimumFractionDigits: places,
      maximumFractionDigits: places,
    });
    viFormatters.set(places, formatter);
  }
  return formatter.format(Object.is(value, -0) ? 0 : value);
}
