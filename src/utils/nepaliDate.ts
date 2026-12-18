const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

const NEPALI_MONTHS = [
  'वैशाख',
  'जेठ',
  'असार',
  'साउन',
  'भदौ',
  'असोज',
  'कात्तिक',
  'मंसिर',
  'पुस',
  'माघ',
  'फागुन',
  'चैत',
];

const NEPALI_WEEKDAYS = [
  'आइतबार',
  'सोमबार',
  'मंगलबार',
  'बुधबार',
  'बिहीबार',
  'शुक्रबार',
  'शनिबार',
];

const ENGLISH_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

// BS month day counts for 2082–2084 BS calibrated against Nepal calendar (2083 Mangsir 29 = 2026-12-15)
const BS_YEAR_MONTH_DAYS: Record<number, number[]> = {
  2082: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2082-01-01 = 2025-04-14
  2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2083-01-01 = 2026-04-14 -> 2083-08-29 (Mangsir 29) = 2026-12-15
  2084: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
};

// Anchor: 2083-01-01 BS = 2026-04-14 UTC
const ANCHOR_UTC_MS = Date.UTC(2026, 3, 14);
const ANCHOR_BS_YEAR = 2083;

export function toNepaliDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)] ?? d);
}

export interface BikramSambatDate {
  year: number;
  month: number; // 1-12
  day: number;
  monthName: string;
  weekdayName: string;
  formattedNp: string;
}

export function getKathmanduDateParts(date: Date = new Date()): {
  year: number;
  month: number;
  day: number;
  weekday: number;
  hours: number;
  minutes: number;
} {
  // NST is fixed UTC+05:45 with no DST
  const nstMs = date.getTime() + (5 * 60 + 45) * 60 * 1000;
  const nst = new Date(nstMs);
  return {
    year: nst.getUTCFullYear(),
    month: nst.getUTCMonth() + 1,
    day: nst.getUTCDate(),
    weekday: nst.getUTCDay(),
    hours: nst.getUTCHours(),
    minutes: nst.getUTCMinutes(),
  };
}

export function adToBs(date: Date = new Date()): BikramSambatDate {
  const parts = getKathmanduDateParts(date);
  const currentUtcMs = Date.UTC(parts.year, parts.month - 1, parts.day);
  let diffDays = Math.floor((currentUtcMs - ANCHOR_UTC_MS) / 86400000);

  let bsYear = ANCHOR_BS_YEAR;
  while (diffDays < 0 && BS_YEAR_MONTH_DAYS[bsYear - 1]) {
    bsYear -= 1;
    const prevTotal = BS_YEAR_MONTH_DAYS[bsYear].reduce((a, b) => a + b, 0);
    diffDays += prevTotal;
  }

  while (BS_YEAR_MONTH_DAYS[bsYear]) {
    const yearTotal = BS_YEAR_MONTH_DAYS[bsYear].reduce((a, b) => a + b, 0);
    if (diffDays < yearTotal) break;
    diffDays -= yearTotal;
    bsYear += 1;
  }

  const monthLengths = BS_YEAR_MONTH_DAYS[bsYear] ?? BS_YEAR_MONTH_DAYS[2083];
  let bsMonth = 1;
  for (let i = 0; i < monthLengths.length; i++) {
    if (diffDays < monthLengths[i]) {
      bsMonth = i + 1;
      break;
    }
    diffDays -= monthLengths[i];
  }
  const bsDay = diffDays + 1;
  const monthName = NEPALI_MONTHS[bsMonth - 1];
  const weekdayName = NEPALI_WEEKDAYS[parts.weekday];

  return {
    year: bsYear,
    month: bsMonth,
    day: bsDay,
    monthName,
    weekdayName,
    formattedNp: `${toNepaliDigits(bsYear)} ${monthName} ${toNepaliDigits(bsDay)}, ${weekdayName}`,
  };
}

export function formatGregorianDate(date: Date = new Date()): string {
  const parts = getKathmanduDateParts(date);
  return `${ENGLISH_MONTHS[parts.month - 1]} ${parts.day}, ${parts.year}`;
}

export function formatNstTime(date: Date = new Date()): string {
  const parts = getKathmanduDateParts(date);
  const hh = String(parts.hours).padStart(2, '0');
  const mm = String(parts.minutes).padStart(2, '0');
  return `${toNepaliDigits(hh)}:${toNepaliDigits(mm)} NST`;
}

export function formatRelativeNepaliTime(isoDate: string, now: Date = new Date()): string {
  const target = new Date(isoDate);
  if (Number.isNaN(target.getTime())) return 'भर्खरै';
  const diffSec = Math.max(0, Math.floor((now.getTime() - target.getTime()) / 1000));
  if (diffSec < 120) return 'केही क्षण अघि';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${toNepaliDigits(diffMin)} मिनेट अघि`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${toNepaliDigits(diffHour)} घण्टा अघि`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay <= 7) return `${toNepaliDigits(diffDay)} दिन अघि`;
  return adToBs(target).formattedNp;
}
