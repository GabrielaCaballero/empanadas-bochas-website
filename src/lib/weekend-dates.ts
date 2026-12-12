// Kitchen pickup and delivery are available on weekends, plus any weekday
// the business lists in the availability sheet (holidays like Christmas
// Eve). Event pickup is available at every pop-up and isn't affected. Dates are plain
// "YYYY-MM-DD" strings throughout, and the weekday is derived from the
// string itself via UTC, so none of this shifts with the viewer's or the
// server's timezone — only "today" is anchored to New York time.

// Earliest bookable day, counted from today. 1 means tomorrow — nothing
// same-day, since everything is made to order. Raise if more lead time is
// needed.
const MIN_LEAD_DAYS = 1;
// How many days ahead customers can book.
const WINDOW_DAYS = 28;

function todayNewYork(): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
  }).format(new Date());
}

function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

function weekday(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function isWeekend(iso: string): boolean {
  const day = weekday(iso);
  return day === 0 || day === 6;
}

// Every weekend day in the booking window, plus the extra (weekday) dates
// given that fall inside it, in date order. `today` is only passed by tests.
export function getBookableDates(
  extraDates: Iterable<string> = [],
  today: string = todayNewYork(),
): string[] {
  const extra = new Set(extraDates);
  const dates: string[] = [];
  for (let i = MIN_LEAD_DAYS; i <= WINDOW_DAYS; i++) {
    const iso = addDays(today, i);
    if (isWeekend(iso) || extra.has(iso)) dates.push(iso);
  }
  return dates;
}

export function getBookableWeekendDates(): string[] {
  return getBookableDates();
}

// "Saturdays & Sundays" or, when extra weekdays are open,
// "Weekends, plus Dec 24, 25, 30 and 31". Used wherever the schedule is
// summed up in one line.
export function scheduleSummary(openDates: string[]): string {
  const extra = openDates.filter((d) => !isWeekend(d));
  if (extra.length === 0) return "Saturdays & Sundays";
  const parts: string[] = [];
  let lastMonth = "";
  for (const d of extra) {
    const [y, m, day] = d.split("-").map(Number);
    const month = new Date(Date.UTC(y, m - 1, day)).toLocaleDateString("en-US", {
      timeZone: "UTC",
      month: "short",
    });
    parts.push(month === lastMonth ? String(day) : `${month} ${day}`);
    lastMonth = month;
  }
  const list =
    parts.length === 1
      ? parts[0]
      : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
  return `Weekends, plus ${list}`;
}

// "Saturday, October 10 · 11am – 3pm" — the day, plus the window if the
// availability sheet gave one for it.
export function formatDayWithHours(iso: string, hours?: string): string {
  const day = formatWeekendDate(iso, true);
  return hours ? `${day} · ${hours}` : day;
}

export function formatWeekendDate(iso: string, long = false): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    timeZone: "UTC",
    weekday: long ? "long" : "short",
    month: long ? "long" : "short",
    day: "numeric",
  });
}
