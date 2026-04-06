/**
 * Minimal shape required for name lookups.
 * Works with the full Youth / Staff types and slimmer local interfaces alike.
 */
export interface NamedEntity {
  id: number
  first_name: string
  last_name: string
}

/**
 * Look up a youth's display name from a list by ID.
 * Returns "Unknown" if not found, or a custom fallback.
 *
 * @param format - 'first-last' (default) → "First Last"
 *                 'last-first' → "Last, First"
 */
export function getYouthName(
  youthList: NamedEntity[],
  youthId: number,
  fallback?: string,
  format: 'first-last' | 'last-first' = 'first-last',
): string {
  const y = youthList.find((item) => item.id === youthId)
  if (!y) return fallback ?? `Youth #${youthId}`
  return format === 'last-first'
    ? `${y.last_name}, ${y.first_name}`
    : `${y.first_name} ${y.last_name}`
}

/**
 * Look up a staff member's display name from a list by ID.
 * Returns "Unassigned" for null/undefined IDs, "Unknown" if not found.
 */
export function getStaffName(
  staffList: NamedEntity[],
  staffId: number | null | undefined,
  fallback = 'Unassigned',
): string {
  if (!staffId) return fallback
  const s = staffList.find((item) => item.id === staffId)
  return s ? `${s.first_name} ${s.last_name}` : 'Unknown'
}

/**
 * Generic entity name lookup (works for youth, staff, or any NamedEntity list).
 */
export function getEntityName(
  list: NamedEntity[],
  id: number | null | undefined,
  fallback = 'Unknown',
  format: 'first-last' | 'last-first' = 'first-last',
): string {
  if (!id) return fallback
  const item = list.find((e) => e.id === id)
  if (!item) return fallback
  return format === 'last-first'
    ? `${item.last_name}, ${item.first_name}`
    : `${item.first_name} ${item.last_name}`
}
