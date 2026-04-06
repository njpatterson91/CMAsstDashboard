/**
 * Date utility functions to handle timezone conversions properly
 * Backend stores dates in UTC, this ensures proper local display
 */

const MINUTE = 60_000
const HOUR = 3_600_000
const DAY = 86_400_000

/**
 * Parse a date string from the API and return a Date object
 * Handles ISO strings that may or may not have timezone info
 */
export function parseApiDate(dateString: string | null | undefined): Date | null {
  if (!dateString) return null;
  
  // If the string already has timezone info (Z or +/-), parse as-is
  if (dateString.includes('Z') || dateString.includes('+') || dateString.match(/-\d{2}:\d{2}$/)) {
    return new Date(dateString);
  }
  
  // If it's an ISO string without timezone, assume it's UTC and add 'Z'
  // Common format from backend: "2026-02-19T15:30:00"
  if (dateString.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)) {
    return new Date(dateString + 'Z');
  }
  
  // For date-only strings (no time), treat as local date at midnight
  if (dateString.match(/^\d{4}-\d{2}-\d{2}$/)) {
    return new Date(dateString + 'T00:00:00');
  }
  
  // Fallback to default parsing
  return new Date(dateString);
}

/**
 * Format a date for display in local timezone.
 * Shows relative time for dates within the last 24 hours.
 */
export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '-';
  
  const dateObj = typeof date === 'string' ? parseApiDate(date) : date;
  if (!dateObj || isNaN(dateObj.getTime())) return '-';
  
  const diff = Date.now() - dateObj.getTime()
  if (diff >= 0 && diff < DAY) {
    if (diff < MINUTE) return 'just now'
    if (diff < HOUR) {
      const mins = Math.floor(diff / MINUTE)
      return `${mins} ${mins === 1 ? 'minute' : 'minutes'} ago`
    }
    const hrs = Math.floor(diff / HOUR)
    return `${hrs} ${hrs === 1 ? 'hour' : 'hours'} ago`
  }

  return dateObj.toLocaleDateString();
}

/**
 * Format a date for display — always absolute, no relative time.
 */
export function formatDateAbsolute(date: string | Date | null | undefined): string {
  if (!date) return '-';
  const dateObj = typeof date === 'string' ? parseApiDate(date) : date;
  if (!dateObj || isNaN(dateObj.getTime())) return '-';
  return dateObj.toLocaleDateString();
}

/**
 * Format a datetime for display in local timezone
 */
export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return '-';
  
  const dateObj = typeof date === 'string' ? parseApiDate(date) : date;
  if (!dateObj) return '-';
  
  return dateObj.toLocaleString();
}

/**
 * Format a date for display with custom options
 */
export function formatDateCustom(
  date: string | Date | null | undefined,
  options?: Intl.DateTimeFormatOptions
): string {
  if (!date) return '-';
  
  const dateObj = typeof date === 'string' ? parseApiDate(date) : date;
  if (!dateObj) return '-';
  
  return dateObj.toLocaleDateString('en-US', options);
}

/**
 * Format a time for display
 */
export function formatTime(date: string | Date | null | undefined): string {
  if (!date) return '-';
  
  const dateObj = typeof date === 'string' ? parseApiDate(date) : date;
  if (!dateObj) return '-';
  
  return dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
