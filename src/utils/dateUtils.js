const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Formats an ISO date or YYYY-MM-DD string as "01 Dec 2026".
 */
export function formatDisplayDate(dateValue) {
  if (!dateValue) return '—';

  // Parse YYYY-MM-DD as local date parts to avoid timezone off-by-one shifts
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateValue));
  let date;
  if (dateOnlyMatch) {
    const [, year, month, day] = dateOnlyMatch;
    date = new Date(Number(year), Number(month) - 1, Number(day));
  } else {
    date = new Date(dateValue);
  }

  if (Number.isNaN(date.getTime())) return '—';

  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

/**
 * Returns today's local date in YYYY-MM-DD format for date input max attributes.
 */
export function getTodayInputDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats an ISO timestamp as "01 Dec 2026, 02:30 PM".
 */
export function formatDateTime(isoTimestamp) {
  if (!isoTimestamp) return '—';
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return '—';

  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS[date.getMonth()];
  const year = date.getFullYear();
  const time = date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${day} ${month} ${year}, ${time}`;
}

/**
 * Calculates age in completed years from a YYYY-MM-DD date string.
 */
export function calculateAge(dateValue) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateValue || ''));
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const today = new Date();

  let age = today.getFullYear() - year;
  const monthDiff = today.getMonth() - month;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) {
    age -= 1;
  }

  return age >= 0 ? age : null;
}

/**
 * Checks whether an ISO timestamp falls within the last 7 days.
 */
export function isRecentlyAdded(isoTimestamp) {
  if (!isoTimestamp) return false;
  const createdTime = new Date(isoTimestamp).getTime();
  if (Number.isNaN(createdTime)) return false;
  const diff = Date.now() - createdTime;
  return diff >= 0 && diff <= SEVEN_DAYS_MS;
}
