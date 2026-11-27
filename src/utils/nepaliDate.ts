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

const NEPALI_DAYS = [
  'आइतबार',
  'सोमबार',
  'मंगलबार',
  'बुधबार',
  'बिहीबार',
  'शुक्रबार',
  'शनिबार',
];

// Accurate Bikram Sambat month lengths starting from 2080 BS (2023-04-14)
const BS_CALENDAR_DATA: Record<number, number[]> = {
  2080: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2081: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2082: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2083: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2084: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2085: [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 29, 31],
  2086: [31, 31, 32, 31, 31, 31, 29, 30, 29, 30, 29, 31],
};

// Reference anchor: 2023-04-14 AD === 2080-01-01 BS
const REF_AD_UTC = Date.UTC(2023, 3, 14);
const MS_PER_DAY = 86_400_000;

export function toNepaliDigits(input: string | number): string {
  return String(input).replace(/\d/g, (digit) => NEPALI_DIGITS[Number(digit)] ?? digit);
}

interface BikramSambatDate {
  year: number;
  monthIndex: number; // 0-11
  monthName: string;
  day: number;
  dayOfWeekIndex: number;
  dayOfWeekNepali: string;
}

function convertAdToBs(date: Date): BikramSambatDate {
  const targetUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  let diffDays = Math.floor((targetUtc - REF_AD_UTC) / MS_PER_DAY);

  let bsYear = 2080;
  let bsMonth = 0;
  let bsDay = 1;

  if (diffDays >= 0) {
    while (diffDays > 0) {
      const yearMonths = BS_CALENDAR_DATA[bsYear] ?? BS_CALENDAR_DATA[2083];
      const daysInMonth = yearMonths[bsMonth];
      if (diffDays < daysInMonth) {
        bsDay += diffDays;
        diffDays = 0;
      } else {
        diffDays -= daysInMonth;
        bsMonth += 1;
        if (bsMonth === 12) {
          bsMonth = 0;
          bsYear += 1;
        }
      }
    }
  } else {
    // Fallback offset for dates before 2023-04-14
    bsYear = date.getFullYear() + 56;
    bsMonth = (date.getMonth() + 8) % 12;
    bsDay = date.getDate();
  }

  const dayOfWeekIndex = date.getDay();

  return {
    year: bsYear,
    monthIndex: bsMonth,
    monthName: NEPALI_MONTHS[bsMonth],
    day: bsDay,
    dayOfWeekIndex,
    dayOfWeekNepali: NEPALI_DAYS[dayOfWeekIndex],
  };
}

export function formatNepaliFullDate(date: Date): string {
  const bs = convertAdToBs(date);
  return `${toNepaliDigits(bs.year)} ${bs.monthName} ${toNepaliDigits(bs.day)}, ${bs.dayOfWeekNepali}`;
}

export function formatNepaliShortDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const bs = convertAdToBs(date);
  return `${toNepaliDigits(bs.year)} ${bs.monthName} ${toNepaliDigits(bs.day)}`;
}

export function formatNepaliDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const bs = convertAdToBs(date);
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const period = hours < 12 ? 'बिहान' : hours < 17 ? 'दिउँसो' : hours < 20 ? 'साँझ' : 'राति';
  const hour12 = hours % 12 || 12;
  return `${toNepaliDigits(bs.year)} ${bs.monthName} ${toNepaliDigits(bs.day)}, ${period} ${toNepaliDigits(hour12)}:${toNepaliDigits(minutes)}`;
}

export function formatEnglishFullDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatEnglishShortDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatNepaliRelativeTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';

  const diffMs = Date.now() - date.getTime();
  if (diffMs < 0) return formatNepaliShortDate(isoString);

  const diffMinutes = Math.floor(diffMs / 60_000);
  if (diffMinutes < 2) return 'भर्खरै';
  if (diffMinutes < 60) return `${toNepaliDigits(diffMinutes)} मिनेट अगाडि`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${toNepaliDigits(diffHours)} घण्टा अगाडि`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'हिजो';
  if (diffDays <= 6) return `${toNepaliDigits(diffDays)} दिन अगाडि`;

  return formatNepaliShortDate(isoString);
}

export function countNepaliWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function estimateNepaliReadingMinutes(paragraphs: string[]): number {
  const wordCount = countNepaliWords(paragraphs.join(' '));
  return Math.max(1, Math.ceil(wordCount / 160));
}
