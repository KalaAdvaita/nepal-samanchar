import test from 'node:test';
import assert from 'node:assert/strict';
import { adToBs, formatGregorianDate, formatRelativeNepaliTime, toNepaliDigits } from './nepaliDate';

test('toNepaliDigits converts ASCII numerals to Devanagari digits', () => {
  assert.equal(toNepaliDigits(2083), '२०८३');
  assert.equal(toNepaliDigits('29'), '२९');
});

test('adToBs converts 2026-12-15 NST accurately to 2083 Mangsir 29 Tuesday', () => {
  const dec15NstMorning = new Date('2026-12-15T04:00:00Z'); // 09:45 NST Tuesday Dec 15, 2026
  const bs = adToBs(dec15NstMorning);
  assert.equal(bs.year, 2083);
  assert.equal(bs.month, 8);
  assert.equal(bs.day, 29);
  assert.equal(bs.monthName, 'मंसिर');
  assert.equal(bs.weekdayName, 'मंगलबार');
  assert.equal(bs.formattedNp, '२०८३ मंसिर २९, मंगलबार');
  assert.equal(formatGregorianDate(dec15NstMorning), 'Dec 15, 2026');
});

test('formatRelativeNepaliTime formats minutes and hours in Nepali digits', () => {
  const now = new Date('2026-12-15T05:00:00Z');
  assert.equal(formatRelativeNepaliTime('2026-12-15T04:59:30Z', now), 'केही क्षण अघि');
  assert.equal(formatRelativeNepaliTime('2026-12-15T04:30:00Z', now), '३० मिनेट अघि');
  assert.equal(formatRelativeNepaliTime('2026-12-15T02:00:00Z', now), '३ घण्टा अघि');
});
