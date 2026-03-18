/**
 * Unit tests for date utilities
 */

import { describe, it, expect } from 'vitest';
import {
  getCurrentTimestamp,
  normalizeDate,
  createTimestampFromDate,
  isValidISODate,
  formatDate,
  parseISODate,
  getReadableDate,
  extractDatePortion,
} from './date-utils.js';

describe('Date Utilities', () => {
  describe('getCurrentTimestamp', () => {
    it('should return current timestamp in ISO 8601 format with Z suffix', () => {
      const timestamp = getCurrentTimestamp();
      expect(timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    });

    it('should return different timestamps when called multiple times', async () => {
      const timestamp1 = getCurrentTimestamp();
      await new Promise(resolve => setTimeout(resolve, 10));
      const timestamp2 = getCurrentTimestamp();
      expect(timestamp1).not.toBe(timestamp2);
    });
  });

  describe('normalizeDate', () => {
    it('should convert +0000 format to Z format', () => {
      const input = '2025-12-01T17:49:20.340+0000';
      const expected = '2025-12-01T17:49:20.340Z';
      expect(normalizeDate(input)).toBe(expected);
    });

    it('should leave Z format unchanged', () => {
      const input = '2025-12-01T17:49:20.340Z';
      expect(normalizeDate(input)).toBe(input);
    });

    it('should not modify dates without timezone suffix', () => {
      const input = '2025-12-01T17:49:20.340';
      expect(normalizeDate(input)).toBe(input);
    });
  });

  describe('createTimestampFromDate', () => {
    it('should create timestamp from YYYY-MM-DD format', () => {
      const input = '2025-12-01';
      const expected = '2025-12-01T00:00:00.000Z';
      expect(createTimestampFromDate(input)).toBe(expected);
    });

    it('should throw error for invalid date format', () => {
      expect(() => createTimestampFromDate('12/01/2025')).toThrow('Invalid date format');
      expect(() => createTimestampFromDate('2025-12-01T00:00:00Z')).toThrow('Invalid date format');
      expect(() => createTimestampFromDate('not-a-date')).toThrow('Invalid date format');
    });
  });

  describe('isValidISODate', () => {
    it('should accept Z format', () => {
      expect(isValidISODate('2025-12-01T17:49:20.340Z')).toBe(true);
    });

    it('should accept +0000 format', () => {
      expect(isValidISODate('2025-12-01T17:49:20.340+0000')).toBe(true);
    });

    it('should accept other timezone offsets', () => {
      expect(isValidISODate('2025-12-01T17:49:20.340+0500')).toBe(true);
      expect(isValidISODate('2025-12-01T17:49:20.340-0800')).toBe(true);
    });

    it('should reject invalid formats', () => {
      expect(isValidISODate('2025-12-01')).toBe(false);
      expect(isValidISODate('2025-12-01T17:49:20')).toBe(false);
      expect(isValidISODate('not-a-date')).toBe(false);
      expect(isValidISODate('')).toBe(false);
    });

    it('should reject invalid dates', () => {
      expect(isValidISODate('2025-13-01T17:49:20.340Z')).toBe(false); // Invalid month
      expect(isValidISODate('2025-12-32T17:49:20.340Z')).toBe(false); // Invalid day
    });
  });

  describe('formatDate', () => {
    it('should format Date object to ISO 8601 with Z suffix', () => {
      const date = new Date('2025-12-01T17:49:20.340Z');
      const result = formatDate(date);
      expect(result).toBe('2025-12-01T17:49:20.340Z');
    });

    it('should handle different dates', () => {
      const date = new Date('2020-01-15T08:30:00.000Z');
      const result = formatDate(date);
      expect(result).toBe('2020-01-15T08:30:00.000Z');
    });
  });

  describe('parseISODate', () => {
    it('should parse Z format to Date object', () => {
      const input = '2025-12-01T17:49:20.340Z';
      const result = parseISODate(input);
      expect(result).toBeInstanceOf(Date);
      expect(result.toISOString()).toBe(input);
    });

    it('should parse +0000 format to Date object', () => {
      const input = '2025-12-01T17:49:20.340+0000';
      const result = parseISODate(input);
      expect(result).toBeInstanceOf(Date);
      expect(result.toISOString()).toBe('2025-12-01T17:49:20.340Z');
    });

    it('should throw error for invalid date', () => {
      expect(() => parseISODate('not-a-date')).toThrow('Invalid ISO 8601 date');
      expect(() => parseISODate('2025-12-01')).toThrow('Invalid ISO 8601 date');
    });
  });

  describe('getReadableDate', () => {
    it('should convert ISO date to readable format', () => {
      const input = '2025-12-01T17:49:20.340Z';
      const result = getReadableDate(input);
      expect(result).toBe('December 1, 2025');
    });

    it('should handle different dates', () => {
      const input = '2020-01-15T08:30:00.000Z';
      const result = getReadableDate(input);
      expect(result).toBe('January 15, 2020');
    });
  });

  describe('extractDatePortion', () => {
    it('should extract YYYY-MM-DD from Z format', () => {
      const input = '2025-12-01T17:49:20.340Z';
      const expected = '2025-12-01';
      expect(extractDatePortion(input)).toBe(expected);
    });

    it('should extract YYYY-MM-DD from +0000 format', () => {
      const input = '2025-12-01T17:49:20.340+0000';
      const expected = '2025-12-01';
      expect(extractDatePortion(input)).toBe(expected);
    });

    it('should throw error for invalid format', () => {
      expect(() => extractDatePortion('not-a-date')).toThrow('Invalid ISO 8601 date');
      expect(() => extractDatePortion('12/01/2025')).toThrow('Invalid ISO 8601 date');
    });
  });

  describe('Integration Tests', () => {
    it('should handle round-trip conversion', () => {
      const original = '2025-12-01T17:49:20.340+0000';
      const normalized = normalizeDate(original);
      const parsed = parseISODate(normalized);
      const formatted = formatDate(parsed);

      expect(formatted).toBe('2025-12-01T17:49:20.340Z');
    });

    it('should handle date extraction and reconstruction', () => {
      const original = '2025-12-01T17:49:20.340Z';
      const datePortion = extractDatePortion(original);
      const reconstructed = createTimestampFromDate(datePortion);

      expect(datePortion).toBe('2025-12-01');
      expect(reconstructed).toBe('2025-12-01T00:00:00.000Z');
    });

    it('should normalize Jira dates correctly', () => {
      // Simulate a date from Jira API
      const jiraDate = '2025-12-01T17:49:20.340+0000';

      // Normalize it
      const normalized = normalizeDate(jiraDate);

      // Verify it's in Z format
      expect(normalized).toBe('2025-12-01T17:49:20.340Z');

      // Verify it's valid
      expect(isValidISODate(normalized)).toBe(true);

      // Verify it can be parsed
      const parsed = parseISODate(normalized);
      expect(parsed).toBeInstanceOf(Date);
    });
  });
});

