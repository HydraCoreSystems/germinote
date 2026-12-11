/** Calendar days as "YYYY-MM-DD" strings, so nothing shifts with time zones. */
export type Day = string;
const MS = 86400000;
export const toDay = (d: Date): Day => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pad = (n: number) => String(n).padStart(2, "0");
const utc = (d: Day) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
export const addDays = (d: Day, n: number): Day => new Date(utc(d) + n * MS).toISOString().slice(0, 10);
export const diffDays = (a: Day, b: Day): number => Math.round((utc(b) - utc(a)) / MS);
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const short = (d: Day) => `${MONTHS[+d.slice(5, 7) - 1]} ${+d.slice(8, 10)}`;
export const weekday = (d: Day) => WEEKDAYS[new Date(utc(d)).getUTCDay()];
export const long = (d: Day) => `${weekday(d)}, ${short(d)}`;
/** Day of year 1 to 365 (the NOAA tables use a 365 day year) into a date in the given year. */
export const fromDoy = (year: number, doy: number): Day => {
  /* a season may start before January 1 or run past December 31, so the year moves with the day count */
  const at = new Date(Date.UTC(2001, 0, doy)).toISOString();
  return `${year + (+at.slice(0, 4) - 2001)}-${at.slice(5, 10)}`;
};
