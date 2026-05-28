/** Start of local calendar day (00:00:00.000). */
export function startOfLocalDay(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

/**
 * "Últimos N días": anchor at start of today; range goes backwards N days.
 * Use with DB as: created_at >= from AND created_at < to (to = start of today).
 */
export function calendarDaysRangeBack(days) {
  const to = startOfLocalDay(new Date());
  const from = new Date(to);
  from.setDate(from.getDate() - Number(days));
  return { from, to };
}

/**
 * Aligned 24h window by current hour:
 * e.g. 18:43 → [yesterday 18:00, today 18:00] (local).
 */
export function alignedHour24Range(now = new Date()) {
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), 0, 0, 0);
  const from = new Date(end);
  from.setDate(from.getDate() - 1);
  return { from, to: end };
}
