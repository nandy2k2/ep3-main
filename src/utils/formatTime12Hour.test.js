import { formatTime12Hour } from './formatTime12Hour';

test('UTC timestamps print in Indian Standard Time, including date rollover', () => {
  expect(formatTime12Hour('2026-10-14T14:30:00Z')).toBe('14-Oct-2026, 08:00 PM');
  expect(formatTime12Hour('2026-10-14T20:00:00Z')).toBe('15-Oct-2026, 01:30 AM');
  expect(formatTime12Hour(new Date('2026-10-14T14:30:00Z'))).toBe('14-Oct-2026, 08:00 PM');
});
test('offset timestamps are not shifted twice and legacy timezone-less timestamps remain UTC inputs', () => {
  expect(formatTime12Hour('2026-10-14T20:00:00+05:30')).toBe('14-Oct-2026, 08:00 PM');
  expect(formatTime12Hour('2026-10-14T14:30:00')).toBe('14-Oct-2026, 08:00 PM');
});
test('date-only and local time-only values retain their meaning', () => {
  expect(formatTime12Hour('2026-10-14')).toBe('14-Oct-2026');
  expect(formatTime12Hour('14:30:00')).toBe('02:30 PM');
  expect(formatTime12Hour('00:00')).toBe('12:00 AM');
  expect(formatTime12Hour(null)).toBe('-');
  expect(formatTime12Hour('invalid')).toBe('invalid');
});
