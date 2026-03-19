/**
 * Centralized date utilities for consistent date handling across the application
 * 
 * IMPORTANT: Always use these utilities instead of manually constructing dates
 * to ensure consistent ISO 8601 format with Z suffix.
 */

/**
 * Get current timestamp in strict ISO 8601 format with Z suffix
 * 
 * @returns ISO 8601 timestamp (e.g., "2025-12-01T17:49:20.340Z")
 * 
 * @example
 * const now = getCurrentTimestamp();
 * // Returns: "2025-12-01T17:49:20.340Z"
 */
export function getCurrentTimestamp(): string {
  return new Date().toISOString(); // Already returns Z format
}

/**
 * Normalize any date format to strict ISO 8601 with Z suffix
 * Handles both Z and +0000 timezone formats
 * 
 * @param date - Date string in ISO 8601 format (with Z or +0000)
 * @returns Normalized date string with Z suffix
 * 
 * @example
 * normalizeDate("2025-12-01T17:49:20.340+0000")
 * // Returns: "2025-12-01T17:49:20.340Z"
 * 
 * normalizeDate("2025-12-01T17:49:20.340Z")
 * // Returns: "2025-12-01T17:49:20.340Z"
 */
export function normalizeDate(date: string): string {
  // Convert +0000 to Z for strict ISO 8601 compliance
  return date.replace(/\+0000$/, 'Z');
}

/**
 * Create an ISO 8601 timestamp from a date string (YYYY-MM-DD)
 * Sets time to midnight UTC
 * 
 * @param dateString - Date in YYYY-MM-DD format
 * @returns ISO 8601 timestamp with Z suffix
 * 
 * @example
 * createTimestampFromDate("2025-12-01")
 * // Returns: "2025-12-01T00:00:00.000Z"
 */
export function createTimestampFromDate(dateString: string): string {
  // Validate format
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    throw new Error(`Invalid date format: ${dateString}. Expected YYYY-MM-DD`);
  }
  
  return `${dateString}T00:00:00.000Z`;
}

/**
 * Validate if a string is a valid ISO 8601 timestamp
 * Accepts both Z and +0000 formats
 * 
 * @param date - Date string to validate
 * @returns true if valid ISO 8601 format
 * 
 * @example
 * isValidISODate("2025-12-01T17:49:20.340Z") // true
 * isValidISODate("2025-12-01T17:49:20.340+0000") // true
 * isValidISODate("2025-12-01") // false
 */
export function isValidISODate(date: string): boolean {
  const isoRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}(Z|[+-]\d{4})$/;
  
  if (!isoRegex.test(date)) {
    return false;
  }
  
  // Verify it's a valid date by parsing
  const parsed = new Date(date);
  return !isNaN(parsed.getTime());
}

/**
 * Format a Date object to ISO 8601 string with Z suffix
 * 
 * @param date - Date object to format
 * @returns ISO 8601 timestamp with Z suffix
 * 
 * @example
 * formatDate(new Date("2025-12-01"))
 * // Returns: "2025-12-01T00:00:00.000Z"
 */
export function formatDate(date: Date): string {
  return date.toISOString();
}

/**
 * Parse an ISO 8601 date string to a Date object
 * Handles both Z and +0000 formats
 * 
 * @param dateString - ISO 8601 date string
 * @returns Date object
 * @throws Error if date string is invalid
 * 
 * @example
 * parseISODate("2025-12-01T17:49:20.340Z")
 * // Returns: Date object
 */
export function parseISODate(dateString: string): Date {
  if (!isValidISODate(dateString)) {
    throw new Error(`Invalid ISO 8601 date: ${dateString}`);
  }
  
  const normalized = normalizeDate(dateString);
  return new Date(normalized);
}

/**
 * Get a human-readable date string from ISO 8601 timestamp
 * 
 * @param isoDate - ISO 8601 date string
 * @returns Human-readable date (e.g., "December 1, 2025")
 * 
 * @example
 * getReadableDate("2025-12-01T17:49:20.340Z")
 * // Returns: "December 1, 2025"
 */
export function getReadableDate(isoDate: string): string {
  const date = parseISODate(isoDate);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Extract just the date portion (YYYY-MM-DD) from an ISO 8601 timestamp
 *
 * @param isoDate - ISO 8601 date string
 * @returns Date portion in YYYY-MM-DD format
 *
 * @example
 * extractDatePortion("2025-12-01T17:49:20.340Z")
 * // Returns: "2025-12-01"
 */
export function extractDatePortion(isoDate: string): string {
  const match = isoDate.match(/^(\d{4}-\d{2}-\d{2})/);
  if (!match) {
    throw new Error(`Invalid ISO 8601 date: ${isoDate}`);
  }
  return match[1];
}

/**
 * Calculate and format the duration between two ISO 8601 timestamps
 *
 * @param startDate - Start time in ISO 8601 format
 * @param endDate - End time in ISO 8601 format
 * @returns Human-readable duration string (e.g., "2h 15m 30s", "5m 20s", "45s")
 *
 * @example
 * formatDuration("2025-12-01T10:00:00.000Z", "2025-12-01T12:15:30.000Z")
 * // Returns: "2h 15m 30s"
 *
 * formatDuration("2025-12-01T10:00:00.000Z", "2025-12-01T10:05:20.000Z")
 * // Returns: "5m 20s"
 *
 * formatDuration("2025-12-01T10:00:00.000Z", "2025-12-01T10:00:45.000Z")
 * // Returns: "45s"
 */
export function formatDuration(startDate: string, endDate: string): string {
  const startTime = new Date(startDate).getTime();
  const endTime = new Date(endDate).getTime();
  const durationMs = endTime - startTime;

  const seconds = Math.floor(durationMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    const remainingMinutes = minutes % 60;
    const remainingSeconds = seconds % 60;
    return `${hours}h ${remainingMinutes}m ${remainingSeconds}s`;
  } else if (minutes > 0) {
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    return `${seconds}s`;
  }
}

